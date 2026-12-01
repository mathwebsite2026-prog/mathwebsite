'use client'

import { useState } from 'react'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Subject, VideoWithClasses } from '@/types/database'

interface StudentVideosViewProps {
  videos: VideoWithClasses[]
  subjects: Subject[]
}

export function StudentVideosView({
  videos,
  subjects,
}: StudentVideosViewProps) {
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [activeVideo, setActiveVideo] = useState<VideoWithClasses | null>(null)

  const filtered = videos.filter((v) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      v.title.toLowerCase().includes(q) ||
      (v.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || v.subject_id === subjectFilter
    return matchesSearch && matchesSubject
  })

  return (
    <>
      <Header
        title="Dərs Videoları"
        subtitle="Sinfinizə təyin edilmiş video dərslər"
      />

      <PageContent>
        <div className="mb-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Video başlığı üzrə axtar..."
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
        </div>

        {filtered.length === 0 ? (
          <Card>
            <div className="py-10 text-center text-sm text-text-secondary">
              {videos.length === 0
                ? 'Hələ sinfinizə video əlavə edilməyib.'
                : 'Axtarışa uyğun video tapılmadı.'}
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((video) => (
              <Card key={video.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {video.subjects && (
                      <Badge variant="info">{video.subjects.name}</Badge>
                    )}
                    {video.topics && (
                      <Badge variant="default">{video.topics.name}</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    {video.title}
                  </h3>
                  {video.description && (
                    <p className="text-xs text-text-secondary mt-1.5 line-clamp-2">
                      {video.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-text-secondary">
                    {formatDate(video.created_at)}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => setActiveVideo(video)}
                  >
                    İzlə
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContent>

      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title={activeVideo?.title ?? 'Video'}
        maxWidth="lg"
      >
        {activeVideo && (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden border border-border bg-black aspect-video">
              <iframe
                src={activeVideo.embed_url}
                title={activeVideo.title}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
            {activeVideo.description && (
              <p className="text-sm text-text-secondary">
                {activeVideo.description}
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
