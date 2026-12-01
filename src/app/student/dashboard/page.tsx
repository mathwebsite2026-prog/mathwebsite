import Link from 'next/link'
import { requireStudent } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Header, PageContent } from '@/components/shared'
import { Card, CardHeader, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Class, TestResultFull } from '@/types/database'

export default async function StudentDashboardPage() {
  const { profile } = await requireStudent()
  const supabase = await createClient()

  const [
    classRes,
    videosRes,
    materialsRes,
    testsRes,
    resultsRes,
  ] = await Promise.all([
    profile.class_id
      ? supabase
          .from('classes')
          .select('*')
          .eq('id', profile.class_id)
          .single()
      : Promise.resolve({ data: null }),
    supabase.from('videos').select('id', { count: 'exact', head: true }),
    supabase.from('materials').select('id', { count: 'exact', head: true }),
    supabase.from('tests').select('id', { count: 'exact', head: true }),
    supabase
      .from('test_results')
      .select(
        '*, profiles(first_name, last_name, login, class_id), tests(title, subjects(name))'
      )
      .order('test_date', { ascending: false })
      .limit(5),
  ])

  const studentClass = classRes.data as Class | null
  const videoCount = videosRes.count ?? 0
  const materialCount = materialsRes.count ?? 0
  const testCount = testsRes.count ?? 0
  const recentResults = (resultsRes.data ?? []) as unknown as TestResultFull[]

  const avgPercentage =
    recentResults.length > 0
      ? Math.round(
          (recentResults.reduce((acc, r) => acc + r.percentage, 0) /
            recentResults.length) *
            10
        ) / 10
      : null

  const stats = [
    {
      label: 'Videolar',
      value: videoCount,
      sub: 'Dərs videoları',
      href: '/student/videos',
      color: 'bg-blue-50 text-primary',
    },
    {
      label: 'Materiallar',
      value: materialCount,
      sub: 'PDF və şəkillər',
      href: '/student/materials',
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Testlər',
      value: testCount,
      sub: 'Onlayn testlər',
      href: '/student/tests',
      color: 'bg-amber-50 text-warning',
    },
    {
      label: 'Orta nəticə',
      value: avgPercentage !== null ? `${avgPercentage}%` : '—',
      sub:
        recentResults.length > 0
          ? `Son ${recentResults.length} test`
          : 'Hələ nəticə yoxdur',
      href: '/student/results',
      color: 'bg-emerald-50 text-success',
    },
  ]

  return (
    <>
      <Header
        title={`Xoş gəldin, ${profile.first_name}!`}
        subtitle={
          studentClass
            ? `Sinif: ${studentClass.name}`
            : 'Şəxsi tədris paneli'
        }
      />

      <PageContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="block group">
              <Card className="hover:border-primary/40 transition-colors h-full">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                      {s.label}
                    </p>
                    <p className="text-2xl font-bold text-text-primary mt-1.5">
                      {s.value}
                    </p>
                    <p className="text-xs text-text-secondary mt-1">{s.sub}</p>
                  </div>
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-semibold ${s.color}`}
                  >
                    →
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        <Card padding="none">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <CardHeader
              title="Son test nəticələri"
              subtitle="Ən son qiymətləndirmələriniz"
            />
            <Link
              href="/student/results"
              className="text-xs font-medium text-primary hover:underline"
            >
              Hamısına bax
            </Link>
          </div>

          {recentResults.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-secondary">
              Hələ test nəticəniz yoxdur.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentResults.map((res) => (
                <div
                  key={res.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {res.tests.title}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {res.tests.subjects?.name
                        ? `${res.tests.subjects.name} · `
                        : ''}
                      {formatDate(res.test_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-text-primary">
                      {res.score} / {res.max_score}
                    </span>
                    <Badge
                      variant={
                        res.percentage >= 80
                          ? 'success'
                          : res.percentage >= 50
                            ? 'warning'
                            : 'error'
                      }
                    >
                      {res.percentage}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </PageContent>
    </>
  )
}
