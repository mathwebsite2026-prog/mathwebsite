import { createClient } from '@/lib/supabase/server'
import { StudentMaterialsView } from '@/components/student/StudentMaterialsView'
import type { MaterialWithClasses, Subject } from '@/types/database'

export default async function StudentMaterialsPage() {
  const supabase = await createClient()

  const [{ data: materialsData }, { data: subjectsData }] = await Promise.all([
    supabase
      .from('materials')
      .select('*, subjects(*), topics(*), material_classes(class_id)')
      .order('created_at', { ascending: false }),
    supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ])

  return (
    <StudentMaterialsView
      materials={(materialsData ?? []) as unknown as MaterialWithClasses[]}
      subjects={(subjectsData ?? []) as Subject[]}
    />
  )
}
