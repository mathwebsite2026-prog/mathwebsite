import { createClient } from '@/lib/supabase/server'
import { Header, PageContent } from '@/components/shared'
import { Card, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { TestResultFull } from '@/types/database'

export default async function StudentResultsPage() {
  const supabase = await createClient()

  const { data } = await supabase
    .from('test_results')
    .select(
      '*, profiles(first_name, last_name, login, class_id), tests(title, subjects(name))'
    )
    .order('test_date', { ascending: false })

  const results = (data ?? []) as unknown as TestResultFull[]
  const avgPct =
    results.length > 0
      ? Math.round(
          (results.reduce((acc, r) => acc + r.percentage, 0) / results.length) *
            10
        ) / 10
      : null
  const bestPct =
    results.length > 0
      ? Math.max(...results.map((r) => r.percentage))
      : null

  return (
    <>
      <Header
        title="Nəticələrim"
        subtitle="İştirak etdiyiniz testlər üzrə qiymətləndirmə nəticələri"
      />

      <PageContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Card>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Ümumi test sayı
            </p>
            <p className="text-2xl font-bold text-text-primary mt-1.5">
              {results.length}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Orta nəticə
            </p>
            <p className="text-2xl font-bold text-text-primary mt-1.5">
              {avgPct !== null ? `${avgPct}%` : '—'}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Ən yüksək nəticə
            </p>
            <p className="text-2xl font-bold text-success mt-1.5">
              {bestPct !== null ? `${bestPct}%` : '—'}
            </p>
          </Card>
        </div>

        <Card padding="none">
          {results.length === 0 ? (
            <div className="p-12 text-center text-sm text-text-secondary">
              Hələ test nəticəniz daxil edilməyib.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    <th className="px-5 py-3">Test</th>
                    <th className="px-5 py-3">Fənn</th>
                    <th className="px-5 py-3">Bal</th>
                    <th className="px-5 py-3">Faiz</th>
                    <th className="px-5 py-3">Tarix</th>
                    <th className="px-5 py-3">Qeyd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {results.map((res) => (
                    <tr
                      key={res.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium text-text-primary">
                        {res.tests.title}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary">
                        {res.tests.subjects?.name ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-text-primary whitespace-nowrap">
                        {res.score} / {res.max_score}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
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
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary whitespace-nowrap">
                        {formatDate(res.test_date)}
                      </td>
                      <td className="px-5 py-3.5 text-text-secondary max-w-xs">
                        {res.note || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </PageContent>
    </>
  )
}
