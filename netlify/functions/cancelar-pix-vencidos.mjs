// Roda a cada minuto: cancela no Mercado Pago os Pix que passaram da validade,
// para que o banco do participante recuse o pagamento como Pix inválido.
import { db, mp, processarPagamento } from '../lib/comum.mjs'

export const config = { schedule: '* * * * *' }

export default async () => {
  const { data: vencidos, error } = await db.rpc('pix_para_cancelar')
  if (error) { console.error(error); return }
  for (const v of vencidos) {
    try {
      const pagamento = await mp(`/v1/payments/${v.mp_payment_id}`, { method: 'PUT', body: { status: 'cancelled' } })
      if (pagamento.status === 'cancelled') await db.rpc('marcar_pix_cancelado', { p_pedido: v.pedido_id })
    } catch (e) {
      // Se não deu para cancelar, pode ser que tenha acabado de ser pago: confere
      try {
        const pagamento = await mp(`/v1/payments/${v.mp_payment_id}`)
        if (pagamento.status === 'approved') await processarPagamento(pagamento)
        else if (pagamento.status === 'cancelled') await db.rpc('marcar_pix_cancelado', { p_pedido: v.pedido_id })
      } catch (e2) { console.error('Falha ao cancelar', v.pedido_id, e2.dados || e2) }
    }
  }
  await db.rpc('expirar_reservas')
}
