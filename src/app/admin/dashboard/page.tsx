import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Header, PageContent } from '@/components/shared'
import { Card, CardHeader, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { ProfileWithClass } from '@/types/database'

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const [
    studentsRes,
    activeStudentsRes,
    classesRes,
    subjectsRes,
    topicsRes,
    videosRes,
    materialsRes,
    testsRes,
    recentStudentsRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'student'),
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('status', 'active'),
    supabase.from('classes').select('id', { count: 'exact', head: true }),
    supabase.from('subjects').select('id', { count: 'exact', head: true }),
    supabase.from('topics').select('id', { count: 'exact', head: true }),
    supabase.from('videos').select('id', { count: 'exact', head: true }),
    supabase.from('materials').select('id', { count: 'exact', head: true }),
    supabase.from('tests').select('id', { count: 'exact', head: true }),
    supabase
      .from('profiles')
      .select('*, classes(*)')
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const totalStudents = studentsRes.count ?? 0
  const activeStudents = activeStudentsRes.count ?? 0
  const totalClasses = classesRes.count ?? 0
  const totalSubjects = subjectsRes.count ?? 0
  const totalTopics = topicsRes.count ?? 0
  const totalVideos = videosRes.count ?? 0
  const totalMaterials = materialsRes.count ?? 0
  const totalTests = testsRes.count ?? 0
  const recentStudents = (recentStudentsRes.data ?? []) as unknown as ProfileWithClass[]

  const stats = [
    {
      label: 'Şagirdlər',
      value: totalStudents,
      sub: `${activeStudents} aktiv`,
      href: '/admin/students',
      color: 'bg-blue-50 text-primary',
    },
    {
      label: 'Siniflər',
      value: totalClasses,
      sub: 'Tədris qrupları',
      href: '/admin/classes',
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Fənlər və Mövzular',
      value: totalSubjects,
      sub: `${totalTopics} mövzu`,
      href: '/admin/subjects',
      color: 'bg-emerald-50 text-success',
    },
    {
      label: 'Kontent',
      value: totalVideos + totalMaterials + totalTests,
      sub: `${totalVideos} video · ${totalMaterials} material · ${totalTests} test`,
      href: '/admin/videos',
      color: 'bg-amber-50 text-warning',
    },
  ]

  const quickLinks = [
    {
      title: 'Yeni şagird əlavə et',
      desc: 'Şagird hesabı yaradın və sinfə təyin edin',
      href: '/admin/students',
    },
    {
      title: 'Sinifləri idarə et',
      desc: 'Siniflər yaradın, redaktə edin və ya deaktiv edin',
      href: '/admin/classes',
    },
    {
      title: 'Fənn və mövzular',
      desc: 'Tədris fənlərini və mövzu siyahısını təşkil edin',
      href: '/admin/subjects',
    },
  ]

  return (
    <>
      <Header
        title="İdarə paneli"
        subtitle="Platformanın ümumi statistikası və sürətli idarəetmə"
      />
      <PageContent className="space-y-6">
        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Link key={stat.label} href={stat.href}>
              <Card hover className="h-full">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-bold text-text-primary mt-1">
                      {stat.value}
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      {stat.sub}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-lg text-sm font-semibold ${stat.color}`}
                  >
                    {stat.value}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Students */}
          <Card className="lg:col-span-2">
            <CardHeader
              title="Son əlavə edilən şagirdlər"
              subtitle="Ən son qeydiyyatdan keçən 5 şagird"
              action={
                <Link
                  href="/admin/students"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Hamısına bax →
                </Link>
              }
            />

            {recentStudents.length === 0 ? (
              <div className="text-center py-8 text-sm text-text-secondary">
                Hələ heç bir şagird əlavə edilməyib.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-text-secondary">
                      <th className="pb-2.5 font-medium">Ad Soyad</th>
                      <th className="pb-2.5 font-medium">Login</th>
                      <th className="pb-2.5 font-medium">Sinif</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 font-medium text-right">Tarix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentStudents.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50/60">
                        <td className="py-3 font-medium text-text-primary">
                          {student.first_name} {student.last_name}
                        </td>
                        <td className="py-3 text-text-secondary font-mono text-xs">
                          {student.login}
                        </td>
                        <td className="py-3 text-text-secondary">
                          {student.classes?.name ?? '—'}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              student.status === 'active'
                                ? 'success'
                                : student.status === 'blocked'
                                  ? 'error'
                                  : 'default'
                            }
                            dot
                          >
                            {student.status === 'active'
                              ? 'Aktiv'
                              : student.status === 'blocked'
                                ? 'Bloklanıb'
                                : 'Deaktiv'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right text-xs text-text-secondary">
                          {formatDate(student.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader
              title="Sürətli keçidlər"
              subtitle="Əsas idarəetmə bölmələri"
            />
            <div className="space-y-3">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-primary-light/30 transition-base"
                >
                  <p className="text-sm font-medium text-text-primary">
                    {item.title}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {item.desc}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </PageContent>
    </>
  )
}
