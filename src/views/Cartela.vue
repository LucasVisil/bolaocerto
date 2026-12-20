<template>
  <section v-if="carregando" class="cartao">Carregando o bolão…</section>

  <section v-else-if="status?.encerrado" class="cartao aviso">
    <h1>Apostas encerradas</h1>
    <p>O prazo deste bolão terminou em {{ dataHora(status.prazo_apostas) }}. Obrigado por participar!</p>
  </section>

  <template v-else-if="etapa === 'jogos'">
    <section class="hero">
      <img src="/logo.svg" alt="Bolão Certo · Mega da Virada" class="hero-logo" width="330" height="88" />
      <p>Escolha seus números, pague por Pix e receba seu recibo na hora.</p>
    </section>
    <section class="cartao resumo-bolao">
      <div>
        <h1>{{ status.descricao }}<span v-if="status.concurso"> · concurso {{ status.concurso }}</span></h1>
        <p class="sutil">
          {{ reais(status.preco_jogo) }} por jogo · apostas até {{ dataHora(status.prazo_apostas) }}
        </p>
      </div>
      <div class="vagas" v-for="b in status.boloes_abertos" :key="b.numero">
        Bolão #{{ b.numero }}: <strong>{{ b.vagas }}</strong> {{ b.vagas === 1 ? 'vaga' : 'vagas' }}
      </div>
    </section>

    <section class="cartao">
      <div class="linha-titulo">
        <h2>Jogo {{ carrinho.length + 1 }}</h2>
        <span class="contador" :class="{ ok: selecionados.length === 6 }">{{ selecionados.length }}/6</span>
      </div>
      <p class="sutil">Toque em 6 números ou use a surpresinha.</p>

      <div class="cartela">
        <button
          v-for="n in 60" :key="n" type="button" class="numero"
          :class="{ marcado: selecionados.includes(n) }"
          :disabled="!selecionados.includes(n) && selecionados.length >= 6"
          @click="alternar(n)">{{ dezena(n) }}</button>
      </div>

      <div class="acoes-pequenas">
        <button type="button" class="botao secundario" :disabled="ocupado" @click="surpresinha">
          <Icone nome="surpresinha" /> Surpresinha
        </button>
        <button type="button" class="botao texto" :disabled="!selecionados.length" @click="limpar">
          <Icone nome="limpar" /> Limpar
        </button>
      </div>
      <p v-if="erro" class="erro"><Icone nome="alerta" /> <span>{{ erro }}</span></p>
    </section>

    <section v-if="carrinho.length" class="cartao">
      <h2>Seus jogos ({{ carrinho.length }})</h2>
      <ul class="lista-jogos">
        <li v-for="(j, i) in carrinho" :key="j.dezenas.join('-')" :class="{ conflito: j.conflito }">
          <span class="bolinhas"><span v-for="n in j.dezenas" :key="n" class="bolinha">{{ dezena(n) }}</span></span>
          <small v-if="j.surpresinha" class="etiqueta-surpresinha"><Icone nome="surpresinha" /> surpresinha</small>
          <button type="button" class="botao texto" @click="carrinho.splice(i, 1)" aria-label="Remover jogo">
            <Icone nome="lixeira" /> Remover
          </button>
        </li>
      </ul>
    </section>

    <div class="barra-acoes">
      <button type="button" class="botao secundario" :disabled="ocupado || !podeAdicionar" @click="maisJogo">
        <Icone nome="mais" /> Fazer mais jogo
      </button>
      <button type="button" class="botao principal" :disabled="ocupado || (!carrinho.length && selecionados.length !== 6)" @click="finalizar">
        Finalizar · {{ reais(totalPrevisto) }}
      </button>
    </div>
  </template>

  <form v-else class="cartao" @submit.prevent="enviar">
    <button type="button" class="botao texto" @click="etapa = 'jogos'">
      <Icone nome="voltar" /> Voltar aos jogos
    </button>
    <h2>Seus dados</h2>
    <p class="sutil">Eles vão no seu recibo. Se você já jogou antes, use o mesmo CPF.</p>

    <label>Nome completo <input v-model.trim="dados.nome" required minlength="3" autocomplete="name" /></label>
    <label>WhatsApp
      <input :value="mascaraWhats(dados.whatsapp)" @input="dados.whatsapp = soDigitos($event.target.value)"
             required inputmode="tel" placeholder="(11) 99999-0000" autocomplete="tel" />
    </label>
    <label>CPF
      <input :value="mascaraCpf(dados.cpf)" @input="dados.cpf = soDigitos($event.target.value)"
             required inputmode="numeric" placeholder="000.000.000-00" />
    </label>
    <label>Data de nascimento <input v-model="dados.nascimento" type="date" required /></label>

    <label class="check">
      <input v-model="dados.aceite" type="checkbox" required />
      <span>Li e aceito os <router-link to="/termos" target="_blank">termos e o uso dos meus dados</router-link>.</span>
    </label>

    <div class="total">
      {{ carrinho.length }} {{ carrinho.length === 1 ? 'jogo' : 'jogos' }} × {{ reais(status.preco_jogo) }}
      = <strong>{{ reais(carrinho.length * status.preco_jogo) }}</strong>
    </div>
    <p v-if="erro" class="erro"><Icone nome="alerta" /> <span>{{ erro }}</span></p>
    <button class="botao principal largo" :disabled="ocupado">
      <Icone nome="pix" /> {{ ocupado ? 'Gerando Pix…' : 'Gerar Pix' }}
    </button>
  </form>

  <div v-if="aviso" class="fundo-modal">
    <div class="modal" role="dialog" aria-modal="true">
      <h3>Esse jogo já foi feito</h3>
      <p>
        Essa combinação já foi jogada no{{ aviso.boloes.length > 1 ? 's bolões' : ' bolão' }}
        {{ aviso.boloes.map((n) => '#' + n).join(', ') }}. Quer mudar? Trocar 1 número já faz dele um jogo diferente.
      </p>
      <div class="acoes-modal">
        <button type="button" class="botao secundario" @click="responderAviso(false)">Mudar números</button>
        <button type="button" class="botao principal" @click="responderAviso(true)">Manter este jogo</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Icone from '../componentes/Icone.vue'
