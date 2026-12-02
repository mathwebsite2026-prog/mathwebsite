'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import NextImage from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  FileCheck2,
  GraduationCap,
  Instagram,
  Layers,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  School,
  Sparkles,
  Target,
  UserCheck,
  X,
} from 'lucide-react'

const WHATSAPP_URL =
  'https://wa.me/994515688388?text=Salam%2C%20Zeyn%C9%99b%20m%C3%BC%C9%99llim%C9%99.%20Sizin%20veb%20sayt%C4%B1n%C4%B1z%20vasit%C9%99sil%C9%99%20d%C9%99rsl%C9%99riniz%20haqq%C4%B1nda%20m%C9%99lumat%20%C9%99ld%C9%99%20etdim.%20D%C9%99rsl%C9%99r%C9%99%20qo%C5%9Fulmaq%20ist%C9%99yir%C9%99m.'

const INSTAGRAM_URL = 'https://www.instagram.com/zeyneb.riyaziyyat/'

const NAV_LINKS = [
  { label: 'Ana səhifə', href: '#ana-sehife' },
  { label: 'Müəllim haqqında', href: '#muellim' },
  { label: 'Tədris istiqamətləri', href: '#istiqametler' },
  { label: 'Əlaqə', href: '#elaqe' },
]

const TEACHER_HIGHLIGHTS = [
  {
    icon: UserCheck,
    title: 'Zeynəb Əliyeva',
    description: 'Peşəkar riyaziyyat müəllimi',
  },
  {
    icon: GraduationCap,
    title: '14 illik pedaqoji təcrübə',
    description: 'Uzunmüddətli və sistemli tədris təcrübəsi',
  },
  {
    icon: Award,
    title: 'Sertifikasiya imtahanı: 98 bal',
    description: 'Yüksək ixtisas və metodiki hazırlıq göstəricisi',
  },
  {
    icon: School,
    title: 'Masazır 6 saylı məktəb',
    description: 'Ümumtəhsil məktəbində aktiv pedaqoji fəaliyyət',
  },
  {
    icon: Target,
    title: 'MHM abituriyent hazırlığı',
    description: 'Məqsədyönlü və nəticəyönümlü hazırlıq proqramı',
  },
  {
    icon: BookOpen,
    title: 'DİM proqramı üzrə hazırlıq',
    description: 'Qəbul imtahanı standartlarına tam uyğun tədris',
  },
]

const TEACHING_DIRECTIONS = [
  {
    icon: BookOpen,
    title: 'Məktəb proqramı üzrə riyaziyyat',
    description:
      'Sinif səviyyəsinə uyğun mövzuların sıfırdan, aydın və sistemli şəkildə mənimsədilməsi.',
  },
  {
    icon: GraduationCap,
    title: 'Abituriyent hazırlığı',
    description:
      'Ali məktəblərə qəbul üçün güclü baza, mərhələli proqram və davamlı nəzarət.',
  },
  {
    icon: FileCheck2,
    title: 'DİM imtahanlarına hazırlıq',
    description:
      'Dövlət İmtahan Mərkəzinin proqramına və yeni tipli tapşırıqlara uyğun məşğələlər.',
  },
  {
    icon: Target,
    title: 'MHM hazırlığı',
    description:
      'Mövzu testləri, əlavə tapşırıqlar və yüksək nəticəyə yönəlmiş intensiv hazırlıq.',
  },
  {
    icon: Layers,
    title: 'Mövzu izahları və praktiki çalışmalar',
    description:
      'Hər mövzunun video və yazılı izahı, ardınca isə müxtəlif çətinlik dərəcəli məsələ həlli.',
  },
  {
    icon: CheckCircle2,
    title: 'Sınaq imtahanları',
    description:
      'Mütəmadi yoxlama testləri ilə şagirdin bilik səviyyəsinin ölçülməsi və təhlili.',
  },
]

const QUOTES = [
  {
    text: 'Riyaziyyat — təbiətin yazıldığı dildir.',
    author: 'Qalileo Qaliley',
  },
  {
    text: 'Riyaziyyat elmlərin şahıdır.',
    author: 'Karl Fridrix Qauss',
  },
  {
    text: 'Saf riyaziyyat, özünəməxsus şəkildə, məntiqi ideyaların poeziyasıdır.',
    author: 'Albert Eynşteyn',
  },
]

const MATH_FACTS = [
  'Sıfır (0) rəqəmi Roma rəqəmlərində mövcud deyil.',
  '111,111,111 × 111,111,111 = 12,345,678,987,654,321.',
  'Üçbucağın daxili bucaqlarının cəmi həmişə 180°-dir.',
]

