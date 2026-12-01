'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { MathSymbolKeyboard } from '@/components/shared/MathSymbolKeyboard'
import { Button, Card, Input } from '@/components/ui'
import {
  SubjectTopicSelect,
  ClassCheckboxGroup,
} from '@/components/admin/ContentFormFields'
import type {
  Class,
  ContentStatus,
  Subject,
  TestQuestion,
  TestWithClasses,
  Topic,
} from '@/types/database'

interface QuestionDraft {
  question_number: number
  question_type: 'closed' | 'open'
  correct_answer: string
  points: string
}

interface TestFormPageProps {
  classes: Class[]
  subjects: Subject[]
  topics: Topic[]
  initialTest?: TestWithClasses
  initialQuestions?: TestQuestion[]
}

const OPTIONS = ['A', 'B', 'C', 'D', 'E'] as const

function buildDefaultQuestions(total: number, closed: number): QuestionDraft[] {
  if (total <= 0) return []
  const basePoint = Math.floor((100 / total) * 100) / 100
  const remainder = Number((100 - basePoint * total).toFixed(2))

  return Array.from({ length: total }, (_, idx) => {
    const num = idx + 1
    const isLast = num === total
    const pts = isLast ? Number((basePoint + remainder).toFixed(2)) : basePoint
    return {
      question_number: num,
      question_type: num <= closed ? 'closed' : 'open',
      correct_answer: '',
      points: String(pts),
    }
  })
}