import { rpc } from '../lib/supabase.js'
import { cpfValido, dataHora, dezena, idade, mascaraCpf, mascaraWhats, mensagemErro, reais, soDigitos } from '../lib/formato.js'

const router = useRouter()
const status = ref(null)
const carregando = ref(true)
const etapa = ref('jogos')
const selecionados = ref([])
const foiSurpresinha = ref(false)
const carrinho = ref([])
const erro = ref('')
const ocupado = ref(false)
const aviso = ref(null)

const salvos = JSON.parse(localStorage.getItem('bolao_dados') || '{}')
const dados = reactive({ nome: '', whatsapp: '', cpf: '', nascimento: '', aceite: false, ...salvos })

const limite = computed(() => status.value?.jogos_por_bolao || 10)
const podeAdicionar = computed(() => selecionados.value.length === 6 && carrinho.value.length < limite.value)
const totalPrevisto = computed(() =>
  (carrinho.value.length + (selecionados.value.length === 6 ? 1 : 0)) * (status.value?.preco_jogo || 0))

onMounted(async () => {
  try { status.value = await rpc('status_publico') } catch (e) { erro.value = mensagemErro(e) }
  carregando.value = false
})

function alternar(n) {
  erro.value = ''
  foiSurpresinha.value = false
  const i = selecionados.value.indexOf(n)
  if (i >= 0) selecionados.value.splice(i, 1)
  else if (selecionados.value.length < 6) selecionados.value.push(n)
}

function limpar() { selecionados.value = []; foiSurpresinha.value = false; erro.value = '' }

async function surpresinha() {
  ocupado.value = true; erro.value = ''
  try {
    selecionados.value = await rpc('gerar_surpresinha', { p_excluir: carrinho.value.map((j) => j.dezenas) })
    foiSurpresinha.value = true
  } catch (e) { erro.value = mensagemErro(e) }
  ocupado.value = false
}

// Confere o jogo da cartela e, se estiver tudo certo, coloca no carrinho
async function adicionarSelecionado() {
  const d = [...selecionados.value].sort((a, b) => a - b)
  const chave = d.join('-')
  if (carrinho.value.some((j) => j.dezenas.join('-') === chave)) {
    erro.value = 'Você já colocou esse jogo. Troque pelo menos 1 número.'
    return false
  }
  if (carrinho.value.length >= limite.value) {
    erro.value = `Cada pedido pode ter até ${limite.value} jogos.`
    return false
  }
  const r = await rpc('verificar_jogo', { p_dezenas: d })
  if (r.em_bolao_aberto?.length) {
    erro.value = 'Esse jogo já foi escolhido por outra pessoa no bolão aberto. Troque pelo menos 1 número.'
    return false
  }
  if (r.em_boloes_anteriores?.length) {
    const manter = await new Promise((resolve) => { aviso.value = { boloes: r.em_boloes_anteriores, resolve } })
    if (!manter) return false
  }
  carrinho.value.push({ dezenas: d, surpresinha: foiSurpresinha.value })
  limpar()
  return true
}

function responderAviso(manter) { aviso.value.resolve(manter); aviso.value = null }

async function maisJogo() {
  ocupado.value = true; erro.value = ''
  try { await adicionarSelecionado() } catch (e) { erro.value = mensagemErro(e) }
  ocupado.value = false
}

async function finalizar() {
  ocupado.value = true; erro.value = ''
  try {
    if (selecionados.value.length === 6 && !(await adicionarSelecionado())) return
    if (selecionados.value.length && selecionados.value.length < 6) {
      erro.value = 'Complete os 6 números do jogo atual ou toque em Limpar.'
      return
    }
    if (carrinho.value.length) etapa.value = 'dados'
  } catch (e) { erro.value = mensagemErro(e) } finally { ocupado.value = false }
}

async function enviar() {
  erro.value = ''
  if (!cpfValido(dados.cpf)) { erro.value = 'CPF inválido. Confira os números.'; return }
  if (dados.whatsapp.length < 10) { erro.value = 'Informe o WhatsApp com DDD.'; return }
  if (idade(dados.nascimento) < 18) { erro.value = 'É preciso ter 18 anos ou mais para participar.'; return }
  ocupado.value = true
  try {
    const resp = await fetch('/.netlify/functions/reservar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...dados, jogos: carrinho.value })
    })
    const r = await resp.json()
    if (!resp.ok) {
      if (r.codigo === 'JOGO_REPETIDO_NO_BOLAO' && r.conflitos) {
        const ruins = r.conflitos.map((d) => d.join('-'))
        carrinho.value.forEach((j) => { j.conflito = ruins.includes(j.dezenas.join('-')) })
        etapa.value = 'jogos'
      }
      throw r
    }
    const { aceite, ...lembrar } = dados
    localStorage.setItem('bolao_dados', JSON.stringify(lembrar))
    router.push(`/pagamento/${r.pedido_id}`)
  } catch (e) { erro.value = mensagemErro(e) } finally { ocupado.value = false }
}
</script>
