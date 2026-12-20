// Mercado Pago avisa aqui quando um pagamento muda.
// Configure a URL e a "assinatura secreta" em Suas integrações > Webhooks (evento: Pagamentos).
import crypto from 'node:crypto'
import { json, mp, processarPagamento } from '../lib/comum.mjs'

function assinaturaValida(req, dataId) {
  const segredo = process.env.MP_WEBHOOK_SECRET
  if (!segredo) return true
  const partes = Object.fromEntries((req.headers.get('x-signature') || '').split(',').map((p) => p.trim().split('=')))
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId
  const manifesto = `id:${id};request-id:${req.headers.get('x-request-id') || ''};ts:${partes.ts};`
  const esperado = crypto.createHmac('sha256', segredo).update(manifesto).digest('hex')
  return partes.v1 && esperado.length === partes.v1.length &&
    crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(partes.v1))
}

export default async (req) => {
  const url = new URL(req.url)
  const corpo = await req.json().catch(() => ({}))
  const dataId = url.searchParams.get('data.id') || corpo?.data?.id
  const tipo = url.searchParams.get('type') || corpo?.type
  if (!dataId || (tipo && tipo !== 'payment')) return json({ ok: true })
  if (!assinaturaValida(req, String(dataId))) return json({ erro: 'assinatura' }, 401)

  try {
    // Nunca confia no corpo do aviso: busca o pagamento direto no MP
    const pagamento = await mp(`/v1/payments/${encodeURIComponent(dataId)}`)
    const resultado = await processarPagamento(pagamento)
    return json({ ok: true, resultado })
  } catch (e) {
    console.error('Webhook falhou', e.dados || e)
    return json({ erro: 'falha' }, 500) // o MP tenta de novo
  }
}
