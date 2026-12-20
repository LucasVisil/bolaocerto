import { createClient } from '@supabase/supabase-js'

export const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
})

export const json = (corpo, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

const MP = 'https://api.mercadopago.com'

export async function mp(caminho, { method = 'GET', body, idempotencia } = {}) {
  const resp = await fetch(MP + caminho, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      ...(idempotencia ? { 'X-Idempotency-Key': idempotencia } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const dados = await resp.json().catch(() => ({}))
  if (!resp.ok) throw Object.assign(new Error(`Mercado Pago ${resp.status}`), { dados })
  return dados
}

// Confere no Mercado Pago e confirma no banco. Usado pelo webhook e pela limpeza.
export async function processarPagamento(pagamento) {
  const pedidoId = pagamento.external_reference
  if (!pedidoId || pagamento.status !== 'approved') return 'ignorado'
  const { data: pedido } = await db.from('pedidos').select('valor_total').eq('id', pedidoId).single()
  if (!pedido) return 'pedido_inexistente'
  if (Math.abs(Number(pagamento.transaction_amount) - Number(pedido.valor_total)) > 0.009) {
    console.error('Valor diferente do pedido', pedidoId, pagamento.transaction_amount, pedido.valor_total)
    return 'valor_divergente'
  }
  const { data, error } = await db.rpc('confirmar_pagamento', { p_pedido: pedidoId, p_mp_payment_id: String(pagamento.id) })
  if (error) throw error
  return data
}
