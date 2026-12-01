import { NextResponse } from 'next/server'
import { getCurrentProfile } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import type { UserStatus } from '@/types/database'

interface UpdateStudentBody {
  first_name?: string
  last_name?: string
  phone?: string | null
  class_id?: string | null
  status?: UserStatus
  password?: string
}

const ALLOWED_STATUSES: UserStatus[] = ['active', 'blocked', 'inactive']

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentProfile()
  if (!session) {
    return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 })
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'İcazəniz yoxdur.' }, { status: 403 })
  }

  const { id } = await context.params
  let body: UpdateStudentBody
  try {
    body = (await request.json()) as UpdateStudentBody
  } catch {
    return NextResponse.json({ error: 'Yanlış sorğu formatı.' }, { status: 400 })
  }

  const updates: {
    first_name?: string
    last_name?: string
    phone?: string | null
    class_id?: string | null
    status?: UserStatus
  } = {}

  if (body.first_name !== undefined) {
    const trimmed = body.first_name.trim()
    if (!trimmed) {
      return NextResponse.json({ error: 'Ad boş ola bilməz.' }, { status: 400 })
    }
    updates.first_name = trimmed
  }

  if (body.last_name !== undefined) {
    const trimmed = body.last_name.trim()
    if (!trimmed) {
      return NextResponse.json({ error: 'Soyad boş ola bilməz.' }, { status: 400 })
    }
    updates.last_name = trimmed
  }

  if (body.class_id !== undefined) {
    updates.class_id = body.class_id || null
  }

  if (body.phone !== undefined) {
    updates.phone = body.phone?.trim() || null
  }

  if (body.status !== undefined) {
    if (!ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Yanlış status dəyəri.' }, { status: 400 })
    }
    updates.status = body.status
  }

  const adminClient = await createAdminClient()

  const { data: target } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('id', id)
    .maybeSingle()

  if (!target || target.role !== 'student') {
    return NextResponse.json({ error: 'Şagird tapılmadı.' }, { status: 404 })
  }

  if (body.password !== undefined && body.password !== '') {
    if (body.password.length < 6) {
      return NextResponse.json(
        { error: 'Yeni şifrə ən azı 6 simvol olmalıdır.' },
        { status: 400 }
      )
    }
    const { error: pwError } = await adminClient.auth.admin.updateUserById(id, {
      password: body.password,
    })
    if (pwError) {
      return NextResponse.json(
        { error: `Şifrə yenilənmədi: ${pwError.message}` },
        { status: 400 }
      )
    }
  }

  const { data: updated, error: updateError } = await adminClient
    .from('profiles')
    .update(updates)
    .eq('id', id)
    .eq('role', 'student')
    .select('*, classes(*)')
    .single()

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message || 'Şagird tapılmadı.' },
      { status: 404 }
    )
  }

  return NextResponse.json({ student: updated })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentProfile()
  if (!session) {
    return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 })
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'İcazəniz yoxdur.' }, { status: 403 })
  }

  const { id } = await context.params
  const adminClient = await createAdminClient()

  const { data: target } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('id', id)
    .maybeSingle()

  if (!target || target.role !== 'student') {
    return NextResponse.json({ error: 'Şagird tapılmadı.' }, { status: 404 })
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(id)
  if (deleteError) {
    return NextResponse.json(
      { error: `Şagird silinmədi: ${deleteError.message}` },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true })
}
