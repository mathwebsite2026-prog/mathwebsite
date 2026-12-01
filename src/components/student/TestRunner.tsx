'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { MathSymbolKeyboard } from '@/components/shared/MathSymbolKeyboard'
import { Button, Card, Input, Badge } from '@/components/ui'
import type { Test, TestAttempt } from '@/types/database'

interface TestRunnerProps {
  test: Test
  pdfUrl: string | null
  initialAttempt: TestAttempt | null
}

const OPTIONS = ['A', 'B', 'C', 'D', 'E'] as const

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function TestRunner({ test, pdfUrl, initialAttempt }: TestRunnerProps) {
  const storageKey = `test_answers_${test.id}`

  const [startedAt, setStartedAt] = useState<string | null>(
    initialAttempt?.started_at ?? null
  )
  const [submitted, setSubmitted] = useState<boolean>(
    !!initialAttempt?.submitted_at
  )
  const [result, setResult] = useState<{
    score: number
    max_score: number
    correct_count?: number
    total_questions?: number
  } | null>(
    initialAttempt?.submitted_at
      ? { score: initialAttempt.score ?? 0, max_score: 100 }
      : null
  )

  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    if (initialAttempt?.answers && Object.keys(initialAttempt.answers).length > 0) {
      return initialAttempt.answers
    }
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(storageKey)
        if (saved) return JSON.parse(saved)
      } catch {
        // ignore
      }
    }
    return {}
  })

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (!initialAttempt?.started_at) return (test.duration_minutes || 60) * 60
    const endMs =
      new Date(initialAttempt.started_at).getTime() +
      (test.duration_minutes || 60) * 60 * 1000
    return Math.max(0, Math.floor((endMs - Date.now()) / 1000))
  })

  const [zoom, setZoom] = useState(100)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [activeMathQ, setActiveMathQ] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (submitting || submitted) return

      setSubmitting(true)
      setError('')
      try {
        const res = await fetch(`/api/tests/${test.id}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Xəta baş verdi')
        setResult(data)
        setSubmitted(true)
        setSheetOpen(false)
        if (typeof window !== 'undefined') {
          localStorage.removeItem(storageKey)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Göndərmə xətası')
        if (!auto) {
          setSheetOpen(false)
        }
      } finally {
        setSubmitting(false)
      }
    },
    [answers, storageKey, submitted, submitting, test.id]
  )

  useEffect(() => {
    if (!startedAt || submitted) return
    const endMs =
      new Date(startedAt).getTime() + (test.duration_minutes || 60) * 60 * 1000

    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((endMs - Date.now()) / 1000))
      setRemainingSeconds(diff)
      if (diff <= 0) {
        clearInterval(interval)
        handleSubmit(true)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [startedAt, submitted, test.duration_minutes, handleSubmit])

  async function handleStart() {
    const nowIso = new Date().toISOString()
    setStartedAt(nowIso)
    setRemainingSeconds((test.duration_minutes || 60) * 60)

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      await supabase.from('test_attempts').upsert(
        {
          test_id: test.id,
          student_id: user.id,
          started_at: nowIso,
          submitted_at: null,
          score: null,
          answers: {},
        },
        { onConflict: 'test_id,student_id' }
      )
    }
  }

  function updateAnswer(qNum: number, val: string) {
    setAnswers((prev) => {
      const next = { ...prev }
      if (val === '') {
        delete next[String(qNum)]
      } else {
        next[String(qNum)] = val
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem(storageKey, JSON.stringify(next))
      }
      return next
    })
  }

  // Group closed questions in chunks of 10 (like the sample image)
  const closedCount = test.closed_questions || 0
  const openCount = test.open_questions || 0
  const closedChunks: number[][] = []
  for (let i = 1; i <= closedCount; i += 10) {
    const chunk: number[] = []
    for (let j = i; j < i + 10 && j <= closedCount; j++) {
      chunk.push(j)
    }
    closedChunks.push(chunk)
  }

  const openNumbers = Array.from(
    { length: openCount },
    (_, idx) => closedCount + idx + 1
  )

  const answerSheetContent = (
    <div className="space-y-5">
      {/* Qapalı suallar - 10-luq bloklar */}
      {closedChunks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {closedChunks.map((chunk, cIdx) => (
            <div
              key={cIdx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-100 py-2 text-center text-xs font-bold text-slate-700">
                <div>№</div>
                {OPTIONS.map((opt) => (
                  <div key={opt}>{opt}</div>
                ))}
              </div>
              <div className="divide-y divide-slate-100">
                {chunk.map((qNum) => {
                  const selected = answers[String(qNum)] ?? ''
                  return (
                    <div
                      key={qNum}
                      className="grid grid-cols-6 items-center py-1.5 text-center"
                    >
                      <div className="text-xs font-bold text-slate-700">
                        {qNum}
                      </div>
                      {OPTIONS.map((opt) => {
                        const isSelected = selected === opt
                        return (
                          <div key={opt} className="flex justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateAnswer(qNum, isSelected ? '' : opt)
                              }
                              aria-label={`Sual ${qNum} variant ${opt}`}
                              className={`h-6 w-6 rounded-full border-2 transition-all ${
                                isSelected
                                  ? 'border-indigo-600 bg-indigo-600 shadow-sm'
                                  : 'border-slate-400 bg-white hover:border-indigo-400'
                              }`}
                            />
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Açıq suallar */}
      {openNumbers.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white">
            <span>✏️</span>
            <span>Açıq Suallar</span>
          </div>
          <div className="divide-y divide-slate-100 p-3 space-y-3">
            {openNumbers.map((qNum, idx) => (
              <div key={qNum} className="pt-2 first:pt-0 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                    {idx + 1}.
                  </span>
                  <Input
                    value={answers[String(qNum)] ?? ''}
                    onChange={(e) => updateAnswer(qNum, e.target.value)}
                    placeholder={`Sual ${qNum} cavabı...`}
                    className="h-9 text-sm"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setActiveMathQ(activeMathQ === qNum ? null : qNum)
                    }
                  >
                    √π
                  </Button>
                </div>
                {activeMathQ === qNum && (
                  <MathSymbolKeyboard
                    compact
                    onInsert={(sym) =>
                      updateAnswer(qNum, (answers[String(qNum)] ?? '') + sym)
                    }
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2">
        <Button
          onClick={() => handleSubmit(false)}
          disabled={submitting}
          className="w-full"
        >
          {submitting ? 'Yoxlanılır...' : 'Testi bitir'}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <Header
        title={test.title}
        actions={
          startedAt && !submitted ? (
            <Badge
              variant={remainingSeconds < 300 ? 'warning' : 'default'}
              className="px-3 py-1.5 text-sm font-mono font-bold"
            >
              ⏱ {formatTime(remainingSeconds)}
            </Badge>
          ) : undefined
        }
      />

      <PageContent>
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {submitted && result ? (
          <Card className="mx-auto max-w-lg p-8 text-center">
            <div className="mb-3 text-4xl">🎉</div>
            <h2 className="mb-2 text-xl font-bold text-slate-900">
              Test tamamlandı!
            </h2>
            <p className="mb-4 text-sm text-slate-600">
              Sizin nəticəniz avtomatik olaraq hesablandı və nəticələr bölməsinə
              əlavə edildi.
            </p>
            <div className="mb-6 rounded-2xl bg-indigo-50 p-5">
              <div className="text-3xl font-extrabold text-indigo-700">
                {result.score} / {result.max_score} bal
              </div>
              {result.correct_count !== undefined && (
                <div className="mt-1 text-sm text-indigo-600">
                  {result.correct_count} / {result.total_questions} düzgün cavab
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/student/tests">
                <Button variant="secondary">Çıx</Button>
              </Link>
              <Link href="/student/results">
                <Button>Nəticələrim</Button>
              </Link>
            </div>
          </Card>
        ) : !startedAt ? (
          <Card className="mx-auto max-w-lg p-8 text-center">
            <h2 className="mb-2 text-lg font-bold text-slate-900">
              Testə başlamağa hazırsınız?
            </h2>
            <p className="mb-6 text-sm text-slate-600">
              Testdə <strong>{test.total_questions}</strong> sual (
              {test.closed_questions} qapalı, {test.open_questions} açıq) var.
              Müddət: <strong>{test.duration_minutes} dəqiqə</strong>. Başla
              düyməsini sıxdıqdan sonra geri sayım başlayacaq.
            </p>
            <Button onClick={handleStart} size="lg">
              Testə başla
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* PDF Çərçivəsi */}
            <div className="lg:col-span-7">
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                  <span className="text-sm font-semibold text-slate-700">
                    Test PDF
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setZoom((z) => Math.max(60, z - 20))}
                    >
                      −
                    </Button>
                    <span className="min-w-[3rem] text-center text-xs font-medium text-slate-600">
                      {zoom}%
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setZoom((z) => Math.min(200, z + 20))}
                    >
                      +
                    </Button>
                  </div>
                </div>
                <div className="h-[70vh] w-full overflow-auto bg-slate-100">
                  {pdfUrl ? (
                    <iframe
                      src={pdfUrl}
                      title={test.title}
                      style={{
                        width: `${zoom}%`,
                        height: `${zoom}%`,
                        minWidth: '100%',
                        minHeight: '100%',
                      }}
                      className="border-0"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-500">
                      PDF faylı tapılmadı.
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Cavab Kartı - Desktop */}
            <div className="hidden lg:block lg:col-span-5">
              <Card className="p-4">
                <h3 className="mb-3 text-base font-bold text-slate-900">
                  Cavab Kartı
                </h3>
                {answerSheetContent}
              </Card>
            </div>

            {/* Cavab Kartı - Mobil / Planşet sticky düymə */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white p-3 shadow-lg lg:hidden">
              <Button
                onClick={() => setSheetOpen(true)}
                className="w-full"
              >
                Cavab Kartını Aç ({Object.keys(answers).length}/
                {test.total_questions})
              </Button>
            </div>

            {/* Mobil Cavab Kartı Drawer */}
            {sheetOpen && (
              <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 lg:hidden">
                <div className="max-h-[85vh] overflow-y-auto rounded-t-2xl bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      Cavab Kartı
                    </h3>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSheetOpen(false)}
                    >
                      Bağla
                    </Button>
                  </div>
                  {answerSheetContent}
                </div>
              </div>
            )}
          </div>
        )}
      </PageContent>
    </>
  )
}
