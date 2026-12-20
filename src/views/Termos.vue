<template>
  <section class="cartao texto-longo">
    <h1>Bolão Certo: termos de participação e uso dos dados</h1>

    <h2>Como funciona</h2>
    <p>Este é um bolão organizado de forma particular. Cada jogo custa o valor mostrado na tela, que inclui a aposta da Caixa e o serviço de registrar os jogos na lotérica. Cada bolão reúne até 10 jogos de 6 números. Quando completa, fecha e outro é aberto.</p>
    <p>Se o prazo de apostas chegar antes de completar, o bolão é jogado com os jogos pagos até ali.</p>

    <h2>Prêmio</h2>
    <p>Se algum jogo do bolão for premiado, o prêmio líquido é dividido de forma proporcional aos jogos pagos de cada participante no bolão. Exemplo: em um bolão com 10 jogos, quem tem 4 jogos recebe 40%. Em um bolão que fechou com 7 jogos, cada jogo vale 1/7.</p>

    <h2>Pagamento</h2>
    <p>O jogo só é garantido depois que o Pix é confirmado. O código Pix tem prazo de validade. Depois dele, o código é cancelado e os jogos voltam a ficar livres.</p>

    <h2>Idade</h2>
    <p>É proibida a participação de menores de 18 anos.</p>

    <h2>Seus dados (LGPD)</h2>
    <p>Pedimos nome, WhatsApp, CPF e data de nascimento para identificar você no bolão, emitir o recibo, conferir a idade mínima e entrar em contato em caso de prêmio. Os dados não são vendidos nem compartilhados, exceto com o Mercado Pago para processar o Pix.</p>
    <p>Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados pelo WhatsApp do organizador. Os dados de bolões com prêmio são guardados pelo tempo necessário para o pagamento e a prestação de contas.</p>

    <router-link to="/" class="botao principal"><Icone nome="voltar" /> Voltar ao bolão</router-link>
  </section>
</template>

<script setup>
import Icone from '../componentes/Icone.vue'
</script>
