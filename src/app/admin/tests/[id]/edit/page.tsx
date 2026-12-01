import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { TestFormPage } from '@/components/admin/TestFormPage'
import type {
  Subject,
  TestQuestion,
  TestWithClasses,
  Topic,
} from '@/types/database'

export default async function EditTestPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  const [
    { data: testData },
    { data: questionsData },
    classes,
    { data: subjectsData },
    { data: topicsData },
  ] = await Promise.all([
    supabase
      .from('tests')
      .select('*, subjects(*), topics(*), test_classes(class_id)')
      .eq('id', params.id)
      .single(),
    supabase
      .from('test_questions')
      .select('*')
      .eq('test_id', params.id)
      .order('question_number', { ascending: true }),
    ensureDefaultClasses(supabase),
    supabase.from('subjects').select('*').order('name', { ascending: true }),
    supabase.from('topics').select('*').order('name', { ascending: true }),
  ])

  if (!testData) {
    notFound()
  }

  return (
    <TestFormPage
      classes={classes}
      subjects={(subjectsData ?? []) as Subject[]}
      topics={(topicsData ?? []) as Topic[]}
      initialTest={testData as unknown as TestWithClasses}
      initialQuestions={(questionsData ?? []) as TestQuestion[]}
    />
  )
}
