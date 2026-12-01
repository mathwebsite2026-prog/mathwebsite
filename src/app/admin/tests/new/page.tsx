import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { TestFormPage } from '@/components/admin/TestFormPage'
import type { Subject, Topic } from '@/types/database'

export default async function NewTestPage() {
  const supabase = await createClient()

  const [classes, { data: subjectsData }, { data: topicsData }] =
    await Promise.all([
      ensureDefaultClasses(supabase),
      supabase.from('subjects').select('*').order('name', { ascending: true }),
      supabase.from('topics').select('*').order('name', { ascending: true }),
    ])

  return (
    <TestFormPage
      classes={classes}
      subjects={(subjectsData ?? []) as Subject[]}
      topics={(topicsData ?? []) as Topic[]}
    />
  )
}