const FORMULAS = [
  {
    name: 'Pifaqor teoremi',
    formula: 'a² + b² = c²',
    note: 'Düzbucaqlı üçbucaqda katetlərin kvadratları cəmi hipotenuzun kvadratına bərabərdir.',
  },
  {
    name: 'Kvadrat tənliyin diskriminantı',
    formula: 'D = b² − 4ac',
    note: 'ax² + bx + c = 0 tənliyinin köklərinin sayını müəyyən edir.',
  },
  {
    name: 'Çevrənin sahəsi',
    formula: 'S = πr²',
    note: 'Radiusu r olan dairənin sahəsini hesablamaq üçün əsas düstur.',
  },
]

interface LandingUser {
  firstName: string
  lastName: string
  role: 'admin' | 'student'
}

export function LandingPage({
  initialUser = null,
}: {
  initialUser?: LandingUser | null
}) {
  const router = useRouter()
  const [user, setUser] = useState<LandingUser | null>(initialUser)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() || 'U'
    : ''
  const cabinetHref =
    user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'

  useEffect(() => {
    if (user) {
      router.prefetch(cabinetHref)
    }
  }, [user, cabinetHref, router])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setAccountMenuOpen(false)
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-zinc-100">
      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#0B0B0C]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#ana-sehife" className="flex items-center gap-3">
            <NextImage
              src="/logo.jpg"
              alt="MathEdu loqosu"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-md border border-yellow-400/40 object-cover"
            />
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-white">
                Math<span className="text-yellow-400">Edu</span>
              </span>
              <span className="block text-xs text-zinc-400">
                Zeynəb Əliyeva
              </span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-zinc-400 transition-colors hover:text-yellow-400"
              >
                {item.label}
              </a>
            ))}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-400 text-sm font-bold text-zinc-950 shadow-sm transition-transform hover:scale-105"
                  aria-label="Hesab menyusu"
                >
                  {initials}
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-zinc-800 bg-[#141417] p-1.5 shadow-xl">
                    <Link
                      href={cabinetHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-100 hover:bg-zinc-800"
                    >
                      Kabinetə gir
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-400 hover:bg-red-950/50"
                    >
                      Çıxış
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-md bg-yellow-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-yellow-300"
              >
                <LogIn className="h-4 w-4" />
                Giriş
              </Link>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-yellow-400 text-xs font-bold text-zinc-950 shadow-sm"
                  aria-label="Hesab menyusu"
                >
                  {initials}
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-44 rounded-xl border border-zinc-800 bg-[#141417] p-1.5 shadow-xl">
                    <Link
                      href={cabinetHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-100 hover:bg-zinc-800"
                    >
                      Kabinetə gir
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-400 hover:bg-red-950/50"
                    >
                      Çıxış
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-md bg-yellow-400 px-3 py-1.5 text-sm font-semibold text-zinc-950"
              >
                <LogIn className="h-4 w-4" />
                Giriş
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menyunu aç"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#141417] text-zinc-200 hover:border-yellow-400/50"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <nav className="border-t border-zinc-800 bg-[#111114] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1.5">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-yellow-400"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section
          id="ana-sehife"
          className="relative overflow-hidden border-b border-zinc-800 bg-[#0B0B0C] bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:36px_36px] py-14 sm:py-20 lg:py-24"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-yellow-400/30 bg-yellow-400/10 px-3 py-1.5 text-xs font-medium text-yellow-300">
                <Calculator className="h-3.5 w-3.5 text-yellow-400" />
                Zeynəb Əliyeva • Riyaziyyat müəllimi
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                Riyaziyyatı anla,{' '}
                <span className="text-yellow-400">gələcəyini qur!</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                Peşəkar tədris, sistemli hazırlıq və fərdi yanaşma ilə
                riyaziyyatda uğura doğru.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-yellow-400 px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-yellow-300"
                >
                  <MessageCircle className="h-4 w-4" />
                  Dərslərə qoşul
                </a>
              </div>

              {/* Compact Stats Strip */}
              <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-zinc-800/90 pt-6">
                <div>
                  <span className="block text-xl font-bold text-yellow-400 sm:text-2xl">
                    14 il
                  </span>
                  <span className="text-xs text-zinc-400">
                    Pedaqoji təcrübə
                  </span>
                </div>
                <div>
                  <span className="block text-xl font-bold text-white sm:text-2xl">
                    98 bal
                  </span>
                  <span className="text-xs text-zinc-400">
                    Sertifikasiya nəticəsi
                  </span>
                </div>
                <div>
                  <span className="block text-xl font-bold text-white sm:text-2xl">
                    DİM & MHM
                  </span>
                  <span className="text-xs text-zinc-400">
                    Tam proqram hazırlığı
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="mx-auto max-w-sm rounded-xl border border-zinc-800 bg-[#141417] p-4 shadow-2xl">
                <NextImage
                  src="/logo.jpg"
                  alt="MathEdu — Riyaziyyatı anla, gələcəyini qur"
                  width={384}
                  height={384}
                  priority
                  className="w-full rounded-lg border border-zinc-800 object-cover"
                />
                <div className="mt-3.5 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-400">
                  <span className="font-semibold text-white">
                    Math<span className="text-yellow-400">Edu</span> Platforması
                  </span>
                  <span className="rounded bg-yellow-400/10 px-2 py-0.5 font-medium text-yellow-400">
                    14 illik təcrübə
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Teacher Section */}
        <section id="muellim" className="bg-[#101012] py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-yellow-400">
                Pedaqoji fəaliyyət
              </span>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Müəlliminizlə tanış olun
              </h2>
              <p className="mt-4 border-l-2 border-yellow-400 pl-4 text-sm leading-relaxed text-zinc-300 sm:text-base">
                &ldquo;14 illik pedaqoji fəaliyyətim ərzində əsas məqsədim
                şagirdlərə riyaziyyatı sadəcə öyrətmək deyil, mövzuları dərindən
                anlamağı, məntiqi düşünməyi və müstəqil şəkildə məsələləri həll
                etməyi aşılamaqdır.&rdquo;
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEACHER_HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-zinc-800 bg-[#161619] p-5 transition-colors hover:border-yellow-400/40"
                  >
                    <div className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-yellow-400/20 bg-yellow-400/10 text-yellow-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-zinc-400">
                      {item.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Teaching Directions */}
        <section
          id="istiqametler"
          className="border-y border-zinc-800 bg-[#0B0B0C] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-yellow-400">
                Proqramlar
              </span>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Tədris istiqamətləri
              </h2>
              <p className="mt-2 text-sm text-zinc-400 sm:text-base">
                Hər bir şagirdin səviyyəsinə və məqsədinə uyğun strukturlaşdırılmış
                tədris proqramları.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEACHING_DIRECTIONS.map((dir) => {
                const Icon = dir.icon
                return (
                  <div
                    key={dir.title}
                    className="rounded-xl border border-zinc-800 bg-[#141417] p-5 transition-colors hover:border-yellow-400/40"
                  >
                    <div className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-[#1C1C21] text-yellow-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      {dir.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      {dir.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Math World Section */}
        <section id="riyaziyyat-dunyasi" className="bg-[#101012] py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-yellow-400">
                Elm və Məntiq
              </span>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Riyaziyyat dünyası
              </h2>
              <p className="mt-2 text-sm text-zinc-400 sm:text-base">
                Məşhur fikirlər, maraqlı faktlar və əsas riyazi düsturlar.
              </p>
            </div>

            {/* Quotes */}
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {QUOTES.map((q) => (
                <div
                  key={q.author}
                  className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#161619] p-5"
                >
                  <p className="text-sm italic leading-relaxed text-zinc-200">
                    &ldquo;{q.text}&rdquo;
                  </p>
                  <p className="mt-4 text-xs font-semibold text-yellow-400">
                    — {q.author}
                  </p>
                </div>
              ))}
            </div>

            {/* Science & Tech + Facts */}
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-[#161619] p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-yellow-400/20 bg-yellow-400/10 text-yellow-400">
                    <Compass className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    Riyaziyyatın elm və texnologiyadakı rolu
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Müasir proqramlaşdırma, süni intellekt, mühəndislik, maliyyə və
                  təbiət elmlərinin əsasında riyazi modellər dayanır. Riyaziyyat
                  insana yalnız hesablamağı deyil, həm də məntiqli qərar verməyi
                  öyrədir.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#161619] p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-yellow-400/20 bg-yellow-400/10 text-yellow-400">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    Maraqlı riyazi faktlar
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm text-zinc-400">
                  {MATH_FACTS.map((fact) => (
                    <li key={fact} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-yellow-400" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Formulas */}
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {FORMULAS.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-zinc-800 bg-[#161619] p-5"
                >
                  <span className="text-xs font-medium text-zinc-400">
                    {item.name}
                  </span>
                  <div className="mt-2 rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3.5 py-2.5 font-mono text-base font-bold text-yellow-400">
                    {item.formula}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Portal Access Section */}
        <section
          id="elaqe"
          className="border-t border-zinc-800 bg-[#0B0B0C] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Contact Card */}
              <div className="rounded-xl border border-zinc-800 bg-[#141417] p-6">
                <h2 className="text-2xl font-bold text-white">Əlaqə</h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Dərslər, qeydiyyat və ətraflı məlumat üçün birbaşa əlaqə
                  saxlaya bilərsiniz.
                </p>

                <div className="mt-6 space-y-3">
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[#0B0B0C] p-4 transition-colors hover:border-yellow-400/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                        <MessageCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="block text-xs text-zinc-400">
                          WhatsApp
                        </span>
                        <span className="text-sm font-semibold text-white">
                          +994 51 568 83 88
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-yellow-400">
                      Yaz →
                    </span>
                  </a>

                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[#0B0B0C] p-4 transition-colors hover:border-yellow-400/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-400/15 text-yellow-400">
                        <Instagram className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="block text-xs text-zinc-400">
                          Instagram
                        </span>
                        <span className="text-sm font-semibold text-white">
                          @zeyneb.riyaziyyat
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-yellow-400">
                      Keçid →
                    </span>
                  </a>
                </div>
              </div>

              {/* Login Portal Card */}
              <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#141417] p-6">
                <div>
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-yellow-400/25 bg-yellow-400/10 text-yellow-400">
                    <LogIn className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl font-bold text-white">
                    Platformaya giriş
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    Mövcud şagird və ya admin hesabınızla daxil olaraq video
                    dərslərə, materiallara, testlərə və nəticələrə baxa
                    bilərsiniz.
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    href="/login"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-yellow-400 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-yellow-300 sm:w-auto"
                  >
                    <LogIn className="h-4 w-4" />
                    Kabinetə daxil ol
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800 bg-[#070708] text-zinc-400">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand */}
            <div>
              <a href="#ana-sehife" className="flex items-center gap-3">
                <NextImage
                  src="/logo.jpg"
                  alt="MathEdu loqosu"
                  width={36}
                  height={36}
                  className="h-9 w-9 rounded-md border border-yellow-400/40 object-cover"
                />
                <div className="leading-tight">
                  <span className="block text-base font-bold text-white">
                    Math<span className="text-yellow-400">Edu</span>
                  </span>
                  <span className="block text-xs text-zinc-500">
                    Zeynəb Əliyeva
                  </span>
                </div>
              </a>
              <p className="mt-4 text-xs leading-relaxed text-zinc-400">
                14 illik pedaqoji təcrübə ilə məktəb proqramı, abituriyent,
                DİM və MHM istiqamətləri üzrə peşəkar riyaziyyat hazırlığı.
              </p>
            </div>

            {/* Navigation */}
            <div>
              <h3 className="text-sm font-semibold text-white">Keçidlər</h3>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a
                    href="#ana-sehife"
                    className="transition-colors hover:text-yellow-400"
                  >
                    Ana səhifə
                  </a>
                </li>
                <li>
                  <a
                    href="#muellim"
                    className="transition-colors hover:text-yellow-400"
                  >
                    Müəllim haqqında
                  </a>
                </li>
                <li>
                  <a
                    href="#istiqametler"
                    className="transition-colors hover:text-yellow-400"
                  >
                    Tədris istiqamətləri
                  </a>
                </li>
                <li>
                  <a
                    href="#riyaziyyat-dunyasi"
                    className="transition-colors hover:text-yellow-400"
                  >
                    Riyaziyyat dünyası
                  </a>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="transition-colors hover:text-yellow-400"
                  >
                    Kabinetə giriş
                  </Link>
                </li>
              </ul>
            </div>

            {/* Directions */}
            <div>
              <h3 className="text-sm font-semibold text-white">
                Tədris istiqamətləri
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                <li>Məktəb proqramı (5–11-ci siniflər)</li>
                <li>Abituriyent hazırlığı</li>
                <li>DİM imtahanlarına hazırlıq</li>
                <li>MHM hazırlığı və sınaqlar</li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className="text-sm font-semibold text-white">Əlaqə</h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                <li>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-yellow-400"
                  >
                    <Phone className="h-3.5 w-3.5 text-yellow-400" />
                    +994 51 568 83 88
                  </a>
                </li>
                <li>
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-yellow-400"
                  >
                    <Instagram className="h-3.5 w-3.5 text-yellow-400" />
                    @zeyneb.riyaziyyat
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-400" />
                  <span>Masazır qəsəbəsi, 6 saylı tam orta məktəb</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row">
            <span>
              © {new Date().getFullYear()} MathEdu — Zeynəb Əliyeva. Bütün
              hüquqlar qorunur.
            </span>
            <span>Riyaziyyat Tədris Platforması</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
