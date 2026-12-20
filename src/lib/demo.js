/* ===========================================================================
   MODO DEMONSTRAÇÃO — só liga quando VITE_DEMO=1 no .env da sua máquina.

   Serve para ver e navegar por todas as telas sem Supabase e sem Mercado Pago.
   Os dados são falsos e ficam só na memória do navegador (sessionStorage).
   O QR da tela do Pix é um desenho, NÃO é um código Pix de verdade.

   Em produção VITE_DEMO não existe, o `if` abaixo vira `false` na compilação
   e o Vite apaga este arquivo inteiro do build. Pode apagar sem dó quando
   o Supabase estiver no ar.
   =========================================================================== */

const QR_FALSO = 'iVBORw0KGgoAAAANSUhEUgAAAQMAAAEDCAAAAAAUuj4XAAACdElEQVR42u3bMXLDMAwEQP//006dRsEBoEaxl50nVkRtI+BAv97WCwEDBgwYMGDAgAEDBgwYMGDAgAEDBgwYMGDAgAEDBvsGr3QVLv/9t/h+OztjwIABAwYMZgaVV+zFN4d2B3fGgAEDBgwYzAzi133QvV5Q1D91d8aAAQMGDBjcZXB1eQzDgAEDBgwY/GeDbjA8FGHAgAEDBgxuNujuMK4W6oQPztYZMGDAgMFHG8SnfoZHlgpazz+TxYABAwYMPtNguLqD2EJ5sbtPBgwYMGDAYFQfnIieC88ZlxAMGDBgwIDBAYM4GO5GwXHmHITGq70zAwYMGDD4doP6JHX1cbsHmOJAmQEDBgwYMJj1znWf4ae4B+4OWxkwYMCAAYOVXLl+p+4F9ch6B5QBAwYMGDBIc+V49JrvYpYWDwexDBgwYMCAwcyg+5X6WLZ7/undXAwYMGDAgMGsd44z53giGp9xige/DBgwYMCAwUp9sFM7DCW7+2TAgAEDBgwO9I3dzLl7h24FwoABAwYMGByvDwpP3T2de/W43TvEMAwYMGDAgEFaH3T3G2vF2F1zBgwYMGDAYDNXHnbSq6/7nViaAQMGDBgwmPXOwzWcztbT6d3fsTBgwIABAwajjjj+L/EktbsXBgwYMGDAYMVg9a0fv+C7NcBufcCAAQMGDBj8uYthFDysCO6buTJgwIABAwYbBt2zs8PsuNtCM2DAgAEDBjcb1Hvn4SQ1DpQZMGDAgAGDu3LlE7XDTl/NgAEDBgwYPOGcajwDXZ3qMmDAgAEDBpsGX7IYMGDAgAEDBgwYMGDAgAEDBgwYMGDAgAEDBgwYMGDQWz9Cpx7gJbuXTwAAAABJRU5ErkJggg=='

const SEGUNDOS_ATE_PAGAR = 20   // na demonstração o Pix "cai" sozinho depois disso
const AGORA = () => new Date()
const iso = (d) => new Date(d).toISOString()
const uuid = () => crypto.randomUUID()

/* ---------- Dados de mentira ---------------------------------------------- */
const NOMES = [
  ['Ana Paula Ribeiro', '11987650001', '11144477735'],
  ['Carlos Eduardo Lima', '11987650002', '52998224725'],
  ['Juliana Prado', '21987650003', '15350946056'],
  ['Marcos Vinícius Souza', '31987650004', '48795620930'],
  ['Renata Alves', '11987650005', '71428793860']
]

function sorteioFixo(semente) {
  let s = semente, n = new Set()
  while (n.size < 6) { s = (s * 1103515245 + 12345) & 0x7fffffff; n.add((s % 60) + 1) }
  return [...n].sort((a, b) => a - b)
}

