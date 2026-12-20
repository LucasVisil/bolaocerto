<template>
  <section v-if="!recibo" class="cartao">{{ erro || 'Carregando o pagamento…' }}</section>

  <section v-else-if="recibo.status === 'pago'" class="cartao sucesso">
    <h1 class="linha-titulo-icone"><Icone nome="pagamento" /> Pagamento confirmado!</h1>
    <p>Abrindo seu recibo…</p>
  </section>

  <section v-else-if="recibo.pix_expirado" class="cartao aviso">
    <h1 class="linha-titulo-icone"><Icone nome="alerta" /> Pix expirado</h1>
    <p>O tempo para pagar acabou e este código Pix não vale mais. Se tentar pagar, o banco vai recusar como Pix inválido.</p>
    <p>Seus jogos foram liberados. Você pode fazer um novo pedido.</p>
    <router-link to="/" class="botao principal largo"><Icone nome="voltar" /> Fazer novo pedido</router-link>
  </section>

  <section v-else class="cartao pix">
    <h1 class="linha-titulo-icone"><Icone nome="pix" /> Pague com Pix</h1>
    <p class="valor">{{ reais(recibo.valor_total) }}</p>
    <p class="sutil">Pedido nº {{ recibo.codigo }} · {{ recibo.quantidade }} {{ recibo.quantidade === 1 ? 'jogo' : 'jogos' }} no bolão #{{ recibo.bolao.numero }}</p>

    <div class="cronometro" :class="{ urgente: restante < 60 }">
      <Icone nome="relogio" /> <span>Este Pix vence em <strong>{{ relogio }}</strong></span>
    </div>

    <template v-if="recibo.pix_copia_cola">
      <img v-if="recibo.pix_qr_base64" :src="`data:image/png;base64,${recibo.pix_qr_base64}`" alt="QR Code do Pix" class="qr" />
      <label>Pix copia e cola
        <textarea readonly rows="3" :value="recibo.pix_copia_cola" @focus="$event.target.select()"></textarea>
      </label>
      <button type="button" class="botao principal largo" @click="copiar">
        <Icone :nome="copiado ? 'check' : 'copiar'" /> {{ copiado ? 'Copiado!' : 'Copiar código Pix' }}
      </button>
    </template>
    <p v-else class="sutil">Gerando o código Pix…</p>

    <p class="sutil centro">Assim que o pagamento cair, esta tela muda sozinha. Não precisa enviar comprovante.</p>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icone from '../componentes/Icone.vue'
import { rpc } from '../lib/supabase.js'
import { mensagemErro, reais } from '../lib/formato.js'

const route = useRoute()
const router = useRouter()
const recibo = ref(null)
const erro = ref('')
const agora = ref(Date.now())
const copiado = ref(false)
let consulta, tique

const restante = computed(() =>
  recibo.value ? Math.max(0, Math.floor((new Date(recibo.value.pix_expira_em) - agora.value) / 1000)) : 0)
const relogio = computed(() =>
  `${String(Math.floor(restante.value / 60)).padStart(2, '0')}:${String(restante.value % 60).padStart(2, '0')}`)

async function atualizar() {
  try {
    const r = await rpc('obter_recibo', { p_pedido: route.params.id })
    if (!r) { erro.value = 'Pedido não encontrado.'; return parar() }
    recibo.value = r
    if (r.status === 'pago') { parar(); setTimeout(() => router.replace(`/recibo/${r.pedido_id}`), 1200) }
    else if (r.pix_expirado) parar()
  } catch (e) { erro.value = mensagemErro(e) }
}

function parar() { clearInterval(consulta); clearInterval(tique) }

async function copiar() {
  await navigator.clipboard.writeText(recibo.value.pix_copia_cola)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2500)
}

onMounted(() => {
  atualizar()
  consulta = setInterval(atualizar, 4000)
  tique = setInterval(() => {
    agora.value = Date.now()
    if (recibo.value && restante.value === 0 && !recibo.value.pix_expirado) atualizar()
  }, 1000)
})
onUnmounted(parar)
</script>
