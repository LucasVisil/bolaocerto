export const reais = (v) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const dataHora = (v) =>
  v ? new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—'

export const dezena = (n) => String(n).padStart(2, '0')

export const soDigitos = (t) => String(t || '').replace(/\D/g, '')

export function mascaraCpf(t) {
  const d = soDigitos(t).slice(0, 11)
  let r = d.slice(0, 3)
  if (d.length > 3) r += '.' + d.slice(3, 6)
  if (d.length > 6) r += '.' + d.slice(6, 9)
  if (d.length > 9) r += '-' + d.slice(9)
  return r
}

export function mascaraWhats(t) {
  const d = soDigitos(t).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function cpfValido(c) {
  const d = soDigitos(c)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  for (const n of [9, 10]) {
    let s = 0
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i)
    const r = ((s * 10) % 11) % 10
    if (r !== Number(d[n])) return false
  }
  return true
}

export function idade(nascimento) {
  if (!nascimento) return 0
  const n = new Date(nascimento + 'T12:00:00'), h = new Date()
  let a = h.getFullYear() - n.getFullYear()
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--
  return a
}

// Mensagens amigáveis para os erros do banco
const MENSAGENS = {
  APOSTAS_ENCERRADAS: 'As apostas deste bolão já foram encerradas.',
  TERMOS_NAO_ACEITOS: 'É preciso aceitar os termos para continuar.',
  CPF_INVALIDO: 'CPF inválido. Confira os números.',
  MENOR_DE_IDADE: 'É preciso ter 18 anos ou mais para participar.',
  QUANTIDADE_INVALIDA: 'Quantidade de jogos inválida para um pedido.',
  JOGO_INVALIDO: 'Um dos jogos não tem 6 números válidos.',
  JOGO_DUPLICADO_NO_PEDIDO: 'Você colocou o mesmo jogo duas vezes.',
  JOGO_REPETIDO_NO_BOLAO: 'Alguém acabou de escolher um jogo igual neste bolão. Troque pelo menos 1 número.',
  SURPRESINHA_FALHOU: 'Não consegui gerar a surpresinha. Tente de novo.'
}
export const mensagemErro = (e) => MENSAGENS[e?.message] || MENSAGENS[e?.codigo] || e?.mensagem || e?.message || 'Algo deu errado. Tente de novo.'
