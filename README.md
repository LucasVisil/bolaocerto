# Bolão Certo

Site onde o participante escolhe os jogos na cartela, paga por Pix (Mercado Pago) e recebe o recibo.
O organizador tem um painel com bolões, PDF dos jogos para a lotérica, pagamentos e cupons.

**Stack:** Vue 3 + Vite (Netlify) · Supabase (Postgres, Auth, Storage) · Netlify Functions + Mercado Pago.

## Documentos
- `CLAUDE.md`: contexto para o Claude Code
- `docs/REGRAS-DO-BOLAO.md`: as regras do bolão
- `docs/BANCO-DE-DADOS.md`: tabelas, funções e views
- `docs/IDENTIDADE-VISUAL.md`: paleta, logo e ícones
- `docs/PENDENCIAS.md`: o que falta fazer

## Telas
| Endereço | O que faz |
|---|---|
| `/` | Cartela de 60 números, surpresinha, "Fazer mais jogo", "Finalizar", dados e aceite dos termos |
| `/pagamento/:id` | QR Code e Pix copia e cola com cronômetro. Muda sozinha quando o pagamento cai ou quando o Pix vence |
| `/recibo/:id` | Cupom com jogos, valor e cota. Baixar PNG, compartilhar e ver o cupom da lotérica |
| `/termos` | Termos e LGPD |
| `/admin` | Painel (login do organizador) |

## Passo a passo para colocar no ar

### 1. Supabase
1. Crie um projeto em supabase.com (plano grátis).
2. Em **SQL Editor**, cole e rode `supabase/migrations/001_esquema.sql` inteiro.
3. Em **Authentication > Users**, crie o seu usuário (e-mail e senha). Depois rode no SQL Editor:
   `insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL';`
4. Em **Authentication > Providers > Email**, desligue "Allow new users to sign up" (só você entra no painel).
5. Anote em **Project Settings > API**: a URL, a chave `anon` e a chave `service_role`.

### 2. Mercado Pago
1. Em mercadopago.com.br/developers, crie uma aplicação (Checkout Transparente / Pagamentos online).
2. Copie o **Access Token de produção** (`APP_USR-...`). Para testar, use o de teste.
3. Em **Webhooks**, cadastre `https://SEU-SITE.netlify.app/.netlify/functions/webhook-mp`, evento **Pagamentos**, e copie a **assinatura secreta**.
4. A conta precisa ter uma chave Pix cadastrada.

### 3. Netlify
1. Importe este repositório no Netlify (o `netlify.toml` já configura o build).
2. Em **Site configuration > Environment variables**, crie as variáveis do `.env.example`.
   Não esqueça da `VITE_SITE_URL` com o endereço final do site: é ela que faz
   aparecer a imagem do Bolão Certo quando você manda o link no WhatsApp.
3. Faça o deploy. A função `cancelar-pix-vencidos` roda sozinha a cada minuto.

## Como as regras funcionam
- Cada bolão tem 10 jogos (configurável). Jogo idêntico no mesmo bolão é recusado pelo próprio banco, mesmo com cliques simultâneos.
- Pedido que não cabe nas vagas do bolão atual vai inteiro para o próximo.
- Ao clicar em Gerar Pix, os jogos ficam reservados. O Pix vale 5 min; depois disso é cancelado no Mercado Pago (o banco do participante recusa) e a reserva dura mais 5 min de margem.
- Quando os 10 jogos estão pagos, o bolão fecha e o próximo abre.
- Surpresinha nunca gera um jogo que já exista em qualquer bolão. Jogo manual igual a bolão anterior só mostra um aviso.
- A cota de cada pessoa é jogos pagos dela ÷ jogos pagos do bolão.

## Ver as telas sem banco nenhum (modo demonstração)

Enquanto o Supabase e o Mercado Pago não estiverem configurados, dá para
navegar pelo site inteiro com dados falsos:

```bash
npm install
npm run dev -- --port 5180
```

- Site: <http://localhost:5180/>
- Painel: <http://localhost:5180/admin> (qualquer e-mail e senha entram)

Uma faixa amarela no alto avisa que é demonstração. O Pix é um desenho, não
é um código de verdade, e o pagamento "cai" sozinho depois de 20 segundos
para você ver a tela de confirmação e o recibo.

Isso é ligado pela linha `VITE_DEMO=1` do seu `.env`. Coloque `0` quando o
Supabase estiver no ar. Em produção a variável não existe e o Vite tira o
arquivo `src/lib/demo.js` do build — nada disso vai para o site publicado.

## Rodar no computador
```bash
npm install
cp .env.example .env   # preencha as chaves
npx netlify dev        # site + functions em http://localhost:8888
```
