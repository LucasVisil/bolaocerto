# Regras do Bolão Certo

## Jogo
- Mega da Virada, sempre 6 números entre 1 e 60 (sem apostas de 7 ou mais números, por enquanto).
- Botões: **Fazer mais jogo** (guarda o jogo e limpa a cartela) e **Finalizar** (vai para os dados).
- **Surpresinha**: gera 6 números que nunca existiram em nenhum bolão (aberto ou já fechado) nem no carrinho.
- Até 10 jogos por pedido (= tamanho do bolão).

## Jogos repetidos
- Combinação **idêntica** no mesmo bolão: bloqueada. Trocar 1 número já torna o jogo diferente.
- Combinação igual a um jogo de **bolão anterior**: só aparece o aviso "esse jogo já foi feito no bolão #X, quer mudar?". A pessoa escolhe.

## Bolões
- Cada bolão tem 10 jogos (configurável no painel para os próximos).
- Fecha quando os 10 estão pagos e o sistema abre o próximo automaticamente.
- Pedido que não cabe nas vagas restantes vai **inteiro** para o próximo bolão.
- Jogos reservados (Pix pendente) ocupam vaga. O painel mostra os pendentes.
- No prazo (29/12/2026, 22h de Brasília) ninguém reserva mais. O botão "Encerrar apostas" fecha os bolões com jogos pagos (mesmo incompletos) e cancela os vazios.

## Prêmio
- Proporcional: jogos pagos da pessoa ÷ jogos pagos do bolão. 4 de 10 = 40%. Bolão que fechou com 7 jogos: cada jogo vale 1/7.

## Pagamento (Pix Mercado Pago)
- Valor: R$ 7,80 por jogo (configurável).
- Ao clicar em **Gerar Pix**, os jogos ficam reservados.
- O Pix copia e cola vale **5 min** (configurável). Quando vence, o sistema cancela a cobrança no Mercado Pago (o banco do participante recusa como Pix inválido) e a tela mostra **Pix expirado**.
- A reserva dura mais **5 min** de margem depois do vencimento, para cobrir um pagamento feito no último segundo.
- Confirmação automática via webhook. Se mesmo assim alguém pagar sem vaga, o pedido aparece como **pago sem vaga** no painel para devolução ou realocação.
- O Mercado Pago exige validade mínima de 30 min no Pix; por isso o cancelamento em 5 min é feito pela função `cancelar-pix-vencidos`.

## Participante
- Nome, WhatsApp, CPF (validado), data de nascimento. CPF identifica quem volta.
- Menores de 18 anos bloqueados.
- Aceite obrigatório dos termos (LGPD), com data e versão registradas.
- Recibo com jogos, valor, cota e CPF mascarado. Baixar PNG e compartilhar.

## Administrador (só o Lucas)
- Painel: total de bolões, arrecadado, custo das apostas, ganho, pendentes.
- PDF dos jogos de cada bolão, com caixinha para marcar na lotérica.
- PDF de pagamentos.
- Anexar a foto do cupom da lotérica (aparece no recibo de cada participante).
- Marcar bolão como registrado na lotérica.
- Configurar preço, custo da aposta, jogos por bolão, validade do Pix, margem, concurso e prazo.
