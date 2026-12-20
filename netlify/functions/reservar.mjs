// POST /.netlify/functions/reservar
// Reserva os jogos no banco e gera o Pix copia e cola no Mercado Pago.
import { db, json, mp } from '../lib/comum.mjs'

export default async (req) => {
  if (req.method !== 'POST') return json({ mensagem: 'Use POST' }, 405)
  let b
  try { b = await req.json() } catch { return json({ mensagem: 'Pedido inválido' }, 400) }
  if (!Array.isArray(b.jogos) || b.jogos.length > 100) return json({ codigo: 'QUANTIDADE_INVALIDA' }, 400)

  const { data: reserva, error } = await db.rpc('reservar_pedido', {
    p_nome: String(b.nome || '').slice(0, 120),
    p_whatsapp: String(b.whatsapp || ''),
    p_cpf: String(b.cpf || ''),
    p_nascimento: b.nascimento || null,
    p_aceite_termos: b.aceite === true,
    p_jogos: b.jogos.map((j) => ({ dezenas: j.dezenas, surpresinha: !!j.surpresinha }))
  })
  if (error) {
    let conflitos
    try { conflitos = JSON.parse(error.details) } catch {}
    return json({ codigo: error.message, mensagem: error.hint || undefined, conflitos }, 409)
  }

  try {
    const nome = String(b.nome).trim().split(/\s+/)
    const pagamento = await mp('/v1/payments', {
      method: 'POST',
      idempotencia: reserva.pedido_id,
      body: {
        transaction_amount: Number(reserva.valor_total),
        description: `Bolão Certo #${reserva.bolao_numero} Mega da Virada - pedido ${reserva.codigo}`,
        payment_method_id: 'pix',
        external_reference: reserva.pedido_id,
        notification_url: `${process.env.SITE_URL}/.netlify/functions/webhook-mp`,
        // O MP só aceita no mínimo 30 min. Quem vence antes é a nossa função cancelar-pix-vencidos.
        date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        payer: {
          email: process.env.MP_PAYER_EMAIL,
          first_name: nome[0],
          last_name: nome.slice(1).join(' ') || nome[0],
          identification: { type: 'CPF', number: String(b.cpf).replace(/\D/g, '') }
        }
      }
    })
    const t = pagamento.point_of_interaction?.transaction_data || {}
    const { error: e2 } = await db.rpc('registrar_pix', {
      p_pedido: reserva.pedido_id, p_mp_payment_id: String(pagamento.id),
      p_copia_cola: t.qr_code, p_qr_base64: t.qr_code_base64
    })
    if (e2) throw e2
    return json({ pedido_id: reserva.pedido_id })
  } catch (e) {
    console.error('Falha ao gerar Pix', e.dados || e)
    await db.rpc('marcar_pix_cancelado', { p_pedido: reserva.pedido_id }) // libera os jogos
    return json({ mensagem: 'Não consegui gerar o Pix agora. Tente de novo em instantes.' }, 502)
  }
}
