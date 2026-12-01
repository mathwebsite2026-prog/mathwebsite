import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { LandingPage } from '@/components/home/LandingPage'

export const metadata: Metadata = {
  title: 'MathEdu — Zeynəb Əliyeva | Riyaziyyat Tədris Platforması',
  description:
    'Riyaziyyatı anla, gələcəyini qur! Zeynəb Əliyeva ilə məktəb proqramı, abituriyent, DİM və MHM hazırlığı.',
}

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let initialUser: {
    firstName: string
    lastName: string
    role: 'admin' | 'student'
  } | null = null

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('first_name, last_name, role')
      .eq('id', user.id)
      .single()

    if (profile) {
      initialUser = {
        firstName: profile.first_name,
        lastName: profile.last_name,
        role: profile.role as 'admin' | 'student',
      }
    }
  }

  return <LandingPage initialUser={initialUser} />
}
