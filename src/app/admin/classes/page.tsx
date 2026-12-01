import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { ClassesManager, type ClassWithCount } from '@/components/admin/ClassesManager'

export default async function AdminClassesPage() {
  const supabase = await createClient()

  const [classes, { data: studentsData }] = await Promise.all([
    ensureDefaultClasses(supabase),
    supabase.from('profiles').select('class_id').eq('role', 'student'),
  ])

  const counts = new Map<string, number>()
  for (const row of (studentsData ?? []) as { class_id: string | null }[]) {
    if (row.class_id) {
      counts.set(row.class_id, (counts.get(row.class_id) ?? 0) + 1)
    }
  }

  const initialClasses: ClassWithCount[] = classes.map((cls) => ({
    ...cls,
    student_count: counts.get(cls.id) ?? 0,
  }))

  return <ClassesManager initialClasses={initialClasses} />
}
