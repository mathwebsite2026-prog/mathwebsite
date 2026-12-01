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
import { formatDate, formatFileSize } from '@/lib/utils'
import type {
  Class,
  ContentStatus,
  FileType,
  MaterialWithClasses,
  Subject,
  Topic,
} from '@/types/database'

interface MaterialsManagerProps {
  initialMaterials: MaterialWithClasses[]
  classes: Class[]
  subjects: Subject[]
  topics: Topic[]
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB
const BUCKET = 'materials'

function detectFileType(file: File): FileType | null {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return 'pdf'
  }
  if (file.type.startsWith('image/')) {
    return 'image'
  }
  return null
}

function buildStoragePath(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
  const unique =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${Date.now()}-${unique}.${ext}`
}

export function MaterialsManager({
  initialMaterials,
  classes,
  subjects,
  topics,
}: MaterialsManagerProps) {
  const router = useRouter()
  const [materials, setMaterials] =
    useState<MaterialWithClasses[]>(initialMaterials)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] =
    useState<MaterialWithClasses | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([])
  const [status, setStatus] = useState<ContentStatus>('active')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete modal state
  const [deletingMaterial, setDeletingMaterial] =
    useState<MaterialWithClasses | null>(null)
  const [deleting, setDeleting] = useState(false)

  const classMap = new Map(classes.map((c) => [c.id, c.name]))

  const filtered = materials.filter((m) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      (m.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || m.subject_id === subjectFilter
    const matchesClass =
      classFilter === 'all' ||
      m.material_classes.some((mc) => mc.class_id === classFilter)
    const matchesType = typeFilter === 'all' || m.file_type === typeFilter
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter
    return (
      matchesSearch &&
      matchesSubject &&
      matchesClass &&
      matchesType &&
      matchesStatus
    )
  })

  function openCreate() {
    setEditingMaterial(null)
    setTitle('')
    setDescription('')
    setSelectedFile(null)
    setSubjectId('')
    setTopicId('')
    setSelectedClassIds([])
    setStatus('active')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(material: MaterialWithClasses) {
    setEditingMaterial(material)
    setTitle(material.title)
    setDescription(material.description ?? '')
    setSelectedFile(null)
    setSubjectId(material.subject_id ?? '')
    setTopicId(material.topic_id ?? '')
    setSelectedClassIds(material.material_classes.map((mc) => mc.class_id))
    setStatus(material.status)
    setFormError('')
    setFormOpen(true)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setFormError('')
    if (!file) {
      setSelectedFile(null)
      return
    }
    const detected = detectFileType(file)
    if (!detected) {
      setFormError('Yalnız PDF və ya şəkil faylları yüklənə bilər.')
      e.target.value = ''
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFormError('Fayl ölçüsü 25 MB-dan böyük ola bilməz.')
      e.target.value = ''
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      setFormError('Material başlığı boş ola bilməz.')
      return
    }
    if (!editingMaterial && !selectedFile) {
      setFormError('Zəhmət olmasa PDF və ya şəkil faylı seçin.')
      return
    }

    setSaving(true)
    setFormError('')
    const supabase = createClient()
    let uploadedPath: string | null = null

    try {
      let filePath = editingMaterial?.file_path ?? ''
      let fileType: FileType = editingMaterial?.file_type ?? 'pdf'
      let fileSize = editingMaterial?.file_size ?? 0

      if (selectedFile) {
        const detected = detectFileType(selectedFile)
        if (!detected) {
          throw new Error('Yalnız PDF və ya şəkil faylları yüklənə bilər.')
        }
        uploadedPath = buildStoragePath(selectedFile)
        const { error: uploadErr } = await supabase.storage
          .from(BUCKET)
          .upload(uploadedPath, selectedFile, {
            cacheControl: '3600',
            upsert: false,
          })
        if (uploadErr) throw uploadErr

        filePath = uploadedPath
        fileType = detected
        fileSize = selectedFile.size
      }

      const payload = {
        title: trimmedTitle,
        description: description.trim() || null,
        file_path: filePath,
        file_type: fileType,
        file_size: fileSize,
        subject_id: subjectId || null,
        topic_id: topicId || null,
        status,
      }

      let materialId: string

      if (editingMaterial) {
        const { error: updateErr } = await supabase
          .from('materials')
          .update(payload)
          .eq('id', editingMaterial.id)
        if (updateErr) throw updateErr

        materialId = editingMaterial.id

        const { error: delLinkErr } = await supabase
          .from('material_classes')
          .delete()
          .eq('material_id', materialId)
        if (delLinkErr) throw delLinkErr

        if (uploadedPath && editingMaterial.file_path) {
          await supabase.storage
            .from(BUCKET)
            .remove([editingMaterial.file_path])
        }
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('materials')
          .insert(payload)
          .select('id')
          .single()
        if (insertErr) throw insertErr
        materialId = inserted.id
      }

      if (selectedClassIds.length > 0) {
        const { error: linkErr } = await supabase
          .from('material_classes')
          .insert(
            selectedClassIds.map((cid) => ({
              material_id: materialId,
              class_id: cid,
            }))
          )
        if (linkErr) throw linkErr
      }

      const { data: fresh, error: fetchErr } = await supabase
        .from('materials')
        .select('*, subjects(*), topics(*), material_classes(class_id)')
        .eq('id', materialId)
        .single()
      if (fetchErr) throw fetchErr

      const updatedItem = fresh as unknown as MaterialWithClasses
      if (editingMaterial) {
        setMaterials((prev) =>
          prev.map((m) => (m.id === materialId ? updatedItem : m))
        )
      } else {
        setMaterials((prev) => [updatedItem, ...prev])
      }

      setFormOpen(false)
      router.refresh()
    } catch (err) {
      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath])
      }
      setFormError(
        err instanceof Error ? err.message : 'Əməliyyat zamanı xəta baş verdi.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleOpenFile(material: MaterialWithClasses) {
    setError('')
    const supabase = createClient()
    const { data, error: signErr } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(material.file_path, 3600)

    if (signErr || !data?.signedUrl) {
      setError('Fayl açılarkən xəta baş verdi.')
      return
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  async function handleDownloadFile(material: MaterialWithClasses) {
    setError('')
    setDownloadingId(material.id)
    try {
      const ext = material.file_path.split('.').pop() || (material.file_type === 'pdf' ? 'pdf' : 'png')
      const safeTitle = material.title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'material'
      const fileName = `${safeTitle}.${ext}`

      const supabase = createClient()
      const { data, error: signErr } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(material.file_path, 3600, { download: fileName })

      if (signErr || !data?.signedUrl) {
        throw new Error('Fayl yüklənərkən xəta baş verdi.')
      }

      const link = document.createElement('a')
      link.href = data.signedUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Fayl yüklənərkən xəta baş verdi.'
      )
    } finally {
      setDownloadingId(null)
    }
  }

  async function handleToggleStatus(material: MaterialWithClasses) {
    setError('')
    const nextStatus: ContentStatus =
      material.status === 'active' ? 'inactive' : 'active'
    const supabase = createClient()

    const { error: updateErr } = await supabase
      .from('materials')
      .update({ status: nextStatus })
      .eq('id', material.id)

    if (updateErr) {
      setError('Status yenilənərkən xəta baş verdi.')
      return
    }

    setMaterials((prev) =>
      prev.map((m) =>
        m.id === material.id ? { ...m, status: nextStatus } : m
      )
    )
    router.refresh()
  }

  async function handleDelete() {
    if (!deletingMaterial) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: delErr } = await supabase
        .from('materials')
        .delete()
        .eq('id', deletingMaterial.id)
      if (delErr) throw delErr

      if (deletingMaterial.file_path) {
        await supabase.storage
          .from(BUCKET)
          .remove([deletingMaterial.file_path])
      }

      setMaterials((prev) =>
        prev.filter((m) => m.id !== deletingMaterial.id)
      )
      setDeletingMaterial(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Material silinərkən xəta baş verdi.'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Materiallar"
        subtitle="PDF və şəkil materiallarını yükləyin və siniflərə təyin edin"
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
            Yeni material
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
                placeholder="Material başlığı üzrə axtar..."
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
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">Bütün növlər</option>
                <option value="pdf">PDF</option>
                <option value="image">Şəkil</option>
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
                {materials.length === 0
                  ? 'Hələ material yüklənməyib.'
                  : 'Axtarış nəticəsinə uyğun material tapılmadı.'}
              </p>
              {materials.length === 0 && (
                <Button className="mt-4" onClick={openCreate}>
                  İlk materialı yüklə
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    <th className="px-5 py-3">Material</th>
                    <th className="px-5 py-3">Növ / Ölçü</th>
                    <th className="px-5 py-3">Fənn / Mövzu</th>
                    <th className="px-5 py-3">Siniflər</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Tarix</th>
                    <th className="px-5 py-3 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((material) => (
                    <tr
                      key={material.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="font-medium text-text-primary truncate">
                          {material.title}
                        </p>
                        {material.description && (
                          <p className="text-xs text-text-secondary truncate mt-0.5">
                            {material.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              material.file_type === 'pdf'
                                ? 'warning'
                                : 'info'
                            }
                          >
                            {material.file_type === 'pdf' ? 'PDF' : 'Şəkil'}
                          </Badge>
                          <span className="text-xs text-text-secondary">
                            {formatFileSize(material.file_size)}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary">
                        {material.subjects ? (
                          <div>
                            <span className="text-text-primary font-medium">
                              {material.subjects.name}
                            </span>
                            {material.topics && (
                              <span className="block text-xs text-text-secondary">
                                {material.topics.name}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {material.material_classes.length === 0 ? (
                          <span className="text-xs text-text-secondary">
                            Təyin edilməyib
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {material.material_classes.map((mc) => (
                              <Badge key={mc.class_id} variant="info">
                                {classMap.get(mc.class_id) ?? 'Sinif'}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            material.status === 'active'
                              ? 'success'
                              : 'default'
                          }
                        >
                          {material.status === 'active' ? 'Aktiv' : 'Deaktiv'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary whitespace-nowrap">
                        {formatDate(material.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenFile(material)}
                          >
                            Aç
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={downloadingId === material.id}
                            onClick={() => handleDownloadFile(material)}
                          >
                            Yüklə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(material)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(material)}
                          >
                            {material.status === 'active'
                              ? 'Deaktiv et'
                              : 'Aktiv et'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingMaterial(material)}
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
          editingMaterial ? 'Materialı redaktə et' : 'Yeni material yüklə'
        }
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-error">
              {formError}
            </div>
          )}

          <Input
            label="Material başlığı *"
            placeholder="Məs: Triqonometriya düsturları"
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
              placeholder="Qısa izah (isteğe bağlı)"
              className="w-full px-3 py-2 text-sm bg-white border border-border rounded-lg text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Fayl (PDF və ya şəkil){editingMaterial ? '' : ' *'}
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={handleFileChange}
              className="block w-full text-sm text-text-secondary file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-border file:text-sm file:font-medium file:bg-gray-50 file:text-text-primary hover:file:bg-gray-100"
            />
            <p className="text-xs text-text-secondary mt-1">
              {editingMaterial
                ? `Mövcud fayl saxlanılacaq (${editingMaterial.file_type.toUpperCase()}, ${formatFileSize(editingMaterial.file_size)}). Dəyişmək üçün yeni fayl seçin.`
                : 'Maksimum ölçü: 25 MB. Dəstəklənən formatlar: PDF, PNG, JPG, WEBP.'}
            </p>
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
              {editingMaterial ? 'Yadda saxla' : 'Yüklə'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deletingMaterial)}
        onClose={() => setDeletingMaterial(null)}
        title="Materialı sil"
        maxWidth="sm"
      >
        <p className="text-sm text-text-secondary">
          <span className="font-medium text-text-primary">
            {deletingMaterial?.title}
          </span>{' '}
          materialını və ona bağlı faylı silmək istədiyinizə əminsiniz? Bu
          əməliyyat geri qaytarıla bilməz.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeletingMaterial(null)}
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
