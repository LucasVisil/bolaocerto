# Pendências

- [ ] Criar o projeto no Supabase, rodar o esquema e cadastrar o admin (ver README).
- [ ] Criar a aplicação no Mercado Pago, cadastrar o webhook e testar com credenciais de **teste**.
- [ ] Publicar no Netlify com as variáveis de ambiente e testar um pedido de ponta a ponta.
- [ ] Preencher a `VITE_SITE_URL` no Netlify e conferir a prévia do link no WhatsApp.
- [ ] Informar o número do concurso da Mega da Virada 2026 no painel.
- [ ] Revisar o texto dos termos (`src/views/Termos.vue`) e colocar o WhatsApp de contato.
- [x] Subir o código para o GitHub: <https://github.com/LucasVisil/bolaocerto> (repositório **público**, por decisão do Lucas em 20/12/2026). O `.env` fica de fora pelo `.gitignore` — nunca commite chave nenhuma.
- [ ] (Opcional) Ativar `pg_cron` no Supabase para liberar reservas a cada minuto.
- [ ] (Opcional) Limite de pedidos por IP na function `reservar`, contra abuso.
- [ ] Depois que o Supabase estiver no ar: trocar `VITE_DEMO=1` por `0` no `.env` e apagar `src/lib/demo.js`.
