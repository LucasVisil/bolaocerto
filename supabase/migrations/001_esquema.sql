-- =====================================================================
-- Bolão Mega da Virada: esquema do banco (Supabase / Postgres 15+)
-- Rode no SQL Editor do Supabase, de uma vez.
--
-- Quem acessa o quê:
--   * Visitante (anon): só chama as funções públicas (status, verificar
--     jogo, surpresinha, recibo). Não lê nenhuma tabela direto.
--   * Netlify Functions (service_role): reservam o pedido e confirmam o
--     pagamento do Mercado Pago.
--   * Lucas (authenticated + tabela admins): lê tudo e configura.
-- =====================================================================

-- ---------- Tipos -----------------------------------------------------
create type status_bolao  as enum ('aberto', 'fechado', 'registrado', 'cancelado');
create type status_pedido as enum ('aguardando_pagamento', 'pago', 'expirado', 'cancelado', 'pago_sem_vaga');
create type status_jogo   as enum ('reservado', 'confirmado', 'liberado');

-- ---------- Funções auxiliares (puras) --------------------------------
-- 6 dezenas entre 1 e 60, sem repetir, em ordem crescente
create function dezenas_validas(d smallint[]) returns boolean
language sql immutable as $$
  select d is not null
     and array_ndims(d) = 1
     and cardinality(d) = 6
     and array_lower(d, 1) = 1
     and not exists (
       select 1 from generate_subscripts(d, 1) i
       where d[i] is null or d[i] < 1 or d[i] > 60 or (i > 1 and d[i] <= d[i - 1])
     )
$$;

-- Ordena e converte o que vier do navegador ([5,1,33,...] em qualquer ordem)
create function normalizar_dezenas(d int[]) returns smallint[]
language sql immutable as $$
  select array_agg(x::smallint order by x) from (select distinct unnest(d) x) s
$$;

