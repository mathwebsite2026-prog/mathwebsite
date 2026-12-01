import { createClient } from '@/lib/supabase/server'
import { StudentTestsView } from '@/components/student/StudentTestsView'
import type { Subject, TestWithClasses } from '@/types/database'

export default async function StudentTestsPage() {
  const supabase = await createClient()

  const [{ data: testsData }, { data: subjectsData }] = await Promise.all([
    supabase
      .from('tests')
      .select('*, subjects(*), topics(*), test_classes(class_id)')
      .order('created_at', { ascending: false }),
    supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ])

  return (
    <StudentTestsView
      tests={(testsData ?? []) as unknown as TestWithClasses[]}
      subjects={(subjectsData ?? []) as Subject[]}
    />
  )
}
