import { NextResponse } from 'next/server'
import { getCurrentProfile } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

interface CreateStudentBody {
  first_name?: string
  last_name?: string
  login?: string
  phone?: string | null
  password?: string
  class_id?: string | null
}

export async function POST(request: Request) {
  const session = await getCurrentProfile()
  if (!session) {
    return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 })
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'İcazəniz yoxdur.' }, { status: 403 })
  }

  let body: CreateStudentBody
  try {
    body = (await request.json()) as CreateStudentBody
  } catch {
    return NextResponse.json({ error: 'Yanlış sorğu formatı.' }, { status: 400 })
  }

  const firstName = body.first_name?.trim() ?? ''
  const lastName = body.last_name?.trim() ?? ''
  const rawLogin = body.login?.trim().toLowerCase() ?? ''
  const phone = body.phone?.trim() || null
  const password = body.password ?? ''
  const classId = body.class_id || null

  if (!firstName || !lastName) {
    return NextResponse.json(
      { error: 'Ad və soyad mütləqdir.' },
      { status: 400 }
    )
  }

  if (rawLogin.length < 3 || !/^[a-z0-9._@-]+$/.test(rawLogin)) {
    return NextResponse.json(
      { error: 'Login ən azı 3 simvol olmalı və yalnız latın hərfləri, rəqəmlər və . _ - simvollarından ibarət olmalıdır.' },
      { status: 400 }
    )
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: 'Şifrə ən azı 6 simvol olmalıdır.' },
      { status: 400 }
    )
  }

  const adminClient = await createAdminClient()

  const { data: existing } = await adminClient
    .from('profiles')
    .select('id')
    .eq('login', rawLogin)
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: 'Bu login artıq istifadə olunur.' },
      { status: 409 }
    )
  }

  const authEmail = rawLogin.includes('@')
    ? rawLogin
    : `${rawLogin}@mathedu.local`

  const { data: authData, error: authError } =
    await adminClient.auth.admin.createUser({
      email: authEmail,
      password,
      email_confirm: true,
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        login: rawLogin,
        role: 'student',
        class_id: classId,
        status: 'active',
      },
    })

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: authError?.message || 'İstifadəçi yaradılmadı.' },
      { status: 400 }
    )
  }

  if (phone !== null) {
    await adminClient
      .from('profiles')
      .update({ phone })
      .eq('id', authData.user.id)
  }

  const { data: profileData } = await adminClient
    .from('profiles')
    .select('*, classes(*)')
    .eq('id', authData.user.id)
    .maybeSingle()

  if (!profileData) {
    const { data: inserted, error: insertError } = await adminClient
      .from('profiles')
      .insert({
        id: authData.user.id,
        first_name: firstName,
        last_name: lastName,
        login: rawLogin,
        role: 'student',
        class_id: classId,
        status: 'active',
        last_seen_at: null,
      })
      .select('*, classes(*)')
      .single()

    if (insertError) {
      await adminClient.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        { error: `Profil yaradılmadı: ${insertError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ student: inserted }, { status: 201 })
  }

  return NextResponse.json({ student: profileData }, { status: 201 })
}
