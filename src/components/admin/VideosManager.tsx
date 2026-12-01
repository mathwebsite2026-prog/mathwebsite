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
import { formatDate, toYouTubeEmbed } from '@/lib/utils'
import type {
  Class,
  ContentStatus,
  Subject,
  Topic,
  VideoWithClasses,
} from '@/types/database'

interface VideosManagerProps {
  initialVideos: VideoWithClasses[]
  classes: Class[]
  subjects: Subject[]
  topics: Topic[]
}

export function VideosManager({
  initialVideos,
  classes,
  subjects,
  topics,
}: VideosManagerProps) {
  const router = useRouter()
  const [videos, setVideos] = useState<VideoWithClasses[]>(initialVideos)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingVideo, setEditingVideo] = useState<VideoWithClasses | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([])
  const [status, setStatus] = useState<ContentStatus>('active')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Preview & Delete modal state
  const [previewVideo, setPreviewVideo] = useState<VideoWithClasses | null>(null)
  const [deletingVideo, setDeletingVideo] = useState<VideoWithClasses | null>(null)
  const [deleting, setDeleting] = useState(false)

  const classMap = new Map(classes.map((c) => [c.id, c.name]))
  const previewEmbed = toYouTubeEmbed(youtubeUrl.trim())

  const filtered = videos.filter((v) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      v.title.toLowerCase().includes(q) ||
      (v.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || v.subject_id === subjectFilter
    const matchesClass =
      classFilter === 'all' ||
      v.video_classes.some((vc) => vc.class_id === classFilter)
    const matchesStatus = statusFilter === 'all' || v.status === statusFilter
    return matchesSearch && matchesSubject && matchesClass && matchesStatus
  })

  function openCreate() {
    setEditingVideo(null)
    setTitle('')
    setDescription('')
    setYoutubeUrl('')
    setSubjectId('')
    setTopicId('')
    setSelectedClassIds([])
    setStatus('active')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(video: VideoWithClasses) {
    setEditingVideo(video)
    setTitle(video.title)
    setDescription(video.description ?? '')
    setYoutubeUrl(video.youtube_url)
    setSubjectId(video.subject_id ?? '')
    setTopicId(video.topic_id ?? '')
    setSelectedClassIds(video.video_classes.map((vc) => vc.class_id))
    setStatus(video.status)
    setFormError('')
    setFormOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedUrl = youtubeUrl.trim()
    const embedUrl = toYouTubeEmbed(trimmedUrl)

    if (!trimmedTitle) {
      setFormError('Video başlığı boş ola bilməz.')
      return
    }
    if (!embedUrl) {
      setFormError(
        'Düzgün YouTube linki daxil edin (məs: https://www.youtube.com/watch?v=... və ya https://youtu.be/...).'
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
        youtube_url: trimmedUrl,
        embed_url: embedUrl,
        subject_id: subjectId || null,
        topic_id: topicId || null,
        status,
      }

      let videoId: string

      if (editingVideo) {
        const { error: updateError } = await supabase
          .from('videos')
          .update(payload)
          .eq('id', editingVideo.id)
        if (updateError) throw updateError

        videoId = editingVideo.id

        const { error: delErr } = await supabase
          .from('video_classes')
          .delete()
          .eq('video_id', videoId)
        if (delErr) throw delErr
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from('videos')
          .insert(payload)
          .select('id')
          .single()
        if (insertError) throw insertError
        videoId = inserted.id
      }

      if (selectedClassIds.length > 0) {
        const { error: linkErr } = await supabase.from('video_classes').insert(
          selectedClassIds.map((cid) => ({ video_id: videoId, class_id: cid }))
        )
        if (linkErr) throw linkErr
      }

      const { data: fresh, error: fetchErr } = await supabase
        .from('videos')
        .select('*, subjects(*), topics(*), video_classes(class_id)')
        .eq('id', videoId)
        .single()
      if (fetchErr) throw fetchErr

      const updatedItem = fresh as unknown as VideoWithClasses
      if (editingVideo) {
        setVideos((prev) =>
          prev.map((v) => (v.id === videoId ? updatedItem : v))
        )
      } else {
        setVideos((prev) => [updatedItem, ...prev])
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

  async function handleToggleStatus(video: VideoWithClasses) {
    setError('')
    const nextStatus: ContentStatus =
      video.status === 'active' ? 'inactive' : 'active'
    const supabase = createClient()

    const { error: updateErr } = await supabase
      .from('videos')
      .update({ status: nextStatus })
      .eq('id', video.id)

    if (updateErr) {
      setError('Status yenilənərkən xəta baş verdi.')
      return
    }

    setVideos((prev) =>
      prev.map((v) => (v.id === video.id ? { ...v, status: nextStatus } : v))
    )
    router.refresh()
  }

  async function handleDelete() {
    if (!deletingVideo) return
    setDeleting(true)
    setError('')
    const supabase = createClient()

    try {
      const { error: delErr } = await supabase
        .from('videos')
        .delete()
        .eq('id', deletingVideo.id)
      if (delErr) throw delErr

      setVideos((prev) => prev.filter((v) => v.id !== deletingVideo.id))
      setDeletingVideo(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Video silinərkən xəta baş verdi.'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Videolar"
        subtitle="YouTube dərs videolarını əlavə edin və siniflərə təyin edin"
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
            Yeni video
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
                placeholder="Video başlığı üzrə axtar..."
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
                {videos.length === 0
                  ? 'Hələ video əlavə edilməyib.'
                  : 'Axtarış nəticəsinə uyğun video tapılmadı.'}
              </p>
              {videos.length === 0 && (
                <Button className="mt-4" onClick={openCreate}>
                  İlk videonu əlavə et
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    <th className="px-5 py-3">Video</th>
                    <th className="px-5 py-3">Fənn / Mövzu</th>
                    <th className="px-5 py-3">Siniflər</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Tarix</th>
                    <th className="px-5 py-3 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((video) => (
                    <tr
                      key={video.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="font-medium text-text-primary truncate">
                          {video.title}
                        </p>
                        {video.description && (
                          <p className="text-xs text-text-secondary truncate mt-0.5">
                            {video.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary">
                        {video.subjects ? (
                          <div>
                            <span className="text-text-primary font-medium">
                              {video.subjects.name}
                            </span>
                            {video.topics && (
                              <span className="block text-xs text-text-secondary">
                                {video.topics.name}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {video.video_classes.length === 0 ? (
                          <span className="text-xs text-text-secondary">
                            Təyin edilməyib
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {video.video_classes.map((vc) => (
                              <Badge key={vc.class_id} variant="info">
                                {classMap.get(vc.class_id) ?? 'Sinif'}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            video.status === 'active' ? 'success' : 'default'
                          }
                        >
                          {video.status === 'active' ? 'Aktiv' : 'Deaktiv'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary whitespace-nowrap">
                        {formatDate(video.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewVideo(video)}
                          >
                            Önizlə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(video)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(video)}
                          >
                            {video.status === 'active'
                              ? 'Deaktiv et'
                              : 'Aktiv et'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingVideo(video)}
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
        title={editingVideo ? 'Videonu redaktə et' : 'Yeni video əlavə et'}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-error">
              {formError}
            </div>
          )}

          <Input
            label="Video başlığı *"
            placeholder="Məs: Kvadrat tənliklər — Dərs 1"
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

          <Input
            label="YouTube linki *"
            placeholder="https://www.youtube.com/watch?v=..."
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            required
          />

          {previewEmbed && (
            <div className="rounded-lg overflow-hidden border border-border bg-black aspect-video">
              <iframe
                src={previewEmbed}
                title="Video önizləmə"
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          )}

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
              {editingVideo ? 'Yadda saxla' : 'Əlavə et'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewVideo)}
        onClose={() => setPreviewVideo(null)}
        title={previewVideo?.title ?? 'Video önizləmə'}
        maxWidth="lg"
      >
        {previewVideo && (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden border border-border bg-black aspect-video">
              <iframe
                src={previewVideo.embed_url}
                title={previewVideo.title}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
            {previewVideo.description && (
              <p className="text-sm text-text-secondary">
                {previewVideo.description}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deletingVideo)}
        onClose={() => setDeletingVideo(null)}
        title="Videonu sil"
        maxWidth="sm"
      >
        <p className="text-sm text-text-secondary">
          <span className="font-medium text-text-primary">
            {deletingVideo?.title}
          </span>{' '}
          videosunu silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla
          bilməz.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeletingVideo(null)}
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
