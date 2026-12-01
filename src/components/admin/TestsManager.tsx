'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { MathSymbolKeyboard } from '@/components/shared/MathSymbolKeyboard'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import {
  SubjectTopicSelect,
  ClassCheckboxGroup,
} from '@/components/admin/ContentFormFields'
import { formatDate } from '@/lib/utils'
import type {
  Class,
  ContentStatus,
  Subject,
  TestWithClasses,
  Topic,
} from '@/types/database'

interface QuestionDraft {
  question_number: number
  question_type: 'closed' | 'open'
  correct_answer: string
  points: string
}

interface TestsManagerProps {
  initialTests: TestWithClasses[]
  classes: Class[]
  subjects: Subject[]
  topics: Topic[]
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

export function TestsManager({
  initialTests,
  classes,
  subjects,
  topics,
}: TestsManagerProps) {
  const router = useRouter()
  const [tests, setTests] = useState<TestWithClasses[]>(initialTests)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingTest, setEditingTest] = useState<TestWithClasses | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [existingPdfPath, setExistingPdfPath] = useState<string | null>(null)
  const [totalQuestions, setTotalQuestions] = useState(25)
  const [closedQuestions, setClosedQuestions] = useState(20)
  const [openQuestions, setOpenQuestions] = useState(5)
  const [questions, setQuestions] = useState<QuestionDraft[]>(() =>
    buildDefaultQuestions(25, 20)
  )
  const [showQuestionsPanel, setShowQuestionsPanel] = useState(true)
  const [activeMathQuestion, setActiveMathQuestion] = useState<number | null>(null)

  const [startsAt, setStartsAt] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([])
  const [status, setStatus] = useState<ContentStatus>('active')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete modal state
  const [deletingTest, setDeletingTest] = useState<TestWithClasses | null>(null)
  const [deleting, setDeleting] = useState(false)

  const classMap = new Map(classes.map((c) => [c.id, c.name]))

  const totalPoints = useMemo(() => {
    return questions.reduce((sum, q) => {
      const val = parseFloat(q.points)
      return sum + (isNaN(val) ? 0 : val)
    }, 0)
  }, [questions])

  const isPointsValid = Math.abs(totalPoints - 100) < 0.01