function montarBase() {
  const cfg = {
    id: 1, preco_jogo: 7.8, custo_aposta: 6, jogos_por_bolao: 10,
    minutos_pix: 5, minutos_margem: 5, descricao: 'Mega da Virada', concurso: 2900,
    prazo_apostas: '2026-12-29T22:00:00-03:00', versao_termos: 1, atualizado_em: iso(AGORA())
  }
  const participantes = NOMES.map(([nome, whatsapp, cpf]) => ({ id: uuid(), nome, whatsapp, cpf }))
  const boloes = [], pedidos = [], jogos = [], anexos = []
  let semente = 7

  // #1 registrado e #2 fechado (10 jogos pagos cada), #3 aberto (6 pagos + 1 pendente)
  const plano = [
    { numero: 1, status: 'registrado', pagos: 10, pendentes: 0, dias: 20 },
    { numero: 2, status: 'fechado', pagos: 10, pendentes: 0, dias: 9 },
    { numero: 3, status: 'aberto', pagos: 6, pendentes: 1, dias: 1 }
  ]

  for (const b of plano) {
    const bolao = {
      id: uuid(), numero: b.numero, status: b.status, concurso: cfg.concurso,
      descricao: cfg.descricao, capacidade: 10, custo_aposta: cfg.custo_aposta,
      aberto_em: iso(Date.now() - b.dias * 864e5),
      fechado_em: b.status === 'aberto' ? null : iso(Date.now() - (b.dias - 1) * 864e5),
      registrado_em: b.status === 'registrado' ? iso(Date.now() - (b.dias - 2) * 864e5) : null
    }
    boloes.push(bolao)
    if (b.status === 'registrado') {
      anexos.push({ id: uuid(), bolao_id: bolao.id, caminho: `bolao-${b.numero}/cupom-exemplo.png`,
        descricao: `Cupom do bolão #${b.numero}`, criado_em: bolao.registrado_em })
    }

    let restam = b.pagos
    while (restam > 0) {
      const qtd = Math.min(restam, 1 + (semente % 3))
      const pa = participantes[semente % participantes.length]
      const pedido = {
        id: uuid(), codigo: 'D' + String(1000 + pedidos.length).slice(1), participante_id: pa.id,
        bolao_id: bolao.id, quantidade: qtd, preco_unitario: cfg.preco_jogo,
        valor_total: +(qtd * cfg.preco_jogo).toFixed(2), status: 'pago',
        criado_em: iso(Date.now() - b.dias * 864e5 + 36e5), pago_em: iso(Date.now() - b.dias * 864e5 + 37e5),
        pix_expira_em: null, expira_em: null, mp_payment_id: String(1234500000 + pedidos.length)
      }
      pedidos.push(pedido)
      for (let k = 0; k < qtd; k++) {
        jogos.push({ id: uuid(), pedido_id: pedido.id, bolao_id: bolao.id, status: 'confirmado',
          dezenas: sorteioFixo(semente * 31 + k), surpresinha: (semente + k) % 3 === 0,
          criado_em: pedido.criado_em })
        semente++
      }
      restam -= qtd
      semente += 2
    }

    for (let i = 0; i < b.pendentes; i++) {
      const pa = participantes[(semente + 1) % participantes.length]
      const pedido = {
        id: uuid(), codigo: 'D' + String(1000 + pedidos.length).slice(1), participante_id: pa.id,
        bolao_id: bolao.id, quantidade: 1, preco_unitario: cfg.preco_jogo, valor_total: cfg.preco_jogo,
        status: 'aguardando_pagamento', criado_em: iso(Date.now() - 12e4), pago_em: null,
        pix_expira_em: iso(Date.now() + 18e4), expira_em: iso(Date.now() + 48e4), mp_payment_id: null
      }
      pedidos.push(pedido)
      jogos.push({ id: uuid(), pedido_id: pedido.id, bolao_id: bolao.id, status: 'reservado',
        dezenas: sorteioFixo(semente * 97), surpresinha: false, criado_em: pedido.criado_em })
      semente += 3
    }
  }
  return { cfg, participantes, boloes, pedidos, jogos, anexos, cupons: {} }
}

/* Os dados vivem na aba do navegador: recarregar a página não perde o pedido. */
const CHAVE = 'bolao_certo_demo'
let bd
try {
  const salvo = sessionStorage.getItem(CHAVE)
  bd = salvo ? JSON.parse(salvo) : montarBase()
} catch { bd = montarBase() }
const salvar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(bd)) } catch {} }
salvar()

/* ---------- Ajudantes ------------------------------------------------------ */
const bolaoDe = (id) => bd.boloes.find((b) => b.id === id)
const pedidoDe = (id) => bd.pedidos.find((p) => p.id === id)
const jogosDoBolao = (id) => bd.jogos.filter((j) => j.bolao_id === id)
const vivo = (p) => p.status === 'aguardando_pagamento' && new Date(p.expira_em) > AGORA()

