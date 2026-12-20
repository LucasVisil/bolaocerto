<template>
  <form v-if="!logado" class="cartao estreito centro-marca" @submit.prevent="entrar">
    <img src="/logo.svg" alt="Bolão Certo" class="logo-login" />
    <h1 class="centro"><Icone nome="cadeado" /> Painel do organizador</h1>
    <label>E-mail <input v-model="login.email" type="email" required autocomplete="username" /></label>
    <label>Senha <input v-model="login.senha" type="password" required autocomplete="current-password" /></label>
    <p v-if="erro" class="erro"><Icone nome="alerta" /> <span>{{ erro }}</span></p>
    <button class="botao principal largo" :disabled="ocupado"><Icone nome="cadeado" /> Entrar</button>
  </form>

  <template v-else>
    <nav class="abas">
      <button v-for="a in abas" :key="a.id" type="button" :class="{ ativa: aba === a.id }" @click="aba = a.id">
        <Icone :nome="a.icone" /> {{ a.nome }}
      </button>
      <button type="button" class="sair" @click="sair"><Icone nome="sair" /> Sair</button>
    </nav>
    <p v-if="erro" class="erro"><Icone nome="alerta" /> <span>{{ erro }}</span></p>
    <p v-if="ok" class="ok-msg"><Icone nome="check" /> <span>{{ ok }}</span></p>

    <!-- PAINEL -->
    <template v-if="aba === 'painel'">
      <section class="indicadores">
        <div class="indicador"><span>Bolões</span><strong>{{ boloes.length }}</strong><small>{{ contar('fechado') + contar('registrado') }} fechados</small></div>
        <div class="indicador"><span>Arrecadado</span><strong>{{ reais(soma('arrecadado')) }}</strong></div>
        <div class="indicador"><span>Custo das apostas</span><strong>{{ reais(soma('custo_apostas')) }}</strong></div>
        <div class="indicador destaque"><span>Seu ganho</span><strong>{{ reais(soma('ganho')) }}</strong></div>
      </section>

      <div class="barra-acoes esquerda">
        <button type="button" class="botao secundario" @click="carregar"><Icone nome="atualizar" /> Atualizar</button>
        <button type="button" class="botao secundario" @click="pdfPagamentos(boloes, pagamentos)"><Icone nome="pdf" /> PDF de pagamentos</button>
        <button type="button" class="botao perigo" @click="encerrar"><Icone nome="alerta" /> Encerrar apostas agora</button>
      </div>

      <section v-for="b in boloes" :key="b.id" class="cartao bolao-admin">
        <div class="linha-titulo">
          <h2>Bolão #{{ b.numero }} <span class="etiqueta" :class="b.status">{{ b.status }}</span></h2>
          <span class="sutil">{{ b.jogos_pagos }}/{{ b.capacidade }} pagos<template v-if="b.jogos_pendentes"> · <strong>{{ b.jogos_pendentes }} pendentes</strong></template></span>
        </div>
        <p class="sutil">
          Aberto {{ dataHora(b.aberto_em) }}<template v-if="b.fechado_em"> · fechado {{ dataHora(b.fechado_em) }}</template>
          <template v-if="b.registrado_em"> · registrado {{ dataHora(b.registrado_em) }}</template>
          · arrecadado {{ reais(b.arrecadado) }} · ganho {{ reais(b.ganho) }}
        </p>
        <div class="acoes-pequenas">
          <button type="button" class="botao secundario" :disabled="!b.jogos_pagos" @click="baixarJogos(b)"><Icone nome="pdf" /> PDF dos jogos</button>
          <button v-if="b.status === 'fechado'" type="button" class="botao secundario" @click="registrar(b)"><Icone nome="check" /> Marcar como registrado na lotérica</button>
          <label class="botao secundario arquivo">
            <Icone nome="anexo" /> Anexar cupom
            <input type="file" accept="image/*" hidden @change="anexar(b, $event)" />
          </label>
        </div>
        <div v-if="anexos[b.id]?.length" class="miniaturas">
          <a v-for="a in anexos[b.id]" :key="a.id" :href="urlCupom(a.caminho)" target="_blank" rel="noopener">
            <img :src="urlCupom(a.caminho)" alt="Cupom" />
          </a>
          <button v-for="a in anexos[b.id]" :key="'x' + a.id" type="button" class="botao texto" @click="removerAnexo(a)"><Icone nome="lixeira" /> Remover</button>
        </div>
      </section>
    </template>

    <!-- PAGAMENTOS -->
    <section v-else-if="aba === 'pagamentos'" class="cartao">
      <div class="linha-titulo">
        <h2>Pagamentos</h2>
        <select v-model="filtro">
          <option value="">Todos</option>
          <option value="pago">Pagos</option>
          <option value="aguardando_pagamento">Pendentes</option>
          <option value="pago_sem_vaga">Pago sem vaga</option>
          <option value="expirado">Expirados</option>
        </select>
      </div>
      <p v-if="semVaga" class="erro"><Icone nome="alerta" /> <span>{{ semVaga }} pedido(s) pagos ficaram sem vaga. Devolva o dinheiro pelo Mercado Pago ou fale com a pessoa.</span></p>
      <div class="tabela-rolagem">
        <table>
          <thead><tr><th>Pedido</th><th>Bolão</th><th>Participante</th><th>WhatsApp</th><th>Jogos</th><th>Valor</th><th>Status</th><th>Quando</th></tr></thead>
          <tbody>
            <tr v-for="p in pagamentosFiltrados" :key="p.codigo" :class="p.status">
              <td>{{ p.codigo }}</td><td>#{{ p.bolao }}</td><td>{{ p.nome }}</td>
              <td><a :href="`https://wa.me/55${p.whatsapp}`" target="_blank" rel="noopener">{{ mascaraWhats(p.whatsapp) }}</a></td>
              <td>{{ p.quantidade }}</td><td>{{ reais(p.valor_total) }}</td>
              <td>{{ p.status }}<small v-if="p.status === 'aguardando_pagamento'"> ({{ Math.ceil(p.segundos_restantes / 60) }} min)</small></td>
              <td>{{ dataHora(p.pago_em || p.criado_em) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- CONFIGURAÇÕES -->
    <form v-else-if="aba === 'config' && cfg" class="cartao estreito" @submit.prevent="salvarConfig">
      <h2>Configurações</h2>
      <label>Preço cobrado por jogo (R$) <input v-model.number="cfg.preco_jogo" type="number" step="0.01" min="0.01" required /></label>
      <label>Custo da aposta na Caixa (R$) <small class="sutil">usado só para calcular seu ganho</small>
        <input v-model.number="cfg.custo_aposta" type="number" step="0.01" min="0" required /></label>
      <label>Jogos por bolão <small class="sutil">vale para os próximos bolões</small>
        <input v-model.number="cfg.jogos_por_bolao" type="number" min="1" max="100" required /></label>
      <label>Validade do Pix (minutos) <input v-model.number="cfg.minutos_pix" type="number" min="1" max="60" required /></label>
      <label>Reserva extra depois do Pix vencer (minutos) <input v-model.number="cfg.minutos_margem" type="number" min="0" max="60" required /></label>
      <label>Nome do sorteio <input v-model="cfg.descricao" required /></label>
      <label>Número do concurso <input v-model.number="cfg.concurso" type="number" min="1" /></label>
      <label>Prazo das apostas <input v-model="prazoLocal" type="datetime-local" /></label>
      <button class="botao principal largo" :disabled="ocupado"><Icone nome="check" /> Salvar</button>
    </form>
  </template>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import Icone from '../componentes/Icone.vue'
import { rpc, supabase, urlCupom } from '../lib/supabase.js'
import { dataHora, mascaraWhats, mensagemErro, reais } from '../lib/formato.js'
import { pdfJogos, pdfPagamentos } from '../lib/pdf.js'

const abas = [
  { id: 'painel', nome: 'Painel', icone: 'painel' },
  { id: 'pagamentos', nome: 'Pagamentos', icone: 'pagamento' },
  { id: 'config', nome: 'Configurações', icone: 'ajustes' }
]
const aba = ref('painel')
const logado = ref(false)
const login = reactive({ email: '', senha: '' })
const erro = ref('')
const ok = ref('')
const ocupado = ref(false)
const boloes = ref([])
const pagamentos = ref([])
const anexos = ref({})
const cfg = ref(null)
const prazoLocal = ref('')
const filtro = ref('')

const soma = (k) => boloes.value.reduce((s, b) => s + Number(b[k] || 0), 0)
const contar = (st) => boloes.value.filter((b) => b.status === st).length
const pagamentosFiltrados = computed(() => pagamentos.value.filter((p) => !filtro.value || p.status === filtro.value))
const semVaga = computed(() => pagamentos.value.filter((p) => p.status === 'pago_sem_vaga').length)

function avisar(msg) { ok.value = msg; setTimeout(() => (ok.value = ''), 4000) }

async function checarAdmin() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) return false
  if (!(await rpc('is_admin'))) { erro.value = 'Este usuário não é administrador.'; await supabase.auth.signOut(); return false }
  return true
}

