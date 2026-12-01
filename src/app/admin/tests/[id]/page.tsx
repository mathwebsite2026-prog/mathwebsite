import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'

interface ResultRow {
  id: string
  score: number
  max_score: number
  percentage: number
  note: string | null
  created_at: string
  profiles: {
    first_name: string
    last_name: string
    login: string
    classes: { name: string } | null
  } | null
}

export default async function AdminTestStatsPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  const [{ data: test }, { data: resultsData }] = await Promise.all([
    supabase.from('tests').select('*').eq('id', params.id).single(),
    supabase
      .from('test_results')
      .select(
        'id, score, max_score, percentage, note, created_at, profiles(first_name, last_name, login, classes(name))'
      )
      .eq('test_id', params.id)
      .order('score', { ascending: false }),
  ])

  if (!test) {
    notFound()
  }

  const results = (resultsData ?? []) as unknown as ResultRow[]
  const count = results.length
  const scores = results.map((r) => Number(r.score))
  const avgScore =
    count > 0
      ? (scores.reduce((a, b) => a + b, 0) / count).toFixed(2)
      : '0'
  const maxScore = count > 0 ? Math.max(...scores).toFixed(2) : '0'
  const minScore = count > 0 ? Math.min(...scores).toFixed(2) : '0'

  return (
    <>
      <Header
        title={`${test.title} — Statistika`}
        actions={
          <Link href="/admin/tests">
            <Button variant="secondary">← Testlərə qayıt</Button>
          </Link>
        }
      />

      <PageContent>
        {/* Statistika kartları */}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="p-4">
            <div className="text-xs font-medium text-slate-500">
              İştirakçı sayı
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {count}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-slate-500">Orta bal</div>
            <div className="mt-1 text-2xl font-bold text-indigo-600">
              {avgScore}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-slate-500">
              Ən yüksək bal
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">
              {maxScore}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-slate-500">
              Ən aşağı bal
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-600">
              {minScore}
            </div>
          </Card>
        </div>

        {/* İştirakçıların siyahısı (bal sırası ilə) */}
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              İştirakçılar (bal sırası ilə)
            </h2>
          </div>

          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Hələ heç bir şagird bu testdə iştirak etməyib.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Şagird</th>
                    <th className="px-4 py-3">Sinif</th>
                    <th className="px-4 py-3">Bal</th>
                    <th className="px-4 py-3">Qeyd</th>
                    <th className="px-4 py-3">Tarix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {r.profiles
                          ? `${r.profiles.first_name} ${r.profiles.last_name}`
                          : 'Naməlum'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {r.profiles?.classes?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="success">
                          {r.score} / {r.max_score}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {r.note ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(r.created_at)}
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