function ocupados(bolaoId) {
  return jogosDoBolao(bolaoId).filter((j) => {
    if (j.status === 'confirmado') return true
    if (j.status !== 'reservado') return false
    return vivo(pedidoDe(j.pedido_id))
  }).length
}
const encerrado = () => AGORA() >= new Date(bd.cfg.prazo_apostas)

// Confirma o pagamento dos pedidos da demonstração que já "venceram" o tempo de espera
function rodarRelogio() {
  let mudou = false
  for (const p of bd.pedidos) {
    if (p.status !== 'aguardando_pagamento' || !p.demo_paga_em) continue
    if (AGORA() >= new Date(p.demo_paga_em)) {
      p.status = 'pago'
      p.pago_em = iso(AGORA())
      p.mp_payment_id = String(Math.floor(Math.random() * 9e9))
      bd.jogos.filter((j) => j.pedido_id === p.id).forEach((j) => (j.status = 'confirmado'))
      const b = bolaoDe(p.bolao_id)
      if (b.status === 'aberto' && jogosDoBolao(b.id).filter((j) => j.status === 'confirmado').length >= b.capacidade) {
        b.status = 'fechado'
        b.fechado_em = iso(AGORA())
        bd.boloes.push({ id: uuid(), numero: Math.max(...bd.boloes.map((x) => x.numero)) + 1,
          status: 'aberto', concurso: bd.cfg.concurso, descricao: bd.cfg.descricao,
          capacidade: bd.cfg.jogos_por_bolao, custo_aposta: bd.cfg.custo_aposta,
          aberto_em: iso(AGORA()), fechado_em: null, registrado_em: null })
      }
      mudou = true
    }
  }
  if (mudou) salvar()
}

