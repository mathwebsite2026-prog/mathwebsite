'use client'

import { useState } from 'react'
import { Header, PageContent } from '@/components/shared'
import { Card, Input, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Subject, TestWithClasses } from '@/types/database'

interface StudentTestsViewProps {
  tests: TestWithClasses[]
  subjects: Subject[]
}

export function StudentTestsView({ tests, subjects }: StudentTestsViewProps) {
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')

  const filtered = tests.filter((t) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.description?.toLowerCase().includes(q) ?? false)
    const matchesSubject =
      subjectFilter === 'all' || t.subject_id === subjectFilter
    return matchesSearch && matchesSubject
  })

  return (
    <>
      <Header
        title="Testlər"
        subtitle="Sinfinizə təyin edilmiş Google Forms testləri"
      />

      <PageContent>
        <div className="mb-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Test adı üzrə axtar..."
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
              {tests.length === 0
                ? 'Hələ sinfinizə test əlavə edilməyib.'
                : 'Axtarışa uyğun test tapılmadı.'}
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((test) => (
              <Card key={test.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {test.subjects && (
                      <Badge variant="info">{test.subjects.name}</Badge>
                    )}
                    {test.topics && (
                      <Badge variant="default">{test.topics.name}</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    {test.title}
                  </h3>
                  {test.description && (
                    <p className="text-xs text-text-secondary mt-1.5 line-clamp-2">
                      {test.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-text-secondary">
                    {test.test_date
                      ? formatDate(test.test_date)
                      : formatDate(test.created_at)}
                  </span>
                  <a
                    href={test.forms_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
                  >
                    Testə başla
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContent>
    </>
  )
}