  const filteredTests = tests.filter((t) => {
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      if (
        !t.title.toLowerCase().includes(q) &&
        !(t.description ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
    }
    if (subjectFilter !== 'all' && t.subject_id !== subjectFilter) return false
    if (statusFilter !== 'all' && t.status !== statusFilter) return false
    if (classFilter !== 'all') {
      if (classFilter === 'general') {
        if (t.test_classes.length > 0) return false
      } else {
        if (!t.test_classes.some((tc) => tc.class_id === classFilter)) return false
      }
    }
    return true
  })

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

  function openCreateModal() {
    setEditingTest(null)
    setTitle('')
    setDescription('')
    setPdfFile(null)
    setExistingPdfPath(null)
    setTotalQuestions(25)
    setClosedQuestions(20)
    setOpenQuestions(5)
    setQuestions(buildDefaultQuestions(25, 20))
    setShowQuestionsPanel(true)
    setActiveMathQuestion(null)
    setStartsAt('')
    setDurationMinutes(60)
    setSubjectId('')
    setTopicId('')
    setSelectedClassIds([])
    setStatus('active')
    setFormError('')
    setFormOpen(true)
  }

  async function openEditModal(test: TestWithClasses) {
    setEditingTest(test)
    setTitle(test.title)
    setDescription(test.description ?? '')
    setPdfFile(null)
    setExistingPdfPath(test.pdf_path)
    const tot = test.total_questions || 25
    const cls = test.closed_questions ?? tot
    const opn = test.open_questions ?? 0
    setTotalQuestions(tot)
    setClosedQuestions(cls)
    setOpenQuestions(opn)
    setStartsAt(test.starts_at ? test.starts_at.slice(0, 16) : '')
    setDurationMinutes(test.duration_minutes || 60)
    setSubjectId(test.subject_id ?? '')
    setTopicId(test.topic_id ?? '')
    setSelectedClassIds(test.test_classes.map((tc) => tc.class_id))
    setStatus(test.status)
    setFormError('')
    setActiveMathQuestion(null)
    setShowQuestionsPanel(true)
    setFormOpen(true)

    const supabase = createClient()
    const { data: qData } = await supabase
      .from('test_questions')
      .select('*')
      .eq('test_id', test.id)
      .order('question_number', { ascending: true })

    if (qData && qData.length > 0) {
      setQuestions(
        qData.map((q) => ({
          question_number: q.question_number,
          question_type: q.question_type as 'closed' | 'open',
          correct_answer: q.correct_answer,
          points: String(q.points),
        }))
      )
    } else {
      setQuestions(buildDefaultQuestions(tot, cls))
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')

    if (!title.trim()) {
      setFormError('Test adı daxil edin.')
      return
    }
    if (!editingTest && !pdfFile) {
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
        test_date: startsAt ? startsAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
        status,
      }

      let testId = editingTest?.id

      if (editingTest) {
        const { error: updateErr } = await supabase
          .from('tests')
          .update(payload)
          .eq('id', editingTest.id)
        if (updateErr) throw new Error(updateErr.message)
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('tests')
          .insert(payload)
          .select('id')
          .single()
        if (insertErr || !inserted) throw new Error(insertErr?.message || 'Test yaradılmadı')
        testId = inserted.id
      }

      if (testId) {
        // Sync classes
        await supabase.from('test_classes').delete().eq('test_id', testId)
        if (selectedClassIds.length > 0) {
          await supabase.from('test_classes').insert(
            selectedClassIds.map((cid) => ({ test_id: testId!, class_id: cid }))
          )
        }

        // Sync questions
        await supabase.from('test_questions').delete().eq('test_id', testId)
        const { error: qErr } = await supabase.from('test_questions').insert(
          questions.map((q) => ({
            test_id: testId!,
            question_number: q.question_number,
            question_type: q.question_type,
            correct_answer: q.correct_answer.trim(),
            points: parseFloat(q.points) || 0,
          }))
        )
        if (qErr) throw new Error(qErr.message)
      }

      // Refresh list
      const { data: refreshed } = await supabase
        .from('tests')
        .select('*, subjects(*), topics(*), test_classes(class_id)')
        .order('created_at', { ascending: false })

      if (refreshed) {
        setTests(refreshed as unknown as TestWithClasses[])
      }

      setFormOpen(false)
      router.refresh()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Xəta baş verdi.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingTest) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      if (deletingTest.pdf_path) {
        await supabase.storage.from('tests').remove([deletingTest.pdf_path])
      }
      const { error: delErr } = await supabase
        .from('tests')
        .delete()
        .eq('id', deletingTest.id)

      if (delErr) throw new Error(delErr.message)

      setTests((prev) => prev.filter((t) => t.id !== deletingTest.id))
      setDeletingTest(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test silinərkən xəta baş verdi.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Testlər"
        actions={
          <Button onClick={openCreateModal}>
            + Yeni test
          </Button>
        }
      />

      <PageContent>
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Filtrlər */}
        <Card className="mb-6 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Test axtar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Bütün fənlər</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Bütün siniflər</option>
              <option value="general">Ümumi (bütün siniflər)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Bütün statuslar</option>
              <option value="active">Aktiv</option>
              <option value="inactive">Deaktiv</option>
            </select>
          </div>
        </Card>

        {/* Testlərin siyahısı */}
        {filteredTests.length === 0 ? (
          <Card className="p-8 text-center text-slate-500">
            Heç bir test tapılmadı.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTests.map((test) => (
              <Card key={test.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <Link
                      href={`/admin/tests/${test.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {test.title}
                    </Link>
                    <Badge variant={test.status === 'active' ? 'success' : 'default'}>
                      {test.status === 'active' ? 'Aktiv' : 'Deaktiv'}
                    </Badge>
                  </div>

                  {test.description && (
                    <p className="mb-3 line-clamp-2 text-sm text-slate-600">
                      {test.description}
                    </p>
                  )}

                  <div className="mb-3 flex flex-wrap gap-1.5 text-xs text-slate-600">
                    <span className="rounded-lg bg-slate-100 px-2 py-1">
                      {test.total_questions} sual ({test.closed_questions} qapalı,{' '}
                      {test.open_questions} açıq)
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1">
                      {test.duration_minutes} dəq
                    </span>
                    {test.starts_at && (
                      <span className="rounded-lg bg-slate-100 px-2 py-1">
                        {formatDate(test.starts_at)}
                      </span>
                    )}
                  </div>

                  <div className="mb-4 flex flex-wrap gap-1">
                    {test.test_classes.length === 0 ? (
                      <Badge variant="default">Ümumi</Badge>
                    ) : (
                      test.test_classes.map((tc) => (
                        <Badge key={tc.class_id} variant="default">
                          {classMap.get(tc.class_id) ?? 'Sinif'}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <Link href={`/admin/tests/${test.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">
                      Statistika
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(test)}
                  >
                    Redaktə
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeletingTest(test)}
                  >
                    Sil
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContent>

      {/* Yarat / Redaktə Modalı */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTest ? 'Testi redaktə et' : 'Yeni test yarat'}
      >
        <form onSubmit={handleSave} className="max-h-[80vh] space-y-5 overflow-y-auto pr-1">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                PDF faylı {editingTest ? '(dəyişmək istəsəniz seçin)' : '*'}
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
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

          {/* Sual sayı seçimi */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Sual strukturu və 100 ballıq sistem
              </h3>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowQuestionsPanel((v) => !v)}
              >
                {showQuestionsPanel ? 'Sual bölməsini gizlət' : 'Sual bölməsini aç'}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ümumi sual sayı
                </label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={totalQuestions}
                  onChange={(e) => handleTotalChange(parseInt(e.target.value, 10))}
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
                  onChange={(e) => handleClosedChange(parseInt(e.target.value, 10))}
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
                  onChange={(e) => handleOpenChange(parseInt(e.target.value, 10))}
                />
              </div>
            </div>

            {showQuestionsPanel && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm border border-slate-200">
                  <span>
                    Ümumi bal:{' '}
                    <strong
                      className={isPointsValid ? 'text-emerald-600' : 'text-red-600'}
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

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {questions.map((q) => (
                    <div
                      key={q.question_number}
                      className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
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
                                className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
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
                              className="h-8 text-sm"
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
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={q.points}
                          onChange={(e) =>
                            updateQuestion(q.question_number, {
                              points: e.target.value,
                            })
                          }
                          className="h-8 w-20 text-right text-sm"
                        />
                        <span className="text-xs text-slate-500">bal</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Digər ayarlar */}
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

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" disabled={saving || !isPointsValid}>
              {saving ? 'Yadda saxlanılır...' : editingTest ? 'Yenilə' : 'Yarat'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Silmə Modalı */}
      <Modal
        open={!!deletingTest}
        onClose={() => setDeletingTest(null)}
        title="Testi sil"
      >
        <p className="mb-4 text-sm text-slate-600">
          <strong>{deletingTest?.title}</strong> testini silmək istədiyinizə əminsiniz?
          Bu əməliyyat testə aid PDF faylını, bütün sualları və şagird nəticələrini
          birdəfəlik siləcək.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeletingTest(null)}>
            Ləğv et
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Silinir...' : 'Bəli, sil'}
          </Button>
        </div>
      </Modal>
    </>
  )
}