/* ---------- As funções que o banco teria -------------------------------- */
const FUNCOES = {
  status_publico() {
    rodarRelogio()
    return {
      encerrado: encerrado(), prazo_apostas: bd.cfg.prazo_apostas, descricao: bd.cfg.descricao,
      concurso: bd.cfg.concurso, preco_jogo: bd.cfg.preco_jogo, jogos_por_bolao: bd.cfg.jogos_por_bolao,
      minutos_pix: bd.cfg.minutos_pix,
      boloes_abertos: bd.boloes.filter((b) => b.status === 'aberto')
        .sort((a, b) => a.numero - b.numero)
        .map((b) => ({ numero: b.numero, vagas: b.capacidade - ocupados(b.id) }))
    }
  },

  verificar_jogo({ p_dezenas }) {
    rodarRelogio()
    const d = [...p_dezenas].sort((a, b) => a - b).join('-')
    const casa = (j) => j.dezenas.join('-') === d
    return {
      valido: true, dezenas: p_dezenas,
      em_bolao_aberto: [...new Set(bd.jogos.filter((j) => casa(j) && bolaoDe(j.bolao_id).status === 'aberto'
        && (j.status === 'confirmado' || (j.status === 'reservado' && vivo(pedidoDe(j.pedido_id)))))
        .map((j) => bolaoDe(j.bolao_id).numero))],
      em_boloes_anteriores: [...new Set(bd.jogos.filter((j) => casa(j) && j.status === 'confirmado'
        && ['fechado', 'registrado'].includes(bolaoDe(j.bolao_id).status))
        .map((j) => bolaoDe(j.bolao_id).numero))]
    }
  },

  gerar_surpresinha({ p_excluir = [] }) {
    const usados = new Set([
      ...bd.jogos.filter((j) => j.status !== 'liberado').map((j) => j.dezenas.join('-')),
      ...p_excluir.map((d) => [...d].sort((a, b) => a - b).join('-'))
    ])
    for (let t = 0; t < 200; t++) {
      const s = new Set()
      while (s.size < 6) s.add(1 + Math.floor(Math.random() * 60))
      const d = [...s].sort((a, b) => a - b)
      if (!usados.has(d.join('-'))) return d
    }
    throw new Error('SURPRESINHA_FALHOU')
  },

  obter_recibo({ p_pedido }) {
    rodarRelogio()
    const p = pedidoDe(p_pedido)
    if (!p) return null
    const pa = bd.participantes.find((x) => x.id === p.participante_id)
    const b = bolaoDe(p.bolao_id)
    const doBolao = jogosDoBolao(b.id).filter((j) => j.status === 'confirmado')
    const dela = doBolao.filter((j) => pedidoDe(j.pedido_id).participante_id === p.participante_id)
    const noPrazo = p.pix_expira_em && AGORA() < new Date(p.pix_expira_em)
    return {
      pedido_id: p.id, codigo: p.codigo, status: p.status, quantidade: p.quantidade,
      preco_unitario: p.preco_unitario, valor_total: p.valor_total,
      criado_em: p.criado_em, pago_em: p.pago_em, pix_expira_em: p.pix_expira_em,
      pix_expirado: p.status !== 'pago' && (p.status !== 'aguardando_pagamento' || !noPrazo),
      pix_copia_cola: p.status === 'aguardando_pagamento' && noPrazo ? p.pix_copia_cola : null,
      pix_qr_base64: p.status === 'aguardando_pagamento' && noPrazo ? QR_FALSO : null,
      participante: { nome: pa.nome, cpf: '***.' + pa.cpf.slice(3, 6) + '.' + pa.cpf.slice(6, 9) + '-**' },
      bolao: { numero: b.numero, status: b.status, descricao: b.descricao, concurso: b.concurso,
        jogos_confirmados: doBolao.length, capacidade: b.capacidade },
      jogos: bd.jogos.filter((j) => j.pedido_id === p.id).map((j) => ({ dezenas: j.dezenas, surpresinha: j.surpresinha })),
      cota_percentual: doBolao.length ? +(100 * dela.length / doBolao.length).toFixed(2) : null,
      cupons: bd.anexos.filter((a) => a.bolao_id === b.id).map((a) => ({ caminho: a.caminho, descricao: a.descricao }))
    }
  },

  is_admin: () => true,

  admin_marcar_registrado({ p_bolao }) {
    const b = bolaoDe(p_bolao)
    if (b) { b.status = 'registrado'; b.registrado_em = iso(AGORA()); salvar() }
  },

  admin_encerrar_por_prazo() {
    if (bd.pedidos.some((p) => vivo(p))) throw new Error('HA_PAGAMENTOS_PENDENTES')
    let n = 0
    for (const b of bd.boloes.filter((x) => x.status === 'aberto')) {
      const pagos = jogosDoBolao(b.id).filter((j) => j.status === 'confirmado').length
      b.status = pagos ? 'fechado' : 'cancelado'
      b.fechado_em = iso(AGORA())
      n++
    }
    bd.cfg.prazo_apostas = iso(AGORA())
    salvar()
    return n
  }
}

export async function rpcDemo(nome, args = {}) {
  await new Promise((r) => setTimeout(r, 120))   // uma pontinha de latência, para parecer real
  if (!FUNCOES[nome]) throw new Error(`Função ${nome} não existe no modo demonstração`)
  return FUNCOES[nome](args)
}

/* ---------- Visões que o painel consulta --------------------------------- */
function visao(nome) {
  rodarRelogio()
  if (nome === 'vw_painel_boloes') {
    return bd.boloes.map((b) => {
      const js = jogosDoBolao(b.id)
      const pagos = js.filter((j) => j.status === 'confirmado').length
      const pendentes = js.filter((j) => j.status === 'reservado' && vivo(pedidoDe(j.pedido_id))).length
      const arrecadado = bd.pedidos.filter((p) => p.bolao_id === b.id && p.status === 'pago')
        .reduce((s, p) => s + p.valor_total, 0)
      const custo = pagos * b.custo_aposta
      return { ...b, jogos_pagos: pagos, jogos_pendentes: pendentes,
        vagas: b.capacidade - pagos - pendentes, arrecadado: +arrecadado.toFixed(2),
        custo_apostas: +custo.toFixed(2), ganho: +(arrecadado - custo).toFixed(2) }
    })
  }
  if (nome === 'vw_pagamentos') {
    return bd.pedidos.map((p) => {
      const pa = bd.participantes.find((x) => x.id === p.participante_id)
      return { codigo: p.codigo, status: p.status, bolao: bolaoDe(p.bolao_id).numero,
        nome: pa.nome, whatsapp: pa.whatsapp, quantidade: p.quantidade, valor_total: p.valor_total,
        criado_em: p.criado_em, pix_expira_em: p.pix_expira_em, expira_em: p.expira_em,
        pago_em: p.pago_em, mp_payment_id: p.mp_payment_id,
        segundos_restantes: Math.max(0, Math.floor((new Date(p.expira_em) - AGORA()) / 1000)) }
    })
  }
  if (nome === 'vw_jogos_relatorio') {
    const saida = []
    for (const b of bd.boloes) {
      jogosDoBolao(b.id).filter((j) => j.status === 'confirmado').forEach((j, i) => {
        const p = pedidoDe(j.pedido_id)
        saida.push({ bolao: b.numero, status_bolao: b.status, ordem: i + 1, dezenas: j.dezenas,
          surpresinha: j.surpresinha, pedido: p.codigo, pago_em: p.pago_em,
          participante: bd.participantes.find((x) => x.id === p.participante_id).nome })
      })
    }
    return saida
  }
  if (nome === 'configuracoes') return [bd.cfg]
  if (nome === 'anexos_bolao') return bd.anexos
  if (nome === 'boloes') return bd.boloes
  return []
}

