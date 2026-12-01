import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { TestsManager } from '@/components/admin/TestsManager'
import type {
  Subject,
  TestWithClasses,
  Topic,
} from '@/types/database'

export default async function AdminTestsPage() {
  const supabase = await createClient()

  const [
    { data: testsData },
    classes,
    { data: subjectsData },
    { data: topicsData },
  ] = await Promise.all([
    supabase
      .from('tests')
      .select('*, subjects(*), topics(*), test_classes(class_id)')
      .order('created_at', { ascending: false }),
    ensureDefaultClasses(supabase),
    supabase.from('subjects').select('*').order('name', { ascending: true }),
    supabase.from('topics').select('*').order('name', { ascending: true }),
  ])

  return (
    <TestsManager
      initialTests={(testsData ?? []) as unknown as TestWithClasses[]}
      classes={classes}
      subjects={(subjectsData ?? []) as Subject[]}
      topics={(topicsData ?? []) as Topic[]}
    />
  )
}
