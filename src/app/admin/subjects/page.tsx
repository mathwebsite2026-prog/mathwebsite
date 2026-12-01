import { createClient } from '@/lib/supabase/server'
import { SubjectsManager } from '@/components/admin/SubjectsManager'
import type { Subject, Topic } from '@/types/database'

export default async function AdminSubjectsPage() {
  const supabase = await createClient()

  const [{ data: subjectsData }, { data: topicsData }] = await Promise.all([
    supabase.from('subjects').select('*').order('created_at', { ascending: true }),
    supabase.from('topics').select('*').order('created_at', { ascending: true }),
  ])

  return (
    <SubjectsManager
      initialSubjects={(subjectsData ?? []) as Subject[]}
      initialTopics={(topicsData ?? []) as Topic[]}
    />
  )
}
