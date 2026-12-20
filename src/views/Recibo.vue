<template>
  <section v-if="!r" class="cartao">{{ erro || 'Carregando o recibo…' }}</section>

  <template v-else>
    <div ref="cupom" class="cupom">
      <div class="cupom-topo">
        <img src="/logo.svg" alt="Bolão Certo" class="cupom-logo" />
        <strong>Bolão #{{ r.bolao.numero }}</strong>
        <span>{{ r.bolao.descricao }}<template v-if="r.bolao.concurso"> · concurso {{ r.bolao.concurso }}</template></span>
      </div>
      <div class="cupom-selo" :class="r.status">{{ textoStatus }}</div>

      <dl class="cupom-dados">
        <dt>Participante</dt><dd>{{ r.participante.nome }}</dd>
        <dt>CPF</dt><dd>{{ r.participante.cpf }}</dd>
        <dt>Pedido</dt><dd>nº {{ r.codigo }}</dd>
        <dt>Pago em</dt><dd>{{ dataHora(r.pago_em) }}</dd>
      </dl>

      <ol class="cupom-jogos">
        <li v-for="(j, i) in r.jogos" :key="i">
          <span class="sutil">Jogo {{ i + 1 }}</span>
          <span class="bolinhas"><span v-for="n in j.dezenas" :key="n" class="bolinha">{{ dezena(n) }}</span></span>
        </li>
      </ol>

      <div class="cupom-total">
        <span>{{ r.quantidade }} × {{ reais(r.preco_unitario) }}</span>
        <strong>{{ reais(r.valor_total) }}</strong>
      </div>
      <p v-if="r.status === 'pago'" class="cupom-cota">
        Sua parte do prêmio neste bolão: <strong>{{ formatoPct(r.cota_percentual) }}</strong>
        <small>({{ r.bolao.jogos_confirmados }} de {{ r.bolao.capacidade }} jogos pagos até agora)</small>
      </p>
      <p class="cupom-rodape">Guarde este recibo. O cupom da lotérica aparece neste mesmo link depois que o bolão for registrado.</p>
    </div>

    <div class="barra-acoes">
      <button type="button" class="botao secundario" :disabled="gerando" @click="baixar">
        <Icone nome="baixar" /> Baixar imagem
      </button>
      <button type="button" class="botao principal" :disabled="gerando" @click="compartilhar">
        <Icone nome="compartilhar" /> Compartilhar
      </button>
    </div>
    <p v-if="erro" class="erro"><Icone nome="alerta" /> <span>{{ erro }}</span></p>

    <section v-if="r.cupons.length" class="cartao">
      <h2><Icone nome="anexo" /> Cupom da lotérica</h2>
      <p class="sutil">Foto dos jogos registrados na Caixa.</p>
      <a v-for="c in r.cupons" :key="c.caminho" :href="urlCupom(c.caminho)" target="_blank" rel="noopener">
        <img :src="urlCupom(c.caminho)" :alt="c.descricao || 'Cupom da lotérica'" class="foto-cupom" />
      </a>
    </section>

    <router-link to="/" class="botao texto largo"><Icone nome="voltar" /> Fazer outro jogo</router-link>
  </template>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { toBlob } from 'html-to-image'
import Icone from '../componentes/Icone.vue'
import { rpc, urlCupom } from '../lib/supabase.js'
import { dataHora, dezena, mensagemErro, reais } from '../lib/formato.js'

const route = useRoute()
const r = ref(null)
const erro = ref('')
const cupom = ref(null)
const gerando = ref(false)

const textoStatus = computed(() => ({
  pago: 'PAGO', aguardando_pagamento: 'AGUARDANDO PAGAMENTO', expirado: 'PIX EXPIRADO',
  cancelado: 'CANCELADO', pago_sem_vaga: 'PAGO · EM ANÁLISE'
})[r.value?.status] || r.value?.status)

const formatoPct = (v) => `${Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`

onMounted(async () => {
  try {
    r.value = await rpc('obter_recibo', { p_pedido: route.params.id })
    if (!r.value) erro.value = 'Recibo não encontrado.'
  } catch (e) { erro.value = mensagemErro(e) }
})

async function gerarImagem() {
  const blob = await toBlob(cupom.value, { pixelRatio: 2, backgroundColor: '#ffffff' })
  return new File([blob], `recibo-bolao-certo-${r.value.bolao.numero}-pedido-${r.value.codigo}.png`, { type: 'image/png' })
}

async function baixar() {
  gerando.value = true; erro.value = ''
  try {
    const arquivo = await gerarImagem()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(arquivo)
    a.download = arquivo.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  } catch (e) { erro.value = 'Não consegui gerar a imagem.' }
  gerando.value = false
}

async function compartilhar() {
  gerando.value = true; erro.value = ''
  try {
    const arquivo = await gerarImagem()
    const texto = `Meu recibo do Bolão Certo (bolão #${r.value.bolao.numero}, Mega da Virada): ${location.href}`
    if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], text: texto })
    else if (navigator.share) await navigator.share({ text: texto, url: location.href })
    else window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank')
  } catch (e) { if (e?.name !== 'AbortError') erro.value = 'Não consegui compartilhar.' }
  gerando.value = false
}
</script>
