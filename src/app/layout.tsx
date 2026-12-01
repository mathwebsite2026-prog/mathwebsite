import type { Metadata } from 'next'
import './globals.css'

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
    <html lang="az" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="custom-scrollbar">
        {children}
      </body>
    </html>
  )
}
