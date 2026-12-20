import { createClient } from '@supabase/supabase-js'

// Modo demonstração: com VITE_DEMO=1 no .env da sua máquina, o site roda com
// dados falsos em memória, sem Supabase e sem Mercado Pago. Em produção a
// variável não existe, a condição vira `false` na compilação e o Vite tira o
// arquivo src/lib/demo.js do build. Veja o cabeçalho de demo.js.
const DEMO = import.meta.env.VITE_DEMO === '1'
const demo = DEMO ? await import('./demo.js') : null

export const supabase = demo
  ? demo.supabaseDemo
  : createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

export async function rpc(nome, args = {}) {
  if (demo) return demo.rpcDemo(nome, args)
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw error
  return data
}

export function urlCupom(caminho) {
  return supabase.storage.from('cupons').getPublicUrl(caminho).data.publicUrl
}
