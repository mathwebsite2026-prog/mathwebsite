import { requireStudent } from '@/lib/auth'
import { Sidebar, PageWrapper } from '@/components/shared'

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { profile } = await requireStudent()

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        role="student"
        userName={`${profile.first_name} ${profile.last_name}`}
        userEmail={profile.login}
      />
      <PageWrapper withSidebar>{children}</PageWrapper>
    </div>
  )
}
