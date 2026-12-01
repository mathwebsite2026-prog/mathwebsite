import { requireAdmin } from '@/lib/auth'
import { Header, PageContent } from '@/components/shared'
import { SettingsManager } from '@/components/admin/SettingsManager'

export default async function AdminSettingsPage() {
  const { profile } = await requireAdmin()

  return (
    <>
      <Header
        title="Parametrlər"
        breadcrumbs={[
          { label: 'Admin', href: '/admin/dashboard' },
          { label: 'Parametrlər' },
        ]}
      />
      <PageContent>
        <SettingsManager profile={profile} />
      </PageContent>
    </>
  )
}