/* Imita só o pedacinho do supabase-js que o painel usa. */
function consulta(tabela) {
  const filtros = []
  let ordem = null, acao = null, dados = null
  const self = {
    select: () => self,
    eq(campo, valor) { filtros.push([campo, valor]); return self },
    order(campo, o = {}) { ordem = [campo, o.ascending !== false]; return self },
    update(d) { acao = 'update'; dados = d; return self },
    insert(d) { acao = 'insert'; dados = d; return self },
    delete() { acao = 'delete'; return self },
    single() { self._unico = true; return self },
    then(ok, falha) { return self._rodar().then(ok, falha) },
    async _rodar() {
      await new Promise((r) => setTimeout(r, 90))
      try {
        if (acao === 'update') {
          visao(tabela).filter((l) => filtros.every(([c, v]) => l[c] === v)).forEach((l) => Object.assign(l, dados))
          salvar(); return { data: null, error: null }
        }
        if (acao === 'insert') {
          if (tabela === 'anexos_bolao') bd.anexos.push({ id: uuid(), criado_em: iso(AGORA()), ...dados })
          salvar(); return { data: null, error: null }
        }
        if (acao === 'delete') {
          if (tabela === 'anexos_bolao') bd.anexos = bd.anexos.filter((a) => !filtros.every(([c, v]) => a[c] === v))
          salvar(); return { data: null, error: null }
        }
        let linhas = visao(tabela).filter((l) => filtros.every(([c, v]) => l[c] === v))
        if (ordem) linhas = [...linhas].sort((a, b) =>
          (a[ordem[0]] > b[ordem[0]] ? 1 : a[ordem[0]] < b[ordem[0]] ? -1 : 0) * (ordem[1] ? 1 : -1))
        return { data: self._unico ? linhas[0] : linhas, error: null }
      } catch (e) { return { data: null, error: e } }
    }
  }
  return self
}

/* Sessão falsa: qualquer e-mail e senha entram no painel. */
let sessao = null
export const supabaseDemo = {
  auth: {
    getSession: async () => ({ data: { session: sessao } }),
    signInWithPassword: async ({ email }) => {
      if (!email) return { error: { message: 'informe o e-mail' } }
      sessao = { user: { email } }
      return { error: null }
    },
    signOut: async () => { sessao = null }
  },
  from: consulta,
  storage: {
    from: () => ({
      async upload(caminho, arquivo) {
        bd.cupons[caminho] = await new Promise((r) => {
          const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(arquivo)
        })
        salvar(); return { error: null }
      },
      remove: async (cs) => { cs.forEach((c) => delete bd.cupons[c]); salvar(); return { error: null } },
      getPublicUrl: (caminho) => ({ data: { publicUrl: bd.cupons[caminho] || '/marca/logo-bolao-certo-fundo-verde.png' } })
    })
  }
}

