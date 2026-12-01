import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import {
  ClassesManager,
  type ClassStudent,
  type ClassWithCount,
} from '@/components/admin/ClassesManager'

export default async function AdminClassesPage() {
  const supabase = await createClient()

  const [classes, { data: studentsData }] = await Promise.all([
    ensureDefaultClasses(supabase),
    supabase
      .from('profiles')
      .select('id, first_name, last_name, login, phone, class_id, status')
      .eq('role', 'student')
      .order('first_name', { ascending: true }),
  ])

  const studentsByClass = new Map<string, ClassStudent[]>()
  for (const row of (studentsData ?? []) as (ClassStudent & {
    class_id: string | null
  })[]) {
    if (row.class_id) {
      const list = studentsByClass.get(row.class_id) ?? []
      list.push({
        id: row.id,
        first_name: row.first_name,
        last_name: row.last_name,
        login: row.login,
        phone: row.phone ?? null,
        status: row.status,
      })
      studentsByClass.set(row.class_id, list)
    }
  }

  const initialClasses: ClassWithCount[] = classes.map((cls) => {
    const classStudents = studentsByClass.get(cls.id) ?? []
    return {
      ...cls,
      student_count: classStudents.length,
      students: classStudents,
    }
  })

  return <ClassesManager initialClasses={initialClasses} />
}
