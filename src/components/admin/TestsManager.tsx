'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import {
  SubjectTopicSelect,
  ClassCheckboxGroup,
} from '@/components/admin/ContentFormFields'
import { formatDate, isValidFormsUrl } from '@/lib/utils'
import type {
  Class,
  ContentStatus,
  Subject,
  TestWithClasses,
  Topic,
} from '@/types/database'

interface TestsManagerProps {
  initialTests: TestWithClasses[]
  classes: Class[]
  subjects: Subject[]
  topics: Topic[]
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
  const [formsUrl, setFormsUrl] = useState('')
  const [testDate, setTestDate] = useState('')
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

  const filtered = tests.filter((t) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || t.subject_id === subjectFilter
    const matchesClass =
      classFilter === 'all' ||
      t.test_classes.some((tc) => tc.class_id === classFilter)
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter
    return matchesSearch && matchesSubject && matchesClass && matchesStatus
  })

  function openCreate() {
    setEditingTest(null)
    setTitle('')
    setDescription('')
    setFormsUrl('')
    setTestDate('')
    setSubjectId('')
    setTopicId('')
    setSelectedClassIds([])
    setStatus('active')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(test: TestWithClasses) {
    setEditingTest(test)
    setTitle(test.title)
    setDescription(test.description ?? '')
    setFormsUrl(test.forms_url)
    setTestDate(test.test_date ?? '')
    setSubjectId(test.subject_id ?? '')
    setTopicId(test.topic_id ?? '')
    setSelectedClassIds(test.test_classes.map((tc) => tc.class_id))
    setStatus(test.status)
    setFormError('')
    setFormOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedUrl = formsUrl.trim()

    if (!trimmedTitle) {
      setFormError('Test başlığı boş ola bilməz.')
      return
    }
    if (!isValidFormsUrl(trimmedUrl)) {
      setFormError(
        'Düzgün Google Forms linki daxil edin (https://docs.google.com/forms/...).'
      )
      return
    }

    setSaving(true)
    setFormError('')
    const supabase = createClient()

    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim() || null,
        forms_url: trimmedUrl,
        test_date: testDate || null,
        subject_id: subjectId || null,
        topic_id: topicId || null,
        status,
      }

      let testId: string

      if (editingTest) {
        const { error: updateErr } = await supabase
          .from('tests')
          .update(payload)
          .eq('id', editingTest.id)
        if (updateErr) throw updateErr

        testId = editingTest.id

        const { error: delLinkErr } = await supabase
          .from('test_classes')
          .delete()
          .eq('test_id', testId)
        if (delLinkErr) throw delLinkErr
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('tests')
          .insert(payload)
          .select('id')
          .single()
        if (insertErr) throw insertErr
        testId = inserted.id
      }

      if (selectedClassIds.length > 0) {
        const { error: linkErr } = await supabase.from('test_classes').insert(
          selectedClassIds.map((cid) => ({ test_id: testId, class_id: cid }))
        )
        if (linkErr) throw linkErr
      }

      const { data: fresh, error: fetchErr } = await supabase
        .from('tests')
        .select('*, subjects(*), topics(*), test_classes(class_id)')
        .eq('id', testId)
        .single()
      if (fetchErr) throw fetchErr

      const updatedItem = fresh as unknown as TestWithClasses
      if (editingTest) {
        setTests((prev) =>
          prev.map((t) => (t.id === testId ? updatedItem : t))
        )
      } else {
        setTests((prev) => [updatedItem, ...prev])
      }

      setFormOpen(false)
      router.refresh()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Əməliyyat zamanı xəta baş verdi.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(test: TestWithClasses) {
    setError('')
    const nextStatus: ContentStatus =
      test.status === 'active' ? 'inactive' : 'active'
    const supabase = createClient()

    const { error: updateErr } = await supabase
      .from('tests')
      .update({ status: nextStatus })
      .eq('id', test.id)

    if (updateErr) {
      setError('Status yenilənərkən xəta baş verdi.')
      return
    }

    setTests((prev) =>
      prev.map((t) => (t.id === test.id ? { ...t, status: nextStatus } : t))
    )
    router.refresh()
  }

  async function handleDelete() {
    if (!deletingTest) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: delErr } = await supabase
        .from('tests')
        .delete()
        .eq('id', deletingTest.id)
      if (delErr) throw delErr

      setTests((prev) => prev.filter((t) => t.id !== deletingTest.id))
      setDeletingTest(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Test silinərkən xəta baş verdi.'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Testlər"
        subtitle="Google Forms testlərini əlavə edin və siniflərə təyin edin"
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
            Yeni test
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
                placeholder="Test adı üzrə axtar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">Bütün statuslar</option>
                <option value="active">Aktiv</option>
                <option value="inactive">Deaktiv</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-text-secondary">
                {tests.length === 0
                  ? 'Hələ test əlavə edilməyib.'
                  : 'Axtarış nəticəsinə uyğun test tapılmadı.'}
              </p>
              {tests.length === 0 && (
                <Button className="mt-4" onClick={openCreate}>
                  İlk testi əlavə et
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    <th className="px-5 py-3">Test</th>
                    <th className="px-5 py-3">Fənn / Mövzu</th>
                    <th className="px-5 py-3">Siniflər</th>
                    <th className="px-5 py-3">Test tarixi</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((test) => (
                    <tr
                      key={test.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="font-medium text-text-primary truncate">
                          {test.title}
                        </p>
                        {test.description && (
                          <p className="text-xs text-text-secondary truncate mt-0.5">
                            {test.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary">
                        {test.subjects ? (
                          <div>
                            <span className="text-text-primary font-medium">
                              {test.subjects.name}
                            </span>
                            {test.topics && (
                              <span className="block text-xs text-text-secondary">
                                {test.topics.name}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {test.test_classes.length === 0 ? (
                          <span className="text-xs text-text-secondary">
                            Təyin edilməyib
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {test.test_classes.map((tc) => (
                              <Badge key={tc.class_id} variant="info">
                                {classMap.get(tc.class_id) ?? 'Sinif'}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary whitespace-nowrap">
                        {test.test_date ? formatDate(test.test_date) : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            test.status === 'active' ? 'success' : 'default'
                          }
                        >
                          {test.status === 'active' ? 'Aktiv' : 'Deaktiv'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={test.forms_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-blue-50 rounded-md transition-colors"
                          >
                            Formu aç
                          </a>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(test)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(test)}
                          >
                            {test.status === 'active'
                              ? 'Deaktiv et'
                              : 'Aktiv et'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingTest(test)}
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
        title={editingTest ? 'Testi redaktə et' : 'Yeni test əlavə et'}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-error">
              {formError}
            </div>
          )}

          <Input
            label="Test adı *"
            placeholder="Məs: Sınaq İmtahanı #1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Açıqlama
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Test haqqında qısa məlumat (isteğe bağlı)"
              className="w-full px-3 py-2 text-sm bg-white border border-border rounded-lg text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Google Forms linki *"
                placeholder="https://docs.google.com/forms/..."
                value={formsUrl}
                onChange={(e) => setFormsUrl(e.target.value)}
                required
              />
            </div>
            <Input
              label="Test tarixi"
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
            />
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

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContentStatus)}
              className="w-full h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="active">Aktiv</option>
              <option value="inactive">Deaktiv</option>
            </select>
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
              {editingTest ? 'Yadda saxla' : 'Əlavə et'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deletingTest)}
        onClose={() => setDeletingTest(null)}
        title="Testi sil"
        maxWidth="sm"
      >
        <p className="text-sm text-text-secondary">
          <span className="font-medium text-text-primary">
            {deletingTest?.title}
          </span>{' '}
          testini silmək istədiyinizə əminsiniz? Bu testə bağlı nəticələr də
          silinəcək.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeletingTest(null)}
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
