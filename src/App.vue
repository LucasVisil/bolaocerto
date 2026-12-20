<template>
  <!-- Na tela inicial a logo grande já aparece no corpo da página -->
  <header v-if="route.path !== '/'" class="topo">
    <router-link to="/" class="marca" aria-label="Bolão Certo, ir para a cartela">
      <img src="/logo-clara.svg" alt="Bolão Certo · Mega da Virada" />
    </router-link>
  </header>

  <main class="conteudo"><router-view /></main>

  <footer v-if="route.path !== '/admin'" class="rodape">
    <img src="/simbolo.svg" alt="" />
    <p>Bolão Certo · Mega da Virada · bolão particular, organizado entre amigos</p>
    <p><router-link to="/termos">Termos e uso dos dados</router-link></p>
  </footer>
</template>

<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>
