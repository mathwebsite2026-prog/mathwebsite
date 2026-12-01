import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TestRunner } from '@/components/student/TestRunner'
import type { Test, TestAttempt } from '@/types/database'

export default async function StudentTestDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: test } = await supabase
    .from('tests')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!test) {
    notFound()
  }

  let signedPdfUrl: string | null = null
  if (test.pdf_path) {
    const { data } = await supabase.storage
      .from('tests')
      .createSignedUrl(test.pdf_path, 60 * 60 * 3)
    signedPdfUrl = data?.signedUrl ?? null
  }

  let existingAttempt: TestAttempt | null = null
  if (user) {
    const { data: attempt } = await supabase
      .from('test_attempts')
      .select('*')
      .eq('test_id', test.id)
      .eq('student_id', user.id)
      .maybeSingle()
    existingAttempt = attempt as TestAttempt | null
  }

  return (
    <TestRunner
      test={test as Test}
      pdfUrl={signedPdfUrl}
      initialAttempt={existingAttempt}
    />
  )
}
