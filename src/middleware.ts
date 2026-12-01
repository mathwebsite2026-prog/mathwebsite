import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isAdminRoute = pathname.startsWith('/admin')
  const isStudentRoute = pathname.startsWith('/student')
  const isLoginRoute = pathname === '/login'

  // Daxil olmamış istifadəçi qorunan səhifəyə gedirsə
  if (!user && (isAdminRoute || isStudentRoute)) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    return NextResponse.redirect(loginUrl)
  }

  // Daxil olmuş istifadəçi üçün rol və status yoxlanışı
  if (user && (isAdminRoute || isStudentRoute || isLoginRoute)) {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single()

    const profile = profileData as { role: string; status: string } | null

    // Profil tapılmadıqda və ya hesab deaktiv/bloklandıqda
    if (!profile || profile.status !== 'active') {
      if (!isLoginRoute) {
        const loginUrl = request.nextUrl.clone()
        loginUrl.pathname = '/login'
        loginUrl.searchParams.set('error', 'account_inactive')
        return NextResponse.redirect(loginUrl)
      }
      return supabaseResponse
    }

    const dashboardPath =
      profile.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'

    // Artıq daxil olmuş istifadəçi /login-ə gedirsə öz panelinə yönləndir
    if (isLoginRoute) {
      const url = request.nextUrl.clone()
      url.pathname = dashboardPath
      return NextResponse.redirect(url)
    }

    // Rol uyğunsuzluğu yoxlanışı
    if (isAdminRoute && profile.role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/student/dashboard'
      return NextResponse.redirect(url)
    }

    if (isStudentRoute && profile.role !== 'student') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/dashboard'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