export function TestFormPage({
  classes,
  subjects,
  topics,
  initialTest,
  initialQuestions,
}: TestFormPageProps) {
  const router = useRouter()
  const isEditing = !!initialTest

  const [title, setTitle] = useState(initialTest?.title ?? '')
  const [description, setDescription] = useState(initialTest?.description ?? '')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [existingPdfPath] = useState<string | null>(initialTest?.pdf_path ?? null)

  const initTotal = initialTest?.total_questions || 25
  const initClosed = initialTest?.closed_questions ?? 20
  const initOpen = initialTest?.open_questions ?? initTotal - initClosed

  const [totalQuestions, setTotalQuestions] = useState(initTotal)
  const [closedQuestions, setClosedQuestions] = useState(initClosed)
  const [openQuestions, setOpenQuestions] = useState(initOpen)
  const [questions, setQuestions] = useState<QuestionDraft[]>(() => {
    if (initialQuestions && initialQuestions.length > 0) {
      return initialQuestions.map((q) => ({
        question_number: q.question_number,
        question_type: q.question_type,
        correct_answer: q.correct_answer,
        points: String(q.points),
      }))
    }
    return buildDefaultQuestions(initTotal, initClosed)
  })

  const [showQuestionsPanel, setShowQuestionsPanel] = useState(true)
  const [activeMathQuestion, setActiveMathQuestion] = useState<number | null>(null)
  const [startsAt, setStartsAt] = useState(
    initialTest?.starts_at ? initialTest.starts_at.slice(0, 16) : ''
  )
  const [durationMinutes, setDurationMinutes] = useState(
    initialTest?.duration_minutes || 60
  )
  const [subjectId, setSubjectId] = useState(initialTest?.subject_id ?? '')
  const [topicId, setTopicId] = useState(initialTest?.topic_id ?? '')
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
    initialTest?.test_classes.map((tc) => tc.class_id) ?? []
  )
  const [status, setStatus] = useState<ContentStatus>(
    initialTest?.status ?? 'active'
  )
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const totalPoints = useMemo(() => {
    return questions.reduce((sum, q) => {
      const normalized = q.points.replace(',', '.')
      const val = parseFloat(normalized)
      return sum + (isNaN(val) ? 0 : val)
    }, 0)
  }, [questions])

  const isPointsValid = Math.abs(totalPoints - 100) < 0.01

  function handleTotalChange(newTotal: number) {
    const safeTotal = Math.max(1, Math.min(100, newTotal || 1))
    const safeClosed = Math.min(closedQuestions, safeTotal)
    const safeOpen = safeTotal - safeClosed
    setTotalQuestions(safeTotal)
    setClosedQuestions(safeClosed)
    setOpenQuestions(safeOpen)
    setQuestions(buildDefaultQuestions(safeTotal, safeClosed))
    setShowQuestionsPanel(true)
  }

  function handleClosedChange(newClosed: number) {
    const safeClosed = Math.max(0, Math.min(totalQuestions, newClosed || 0))
    const safeOpen = totalQuestions - safeClosed
    setClosedQuestions(safeClosed)
    setOpenQuestions(safeOpen)
    setQuestions(buildDefaultQuestions(totalQuestions, safeClosed))
    setShowQuestionsPanel(true)
  }

  function handleOpenChange(newOpen: number) {
    const safeOpen = Math.max(0, Math.min(totalQuestions, newOpen || 0))
    const safeClosed = totalQuestions - safeOpen
    setOpenQuestions(safeOpen)
    setClosedQuestions(safeClosed)
    setQuestions(buildDefaultQuestions(totalQuestions, safeClosed))
    setShowQuestionsPanel(true)
  }

  function updateQuestion(num: number, patch: Partial<QuestionDraft>) {
    setQuestions((prev) =>
      prev.map((q) => (q.question_number === num ? { ...q, ...patch } : q))
    )
  }

  function resetEqualPoints() {
    const basePoint = Math.floor((100 / totalQuestions) * 100) / 100
    const remainder = Number((100 - basePoint * totalQuestions).toFixed(2))
    setQuestions((prev) =>
      prev.map((q, idx) => ({
        ...q,
        points: String(
          idx === prev.length - 1
            ? Number((basePoint + remainder).toFixed(2))
            : basePoint
        ),
      }))
    )
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')

    if (!title.trim()) {
      setFormError('Test adı daxil edin.')
      return
    }
    if (!isEditing && !pdfFile) {
      setFormError('Zəhmət olmasa testin PDF faylını əlavə edin.')
      return
    }
    if (questions.some((q) => !q.correct_answer.trim())) {
      setFormError('Bütün suallar üçün doğru cavabı daxil edin.')
      return
    }
    if (!isPointsValid) {
      setFormError(
        `Ümumi bal 100 olmalıdır (hazırda: ${totalPoints.toFixed(2)} bal). Zəhmət olmasa düzəldin.`
      )
      return
    }

    setSaving(true)
    const supabase = createClient()

    try {
      let pdfPath = existingPdfPath

      if (pdfFile) {
        const ext = pdfFile.name.split('.').pop() || 'pdf'
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('tests')
          .upload(fileName, pdfFile, { contentType: 'application/pdf' })

        if (uploadError) {
          throw new Error(`PDF yüklənərkən xəta: ${uploadError.message}`)
        }

        if (existingPdfPath) {
          await supabase.storage.from('tests').remove([existingPdfPath])
        }
        pdfPath = fileName
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        forms_url: null,
        pdf_path: pdfPath,
        total_questions: totalQuestions,
        closed_questions: closedQuestions,
        open_questions: openQuestions,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        duration_minutes: Math.max(1, durationMinutes || 60),
        subject_id: subjectId || null,
        topic_id: topicId || null,
        test_date: startsAt
          ? startsAt.slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        status,
      }

      let testId = initialTest?.id

      if (initialTest) {
        const { error: updateErr } = await supabase
          .from('tests')
          .update(payload)
          .eq('id', initialTest.id)
        if (updateErr) throw new Error(updateErr.message)
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('tests')
          .insert(payload)
          .select('id')
          .single()
        if (insertErr || !inserted)
          throw new Error(insertErr?.message || 'Test yaradılmadı')
        testId = inserted.id
      }

      if (testId) {
        await supabase.from('test_classes').delete().eq('test_id', testId)
        if (selectedClassIds.length > 0) {
          await supabase.from('test_classes').insert(
            selectedClassIds.map((cid) => ({ test_id: testId!, class_id: cid }))
          )
        }

        await supabase.from('test_questions').delete().eq('test_id', testId)
        const { error: qErr } = await supabase.from('test_questions').insert(
          questions.map((q) => ({
            test_id: testId!,
            question_number: q.question_number,
            question_type: q.question_type,
            correct_answer: q.correct_answer.trim(),
            points: parseFloat(q.points.replace(',', '.')) || 0,
          }))
        )
        if (qErr) throw new Error(qErr.message)
      }

      router.replace('/admin/tests')
      router.refresh()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Xəta baş verdi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Header
        title={isEditing ? 'Testi redaktə et' : 'Yeni test yarat'}
        actions={
          <Link href="/admin/tests">
            <Button variant="secondary">← Testlərə qayıt</Button>
          </Link>
        }
      />

      <PageContent>
        <form onSubmit={handleSave} className="mx-auto max-w-5xl space-y-6">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          {/* Əsas məlumatlar */}
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Əsas məlumatlar
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Testin adı *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Məs: 9-cu sinif sınaq №1"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  PDF faylı {isEditing ? '(dəyişmək istəsəniz seçin)' : '*'}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Təsvir (ixtiyari)
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Test haqqında qısa məlumat"
              />
            </div>
          </Card>

          {/* Sual strukturu və 100 ballıq sistem */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Sual strukturu və 100 ballıq sistem
              </h2>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowQuestionsPanel((v) => !v)}
              >
                {showQuestionsPanel
                  ? 'Sual bölməsini gizlət'
                  : 'Sual bölməsini aç'}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ümumi sual sayı
                </label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={totalQuestions}
                  onChange={(e) =>
                    handleTotalChange(parseInt(e.target.value, 10))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Qapalı sual sayı
                </label>
                <Input
                  type="number"
                  min={0}
                  max={totalQuestions}
                  value={closedQuestions}
                  onChange={(e) =>
                    handleClosedChange(parseInt(e.target.value, 10))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Açıq sual sayı
                </label>
                <Input
                  type="number"
                  min={0}
                  max={totalQuestions}
                  value={openQuestions}
                  onChange={(e) =>
                    handleOpenChange(parseInt(e.target.value, 10))
                  }
                />
              </div>
            </div>

            {showQuestionsPanel && (
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                  <span>
                    Ümumi bal:{' '}
                    <strong
                      className={
                        isPointsValid ? 'text-emerald-600' : 'text-red-600'
                      }
                    >
                      {totalPoints.toFixed(2)} / 100
                    </strong>
                    {!isPointsValid && (
                      <span className="ml-2 text-xs text-red-600">
                        (Cəm mütləq 100 olmalıdır!)
                      </span>
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={resetEqualPoints}
                  >
                    Balları bərabər böl
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {questions.map((q) => (
                    <div
                      key={q.question_number}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                          {q.question_number}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {q.question_type === 'closed' ? 'Qapalı' : 'Açıq'}
                        </span>
                      </div>

                      {q.question_type === 'closed' ? (
                        <div className="flex items-center gap-2">
                          {OPTIONS.map((opt) => {
                            const selected = q.correct_answer === opt
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  updateQuestion(q.question_number, {
                                    correct_answer: opt,
                                  })
                                }
                                className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                                  selected
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
                                }`}
                              >
                                {opt}
                              </button>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="flex-1 space-y-1.5 sm:mx-3">
                          <div className="flex items-center gap-1.5">
                            <Input
                              value={q.correct_answer}
                              onChange={(e) =>
                                updateQuestion(q.question_number, {
                                  correct_answer: e.target.value,
                                })
                              }
                              placeholder="Doğru cavab..."
                              className="h-9 text-sm"
                            />
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setActiveMathQuestion(
                                  activeMathQuestion === q.question_number
                                    ? null
                                    : q.question_number
                                )
                              }
                            >
                              √π
                            </Button>
                          </div>
                          {activeMathQuestion === q.question_number && (
                            <MathSymbolKeyboard
                              compact
                              onInsert={(sym) =>
                                updateQuestion(q.question_number, {
                                  correct_answer: q.correct_answer + sym,
                                })
                              }
                            />
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={q.points}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.,]/g, '')
                            updateQuestion(q.question_number, { points: val })
                          }}
                          placeholder="0.00"
                          className="h-9 w-24 text-right text-sm"
                        />
                        <span className="text-xs text-slate-500">bal</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Digər ayarlar */}
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Vaxt, sinif və fənn ayarları
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Başlama tarixi və vaxtı
                </label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Müddət (dəqiqə)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(parseInt(e.target.value, 10) || 60)
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContentStatus)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="active">Aktiv</option>
                  <option value="inactive">Deaktiv</option>
                </select>
              </div>
            </div>

            <SubjectTopicSelect
              subjects={subjects}
              topics={topics}
              subjectId={subjectId}
              topicId={topicId}
              onSubjectChange={setSubjectId}
              onTopicChange={setTopicId}
            />

            <ClassCheckboxGroup
              classes={classes}
              selectedIds={selectedClassIds}
              onChange={setSelectedClassIds}
            />
          </Card>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Link href="/admin/tests">
              <Button type="button" variant="secondary">
                Ləğv et
              </Button>
            </Link>
            <Button type="submit" disabled={saving || !isPointsValid}>
              {saving ? 'Yadda saxlanılır...' : isEditing ? 'Yenilə' : 'Testi yarat'}
            </Button>
          </div>
        </form>
      </PageContent>
    </>
  )
}
