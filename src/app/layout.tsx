import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    template: '%s | MathEdu',
    default: 'MathEdu — Riyaziyyat Öyrənmə Platformu',
  },
  description:
    'Şagirdlər üçün interaktiv riyaziyyat öyrənmə platformu. Video dərslər, materiallar və testlər.',
  keywords: ['riyaziyyat', 'təhsil', 'video dərslər', 'testlər', 'şagird'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="az" suppressHydrationWarning className={inter.className}>
      <body className="custom-scrollbar">
        {children}
      </body>
    </html>
  )
}
