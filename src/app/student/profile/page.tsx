import { requireStudent } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Header, PageContent } from '@/components/shared'
import { Card, CardHeader, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Class } from '@/types/database'

export default async function StudentProfilePage() {
  const { profile } = await requireStudent()
  const supabase = await createClient()

  const { data: classData } = profile.class_id
    ? await supabase
        .from('classes')
        .select('*')
        .eq('id', profile.class_id)
        .single()
    : { data: null }

  const studentClass = classData as Class | null

  return (
    <>
      <Header
        title="Profilim"
        subtitle="Şəxsi hesab məlumatlarınız"
      />

      <PageContent>
        <Card className="max-w-xl">
          <CardHeader
            title={`${profile.first_name} ${profile.last_name}`}
            subtitle={`@${profile.login}`}
          />

          <dl className="mt-4 divide-y divide-border text-sm">
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Ad</dt>
              <dd className="font-medium text-text-primary">
                {profile.first_name}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Soyad</dt>
              <dd className="font-medium text-text-primary">
                {profile.last_name}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Login</dt>
              <dd className="font-medium text-text-primary">{profile.login}</dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Sinif</dt>
              <dd className="font-medium text-text-primary">
                {studentClass ? (
                  <Badge variant="info">{studentClass.name}</Badge>
                ) : (
                  'Təyin edilməyib'
                )}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Status</dt>
              <dd>
                <Badge variant="success">Aktiv</Badge>
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-text-secondary">Qeydiyyat tarixi</dt>
              <dd className="text-text-primary">
                {formatDate(profile.created_at)}
              </dd>
            </div>
          </dl>
        </Card>
      </PageContent>
    </>
  )
}
