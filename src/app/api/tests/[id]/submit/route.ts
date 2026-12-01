import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function normalizeAnswer(val: string): string {
  return val.trim().replace(/\s+/g, '').toLowerCase()
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const testId = params.id
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'İcazə yoxdur' }, { status: 401 })
    }

    const body = await req.json()
    const answers: Record<string, string> = body.answers ?? {}

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const adminDb = serviceKey
      ? createSupabaseAdmin(supabaseUrl, serviceKey)
      : supabase

    const [{ data: test, error: testErr }, { data: questions, error: questionsErr }] =
      await Promise.all([
        adminDb.from('tests').select('*').eq('id', testId).single(),
        adminDb
          .from('test_questions')
          .select('*')
          .eq('test_id', testId)
          .order('question_number', { ascending: true }),
      ])

    if (testErr || !test) {
      return NextResponse.json(
        { error: testErr?.message ? `Test tapılmadı: ${testErr.message}` : 'Test tapılmadı' },
        { status: 404 }
      )
    }

    if (questionsErr) {
      return NextResponse.json(
        { error: `Suallar yüklənmədi: ${questionsErr.message}` },
        { status: 500 }
      )
    }

    const questionList = questions ?? []

    let totalScore = 0
    let maxScore = 0
    let correctCount = 0

    for (const q of questionList) {
      const pts = Number(q.points) || 0
      maxScore += pts
      const studentAns = answers[String(q.question_number)] ?? ''
      if (
        studentAns &&
        normalizeAnswer(studentAns) === normalizeAnswer(q.correct_answer)
      ) {
        totalScore += pts
        correctCount += 1
      }
    }

    totalScore = Number(totalScore.toFixed(2))
    maxScore = Number(maxScore.toFixed(2)) || 100
    const nowIso = new Date().toISOString()

    // Save attempt
    const { error: attemptErr } = await adminDb.from('test_attempts').upsert(
      {
        test_id: testId,
        student_id: user.id,
        started_at: nowIso,
        answers,
        score: totalScore,
        submitted_at: nowIso,
      },
      { onConflict: 'test_id,student_id' }
    )

    if (attemptErr) {
      return NextResponse.json(
        { error: `Cəhd yadda saxlanılmadı: ${attemptErr.message}` },
        { status: 500 }
      )
    }

    // Save to test_results so it appears in Nəticələr
    const { error: resultErr } = await adminDb.from('test_results').upsert(
      {
        test_id: testId,
        student_id: user.id,
        score: totalScore,
        max_score: maxScore,
        test_date: nowIso.slice(0, 10),
        note: `${correctCount}/${questionList.length} düz cavab`,
      },
      { onConflict: 'student_id,test_id' }
    )

    if (resultErr) {
      return NextResponse.json(
        { error: `Nəticə yadda saxlanılmadı: ${resultErr.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      score: totalScore,
      max_score: maxScore,
      correct_count: correctCount,
      total_questions: questions.length,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server xətası' },
      { status: 500 }
    )
  }
}
