# Bolão Certo

Sistema web de bolão da **Mega da Virada** do Lucas. O participante abre o link, escolhe os jogos numa cartela de 60 números, paga por Pix (Mercado Pago) e recebe um recibo. O Lucas (único administrador) imprime o PDF dos jogos, registra na lotérica e anexa a foto do cupom.

Fale sempre em **português (pt-BR)**. Horários no fuso **America/Sao_Paulo**. Textos de tela, mensagens de erro e comentários de código em português.

## Stack
- **Front-end:** Vue 3 + Vite + vue-router, hospedado no Netlify (`src/`).
- **Banco:** Supabase (Postgres 15+, Auth para o admin, Storage bucket `cupons`). Esquema em `supabase/migrations/001_esquema.sql`.
- **Back-end:** Netlify Functions (`netlify/functions/`), que usam a chave `service_role` e falam com o Mercado Pago.
- **PDF/PNG:** gerados no navegador (jspdf + jspdf-autotable, html-to-image).

## Comandos
- `npm install` · `npm run dev` (só o front) · `npx netlify dev` (front + functions em :8888) · `npm run build`
- Variáveis: copie `.env.example` para `.env`. Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` ou `MP_ACCESS_TOKEN` em variáveis `VITE_*`.

## Estrutura
```
src/views/Cartela.vue     cartela, surpresinha, carrinho, dados + termos
src/views/Pagamento.vue   QR/copia e cola, cronômetro, consulta o status a cada 4 s
src/views/Recibo.vue      cupom do participante (PNG, compartilhar, foto da lotérica)
src/views/Admin.vue       painel: bolões, pagamentos, configurações, PDFs, anexos
src/lib/                  supabase.js, formato.js (máscaras, CPF, erros), pdf.js
src/componentes/Icone.vue ícones da marca (um arquivo só, use <Icone nome="..." />)
netlify/functions/        reservar, webhook-mp, cancelar-pix-vencidos (agendada, 1/min)
netlify/lib/comum.mjs     cliente Supabase service_role, chamada ao MP, confirmação
supabase/migrations/      esquema SQL completo
docs/                     regras do negócio, banco de dados, identidade visual, pendências
public/                   logo, favicon, ícone do app e imagem de prévia do link
Logo/, Icones/            arquivos originais do Lucas (fonte da marca, não apagar)
```

## Regras que não podem quebrar (leia docs/REGRAS-DO-BOLAO.md)
1. Sempre 6 números de 1 a 60, guardados **ordenados** em `jogos.dezenas` (smallint[]).
2. Jogo idêntico no mesmo bolão é proibido: índice único `jogo_unico_no_bolao` (status ≠ liberado). Não remova nem contorne.
3. Toda reserva/confirmação passa pelas funções do banco (`reservar_pedido`, `confirmar_pagamento`, `marcar_pix_cancelado`), que usam `pg_advisory_xact_lock` para não vender o 11º jogo. Não grave em `pedidos`/`jogos` direto do front.
4. Pedido que não cabe nas vagas vai **inteiro** para o próximo bolão. Reservados ocupam vaga.
5. Pix vale `minutos_pix` (5); a reserva dura mais `minutos_margem` (5). Ao vencer, o Pix é cancelado no MP.
6. Bolão fecha quando todos os jogos estão **pagos** e o próximo abre sozinho.
7. Cota = jogos pagos da pessoa ÷ jogos pagos do bolão (bolão incompleto divide pelos efetivos).
8. Menores de 18 bloqueados (front e trigger no banco). Aceite dos termos obrigatório (LGPD).
9. O navegador (anon) **só** chama as RPCs `status_publico`, `verificar_jogo`, `gerar_surpresinha`, `obter_recibo`. Tabelas têm RLS e só o admin lê.
10. Webhook: nunca confiar no corpo do aviso; buscar o pagamento na API do MP e conferir valor e `external_reference`.

## Ao mexer no visual (leia docs/IDENTIDADE-VISUAL.md)
- A paleta do `:root` em `src/style.css` sai dos pixels do logo. Não invente cor nova.
- Verde = ação, dourado/amarelo = destaque (cota, avisos). Nunca o contrário.
- Ícone novo entra em `src/componentes/Icone.vue`, viewBox 24×24, traço 1,8.
- Os PNGs originais em `Logo/` e `Icones/` são a fonte da verdade das cores.

## Ao mudar o banco
- Crie uma nova migração (`supabase/migrations/003_...sql`); não edite as anteriores depois que estiverem em produção.
- O projeto foi criado com **"Grant API access to new tables" DESLIGADO**. Tabela nova não recebe permissão nenhuma sozinha: conceda na mão (veja `002_permissoes.sql`), senão o painel e as functions não leem nada. `anon` nunca ganha permissão de tabela.
- Funções novas: o Supabase dá EXECUTE para `anon` por padrão. Revogue e conceda só o necessário.
- Views do painel usam `security_invoker = true`, então o papel `authenticated` também precisa de SELECT nas tabelas de baixo; quem filtra as linhas é o RLS.

## Decisões já tomadas com o Lucas (não reabrir)
- Taxa: R$ 7,80 por jogo é o preço cobrado (serviço de ir à lotérica). `custo_aposta` (R$ 6,00) é só para calcular o ganho.
- Prazo das apostas: 29/12/2026 às 22h (Brasília). Só 1 administrador.
- Pode haver 2 bolões abertos por um tempo (o atual completando vagas e o próximo recebendo pedidos maiores).
- Não voltar a discutir a questão legal da taxa.
