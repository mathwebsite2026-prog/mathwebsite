import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Daxil ol',
}

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
