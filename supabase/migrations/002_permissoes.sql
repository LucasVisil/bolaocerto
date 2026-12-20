-- 002_permissoes.sql
-- Concede as permissões de tabela que faltavam.
--
-- Por quê: o projeto foi criado com "Grant API access to new tables" DESLIGADO,
-- de propósito, para nenhuma tabela futura ficar exposta sozinha. A migração 001
-- concede as permissões de FUNÇÃO (grant execute) mas contava com o padrão do
-- Supabase para as TABELAS. Sem esse padrão, o back-end e o painel não liam nada.
--
-- Camadas de proteção (as duas continuam valendo):
--   1. grant  -> o papel pode tocar na tabela?
--   2. RLS    -> quais linhas ele enxerga? (políticas da 001, todas com is_admin())
--
-- anon continua SEM NENHUMA permissão de tabela. Regra nº 9 intacta:
-- o navegador só chama status_publico, verificar_jogo, gerar_surpresinha e obter_recibo.

-- ---------- Back-end (Netlify Functions, chave secreta) ----------------
-- Ignora RLS por natureza. Precisa ao menos de select em "pedidos"
-- (netlify/lib/comum.mjs confere o valor antes de confirmar o pagamento).
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- ---------- Painel do Lucas (papel authenticated) ----------------------
-- Só o que o src/views/Admin.vue usa. O RLS da 001 garante que, mesmo com
-- estas permissões, quem não está em "admins" não enxerga uma linha sequer.
grant select on configuracoes, admins, participantes, boloes, pedidos, jogos, anexos_bolao
  to authenticated;
grant update on configuracoes, boloes, pedidos to authenticated;
grant insert, delete on anexos_bolao to authenticated;
grant select on vw_painel_boloes, vw_pagamentos, vw_jogos_relatorio, vw_cotas
  to authenticated;

-- ---------- Reforço: anon não toca em tabela nenhuma -------------------
revoke all on all tables in schema public from anon;