/* A tela da cartela chama /.netlify/functions/reservar. Aqui respondemos no lugar dela. */
const fetchOriginal = window.fetch.bind(window)
window.fetch = async (url, opcoes) => {
  if (!String(url).includes('/.netlify/functions/reservar')) return fetchOriginal(url, opcoes)
  await new Promise((r) => setTimeout(r, 400))
  const b = JSON.parse(opcoes.body)
  rodarRelogio()
  const resposta = (corpo, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

  if (encerrado()) return resposta({ codigo: 'APOSTAS_ENCERRADAS' }, 409)

  // jogo que já existe em bolão aberto é recusado, igual ao índice único do banco
  const conflitos = b.jogos.map((j) => [...j.dezenas].sort((x, y) => x - y))
    .filter((d) => bd.jogos.some((j) => j.dezenas.join('-') === d.join('-')
      && bolaoDe(j.bolao_id).status === 'aberto'
      && (j.status === 'confirmado' || (j.status === 'reservado' && vivo(pedidoDe(j.pedido_id))))))
  if (conflitos.length) return resposta({ codigo: 'JOGO_REPETIDO_NO_BOLAO', conflitos }, 409)

  // o pedido vai inteiro para o primeiro bolão que couber, senão abre um novo
  let bolao = bd.boloes.filter((x) => x.status === 'aberto').sort((x, y) => x.numero - y.numero)
    .find((x) => x.capacidade - ocupados(x.id) >= b.jogos.length)
  if (!bolao) {
    bolao = { id: uuid(), numero: Math.max(...bd.boloes.map((x) => x.numero)) + 1, status: 'aberto',
      concurso: bd.cfg.concurso, descricao: bd.cfg.descricao, capacidade: bd.cfg.jogos_por_bolao,
      custo_aposta: bd.cfg.custo_aposta, aberto_em: iso(AGORA()), fechado_em: null, registrado_em: null }
    bd.boloes.push(bolao)
  }

  let pa = bd.participantes.find((x) => x.cpf === b.cpf)
  if (!pa) { pa = { id: uuid(), nome: b.nome, whatsapp: b.whatsapp, cpf: b.cpf }; bd.participantes.push(pa) }
  else { pa.nome = b.nome; pa.whatsapp = b.whatsapp }

  const pedido = {
    id: uuid(), codigo: 'D' + String(1000 + bd.pedidos.length).slice(1), participante_id: pa.id,
    bolao_id: bolao.id, quantidade: b.jogos.length, preco_unitario: bd.cfg.preco_jogo,
    valor_total: +(b.jogos.length * bd.cfg.preco_jogo).toFixed(2), status: 'aguardando_pagamento',
    criado_em: iso(AGORA()), pago_em: null,
    pix_expira_em: iso(Date.now() + bd.cfg.minutos_pix * 6e4),
    expira_em: iso(Date.now() + (bd.cfg.minutos_pix + bd.cfg.minutos_margem) * 6e4),
    mp_payment_id: null,
    pix_copia_cola: '00020126DEMONSTRACAO-ESTE-CODIGO-NAO-E-UM-PIX-DE-VERDADE-' + uuid().replace(/-/g, ''),
    demo_paga_em: iso(Date.now() + SEGUNDOS_ATE_PAGAR * 1000)
  }
  bd.pedidos.push(pedido)
  b.jogos.forEach((j) => bd.jogos.push({ id: uuid(), pedido_id: pedido.id, bolao_id: bolao.id,
    status: 'reservado', dezenas: [...j.dezenas].sort((x, y) => x - y),
    surpresinha: !!j.surpresinha, criado_em: iso(AGORA()) }))
  salvar()
  return resposta({ pedido_id: pedido.id })
}

/* Faixa no alto da tela, para ninguém confundir com o site de verdade. */
function porFaixa() {
  const faixa = document.createElement('div')
  faixa.textContent = `MODO DEMONSTRAÇÃO · dados falsos · o Pix não é real e "cai" sozinho em ${SEGUNDOS_ATE_PAGAR}s`
  faixa.style.cssText = 'position:sticky;top:0;z-index:50;background:#d9a514;color:#3d2d00;' +
    'font:700 12px/1.4 system-ui,sans-serif;text-align:center;padding:6px 10px;letter-spacing:.02em'
  document.body.prepend(faixa)
}
// entra por import dinâmico: o DOMContentLoaded pode já ter passado
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', porFaixa)
else porFaixa()

console.info('[Bolão Certo] modo demonstração ligado. Dados falsos, nada é enviado para fora.')