async function entrar() {
  ocupado.value = true; erro.value = ''
  const { error } = await supabase.auth.signInWithPassword({ email: login.email, password: login.senha })
  if (error) erro.value = 'E-mail ou senha incorretos.'
  else if (await checarAdmin()) { logado.value = true; await carregar() }
  ocupado.value = false
}

async function sair() { await supabase.auth.signOut(); logado.value = false }

async function carregar() {
  erro.value = ''
  try {
    const [b, p, a, c] = await Promise.all([
      supabase.from('vw_painel_boloes').select('*').order('numero', { ascending: false }),
      supabase.from('vw_pagamentos').select('*').order('criado_em', { ascending: false }),
      supabase.from('anexos_bolao').select('*').order('criado_em'),
      supabase.from('configuracoes').select('*').eq('id', 1).single()
    ])
    for (const r of [b, p, a, c]) if (r.error) throw r.error
    boloes.value = b.data
    pagamentos.value = p.data
    anexos.value = a.data.reduce((m, x) => ((m[x.bolao_id] ||= []).push(x), m), {})
    cfg.value = c.data
    prazoLocal.value = c.data.prazo_apostas ? paraLocal(c.data.prazo_apostas) : ''
  } catch (e) { erro.value = mensagemErro(e) }
}

// datetime-local trabalha no fuso do navegador (Brasília no seu celular/computador)
function paraLocal(iso) {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

async function baixarJogos(b) {
  const { data, error } = await supabase.from('vw_jogos_relatorio').select('*').eq('bolao', b.numero).order('ordem')
  if (error) { erro.value = mensagemErro(error); return }
  pdfJogos(b, data)
}

async function registrar(b) {
  try { await rpc('admin_marcar_registrado', { p_bolao: b.id }); avisar(`Bolão #${b.numero} marcado como registrado.`); await carregar() }
  catch (e) { erro.value = mensagemErro(e) }
}

async function anexar(b, ev) {
  const arquivo = ev.target.files[0]
  if (!arquivo) return
  ocupado.value = true; erro.value = ''
  try {
    const caminho = `bolao-${b.numero}/${Date.now()}-${arquivo.name.replace(/[^\w.-]/g, '_')}`
    const up = await supabase.storage.from('cupons').upload(caminho, arquivo, { contentType: arquivo.type })
    if (up.error) throw up.error
    const ins = await supabase.from('anexos_bolao').insert({ bolao_id: b.id, caminho, descricao: `Cupom do bolão #${b.numero}` })
    if (ins.error) throw ins.error
    avisar('Cupom anexado. Os participantes já veem no recibo.')
    await carregar()
  } catch (e) { erro.value = mensagemErro(e) }
  ev.target.value = ''
  ocupado.value = false
}

async function removerAnexo(a) {
  await supabase.storage.from('cupons').remove([a.caminho])
  await supabase.from('anexos_bolao').delete().eq('id', a.id)
  await carregar()
}

async function encerrar() {
  if (!window.confirm('Encerrar as apostas agora? Os bolões abertos com jogos pagos serão fechados e ninguém mais poderá jogar.')) return
  try { const n = await rpc('admin_encerrar_por_prazo'); avisar(`${n} bolão(ões) encerrado(s).`); await carregar() }
  catch (e) { erro.value = e.message === 'HA_PAGAMENTOS_PENDENTES' ? 'Ainda há Pix pendentes. Espere eles vencerem ou serem pagos.' : mensagemErro(e) }
}

async function salvarConfig() {
  ocupado.value = true; erro.value = ''
  try {
    const { id, atualizado_em, versao_termos, ...campos } = cfg.value
    campos.prazo_apostas = prazoLocal.value ? new Date(prazoLocal.value).toISOString() : null
    campos.concurso = campos.concurso || null
    const r = await supabase.from('configuracoes').update({ ...campos, atualizado_em: new Date().toISOString() }).eq('id', 1)
    if (r.error) throw r.error
    // Bolões abertos passam a mostrar o concurso e o nome novos
    await supabase.from('boloes').update({ concurso: campos.concurso, descricao: campos.descricao }).eq('status', 'aberto')
    avisar('Configurações salvas.')
    await carregar()
  } catch (e) { erro.value = mensagemErro(e) }
  ocupado.value = false
}

onMounted(async () => {
  if (await checarAdmin()) { logado.value = true; await carregar() }
})
</script>
