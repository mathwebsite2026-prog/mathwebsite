import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// YouTube linkini embed URL-ə çevir
export function toYouTubeEmbed(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return `https://www.youtube.com/embed/${match[1]}`
  }
  return null
}

// YouTube linkinin düzgünlüyünü yoxla
export function isValidYouTubeUrl(url: string): boolean {
  return toYouTubeEmbed(url) !== null
}

// Google Forms linkini yoxla
export function isValidFormsUrl(url: string): boolean {
  return /^https:\/\/docs\.google\.com\/forms\//.test(url)
}

// Fayl ölçüsünü oxunaqlı formata çevir
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Tarixi Azərbaycan formatında göstər
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('az-AZ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}
