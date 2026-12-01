import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'

type ProfileRow = Database['public']['Tables']['profiles']['Row']

export const getCurrentProfile = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('id, first_name, last_name, login, role, status, class_id, phone, created_at')
    .eq('id', user.id)
    .single()

  const profile = data as ProfileRow | null

  if (!profile || profile.status !== 'active') return null

  return { user, profile }
})

export async function requireAdmin() {
  const session = await getCurrentProfile()
  if (!session) redirect('/login')
  if (session.profile.role !== 'admin') redirect('/student/dashboard')
  return session
}

export async function requireStudent() {
  const session = await getCurrentProfile()
  if (!session) redirect('/login')
  if (session.profile.role !== 'student') redirect('/admin/dashboard')
  return session
}
