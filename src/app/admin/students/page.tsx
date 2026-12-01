import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { StudentsManager } from '@/components/admin/StudentsManager'
import type { ProfileWithClass } from '@/types/database'

export default async function AdminStudentsPage() {
  const supabase = await createClient()

  const [{ data: studentsData }, classes] = await Promise.all([
    supabase
      .from('profiles')
      .select('*, classes(*)')
      .eq('role', 'student')
      .order('created_at', { ascending: false }),
    ensureDefaultClasses(supabase),
  ])

  return (
    <StudentsManager
      initialStudents={(studentsData ?? []) as unknown as ProfileWithClass[]}
      classes={classes}
    />
  )
}
