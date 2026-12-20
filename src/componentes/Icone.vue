<!--
  Ícones do Bolão Certo, desenhados na paleta da marca.
  Uso: <Icone nome="surpresinha" />   ·   tamanho pelo CSS (font-size do botão)
  Os coloridos (surpresinha, pagamento) têm cores fixas da marca.
  Os demais usam currentColor e acompanham a cor do texto onde estão.
-->
<template>
  <svg class="icone" :class="{ 'icone-colorido': COLORIDOS.includes(nome) }" viewBox="0 0 24 24"
       aria-hidden="true" focusable="false" v-html="DESENHOS[nome]" />
</template>

<script setup>
defineProps({ nome: { type: String, required: true } })

const COLORIDOS = ['surpresinha', 'pagamento', 'bolinha']

// Traço padrão dos ícones de uma cor só
const T = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'

const DESENHOS = {
  // Caixa surpresa: tampa no verde da marca, corpo dourado, fita e faíscas no amarelo do símbolo
  surpresinha: `
    <path d="M12 .8v2.2M5.2 2.6l1.5 1.8M18.8 2.6l-1.5 1.8" stroke="#ffd34d" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <circle cx="12" cy="6.6" r="3.1" fill="#1f9d5a"/>
    <circle cx="10.9" cy="5.6" r="1" fill="#fff" fill-opacity=".45"/>
    <rect x="4.8" y="13" width="14.4" height="9" rx="1.8" fill="#d9a514"/>
    <path d="M12 8.6 21.8 11.6 12 14.6 2.2 11.6Z" fill="#137a43"/>
    <path d="M12 14.6v7.4" stroke="#ffd34d" stroke-width="1.8" fill="none"/>`,

  // Pagamento confirmado: cédula verde, moeda dourada e o selo de check da marca
  pagamento: `
    <rect x="1.8" y="5.4" width="20.4" height="12.4" rx="2.4" fill="#e6f6ed" stroke="#1f9d5a" stroke-width="1.5"/>
    <circle cx="12" cy="11.6" r="3.2" fill="#d9a514"/>
    <path d="M5.4 9.2v4.8M18.6 9.2v4.8" stroke="#1f9d5a" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <circle cx="18" cy="18" r="5.1" fill="#137a43" stroke="#fff" stroke-width="1.6"/>
    <path d="m15.8 18.1 1.6 1.6 2.9-3.4" fill="none" stroke="#ffd34d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Seta de voltar, no mesmo desenho do ícone original
  voltar: `<path d="M10.2 4.1 2.6 11.1l7.6 7v-4.3c4.7-.2 7.8 1.5 9.6 5.3.9-7.1-2.3-10.7-9.6-11Z" fill="currentColor"/>`,

  copiar: `
    <rect x="3.5" y="6.6" width="12.5" height="13.9" rx="2.5" ${T}/>
    <path d="M8.2 6.6v-.7a2.4 2.4 0 0 1 2.4-2.4h7.5a2.4 2.4 0 0 1 2.4 2.4v8.9a2.4 2.4 0 0 1-2.4 2.4H16" ${T}/>`,

  baixar: `<path d="M12 3.6v11.2m0 0-4.3-4.3M12 14.8l4.3-4.3M3.8 17.2v1.8a2.4 2.4 0 0 0 2.4 2.4h11.6a2.4 2.4 0 0 0 2.4-2.4v-1.8" ${T}/>`,

  compartilhar: `
    <circle cx="18" cy="5.5" r="2.9" ${T}/><circle cx="6" cy="12" r="2.9" ${T}/>
    <circle cx="18" cy="18.5" r="2.9" ${T}/><path d="m8.6 10.6 6.8-3.6m0 10.1-6.8-3.6" ${T}/>`,

  relogio: `<circle cx="12" cy="12.8" r="8.4" ${T}/><path d="M12 8.2v4.6l3 2M9 2.6h6" ${T}/>`,

  atualizar: `<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" ${T}/><path d="M20.6 3.6v5.4h-5.4" ${T}/>`,

  pdf: `
    <path d="M14 2.8H7.4A2.4 2.4 0 0 0 5 5.2v13.6a2.4 2.4 0 0 0 2.4 2.4h9.2a2.4 2.4 0 0 0 2.4-2.4V7.8Z" ${T}/>
    <path d="M14 2.8v5h5M8.6 13h6.8M8.6 16.6h4.4" ${T}/>`,

  anexo: `<path d="M19.1 10.3 11 18.4a4.4 4.4 0 0 1-6.2-6.2l8.1-8.1a2.9 2.9 0 0 1 4.1 4.1l-8.1 8.1a1.5 1.5 0 0 1-2-2l7.4-7.4" ${T}/>`,

  lixeira: `
    <path d="M4 6.4h16M9.4 6.4V4.6a1.4 1.4 0 0 1 1.4-1.4h2.4a1.4 1.4 0 0 1 1.4 1.4v1.8" ${T}/>
    <path d="M6.4 6.4 7.3 19a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.9-12.6M10.4 10.4v6.4M13.6 10.4v6.4" ${T}/>`,

  sair: `
    <path d="M9.6 20.4H5.8A2.4 2.4 0 0 1 3.4 18V6A2.4 2.4 0 0 1 5.8 3.6h3.8" ${T}/>
    <path d="M15.6 16.4 20 12l-4.4-4.4M20 12H9.4" ${T}/>`,

  alerta: `<path d="M12 3.6 1.9 20.4h20.2Z" ${T}/><path d="M12 9.6v4.4M12 17.4h.01" ${T}/>`,

  check: `<path d="m4.6 12.6 5 5 9.8-10.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,

  limpar: `<circle cx="12" cy="12" r="8.6" ${T}/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" ${T}/>`,

  pix: `<path d="M12 2.6 21.4 12 12 21.4 2.6 12Z" ${T}/><path d="M8.4 8.4 12 12l3.6-3.6M8.4 15.6 12 12l3.6 3.6" ${T}/>`,

  painel: `
    <rect x="3.2" y="3.2" width="7.4" height="7.4" rx="1.7" ${T}/><rect x="13.4" y="3.2" width="7.4" height="7.4" rx="1.7" ${T}/>
    <rect x="3.2" y="13.4" width="7.4" height="7.4" rx="1.7" ${T}/><rect x="13.4" y="13.4" width="7.4" height="7.4" rx="1.7" ${T}/>`,

  ajustes: `<path d="M5 3.6v6.2M5 14v6.4M12 3.6v3.2M12 11v9.4M19 3.6v9.2M19 17v3.4" ${T}/>
    <path d="M2.6 11.9h4.8M9.6 8.9h4.8M16.6 14.9h4.8" ${T}/>`,

  cadeado: `<rect x="4.4" y="10.4" width="15.2" height="10.4" rx="2.4" ${T}/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8" ${T}/>`,

  whatsapp: `<path d="M3.4 20.6 4.9 16A8.3 8.3 0 1 1 8 19.1Z" ${T}/><path d="M8.9 9.1c0 3 2 5 5 5 1 0 1.4-.4 1.4-1.2l-1.6-1-1 1c-1-.4-1.8-1.2-2.2-2.2l1-1-1-1.6c-.8 0-1.6.4-1.6 1Z" fill="currentColor" stroke="none"/>`
}
</script>
