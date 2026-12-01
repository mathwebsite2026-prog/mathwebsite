'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Class } from '@/types/database'

export interface ClassWithCount extends Class {
  student_count: number
}

interface ClassesManagerProps {
  initialClasses: ClassWithCount[]
}

export function ClassesManager({ initialClasses }: ClassesManagerProps) {
  const router = useRouter()
  const [classes, setClasses] = useState<ClassWithCount[]>(initialClasses)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassWithCount | null>(null)
  const [name, setName] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete modal state
  const [deletingClass, setDeletingClass] = useState<ClassWithCount | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = classes.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  function openCreate() {
    setEditingClass(null)
    setName('')
    setIsActive(true)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(cls: ClassWithCount) {
    setEditingClass(cls)
    setName(cls.name)
    setIsActive(cls.is_active)
    setFormError('')
    setFormOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setFormError('Sinif adı boş ola bilməz.')
      return
    }

    setSaving(true)
    setFormError('')
    const supabase = createClient()

    try {
      if (editingClass) {
        const { data, error: updateError } = await supabase
          .from('classes')
          .update({ name: trimmed, is_active: isActive })
          .eq('id', editingClass.id)
          .select()
          .single()

        if (updateError) throw updateError

        setClasses((prev) =>
          prev.map((c) =>
            c.id === editingClass.id
              ? { ...(data as Class), student_count: c.student_count }
              : c
          )
        )
      } else {
        const { data, error: insertError } = await supabase
          .from('classes')
          .insert({ name: trimmed, is_active: isActive })
          .select()
          .single()

        if (insertError) throw insertError

        setClasses((prev) => [
          { ...(data as Class), student_count: 0 },
          ...prev,
        ])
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

  async function handleToggleActive(cls: ClassWithCount) {
    setError('')
    const supabase = createClient()
    const nextActive = !cls.is_active

    const { error: updateError } = await supabase
      .from('classes')
      .update({ is_active: nextActive })
      .eq('id', cls.id)

    if (updateError) {
      setError(`Status yenilənmədi: ${updateError.message}`)
      return
    }

    setClasses((prev) =>
      prev.map((c) => (c.id === cls.id ? { ...c, is_active: nextActive } : c))
    )
    router.refresh()
  }

  async function handleDelete() {
    if (!deletingClass) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: deleteError } = await supabase
        .from('classes')
        .delete()
        .eq('id', deletingClass.id)

      if (deleteError) throw deleteError

      setClasses((prev) => prev.filter((c) => c.id !== deletingClass.id))
      setDeletingClass(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Sinif silinərkən xəta baş verdi.'
      )
      setDeletingClass(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Siniflər"
        subtitle="Tədris siniflərini yaradın və idarə edin"
        breadcrumbs={[
          { label: 'İdarə paneli', href: '/admin/dashboard' },
          { label: 'Siniflər' },
        ]}
        actions={
          <Button onClick={openCreate} size="md">
            + Yeni sinif
          </Button>
        }
      />

      <PageContent className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <Card padding="sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:max-w-xs">
              <Input
                placeholder="Sinif adına görə axtar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <p className="text-xs text-text-secondary">
              Cəmi: <span className="font-semibold text-text-primary">{filtered.length}</span> sinif
            </p>
          </div>
        </Card>

        <Card padding="none">
          {filtered.length === 0 ? (
            <div className="text-center py-12 px-4">
              <p className="text-sm text-text-secondary">
                {search ? 'Axtarışa uyğun sinif tapılmadı.' : 'Hələ heç bir sinif yaradılmayıb.'}
              </p>
              {!search && (
                <Button onClick={openCreate} variant="secondary" size="sm" className="mt-3">
                  İlk sinfi yarat
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs text-text-secondary">
                    <th className="py-3 px-5 font-medium">Sinif adı</th>
                    <th className="py-3 px-5 font-medium">Şagird sayı</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium">Yaradılma tarixi</th>
                    <th className="py-3 px-5 font-medium text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((cls) => (
                    <tr key={cls.id} className="hover:bg-gray-50/60">
                      <td className="py-3.5 px-5 font-medium text-text-primary">
                        {cls.name}
                      </td>
                      <td className="py-3.5 px-5 text-text-secondary">
                        {cls.student_count} şagird
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant={cls.is_active ? 'success' : 'default'} dot>
                          {cls.is_active ? 'Aktiv' : 'Deaktiv'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-text-secondary">
                        {formatDate(cls.created_at)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleActive(cls)}
                          >
                            {cls.is_active ? 'Deaktiv et' : 'Aktiv et'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEdit(cls)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingClass(cls)}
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
        title={editingClass ? 'Sinfi redaktə et' : 'Yeni sinif yarat'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-error rounded-md p-3 text-xs">
              {formError}
            </div>
          )}

          <Input
            label="Sinif adı"
            placeholder="Məs: 9-A, 10-B, Abituriyent-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />

          <label className="flex items-center gap-2.5 text-sm text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30"
            />
            Sinif aktivdir
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" loading={saving}>
              {editingClass ? 'Yadda saxla' : 'Yarat'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deletingClass}
        onClose={() => setDeletingClass(null)}
        title="Sinfi sil"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold text-text-primary">
              {deletingClass?.name}
            </span>{' '}
            sinfini silmək istədiyinizə əminsiniz?
            {deletingClass && deletingClass.student_count > 0 && (
              <span className="block mt-2 text-warning text-xs">
                Qeyd: Bu sinifdə {deletingClass.student_count} şagird var. Sinif silinərsə, həmin şagirdlər sinifsiz qalacaq.
              </span>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeletingClass(null)}
              disabled={deleting}
            >
              Ləğv et
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>
              Sil
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
