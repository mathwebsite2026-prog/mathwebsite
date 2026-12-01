import { requireAdmin } from '@/lib/auth'
import { Sidebar, PageWrapper } from '@/components/shared'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { profile } = await requireAdmin()

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        role="admin"
        userName={`${profile.first_name} ${profile.last_name}`}
        userEmail={profile.login}
      />
      <PageWrapper withSidebar>{children}</PageWrapper>
    </div>
  )
}
