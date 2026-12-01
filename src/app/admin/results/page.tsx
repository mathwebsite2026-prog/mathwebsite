import { createClient } from '@/lib/supabase/server'
import { ResultsManager } from '@/components/admin/ResultsManager'
import type {
  Class,
  ProfileWithClass,
  Test,
  TestResultFull,
} from '@/types/database'

export default async function AdminResultsPage() {
  const supabase = await createClient()

  const [
    { data: resultsData },
    { data: studentsData },
    { data: testsData },
    { data: classesData },
  ] = await Promise.all([
    supabase
      .from('test_results')
      .select(
        '*, profiles(first_name, last_name, login, class_id), tests(title, subjects(name))'
      )
      .order('test_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('*, classes(*)')
      .eq('role', 'student')
      .order('first_name', { ascending: true }),
    supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase.from('classes').select('*').order('name', { ascending: true }),
  ])

  return (
    <ResultsManager
      initialResults={(resultsData ?? []) as unknown as TestResultFull[]}
      students={(studentsData ?? []) as unknown as ProfileWithClass[]}
      tests={(testsData ?? []) as Test[]}
      classes={(classesData ?? []) as Class[]}
    />
  )
}
