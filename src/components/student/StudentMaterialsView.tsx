'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge } from '@/components/ui'
import { formatDate, formatFileSize } from '@/lib/utils'
import type { MaterialWithClasses, Subject } from '@/types/database'

interface StudentMaterialsViewProps {
  materials: MaterialWithClasses[]
  subjects: Subject[]
}

export function StudentMaterialsView({
  materials,
  subjects,
}: StudentMaterialsViewProps) {
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const filtered = materials.filter((m) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      (m.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || m.subject_id === subjectFilter
    const matchesType = typeFilter === 'all' || m.file_type === typeFilter
    return matchesSearch && matchesSubject && matchesType
  })

  async function handleOpen(material: MaterialWithClasses) {
    setError('')
    setOpeningId(material.id)
    try {
      const supabase = createClient()
      const { data, error: signErr } = await supabase.storage
        .from('materials')
        .createSignedUrl(material.file_path, 3600)

      if (signErr || !data?.signedUrl) {
        throw new Error('Fayl açılarkən xəta baş verdi.')
      }
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Fayl açılarkən xəta baş verdi.'
      )
    } finally {
      setOpeningId(null)
    }
  }

  async function handleDownload(material: MaterialWithClasses) {
    setError('')
    setDownloadingId(material.id)
    try {
      const ext = material.file_path.split('.').pop() || (material.file_type === 'pdf' ? 'pdf' : 'png')
      const safeTitle = material.title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'material'
      const fileName = `${safeTitle}.${ext}`

      const supabase = createClient()
      const { data, error: signErr } = await supabase.storage
        .from('materials')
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

  return (
    <>
      <Header
        title="Dərs Materialları"
        subtitle="Sinfinizə təyin edilmiş PDF və şəkil materialları"
      />

      <PageContent>
        {error && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-error">
            {error}
          </div>
        )}

        <div className="mb-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Material adı üzrə axtar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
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
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">Bütün növlər</option>
            <option value="pdf">PDF</option>
            <option value="image">Şəkil</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <Card>
            <div className="py-10 text-center text-sm text-text-secondary">
              {materials.length === 0
                ? 'Hələ sinfinizə material əlavə edilməyib.'
                : 'Axtarışa uyğun material tapılmadı.'}
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((material) => (
              <Card key={material.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <Badge
                      variant={
                        material.file_type === 'pdf' ? 'warning' : 'info'
                      }
                    >
                      {material.file_type === 'pdf' ? 'PDF' : 'Şəkil'}
                    </Badge>
                    {material.subjects && (
                      <Badge variant="default">{material.subjects.name}</Badge>
                    )}
                    {material.topics && (
                      <Badge variant="default">{material.topics.name}</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    {material.title}
                  </h3>
                  {material.description && (
                    <p className="text-xs text-text-secondary mt-1.5 line-clamp-2">
                      {material.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-text-secondary">
                    {formatFileSize(material.file_size)} ·{' '}
                    {formatDate(material.created_at)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={downloadingId === material.id}
                      onClick={() => handleDownload(material)}
                    >
                      Yüklə
                    </Button>
                    <Button
                      size="sm"
                      loading={openingId === material.id}
                      onClick={() => handleOpen(material)}
                    >
                      Aç
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContent>
    </>
  )
}