-- CPF com 11 dígitos e dígitos verificadores corretos
create function cpf_valido(c text) returns boolean
language plpgsql immutable as $$
declare s int; r int; i int;
begin
  if c !~ '^[0-9]{11}$' or c ~ '^(.)\1{10}$' then return false; end if;
  s := 0; for i in 1..9 loop s := s + substr(c, i, 1)::int * (11 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  if r <> substr(c, 10, 1)::int then return false; end if;
  s := 0; for i in 1..10 loop s := s + substr(c, i, 1)::int * (12 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  return r = substr(c, 11, 1)::int;
end $$;

create function so_digitos(t text) returns text
language sql immutable as $$ select regexp_replace(coalesce(t, ''), '\D', '', 'g') $$;

-- ---------- Tabelas ---------------------------------------------------
-- Uma linha só: o que o Lucas ajusta no painel
create table configuracoes (
  id                smallint primary key default 1 check (id = 1),
  preco_jogo        numeric(10,2) not null default 7.80 check (preco_jogo > 0),
  custo_aposta      numeric(10,2) not null default 6.00 check (custo_aposta >= 0), -- quanto a Caixa cobra por jogo simples
  jogos_por_bolao   int  not null default 10 check (jogos_por_bolao between 1 and 100),
  minutos_pix       int  not null default 5  check (minutos_pix between 1 and 60),    -- validade do Pix copia e cola
  minutos_margem    int  not null default 5  check (minutos_margem between 0 and 60), -- reserva continua mais este tempo depois que o Pix vence
  concurso          int,
  descricao         text not null default 'Mega da Virada',
  prazo_apostas     timestamptz default '2026-12-29 22:00:00-03', -- 29/12 às 22h (Brasília); depois disso ninguém reserva
  versao_termos     text not null default 'v1',
  atualizado_em     timestamptz not null default now()
);
insert into configuracoes default values;

create table admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table participantes (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null check (length(btrim(nome)) between 3 and 120),
  whatsapp         text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  cpf              char(11) not null unique check (cpf_valido(cpf)),
  data_nascimento  date not null,
  aceite_termos_em timestamptz not null,
  versao_termos    text not null,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);

create table boloes (
  id            uuid primary key default gen_random_uuid(),
  numero        int generated always as identity unique,   -- Bolão #1, #2, ...
  descricao     text not null,
  concurso      int,
  capacidade    int not null check (capacidade > 0),
  custo_aposta  numeric(10,2) not null,                     -- fotografia da configuração quando abriu
  status        status_bolao not null default 'aberto',
  aberto_em     timestamptz not null default now(),
  fechado_em    timestamptz,
  registrado_em timestamptz,                                 -- quando o Lucas jogou na lotérica
  observacao    text
);
create index boloes_abertos on boloes (numero) where status = 'aberto';

create table pedidos (
  id              uuid primary key default gen_random_uuid(),   -- vai no link do recibo
  codigo          int generated always as identity unique,      -- número curto para conversa
  participante_id uuid not null references participantes (id),
  bolao_id        uuid not null references boloes (id),
  quantidade      int not null check (quantidade > 0),
  preco_unitario  numeric(10,2) not null,
  valor_total     numeric(10,2) generated always as (quantidade * preco_unitario) stored,
  status          status_pedido not null default 'aguardando_pagamento',
  pix_expira_em   timestamptz not null,   -- depois disso o Pix é cancelado no Mercado Pago (vira "Pix inválido" no banco)
  expira_em       timestamptz not null,   -- fim da reserva = pix_expira_em + margem
  mp_payment_id   text unique,
  pix_copia_cola  text,
  pix_qr_base64   text,
  pago_em         timestamptz,
  criado_em       timestamptz not null default now()
);
create index pedidos_pendentes on pedidos (expira_em) where status = 'aguardando_pagamento';
create index pedidos_pix_vencido on pedidos (pix_expira_em) where status = 'aguardando_pagamento';
create index pedidos_bolao on pedidos (bolao_id);
create index pedidos_participante on pedidos (participante_id);

create table jogos (
  id           uuid primary key default gen_random_uuid(),
  pedido_id    uuid not null references pedidos (id) on delete cascade,
  bolao_id     uuid not null references boloes (id),
  dezenas      smallint[] not null check (dezenas_validas(dezenas)),
  surpresinha  boolean not null default false,
  status       status_jogo not null default 'reservado',
  criado_em    timestamptz not null default now()
);
-- A regra principal: o mesmo jogo não entra duas vezes no mesmo bolão
-- (vale também para duas pessoas clicando ao mesmo tempo)
create unique index jogo_unico_no_bolao on jogos (bolao_id, dezenas) where status <> 'liberado';
create index jogos_por_dezenas on jogos (dezenas) where status <> 'liberado';
create index jogos_pedido on jogos (pedido_id);

-- Fotos dos cupons da lotérica (arquivo no Storage, bucket "cupons")
create table anexos_bolao (
  id        uuid primary key default gen_random_uuid(),
  bolao_id  uuid not null references boloes (id) on delete cascade,
  caminho   text not null,          -- caminho no bucket, ex.: bolao-3/cupom-1.jpg
  descricao text,
  criado_em timestamptz not null default now()
);

-- ---------- Regras de participante ------------------------------------
create function checar_participante() returns trigger
language plpgsql as $$
begin
  if new.data_nascimento > (current_date - interval '18 years')::date then
    raise exception using message = 'MENOR_DE_IDADE', hint = 'É preciso ter 18 anos ou mais para participar.';
  end if;
  new.atualizado_em := now();
  return new;
end $$;
create trigger participantes_checar before insert or update on participantes
for each row execute function checar_participante();

-- ---------- Funções de negócio ----------------------------------------
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

-- Vagas ocupadas = confirmados + reservados ainda dentro do prazo da reserva
create function ocupados(p_bolao uuid) returns int
language sql stable set search_path = public as $$
  select count(*)::int from jogos j join pedidos p on p.id = j.pedido_id
  where j.bolao_id = p_bolao
    and (j.status = 'confirmado'
         or (j.status = 'reservado' and p.status = 'aguardando_pagamento' and p.expira_em > now()))
$$;

-- Libera jogos de pedidos cuja reserva (Pix + margem) acabou sem pagamento
create function expirar_reservas() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with p as (
    update pedidos set status = 'expirado'
    where status = 'aguardando_pagamento' and expira_em <= now()
    returning id
  )
  update jogos set status = 'liberado'
  where status = 'reservado' and pedido_id in (select id from p);
  get diagnostics n = row_count;
  return n;
end $$;

create function prazo_encerrado() returns boolean
language sql stable set search_path = public as $$
  select coalesce(now() >= prazo_apostas, false) from configuracoes where id = 1
$$;

create function abrir_bolao() returns boloes
language sql security definer set search_path = public as $$
  insert into boloes (descricao, concurso, capacidade, custo_aposta)
  select descricao, concurso, jogos_por_bolao, custo_aposta from configuracoes where id = 1
  returning *
$$;

-- Garante que sempre existe um bolão aberto para o link (exceto após o prazo)
create function garantir_bolao_aberto() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not prazo_encerrado() and not exists (select 1 from boloes where status = 'aberto') then
    perform abrir_bolao();
  end if;
end $$;

-- Fecha o bolão quando todas as vagas estão pagas e abre o próximo
create function verificar_fechamento(p_bolao uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b boloes;
begin
  select * into b from boloes where id = p_bolao;
  if b.status = 'aberto' and
     (select count(*) from jogos where bolao_id = b.id and status = 'confirmado') >= b.capacidade then
    update boloes set status = 'fechado', fechado_em = now() where id = b.id;
    perform garantir_bolao_aberto();
  end if;
end $$;

-- Chamada pela Netlify Function "reservar" quando a pessoa clica em Finalizar.
-- p_jogos: [{"dezenas":[1,2,3,4,5,6],"surpresinha":false}, ...]
-- Erros (campo message): APOSTAS_ENCERRADAS, TERMOS_NAO_ACEITOS, CPF_INVALIDO,
-- MENOR_DE_IDADE, QUANTIDADE_INVALIDA, JOGO_INVALIDO, JOGO_DUPLICADO_NO_PEDIDO,
-- JOGO_REPETIDO_NO_BOLAO (detail traz as dezenas em conflito).
create function reservar_pedido(
  p_nome text, p_whatsapp text, p_cpf text, p_nascimento date,
  p_aceite_termos boolean, p_jogos jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  cfg configuracoes;
  v_cpf text := so_digitos(p_cpf);
  v_part uuid;
  v_bolao boloes;
  v_pedido pedidos;
  v_n int;
  v_lista smallint[][] := '{}';
  v_surp boolean[] := '{}';
  v_d smallint[];
  v_item jsonb;
  v_conflitos jsonb;
  i int;
begin
  -- Uma reserva por vez: evita vender o 11º jogo e corrida de jogo igual
  perform pg_advisory_xact_lock(hashtext('bolao_reserva'));
  perform expirar_reservas();

  select * into cfg from configuracoes where id = 1;
  if prazo_encerrado() then raise exception using message = 'APOSTAS_ENCERRADAS'; end if;
  if not coalesce(p_aceite_termos, false) then raise exception using message = 'TERMOS_NAO_ACEITOS'; end if;
  if not cpf_valido(v_cpf) then raise exception using message = 'CPF_INVALIDO'; end if;

  v_n := coalesce(jsonb_array_length(p_jogos), 0);
  if v_n < 1 or v_n > cfg.jogos_por_bolao then
    raise exception using message = 'QUANTIDADE_INVALIDA',
      hint = format('Faça de 1 a %s jogos por pedido.', cfg.jogos_por_bolao);
  end if;

  -- Valida e normaliza cada jogo
  for v_item in select * from jsonb_array_elements(p_jogos) loop
    v_d := normalizar_dezenas(array(select jsonb_array_elements_text(v_item -> 'dezenas')::int));
    if not dezenas_validas(v_d) then
      raise exception using message = 'JOGO_INVALIDO', detail = (v_item -> 'dezenas')::text;
    end if;
    if exists (select 1 from generate_subscripts(v_lista, 1) k
               where v_lista[k:k][1:6] = array[v_d]) then
      raise exception using message = 'JOGO_DUPLICADO_NO_PEDIDO', detail = to_jsonb(v_d)::text;
    end if;
    v_lista := v_lista || array[v_d];
    v_surp  := v_surp || coalesce((v_item ->> 'surpresinha')::boolean, false);
  end loop;

  -- Participante (o CPF identifica quem volta; atualiza contato)
  insert into participantes (nome, whatsapp, cpf, data_nascimento, aceite_termos_em, versao_termos)
  values (btrim(p_nome), so_digitos(p_whatsapp), v_cpf, p_nascimento, now(), cfg.versao_termos)
  on conflict (cpf) do update
    set nome = excluded.nome, whatsapp = excluded.whatsapp,
        data_nascimento = excluded.data_nascimento,
        aceite_termos_em = excluded.aceite_termos_em, versao_termos = excluded.versao_termos
  returning id into v_part;

  -- Bolão de destino: o mais antigo aberto onde o pedido cabe INTEIRO.
  -- Se não couber em nenhum, abre o próximo.
  select * into v_bolao from boloes b
  where b.status = 'aberto' and b.capacidade - ocupados(b.id) >= v_n
  order by b.numero limit 1 for update;
  if v_bolao.id is null then
    if v_n > cfg.jogos_por_bolao then raise exception using message = 'QUANTIDADE_INVALIDA'; end if;
    v_bolao := abrir_bolao();
  end if;

  -- Jogo idêntico já reservado/pago neste bolão: barra
  select jsonb_agg(to_jsonb(j.dezenas)) into v_conflitos
  from jogos j
  where j.bolao_id = v_bolao.id and j.status <> 'liberado'
    and exists (select 1 from generate_subscripts(v_lista, 1) k where v_lista[k:k][1:6] = array[j.dezenas]);
  if v_conflitos is not null then
    raise exception using message = 'JOGO_REPETIDO_NO_BOLAO', detail = v_conflitos::text;
  end if;

  insert into pedidos (participante_id, bolao_id, quantidade, preco_unitario, pix_expira_em, expira_em)
  values (v_part, v_bolao.id, v_n, cfg.preco_jogo,
          now() + make_interval(mins => cfg.minutos_pix),
          now() + make_interval(mins => cfg.minutos_pix + cfg.minutos_margem))
  returning * into v_pedido;

  for i in 1..v_n loop
    insert into jogos (pedido_id, bolao_id, dezenas, surpresinha)
    values (v_pedido.id, v_bolao.id, array(select unnest(v_lista[i:i][1:6])), v_surp[i]);
  end loop;

  return jsonb_build_object(
    'pedido_id', v_pedido.id, 'codigo', v_pedido.codigo,
    'bolao_numero', v_bolao.numero, 'valor_total', v_pedido.valor_total,
    'pix_expira_em', v_pedido.pix_expira_em);
end $$;

-- Pix vencidos que ainda precisam ser cancelados no Mercado Pago.
-- Uma Netlify Function agendada (a cada minuto) lê esta lista, cancela cada
-- pagamento na API do MP (status "cancelled") e chama marcar_pix_cancelado.
-- Assim quem tentar pagar depois recebe "Pix inválido" no app do banco.
create function pix_para_cancelar() returns table (pedido_id uuid, mp_payment_id text)
language sql stable security definer set search_path = public as $$
  select id, mp_payment_id from pedidos
  where status = 'aguardando_pagamento' and pix_expira_em <= now() and mp_payment_id is not null
$$;

-- Depois que o MP confirmou o cancelamento: libera os jogos na hora
create function marcar_pix_cancelado(p_pedido uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('bolao_reserva'));
  update pedidos set status = 'expirado' where id = p_pedido and status = 'aguardando_pagamento';
  if found then
    update jogos set status = 'liberado' where pedido_id = p_pedido and status = 'reservado';
  end if;
end $$;

-- A Netlify Function grava o Pix gerado no Mercado Pago
create function registrar_pix(p_pedido uuid, p_mp_payment_id text, p_copia_cola text, p_qr_base64 text)
returns void language sql security definer set search_path = public as $$
  update pedidos set mp_payment_id = p_mp_payment_id, pix_copia_cola = p_copia_cola, pix_qr_base64 = p_qr_base64
  where id = p_pedido and status = 'aguardando_pagamento'
$$;

-- Chamada pelo webhook do Mercado Pago, DEPOIS que a function consultou o
-- pagamento na API do MP e conferiu status "approved", valor e external_reference.
-- Pode ser chamada várias vezes (o MP repete avisos): é idempotente.
-- Pagamento que caiu nos 5 min de margem (antes do cancelamento chegar ao MP) é aceito.
create function confirmar_pagamento(p_pedido uuid, p_mp_payment_id text) returns text
language plpgsql security definer set search_path = public as $$
declare p pedidos; b boloes; v_ok boolean;
begin
  perform pg_advisory_xact_lock(hashtext('bolao_reserva'));
  select * into p from pedidos where id = p_pedido for update;
  if p.id is null then raise exception using message = 'PEDIDO_NAO_ENCONTRADO'; end if;
  if p.status in ('pago', 'pago_sem_vaga') then return p.status::text; end if;
  select * into b from boloes where id = p.bolao_id;

  if p.status = 'aguardando_pagamento' and b.status = 'aberto' then
    v_ok := true;                       -- os jogos continuam reservados para ele
  elsif p.status in ('expirado', 'cancelado') and b.status = 'aberto' then
    -- Caso raro (cancelamento falhou e pagou depois da margem): tenta devolver os jogos se ainda houver vaga e ninguém pegou igual
    perform expirar_reservas();
    v_ok := b.capacidade - ocupados(b.id) >= p.quantidade
            and not exists (select 1 from jogos j2 join jogos j on j.dezenas = j2.dezenas
                            where j.pedido_id = p.id and j2.bolao_id = b.id
                              and j2.status <> 'liberado' and j2.pedido_id <> p.id);
  else
    v_ok := false;
  end if;

  if v_ok then
    update jogos set status = 'confirmado' where pedido_id = p.id;
    update pedidos set status = 'pago', pago_em = now(), mp_payment_id = coalesce(mp_payment_id, p_mp_payment_id)
    where id = p.id;
    perform verificar_fechamento(b.id);
    return 'pago';
  else
    -- Dinheiro entrou mas a vaga foi perdida: aparece no painel para o Lucas resolver (estornar ou realocar)
    update pedidos set status = 'pago_sem_vaga', pago_em = now(), mp_payment_id = coalesce(mp_payment_id, p_mp_payment_id)
    where id = p.id;
    return 'pago_sem_vaga';
  end if;
end $$;

-- ---------- Funções públicas (o site do participante chama estas) ------
create function status_publico() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'encerrado', prazo_encerrado(),
    'prazo_apostas', c.prazo_apostas,
    'descricao', c.descricao,
    'concurso', c.concurso,
    'preco_jogo', c.preco_jogo,
    'jogos_por_bolao', c.jogos_por_bolao,
    'minutos_pix', c.minutos_pix,
    'boloes_abertos', coalesce((
      select jsonb_agg(jsonb_build_object('numero', b.numero, 'vagas', b.capacidade - ocupados(b.id)) order by b.numero)
      from boloes b where b.status = 'aberto'), '[]'::jsonb))
  from configuracoes c where c.id = 1
$$;

-- Antes de adicionar o jogo ao carrinho: está em algum bolão aberto? Já saiu em bolão fechado?
create function verificar_jogo(p_dezenas int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d smallint[] := normalizar_dezenas(p_dezenas);
begin
  if not dezenas_validas(d) then return jsonb_build_object('valido', false); end if;
  return jsonb_build_object(
    'valido', true,
    'dezenas', to_jsonb(d),
    'em_bolao_aberto', coalesce((select jsonb_agg(distinct b.numero) from jogos j join boloes b on b.id = j.bolao_id
                                 join pedidos p on p.id = j.pedido_id
                                 where j.dezenas = d and b.status = 'aberto'
                                   and (j.status = 'confirmado' or (j.status = 'reservado' and p.expira_em > now()))), '[]'),
    'em_boloes_anteriores', coalesce((select jsonb_agg(distinct b.numero) from jogos j join boloes b on b.id = j.bolao_id
                                      where j.dezenas = d and j.status = 'confirmado'
                                        and b.status in ('fechado', 'registrado')), '[]'));
end $$;

-- Surpresinha: nunca devolve um jogo que já exista em qualquer bolão
-- (atual ou anterior) nem um que já esteja no carrinho (p_excluir).
create function gerar_surpresinha(p_excluir jsonb default '[]') returns smallint[]
language plpgsql volatile security definer set search_path = public as $$
declare d smallint[]; tentativa int;
begin
  for tentativa in 1..100 loop
    select array_agg(n::smallint order by n) into d
    from (select n from generate_series(1, 60) n order by random() limit 6) s;
    if not exists (select 1 from jogos where dezenas = d and status <> 'liberado')
       and not exists (select 1 from jsonb_array_elements(coalesce(p_excluir, '[]')) e
                       where normalizar_dezenas(array(select jsonb_array_elements_text(e)::int)) = d) then
      return d;
    end if;
  end loop;
  raise exception using message = 'SURPRESINHA_FALHOU';
end $$;

-- Recibo / cupom do participante (o link usa o id do pedido, que não dá para adivinhar).
-- Também serve para a tela do Pix perguntar "já pagou?" a cada poucos segundos.
create function obter_recibo(p_pedido uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'pedido_id', p.id, 'codigo', p.codigo, 'status', p.status,
    'quantidade', p.quantidade, 'preco_unitario', p.preco_unitario, 'valor_total', p.valor_total,
    'criado_em', p.criado_em, 'pago_em', p.pago_em, 'pix_expira_em', p.pix_expira_em,
    -- a tela mostra "Pix expirado" quando isto for true e o status não for pago
    'pix_expirado', p.status <> 'pago' and (p.status <> 'aguardando_pagamento' or now() >= p.pix_expira_em),
    'pix_copia_cola', case when p.status = 'aguardando_pagamento' and now() < p.pix_expira_em then p.pix_copia_cola end,
    'pix_qr_base64',  case when p.status = 'aguardando_pagamento' and now() < p.pix_expira_em then p.pix_qr_base64 end,
    'participante', jsonb_build_object(
       'nome', pa.nome,
       'cpf', '***.' || substr(pa.cpf, 4, 3) || '.' || substr(pa.cpf, 7, 3) || '-**'),
    'bolao', jsonb_build_object(
       'numero', b.numero, 'status', b.status, 'descricao', b.descricao, 'concurso', b.concurso,
       'jogos_confirmados', (select count(*) from jogos where bolao_id = b.id and status = 'confirmado'),
       'capacidade', b.capacidade),
    'jogos', (select jsonb_agg(jsonb_build_object('dezenas', j.dezenas, 'surpresinha', j.surpresinha) order by j.criado_em)
              from jogos j where j.pedido_id = p.id),
    -- cota da pessoa no bolão = jogos pagos dela / jogos pagos do bolão
    'cota_percentual', (select round(100.0 * count(*) filter (where pp.participante_id = p.participante_id)
                                     / nullif(count(*), 0), 2)
                        from jogos j join pedidos pp on pp.id = j.pedido_id
                        where j.bolao_id = b.id and j.status = 'confirmado'),
    'cupons', coalesce((select jsonb_agg(jsonb_build_object('caminho', a.caminho, 'descricao', a.descricao))
                        from anexos_bolao a where a.bolao_id = b.id), '[]'))
  from pedidos p join participantes pa on pa.id = p.participante_id join boloes b on b.id = p.bolao_id
  where p.id = p_pedido
$$;

-- ---------- Funções do painel (só o Lucas) ----------------------------
create function admin_marcar_registrado(p_bolao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception using message = 'SEM_PERMISSAO'; end if;
  update boloes set status = 'registrado', registrado_em = now()
  where id = p_bolao and status = 'fechado';
end $$;

-- No prazo: fecha os bolões abertos que têm jogos pagos (mesmo incompletos)
-- e cancela os vazios. Recusa enquanto houver Pix pendente dentro da reserva.
create function admin_encerrar_por_prazo() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not is_admin() then raise exception using message = 'SEM_PERMISSAO'; end if;
  perform pg_advisory_xact_lock(hashtext('bolao_reserva'));
  perform expirar_reservas();
  if exists (select 1 from pedidos where status = 'aguardando_pagamento') then
    raise exception using message = 'HA_PAGAMENTOS_PENDENTES', hint = 'Aguarde os Pix pendentes vencerem ou serem pagos.';
  end if;
  update configuracoes set prazo_apostas = least(coalesce(prazo_apostas, now()), now()) where id = 1;
  update boloes b set
    status = case when exists (select 1 from jogos j where j.bolao_id = b.id and j.status = 'confirmado')
                  then 'fechado'::status_bolao else 'cancelado'::status_bolao end,
    fechado_em = now()
  where b.status = 'aberto';
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Visões do painel (respeitam o RLS de quem consulta) --------
create view vw_painel_boloes with (security_invoker = true) as
select b.id, b.numero, b.status, b.concurso, b.capacidade, b.aberto_em, b.fechado_em, b.registrado_em,
       count(j.*) filter (where j.status = 'confirmado') as jogos_pagos,
       count(j.*) filter (where j.status = 'reservado' and p.status = 'aguardando_pagamento' and p.expira_em > now()) as jogos_pendentes,
       b.capacidade - count(j.*) filter (where j.status = 'confirmado'
                                          or (j.status = 'reservado' and p.status = 'aguardando_pagamento' and p.expira_em > now())) as vagas,
       coalesce((select sum(valor_total) from pedidos where bolao_id = b.id and status = 'pago'), 0) as arrecadado,
       count(j.*) filter (where j.status = 'confirmado') * b.custo_aposta as custo_apostas,
       coalesce((select sum(valor_total) from pedidos where bolao_id = b.id and status = 'pago'), 0)
         - count(j.*) filter (where j.status = 'confirmado') * b.custo_aposta as ganho
from boloes b
left join jogos j on j.bolao_id = b.id
left join pedidos p on p.id = j.pedido_id
group by b.id;

-- Para o PDF que vai para a lotérica
create view vw_jogos_relatorio with (security_invoker = true) as
select b.numero as bolao, b.status as status_bolao, row_number() over (partition by b.id order by j.criado_em) as ordem,
       j.dezenas, j.surpresinha, pa.nome as participante, p.codigo as pedido, p.pago_em
from jogos j join boloes b on b.id = j.bolao_id join pedidos p on p.id = j.pedido_id
join participantes pa on pa.id = p.participante_id
where j.status = 'confirmado';

-- Quem tem quanto de cada bolão
create view vw_cotas with (security_invoker = true) as
select b.numero as bolao, pa.nome, pa.whatsapp, count(*) as jogos,
       sum(count(*)) over (partition by b.id) as total_bolao,
       round(100.0 * count(*) / sum(count(*)) over (partition by b.id), 2) as percentual
from jogos j join boloes b on b.id = j.bolao_id join pedidos p on p.id = j.pedido_id
join participantes pa on pa.id = p.participante_id
where j.status = 'confirmado'
group by b.id, b.numero, pa.id, pa.nome, pa.whatsapp;

-- Pagamentos (inclui pendentes e os "pago sem vaga" que precisam de atenção)
create view vw_pagamentos with (security_invoker = true) as
select p.codigo, p.status, b.numero as bolao, pa.nome, pa.whatsapp, p.quantidade, p.valor_total,
       p.criado_em, p.pix_expira_em, p.expira_em, p.pago_em, p.mp_payment_id,
       greatest(0, extract(epoch from p.expira_em - now()))::int as segundos_restantes
from pedidos p join boloes b on b.id = p.bolao_id join participantes pa on pa.id = p.participante_id;

-- ---------- Segurança (RLS e permissões) ------------------------------
alter table configuracoes enable row level security;
alter table admins        enable row level security;
alter table participantes enable row level security;
alter table boloes        enable row level security;
alter table pedidos       enable row level security;
alter table jogos         enable row level security;
alter table anexos_bolao  enable row level security;

create policy admin_le_config   on configuracoes for select to authenticated using (is_admin());
create policy admin_muda_config on configuracoes for update to authenticated using (is_admin()) with check (is_admin());
create policy admin_le_admins   on admins        for select to authenticated using (user_id = auth.uid());
create policy admin_le_part     on participantes for select to authenticated using (is_admin());
create policy admin_le_boloes   on boloes        for select to authenticated using (is_admin());
create policy admin_muda_boloes on boloes        for update to authenticated using (is_admin()) with check (is_admin());
create policy admin_le_pedidos  on pedidos       for select to authenticated using (is_admin());
create policy admin_muda_pedidos on pedidos      for update to authenticated using (is_admin()) with check (is_admin());
create policy admin_le_jogos    on jogos         for select to authenticated using (is_admin());
create policy admin_anexos      on anexos_bolao  for all    to authenticated using (is_admin()) with check (is_admin());

revoke all on all tables in schema public from anon;
revoke all on vw_painel_boloes, vw_jogos_relatorio, vw_cotas, vw_pagamentos from anon;

-- O Supabase dá EXECUTE para anon em toda função nova: tira de todas e devolve só as públicas
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function status_publico(), verificar_jogo(int[]), gerar_surpresinha(jsonb), obter_recibo(uuid)
  to anon, authenticated;
grant execute on function is_admin(), admin_marcar_registrado(uuid), admin_encerrar_por_prazo(),
  ocupados(uuid), prazo_encerrado(), dezenas_validas(smallint[]), normalizar_dezenas(int[])
  to authenticated;
grant execute on all functions in schema public to service_role;

-- ---------- Storage: fotos dos cupons ---------------------------------
-- Bucket público para leitura (os caminhos ficam só nos recibos); só o admin envia/apaga.
insert into storage.buckets (id, name, public) values ('cupons', 'cupons', true)
on conflict (id) do nothing;
create policy cupons_admin_envia on storage.objects for insert to authenticated
  with check (bucket_id = 'cupons' and public.is_admin());
create policy cupons_admin_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'cupons' and public.is_admin());

-- Primeiro bolão
select garantir_bolao_aberto();

-- ---------- Depois de rodar --------------------------------------------
-- 1) Crie seu usuário em Authentication > Users e rode:
--    insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL';
-- 2) (Opcional) Limpeza automática a cada minuto, em Database > Extensions ative pg_cron e rode:
--    select cron.schedule('expirar-reservas', '* * * * *', 'select public.expirar_reservas()');
--    Sem isso funciona igual: as reservas vencidas são liberadas na próxima reserva.
-- 3) No Mercado Pago, crie o Pix com expiration_time de 30 min (o mínimo que o MP aceita)
--    como rede de segurança; quem vence o Pix antes disso é o nosso cancelamento (pix_para_cancelar).
