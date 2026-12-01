import type { Metadata } from 'next'
import { LandingPage } from '@/components/home/LandingPage'

export const metadata: Metadata = {
  title: 'MathEdu — Zeynəb Əliyeva | Riyaziyyat Tədris Platforması',
  description:
    'Riyaziyyatı anla, gələcəyini qur! Zeynəb Əliyeva ilə məktəb proqramı, abituriyent, DİM və MHM hazırlığı.',
}

export default function Home() {
  return <LandingPage />
}
