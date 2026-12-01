'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header, PageContent } from '@/components/shared'
import { Button, Card, Input, Badge, Modal } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { Class, ProfileWithClass, UserStatus } from '@/types/database'

interface StudentsManagerProps {
  initialStudents: ProfileWithClass[]
  classes: Class[]
}

const statusLabels: Record<UserStatus, string> = {
  active: 'Aktiv',
  blocked: 'Bloklanıb',
  inactive: 'Deaktiv',
}

const statusVariants: Record<UserStatus, 'success' | 'error' | 'default'> = {
  active: 'success',
  blocked: 'error',
  inactive: 'default',
}

export function StudentsManager({
  initialStudents,
  classes,
}: StudentsManagerProps) {
  const router = useRouter()
  const [students, setStudents] = useState<ProfileWithClass[]>(initialStudents)
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [error, setError] = useState('')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<ProfileWithClass | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [login, setLogin] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState<UserStatus>('active')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete modal state
  const [deletingStudent, setDeletingStudent] = useState<ProfileWithClass | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      `${s.first_name} ${s.last_name}`.toLowerCase().includes(q) ||
      s.login.toLowerCase().includes(q)
    const matchesClass =
      classFilter === 'all' ||
      (classFilter === 'none' ? !s.class_id : s.class_id === classFilter)
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter
    return matchesSearch && matchesClass && matchesStatus
  })

  function openCreate() {
    setEditingStudent(null)
    setFirstName('')
    setLastName('')
    setLogin('')
    setPhone('')
    setPassword('')
    setClassId('')
    setStatus('active')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(student: ProfileWithClass) {
    setEditingStudent(student)
    setFirstName(student.first_name)
    setLastName(student.last_name)
    setLogin(student.login)
    setPhone(student.phone ?? '')
    setPassword('')
    setClassId(student.class_id ?? '')
    setStatus(student.status)
    setFormError('')
    setFormOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setFormError('')

    try {
      if (editingStudent) {
        const res = await fetch(`/api/admin/students/${editingStudent.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            phone: phone.trim() || null,
            class_id: classId || null,
            status,
            ...(password ? { password } : {}),
          }),
        })
        const json = (await res.json()) as {
          student?: ProfileWithClass
          error?: string
        }
        if (!res.ok || !json.student) {
          throw new Error(json.error || 'Yeniləmə zamanı xəta baş verdi.')
        }
        setStudents((prev) =>
          prev.map((s) => (s.id === editingStudent.id ? json.student! : s))
        )
      } else {
        const res = await fetch('/api/admin/students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            login: login.trim(),
            phone: phone.trim() || null,
            password,
            class_id: classId || null,
          }),
        })
        const json = (await res.json()) as {
          student?: ProfileWithClass
          error?: string
        }
        if (!res.ok || !json.student) {
          throw new Error(json.error || 'Şagird yaradılmadı.')
        }
        setStudents((prev) => [json.student!, ...prev])
      }

      setFormOpen(false)
      router.refresh()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Əməliyyat zamanı xəta baş verdi.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleBlock(student: ProfileWithClass) {
    setError('')
    const nextStatus: UserStatus =
      student.status === 'blocked' ? 'active' : 'blocked'

    try {
      const res = await fetch(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const json = (await res.json()) as {
        student?: ProfileWithClass
        error?: string
      }
      if (!res.ok || !json.student) {
        throw new Error(json.error || 'Status dəyişdirilmədi.')
      }
      setStudents((prev) =>
        prev.map((s) => (s.id === student.id ? json.student! : s))
      )
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Status yenilənərkən xəta baş verdi.'
      )
    }
  }

  async function handleDelete() {
    if (!deletingStudent) return
    setDeleting(true)
    setError('')

    try {
      const res = await fetch(`/api/admin/students/${deletingStudent.id}`, {
        method: 'DELETE',
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        throw new Error(json.error || 'Şagird silinmədi.')
      }
      setStudents((prev) => prev.filter((s) => s.id !== deletingStudent.id))
      setDeletingStudent(null)
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Şagird silinərkən xəta baş verdi.'
      )
      setDeletingStudent(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Header
        title="Şagirdlər"
        subtitle="Şagird hesablarını yaradın, sinfə təyin edin və idarə edin"
        breadcrumbs={[
          { label: 'İdarə paneli', href: '/admin/dashboard' },
          { label: 'Şagirdlər' },
        ]}
        actions={
          <Button onClick={openCreate} size="md">
            + Yeni şagird
          </Button>
        }
      />

      <PageContent className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Filters */}
        <Card padding="sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="w-full sm:max-w-xs">
                <Input
                  placeholder="Ad, soyad və ya login ilə axtar..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-2.5 border border-border rounded-md text-sm bg-white text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">Bütün siniflər</option>
                <option value="none">Sinifsiz</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2.5 border border-border rounded-md text-sm bg-white text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">Bütün statuslar</option>
                <option value="active">Aktiv</option>
                <option value="blocked">Bloklanıb</option>
                <option value="inactive">Deaktiv</option>
              </select>
            </div>

            <p className="text-xs text-text-secondary flex-shrink-0">
              Cəmi: <span className="font-semibold text-text-primary">{filtered.length}</span> şagird
            </p>
          </div>
        </Card>

        {/* Table */}
        <Card padding="none">
          {filtered.length === 0 ? (
            <div className="text-center py-12 px-4">
              <p className="text-sm text-text-secondary">
                {students.length === 0
                  ? 'Hələ heç bir şagird əlavə edilməyib.'
                  : 'Filtrə uyğun şagird tapılmadı.'}
              </p>
              {students.length === 0 && (
                <Button onClick={openCreate} variant="secondary" size="sm" className="mt-3">
                  İlk şagirdi əlavə et
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/70 text-left text-xs text-text-secondary">
                    <th className="py-3 px-5 font-medium">Ad Soyad</th>
                    <th className="py-3 px-5 font-medium">Login</th>
                    <th className="py-3 px-5 font-medium">Sinif</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium">Tarix</th>
                    <th className="py-3 px-5 font-medium text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50/60">
                      <td className="py-3.5 px-5 font-medium text-text-primary">
                        {student.first_name} {student.last_name}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-text-secondary">
                        {student.login}
                      </td>
                      <td className="py-3.5 px-5 text-text-secondary">
                        {student.classes?.name ?? '—'}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant={statusVariants[student.status]} dot>
                          {statusLabels[student.status]}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-text-secondary">
                        {formatDate(student.created_at)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleBlock(student)}
                          >
                            {student.status === 'blocked' ? 'Bloku aç' : 'Blokla'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEdit(student)}
                          >
                            Redaktə
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error hover:bg-red-50"
                            onClick={() => setDeletingStudent(student)}
                          >
                            Sil
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </PageContent>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? 'Şagirdi redaktə et' : 'Yeni şagird əlavə et'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-error rounded-md p-3 text-xs">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Ad"
              placeholder="Məs: Əli"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              autoFocus
            />
            <Input
              label="Soyad"
              placeholder="Məs: Məmmədov"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>

          <Input
            label="İstifadəçi adı (Login)"
            placeholder="Məs: ali_memmedov"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            disabled={!!editingStudent}
            hint={
              editingStudent
                ? 'Login dəyişdirilə bilməz.'
                : 'Şagird bu login ilə sistemə daxil olacaq.'
            }
            required={!editingStudent}
          />

          <Input
            label="Nömrə"
            type="tel"
            placeholder="Məs: +994 50 123 45 67"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <Input
            label={editingStudent ? 'Yeni şifrə (istəyə bağlı)' : 'Şifrə'}
            type="password"
            placeholder={
              editingStudent ? 'Dəyişmək istəmirsinizsə boş buraxın' : 'Ən azı 6 simvol'
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required={!editingStudent}
          />

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Sinif
            </label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-border rounded-md text-sm bg-white text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Sinif seçilməyib</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {!c.is_active ? '(Deaktiv)' : ''}
                </option>
              ))}
            </select>
          </div>

          {editingStudent && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className="w-full px-3.5 py-2.5 border border-border rounded-md text-sm bg-white text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="active">Aktiv</option>
                <option value="blocked">Bloklanıb</option>
                <option value="inactive">Deaktiv</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Ləğv et
            </Button>
            <Button type="submit" loading={saving}>
              {editingStudent ? 'Yadda saxla' : 'Yarat'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deletingStudent}
        onClose={() => setDeletingStudent(null)}
        title="Şagirdi sil"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold text-text-primary">
              {deletingStudent?.first_name} {deletingStudent?.last_name}
            </span>{' '}
            adlı şagirdi silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz və şagirdin test nəticələri də silinəcək.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeletingStudent(null)}
              disabled={deleting}
            >
              Ləğv et
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>
              Sil
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
