import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { dataHora, dezena, reais } from './formato.js'

// Folha para levar à lotérica: um jogo por linha, números grandes e caixinha para marcar
export function pdfJogos(bolao, jogos) {
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.setTextColor(19, 122, 67)
  doc.text(`Bolão Certo · bolão #${bolao.numero} · Mega da Virada${bolao.concurso ? ' · concurso ' + bolao.concurso : ''}`, 14, 18)
  doc.setFontSize(10)
  doc.setTextColor(95, 107, 100)
  doc.text(`${jogos.length} jogos pagos · gerado em ${dataHora(new Date())}`, 14, 25)
  autoTable(doc, {
    startY: 31,
    head: [['Feito', 'Jogo', 'Dezenas', 'Participante']],
    body: jogos.map((j) => ['', j.ordem, j.dezenas.map(dezena).join('   '), j.participante]),
    styles: { fontSize: 11, cellPadding: 3, valign: 'middle' },
    columnStyles: { 0: { cellWidth: 14 }, 1: { cellWidth: 14, halign: 'center' }, 2: { fontSize: 15, fontStyle: 'bold' } },
    headStyles: { fillColor: [19, 122, 67], textColor: [255, 255, 255] },
    didDrawCell: (d) => {
      if (d.section === 'body' && d.column.index === 0) doc.rect(d.cell.x + 4, d.cell.y + d.cell.height / 2 - 3, 6, 6)
    }
  })
  doc.save(`bolao-certo-${bolao.numero}-jogos.pdf`)
}

export function pdfPagamentos(boloes, pagamentos) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const soma = (k) => boloes.reduce((s, b) => s + Number(b[k] || 0), 0)
  doc.setFontSize(16)
  doc.setTextColor(19, 122, 67)
  doc.text('Bolão Certo · relatório de pagamentos', 14, 18)
  doc.setFontSize(11)
  doc.setTextColor(95, 107, 100)
  doc.text(`Arrecadado ${reais(soma('arrecadado'))} · custo das apostas ${reais(soma('custo_apostas'))} · seu ganho ${reais(soma('ganho'))}`, 14, 26)
  autoTable(doc, {
    startY: 32,
    head: [['Bolão', 'Status', 'Jogos pagos', 'Pendentes', 'Arrecadado', 'Custo apostas', 'Ganho']],
    body: boloes.map((b) => [`#${b.numero}`, b.status, b.jogos_pagos, b.jogos_pendentes, reais(b.arrecadado), reais(b.custo_apostas), reais(b.ganho)]),
    headStyles: { fillColor: [19, 122, 67], textColor: [255, 255, 255] }
  })
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Pedido', 'Bolão', 'Participante', 'WhatsApp', 'Jogos', 'Valor', 'Status', 'Pago em', 'ID Mercado Pago']],
    body: pagamentos.map((p) => [p.codigo, `#${p.bolao}`, p.nome, p.whatsapp, p.quantidade, reais(p.valor_total), p.status, dataHora(p.pago_em), p.mp_payment_id || '']),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [95, 107, 100], textColor: [255, 255, 255] }
  })
  doc.save('bolao-certo-pagamentos.pdf')
}
