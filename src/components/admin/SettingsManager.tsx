'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, Button, Input, Badge } from '@/components/ui'
import { User, Lock, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react'
import type { Profile } from '@/types/database'

interface SettingsManagerProps {
  profile: Profile
}

export function SettingsManager({ profile }: SettingsManagerProps) {
  const router = useRouter()
  const supabase = createClient()

  const [firstName, setFirstName] = useState(profile.first_name)
  const [lastName, setLastName] = useState(profile.last_name)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault()
    setProfileMessage(null)

    const trimmedFirst = firstName.trim()
    const trimmedLast = lastName.trim()

    if (!trimmedFirst || !trimmedLast) {
      setProfileMessage({ type: 'error', text: 'Ad və soyad boş ola bilməz.' })
      return
    }

    setProfileLoading(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: trimmedFirst,
          last_name: trimmedLast,
        })
        .eq('id', profile.id)

      if (error) throw error

      setProfileMessage({ type: 'success', text: 'Profil məlumatları yeniləndi.' })
      router.refresh()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Xəta baş verdi.'
      setProfileMessage({ type: 'error', text: message })
    } finally {
      setProfileLoading(false)
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasswordMessage(null)

    if (newPassword.length < 6) {
      setPasswordMessage({
        type: 'error',
        text: 'Yeni şifrə ən azı 6 simvoldan ibarət olmalıdır.',
      })
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: 'error',
        text: 'Şifrələr uyğun gəlmir.',
      })
      return
    }

    setPasswordLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) throw error

      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage({ type: 'success', text: 'Şifrə uğurla yeniləndi.' })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Şifrə yenilənərkən xəta baş verdi.'
      setPasswordMessage({ type: 'error', text: message })
    } finally {
      setPasswordLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Profil məlumatları */}
      <Card>
        <CardHeader
          title="Profil Məlumatları"
          subtitle="Admin hesabının əsas məlumatlarını yeniləyin"
          action={
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <User className="w-5 h-5" />
            </div>
          }
        />

        <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <span>Login:</span>
            <span className="font-medium text-text-primary">{profile.login}</span>
            <Badge variant="info">Admin</Badge>
          </div>

          <Input
            label="Ad"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Adınız"
            required
          />

          <Input
            label="Soyad"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Soyadınız"
            required
          />

          {profileMessage && (
            <div
              className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                profileMessage.type === 'success'
                  ? 'bg-success/10 text-success'
                  : 'bg-error/10 text-error'
              }`}
            >
              {profileMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{profileMessage.text}</span>
            </div>
          )}

          <div className="pt-2">
            <Button type="submit" loading={profileLoading}>
              Məlumatları Yadda Saxla
            </Button>
          </div>
        </form>
      </Card>

      {/* Şifrə yeniləmə */}
      <Card>
        <CardHeader
          title="Təhlükəsizlik və Şifrə"
          subtitle="Hesab şifrənizi yeniləyin"
          action={
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Lock className="w-5 h-5" />
            </div>
          }
        />

        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
          <Input
            label="Yeni şifrə"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Ən azı 6 simvol"
            required
          />

          <Input
            label="Yeni şifrə (təkrar)"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Şifrəni təkrar daxil edin"
            required
          />

          {passwordMessage && (
            <div
              className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                passwordMessage.type === 'success'
                  ? 'bg-success/10 text-success'
                  : 'bg-error/10 text-error'
              }`}
            >
              {passwordMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{passwordMessage.text}</span>
            </div>
          )}

          <div className="pt-2">
            <Button type="submit" loading={passwordLoading}>
              Şifrəni Yenilə
            </Button>
          </div>
        </form>
      </Card>

      {/* Sistem məlumatı */}
      <Card className="lg:col-span-2">
        <CardHeader
          title="Sistem və Platforma Statusu"
          subtitle="Tətbiq konfiqurasiyası haqqında əsas məlumatlar"
          action={
            <div className="p-2 rounded-lg bg-success/10 text-success">
              <ShieldCheck className="w-5 h-5" />
            </div>
          }
        />

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-3 rounded-lg border border-border bg-background">
            <div className="text-text-secondary">Platforma</div>
            <div className="font-medium text-text-primary mt-1">Next.js 14 + Supabase</div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-background">
            <div className="text-text-secondary">Autentifikasiya</div>
            <div className="font-medium text-text-primary mt-1">Supabase Auth + RLS</div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-background">
            <div className="text-text-secondary">Fayl Saxlama</div>
            <div className="font-medium text-text-primary mt-1">Supabase Storage (materials)</div>
          </div>
        </div>
      </Card>
    </div>
  )
}
