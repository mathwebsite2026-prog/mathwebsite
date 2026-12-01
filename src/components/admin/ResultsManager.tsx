'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type {
  Class,
  ProfileWithClass,
  Test,
  TestResultFull,
} from '@/types/database'

interface ResultsManagerProps {
  initialResults: TestResultFull[]
  students: ProfileWithClass[]
  tests: Test[]
  classes: Class[]
}

function getPercentageVariant(pct: number): 'success' | 'warning' | 'error' {
  if (pct >= 80) return 'success'
  if (pct >= 50) return 'warning'
  return 'error'
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function ResultsManager({
  initialResults,
  students,
  tests,
  classes,
}: ResultsManagerProps) {
  const router = useRouter()
  const [results, setResults] = useState<TestResultFull[]>(initialResults)
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [testFilter, setTestFilter] = useState('all')
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingResult, setEditingResult] = useState<TestResultFull | null>(
    null
  )
  const [studentId, setStudentId] = useState('')
  const [testId, setTestId] = useState('')
  const [score, setScore] = useState('')
  const [maxScore, setMaxScore] = useState('100')
  const [testDate, setTestDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete modal state
  const [deletingResult, setDeletingResult] = useState<TestResultFull | null>(
    null
  )
  const [deleting, setDeleting] = useState(false)

  const classMap = new Map(classes.map((c) => [c.id, c.name]))
  const testMap = new Map(tests.map((t) => [t.id, t]))

  const numericScore = Number(score)
  const numericMax = Number(maxScore)
  const livePercentage =
    score !== '' &&
    maxScore !== '' &&
    !Number.isNaN(numericScore) &&
    !Number.isNaN(numericMax) &&
    numericMax > 0 &&
    numericScore >= 0
      ? Math.round((numericScore / numericMax) * 1000) / 10
      : null

  const filtered = results.filter((r) => {
    const q = search.trim().toLowerCase()
    const fullName =
      `${r.profiles.first_name} ${r.profiles.last_name}`.toLowerCase()
    const matchesSearch =
      !q ||
      fullName.includes(q) ||
      r.profiles.login.toLowerCase().includes(q) ||
      r.tests.title.toLowerCase().includes(q)
    const matchesClass =
      classFilter === 'all' || r.profiles.class_id === classFilter
    const matchesTest = testFilter === 'all' || r.test_id === testFilter
    return matchesSearch && matchesClass && matchesTest
  })

  function openCreate() {
    setEditingResult(null)
    setStudentId('')
    setTestId('')
    setScore('')
    setMaxScore('100')
    setTestDate(todayISO())
    setNote('')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(result: TestResultFull) {
    setEditingResult(result)
    setStudentId(result.student_id)
    setTestId(result.test_id)
    setScore(String(result.score))
    setMaxScore(String(result.max_score))
    setTestDate(result.test_date)
    setNote(result.note ?? '')
    setFormError('')
    setFormOpen(true)
  }

  function handleTestSelect(nextTestId: string) {
    setTestId(nextTestId)
    if (!editingResult && nextTestId) {
      const selectedTest = testMap.get(nextTestId)
      if (selectedTest?.test_date) {
        setTestDate(selectedTest.test_date)
      }
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()

    if (!studentId) {
      setFormError('Zəhmət olmasa şagird seçin.')
      return
    }
    if (!testId) {
      setFormError('Zəhmət olmasa test seçin.')
      return
    }
    if (
      score === '' ||
      Number.isNaN(numericScore) ||
      numericScore < 0
    ) {
      setFormError('Bal 0 və ya daha böyük ədəd olmalıdır.')
      return
    }
    if (
      maxScore === '' ||
      Number.isNaN(numericMax) ||
      numericMax <= 0
    ) {
      setFormError('Maksimum bal 0-dan böyük olmalıdır.')
      return
    }
    if (numericScore > numericMax) {
      setFormError('Bal maksimum baldan böyük ola bilməz.')
      return
    }
    if (!testDate) {
      setFormError('Test tarixi seçilməlidir.')
      return
    }

    setSaving(true)
    setFormError('')
    const supabase = createClient()

    try {
      const payload = {
        student_id: studentId,
        test_id: testId,
        score: numericScore,
        max_score: numericMax,
        test_date: testDate,
        note: note.trim() || null,
      }

      let resultId: string

      if (editingResult) {
        const { error: updateErr } = await supabase
          .from('test_results')
          .update(payload)
          .eq('id', editingResult.id)
        if (updateErr) throw updateErr
        resultId = editingResult.id
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('test_results')
          .insert(payload)
          .select('id')
          .single()
        if (insertErr) throw insertErr
        resultId = inserted.id
      }

      const { data: fresh, error: fetchErr } = await supabase
        .from('test_results')
        .select(
          '*, profiles(first_name, last_name, login, class_id), tests(title, subjects(name))'
        )
        .eq('id', resultId)
        .single()
      if (fetchErr) throw fetchErr

      const updatedItem = fresh as unknown as TestResultFull
      if (editingResult) {
        setResults((prev) =>
          prev.map((r) => (r.id === resultId ? updatedItem : r))
        )
      } else {
        setResults((prev) => [updatedItem, ...prev])
      }

      setFormOpen(false)
      router.refresh()
    } catch (err: unknown) {
      const pgCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? (err as { code?: string }).code
          : undefined
      if (pgCode === '23505') {
        setFormError('Bu şagird üçün bu testin nəticəsi artıq daxil edilib.')
      } else {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Əməliyyat zamanı xəta baş verdi.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingResult) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: delErr } = await supabase
        .from('test_results')
        .delete()
        .eq('id', deletingResult.id)
      if (delErr) throw delErr

      setResults((prev) => prev.filter((r) => r.id !== deletingResult.id))
      setDeletingResult(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nəticə silinərkən xəta baş verdi.'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Test Nəticələri"
        subtitle="Şagirdlərin test ballarını daxil edin və idarə edin"
        actions={
          <Button onClick={openCreate}>
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Nəticə əlavə et
          </Button>
        }
      />

      <PageContent>
        {error && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-error">
            {error}
          </div>
        )}

        <Card padding="none">
          <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Şagird adı, login və ya test üzrə axtar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">Bütün siniflər</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={testFilter}
                onChange={(e) => setTestFilter(e.target.value)}
                className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">Bütün testlər</option>
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-text-secondary">
                {results.length === 0
                  ? 'Hələ test nəticəsi daxil edilməyib.'
                  : 'Axtarış nəticəsinə uyğun nəticə tapılmadı.'}
              </p>
              {results.length === 0 && (
                <Button className="mt-4" onClick={openCreate}>
                  İlk nəticəni əlavə et
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    <th className="px-5 py-3">Şagird</th>
                    <th className="px-5 py-3">Test</th>
                    <th className="px-5 py-3">Bal</th>
                    <th className="px-5 py-3">Faiz</th>
                    <th className="px-5 py-3">Tarix</th>
                    <th className="px-5 py-3">Qeyd</th>
                    <th className="px-5 py-3 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((res) => (
                    <tr
                      key={res.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-text-primary">
                          {res.profiles.first_name} {res.profiles.last_name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-text-secondary">
                            @{res.profiles.login}
                          </span>
                          {res.profiles.class_id && (
                            <Badge variant="info">
                              {classMap.get(res.profiles.class_id) ?? 'Sinif'}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-text-primary">
                          {res.tests.title}
                        </p>
                        {res.tests.subjects && (
                          <span className="text-xs text-text-secondary">
                            {res.tests.subjects.name}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-text-primary whitespace-nowrap">
                        {res.score} / {res.max_score}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Badge variant={getPercentageVariant(res.percentage)}>
                          {res.percentage}%
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary whitespace-nowrap">
                        {formatDate(res.test_date)}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary max-w-[180px] truncate">
                        {res.note || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(res)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingResult(res)}
                          >
                            Sil
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </PageContent>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingResult ? 'Nəticəni redaktə et' : 'Yeni test nəticəsi əlavə et'
        }
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-error">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Şagird *
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={Boolean(editingResult)}
              required
              className="w-full h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:text-text-secondary"
            >
              <option value="">Şagird seçin</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name} ({s.login})
                  {s.classes ? ` — ${s.classes.name}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Test *
            </label>
            <select
              value={testId}
              onChange={(e) => handleTestSelect(e.target.value)}
              disabled={Boolean(editingResult)}
              required
              className="w-full h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:text-text-secondary"
            >
              <option value="">Test seçin</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Bal *"
              type="number"
              step="0.1"
              min="0"
              placeholder="Məs: 85"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              required
            />
            <Input
              label="Maksimum bal *"
              type="number"
              step="0.1"
              min="0.1"
              placeholder="100"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              required
            />
          </div>

          {livePercentage !== null && (
            <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border border-border rounded-lg text-sm">
              <span className="text-text-secondary">Hesablanan faiz:</span>
              <Badge variant={getPercentageVariant(livePercentage)}>
                {livePercentage}%
              </Badge>
            </div>
          )}

          <Input
            label="Test tarixi *"
            type="date"
            value={testDate}
            onChange={(e) => setTestDate(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Qeyd
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Müəllim qeydi (isteğe bağlı)"
              className="w-full px-3 py-2 text-sm bg-white border border-border rounded-lg text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" loading={saving}>
              {editingResult ? 'Yadda saxla' : 'Əlavə et'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deletingResult)}
        onClose={() => setDeletingResult(null)}
        title="Nəticəni sil"
        maxWidth="sm"
      >
        <p className="text-sm text-text-secondary">
          <span className="font-medium text-text-primary">
            {deletingResult?.profiles.first_name}{' '}
            {deletingResult?.profiles.last_name}
          </span>{' '}
          adlı şagirdin{' '}
          <span className="font-medium text-text-primary">
            {deletingResult?.tests.title}
          </span>{' '}
          testi üzrə nəticəsini silmək istədiyinizə əminsiniz?
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeletingResult(null)}
          >
            Ləğv et
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={deleting}
            onClick={handleDelete}
          >
            Sil
          </Button>
        </div>
      </Modal>
    </>
  )
}
