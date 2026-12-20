import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

export async function rpc(nome, args = {}) {
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw error
  return data
}

export function urlCupom(caminho) {
  return supabase.storage.from('cupons').getPublicUrl(caminho).data.publicUrl
}
