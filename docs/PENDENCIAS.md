# Pendências

- [x] Projeto criado no Supabase em 20/12/2026 (região São Paulo), esquema `001` e `002` aplicados, admin cadastrado e cadastro de novos usuários desligado. O identificador do projeto e as chaves ficam só no `.env` — nunca neste repositório, que é público.
- [ ] Criar a aplicação no Mercado Pago, cadastrar o webhook e testar com credenciais de **teste**.
- [ ] Publicar no Netlify com as variáveis de ambiente e testar um pedido de ponta a ponta.
- [ ] Preencher a `VITE_SITE_URL` no Netlify e conferir a prévia do link no WhatsApp.
- [ ] Informar o número do concurso da Mega da Virada 2026 no painel.
- [ ] Revisar o texto dos termos (`src/views/Termos.vue`) e colocar o WhatsApp de contato.
- [x] Subir o código para o GitHub: <https://github.com/LucasVisil/bolaocerto> (repositório **público**, por decisão do Lucas em 20/12/2026). O `.env` fica de fora pelo `.gitignore` — nunca commite chave nenhuma.
- [ ] (Opcional) Ativar `pg_cron` no Supabase para liberar reservas a cada minuto.
- [ ] (Opcional) Limite de pedidos por IP na function `reservar`, contra abuso.
- [x] `VITE_DEMO` já está em `0`: o site local fala com o Supabase de verdade.
- [ ] Apagar `src/lib/demo.js` quando não precisar mais do modo demonstração (para voltar a ele, basta pôr `VITE_DEMO=1`).
- [ ] Entrar uma vez em `/admin` com o e-mail e a senha para confirmar que o painel lê os dados (é a única parte que ainda não foi testada, porque depende da senha).
