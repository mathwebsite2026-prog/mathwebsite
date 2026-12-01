'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, CardHeader, Input, Badge, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Subject, Topic } from '@/types/database'

interface SubjectsManagerProps {
  initialSubjects: Subject[]
  initialTopics: Topic[]
}

export function SubjectsManager({
  initialSubjects,
  initialTopics,
}: SubjectsManagerProps) {
  const router = useRouter()
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects)
  const [topics, setTopics] = useState<Topic[]>(initialTopics)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    initialSubjects[0]?.id ?? null
  )
  const [error, setError] = useState('')

  // Subject Modal
  const [subjectModalOpen, setSubjectModalOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)
  const [subjectName, setSubjectName] = useState('')
  const [subjectActive, setSubjectActive] = useState(true)
  const [savingSubject, setSavingSubject] = useState(false)
  const [subjectError, setSubjectError] = useState('')

  // Delete Subject Modal
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null)
  const [deletingSubjectLoading, setDeletingSubjectLoading] = useState(false)

  // Topic Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null)
  const [topicName, setTopicName] = useState('')
  const [topicActive, setTopicActive] = useState(true)
  const [savingTopic, setSavingTopic] = useState(false)
  const [topicError, setTopicError] = useState('')

  // Delete Topic Modal
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null)
  const [deletingTopicLoading, setDeletingTopicLoading] = useState(false)

  const selectedSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? null
  const filteredTopics = topics.filter(
    (t) => t.subject_id === selectedSubjectId
  )

  // ---- Subject handlers ----
  function openCreateSubject() {
    setEditingSubject(null)
    setSubjectName('')
    setSubjectActive(true)
    setSubjectError('')
    setSubjectModalOpen(true)
  }

  function openEditSubject(sub: Subject) {
    setEditingSubject(sub)
    setSubjectName(sub.name)
    setSubjectActive(sub.is_active)
    setSubjectError('')
    setSubjectModalOpen(true)
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = subjectName.trim()
    if (!trimmed) {
      setSubjectError('Fənn adı boş ola bilməz.')
      return
    }

    setSavingSubject(true)
    setSubjectError('')
    const supabase = createClient()

    try {
      if (editingSubject) {
        const { data, error: err } = await supabase
          .from('subjects')
          .update({ name: trimmed, is_active: subjectActive })
          .eq('id', editingSubject.id)
          .select()
          .single()
        if (err) throw err

        setSubjects((prev) =>
          prev.map((s) => (s.id === editingSubject.id ? (data as Subject) : s))
        )
      } else {
        const { data, error: err } = await supabase
          .from('subjects')
          .insert({ name: trimmed, is_active: subjectActive })
          .select()
          .single()
        if (err) throw err

        const created = data as Subject
        setSubjects((prev) => [...prev, created])
        setSelectedSubjectId(created.id)
      }

      setSubjectModalOpen(false)
      router.refresh()
    } catch (err) {
      setSubjectError(
        err instanceof Error ? err.message : 'Fənn yadda saxlanılmadı.'
      )
    } finally {
      setSavingSubject(false)
    }
  }

  async function handleDeleteSubject() {
    if (!deletingSubject) return
    setDeletingSubjectLoading(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: err } = await supabase
        .from('subjects')
        .delete()
        .eq('id', deletingSubject.id)
      if (err) throw err

      const remaining = subjects.filter((s) => s.id !== deletingSubject.id)
      setSubjects(remaining)
      setTopics((prev) => prev.filter((t) => t.subject_id !== deletingSubject.id))
      if (selectedSubjectId === deletingSubject.id) {
        setSelectedSubjectId(remaining[0]?.id ?? null)
      }
      setDeletingSubject(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fənn silinə bilmədi.')
      setDeletingSubject(null)
    } finally {
      setDeletingSubjectLoading(false)
    }
  }

  // ---- Topic handlers ----
  function openCreateTopic() {
    if (!selectedSubjectId) return
    setEditingTopic(null)
    setTopicName('')
    setTopicActive(true)
    setTopicError('')
    setTopicModalOpen(true)
  }

  function openEditTopic(topic: Topic) {
    setEditingTopic(topic)
    setTopicName(topic.name)
    setTopicActive(topic.is_active)
    setTopicError('')
    setTopicModalOpen(true)
  }

  async function handleSaveTopic(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedSubjectId) return
    const trimmed = topicName.trim()
    if (!trimmed) {
      setTopicError('Mövzu adı boş ola bilməz.')
      return
    }

    setSavingTopic(true)
    setTopicError('')
    const supabase = createClient()

    try {
      if (editingTopic) {
        const { data, error: err } = await supabase
          .from('topics')
          .update({ name: trimmed, is_active: topicActive })
          .eq('id', editingTopic.id)
          .select()
          .single()
        if (err) throw err

        setTopics((prev) =>
          prev.map((t) => (t.id === editingTopic.id ? (data as Topic) : t))
        )
      } else {
        const { data, error: err } = await supabase
          .from('topics')
          .insert({
            subject_id: selectedSubjectId,
            name: trimmed,
            is_active: topicActive,
          })
          .select()
          .single()
        if (err) throw err

        setTopics((prev) => [...prev, data as Topic])
      }

      setTopicModalOpen(false)
      router.refresh()
    } catch (err) {
      setTopicError(
        err instanceof Error ? err.message : 'Mövzu yadda saxlanılmadı.'
      )
    } finally {
      setSavingTopic(false)
    }
  }

  async function handleToggleTopic(topic: Topic) {
    const supabase = createClient()
    const nextActive = !topic.is_active
    const { error: err } = await supabase
      .from('topics')
      .update({ is_active: nextActive })
      .eq('id', topic.id)

    if (err) {
      setError(`Mövzu statusu yenilənmədi: ${err.message}`)
      return
    }

    setTopics((prev) =>
      prev.map((t) => (t.id === topic.id ? { ...t, is_active: nextActive } : t))
    )
    router.refresh()
  }

  async function handleDeleteTopic() {
    if (!deletingTopic) return
    setDeletingTopicLoading(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: err } = await supabase
        .from('topics')
        .delete()
        .eq('id', deletingTopic.id)
      if (err) throw err

      setTopics((prev) => prev.filter((t) => t.id !== deletingTopic.id))
      setDeletingTopic(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mövzu silinə bilmədi.')
      setDeletingTopic(null)
    } finally {
      setDeletingTopicLoading(false)
    }
  }

  return (
    <>
      <Header
        title="Fənlər və Mövzular"
        subtitle="Tədris fənlərini və hər fənnə aid mövzuları idarə edin"
        breadcrumbs={[
          { label: 'İdarə paneli', href: '/admin/dashboard' },
          { label: 'Fənlər' },
        ]}
        actions={
          <Button onClick={openCreateSubject} size="md">
            + Yeni fənn
          </Button>
        }
      />

      <PageContent className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Subjects List */}
          <Card className="lg:col-span-5">
            <CardHeader
              title="Fənlər"
              subtitle={`Cəmi ${subjects.length} fənn`}
            />

            {subjects.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-text-secondary">
                  Hələ fənn əlavə edilməyib.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={openCreateSubject}
                  className="mt-3"
                >
                  İlk fənni yarat
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {subjects.map((sub) => {
                  const count = topics.filter(
                    (t) => t.subject_id === sub.id
                  ).length
                  const isSelected = sub.id === selectedSubjectId

                  return (
                    <div
                      key={sub.id}
                      onClick={() => setSelectedSubjectId(sub.id)}
                      className={cn(
                        'p-3 rounded-lg border cursor-pointer transition-base flex items-center justify-between gap-2',
                        isSelected
                          ? 'border-primary bg-primary-light/40'
                          : 'border-border hover:bg-gray-50'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-text-primary truncate">
                            {sub.name}
                          </span>
                          {!sub.is_active && (
                            <Badge variant="default">Deaktiv</Badge>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5">
                          {count} mövzu
                        </p>
                      </div>

                      <div
                        className="flex items-center gap-1 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditSubject(sub)}
                        >
                          Redaktə
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error hover:text-error hover:bg-red-50"
                          onClick={() => setDeletingSubject(sub)}
                        >
                          Sil
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Topics List */}
          <Card className="lg:col-span-7">
            <CardHeader
              title={
                selectedSubject
                  ? `${selectedSubject.name} — Mövzular`
                  : 'Mövzular'
              }
              subtitle={
                selectedSubject
                  ? `Bu fənn üzrə ${filteredTopics.length} mövzu`
                  : 'Mövzuları görmək üçün soldan fənn seçin'
              }
              action={
                selectedSubject && (
                  <Button size="sm" onClick={openCreateTopic}>
                    + Yeni mövzu
                  </Button>
                )
              }
            />

            {!selectedSubject ? (
              <div className="text-center py-12 text-sm text-text-secondary">
                Soldan bir fənn seçin və ya yeni fənn yaradın.
              </div>
            ) : filteredTopics.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm text-text-secondary">
                  Bu fənn üçün hələ mövzu əlavə edilməyib.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={openCreateTopic}
                  className="mt-3"
                >
                  İlk mövzunu əlavə et
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border border border-border rounded-lg">
                {filteredTopics.map((topic) => (
                  <div
                    key={topic.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50/60"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-sm font-medium text-text-primary truncate">
                        {topic.name}
                      </span>
                      <Badge variant={topic.is_active ? 'success' : 'default'} dot>
                        {topic.is_active ? 'Aktiv' : 'Deaktiv'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleTopic(topic)}
                      >
                        {topic.is_active ? 'Deaktiv et' : 'Aktiv et'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditTopic(topic)}
                      >
                        Redaktə
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-error hover:text-error hover:bg-red-50"
                        onClick={() => setDeletingTopic(topic)}
                      >
                        Sil
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </PageContent>

      {/* Subject Create/Edit Modal */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? 'Fənni redaktə et' : 'Yeni fənn yarat'}
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          {subjectError && (
            <div className="bg-red-50 border border-red-200 text-error rounded-md p-3 text-xs">
              {subjectError}
            </div>
          )}
          <Input
            label="Fənn adı"
            placeholder="Məs: Cəbr, Həndəsə, Riyaziyyat"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            required
            autoFocus
          />
          <label className="flex items-center gap-2.5 text-sm text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={subjectActive}
              onChange={(e) => setSubjectActive(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30"
            />
            Fənn aktivdir
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSubjectModalOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" loading={savingSubject}>
              {editingSubject ? 'Yadda saxla' : 'Yarat'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Subject Delete Modal */}
      <Modal
        open={!!deletingSubject}
        onClose={() => setDeletingSubject(null)}
        title="Fənni sil"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold text-text-primary">
              {deletingSubject?.name}
            </span>{' '}
            fənnini və ona bağlı bütün mövzuları silmək istədiyinizə əminsiniz?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeletingSubject(null)}
              disabled={deletingSubjectLoading}
            >
              Ləğv et
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteSubject}
              loading={deletingSubjectLoading}
            >
              Sil
            </Button>
          </div>
        </div>
      </Modal>

      {/* Topic Create/Edit Modal */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopic ? 'Mövzunu redaktə et' : 'Yeni mövzu yarat'}
        subtitle={selectedSubject ? `Fənn: ${selectedSubject.name}` : undefined}
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          {topicError && (
            <div className="bg-red-50 border border-red-200 text-error rounded-md p-3 text-xs">
              {topicError}
            </div>
          )}
          <Input
            label="Mövzu adı"
            placeholder="Məs: Kvadrat tənliklər, Loqarifmlər"
            value={topicName}
            onChange={(e) => setTopicName(e.target.value)}
            required
            autoFocus
          />
          <label className="flex items-center gap-2.5 text-sm text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={topicActive}
              onChange={(e) => setTopicActive(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30"
            />
            Mövzu aktivdir
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTopicModalOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" loading={savingTopic}>
              {editingTopic ? 'Yadda saxla' : 'Yarat'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Topic Delete Modal */}
      <Modal
        open={!!deletingTopic}
        onClose={() => setDeletingTopic(null)}
        title="Mövzunu sil"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold text-text-primary">
              {deletingTopic?.name}
            </span>{' '}
            mövzusunu silmək istədiyinizə əminsiniz?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeletingTopic(null)}
              disabled={deletingTopicLoading}
            >
              Ləğv et
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteTopic}
              loading={deletingTopicLoading}
            >
              Sil
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
