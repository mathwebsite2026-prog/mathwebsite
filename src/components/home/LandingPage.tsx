'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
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
  Menu,
  MessageCircle,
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
    icon: ClockIconPlaceholder,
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

function ClockIconPlaceholder(props: { className?: string }) {
  return <GraduationCap className={props.className} />
}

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

export function LandingPage({ initialUser = null }: { initialUser?: LandingUser | null }) {
  const router = useRouter()
  const [user, setUser] = useState<LandingUser | null>(initialUser)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() || 'U'
    : ''
  const cabinetHref =
    user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setAccountMenuOpen(false)
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#ana-sehife" className="flex items-center gap-3">
            <Image
              src="/logo.jpg"
              alt="MathEdu loqosu"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-md border border-border object-cover"
            />
            <div className="leading-tight">
              <span className="block text-base font-bold text-text-primary">
                MathEdu
              </span>
              <span className="block text-xs text-text-secondary">
                Zeynəb Əliyeva
              </span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-text-secondary transition-colors hover:text-primary"
              >
                {item.label}
              </a>
            ))}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow-sm transition-transform hover:scale-105"
                  aria-label="Hesab menyusu"
                >
                  {initials}
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-white p-1.5 shadow-lg z-50">
                    <Link
                      href={cabinetHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-text-primary hover:bg-slate-100"
                    >
                      Kabinetə gir
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      Çıxış
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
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
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-white shadow-sm"
                  aria-label="Hesab menyusu"
                >
                  {initials}
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-44 rounded-xl border border-border bg-white p-1.5 shadow-lg z-50">
                    <Link
                      href={cabinetHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-text-primary hover:bg-slate-100"
                    >
                      Kabinetə gir
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      Çıxış
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white"
              >
                <LogIn className="h-4 w-4" />
                Giriş
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menyunu aç"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-white text-text-primary hover:bg-background"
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
          <nav className="border-t border-border bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-text-secondary hover:bg-background hover:text-primary"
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
          className="border-b border-border bg-white py-12 sm:py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1 text-xs font-medium text-text-secondary">
                <Calculator className="h-3.5 w-3.5 text-primary" />
                Zeynəb Əliyeva • Riyaziyyat müəllimi
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                Riyaziyyatı anla, gələcəyini qur!
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
                Peşəkar tədris, sistemli hazırlıq və fərdi yanaşma ilə
                riyaziyyatda uğura doğru.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                  <MessageCircle className="h-4 w-4" />
                  Dərslərə qoşul
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="mx-auto max-w-sm rounded-lg border border-border bg-background p-4">
                <Image
                  src="/logo.jpg"
                  alt="MathEdu — Riyaziyyatı anla, gələcəyini qur"
                  width={384}
                  height={384}
                  priority
                  className="w-full rounded-md border border-border object-cover"
                />
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-text-secondary">
                  <span className="font-medium text-text-primary">
                    MathEdu Platforması
                  </span>
                  <span>14 illik təcrübə</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Teacher Section */}
        <section id="muellim" className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-bold text-text-primary sm:text-3xl">
                Müəlliminizlə tanış olun
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">
                &ldquo;14 illik pedaqoji fəaliyyətim ərzində əsas məqsədim
                şagirdlərə riyaziyyatı sadəcə öyrətmək deyil, mövzuları dərindən
                anlamağı, məntiqi düşünməyi və müstəqil şəkildə məsələləri həll
                etməyi aşılamaqdır.&rdquo;
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEACHER_HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-border bg-white p-5"
                  >
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary">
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
          className="border-y border-border bg-white py-12 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-text-primary sm:text-3xl">
                Tədris istiqamətləri
              </h2>
              <p className="mt-2 text-sm text-text-secondary sm:text-base">
                Hər bir şagirdin səviyyəsinə və məqsədinə uyğun strukturlaşdırılmış
                tədris proqramları.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEACHING_DIRECTIONS.map((dir) => {
                const Icon = dir.icon
                return (
                  <div
                    key={dir.title}
                    className="rounded-lg border border-border bg-background p-5"
                  >
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-white text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-text-primary">
                      {dir.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                      {dir.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Math World Section */}
        <section id="riyaziyyat-dunyasi" className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-text-primary sm:text-3xl">
                Riyaziyyat dünyası
              </h2>
              <p className="mt-2 text-sm text-text-secondary sm:text-base">
                Məşhur fikirlər, maraqlı faktlar və əsas riyazi düsturlar.
              </p>
            </div>

            {/* Quotes */}
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {QUOTES.map((q) => (
                <div
                  key={q.author}
                  className="flex flex-col justify-between rounded-lg border border-border bg-white p-5"
                >
                  <p className="text-sm italic leading-relaxed text-text-primary">
                    &ldquo;{q.text}&rdquo;
                  </p>
                  <p className="mt-3 text-xs font-semibold text-primary">
                    — {q.author}
                  </p>
                </div>
              ))}
            </div>

            {/* Science & Tech + Facts */}
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-border bg-white p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-primary">
                    <Compass className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Riyaziyyatın elm və texnologiyadakı rolu
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Müasir proqramlaşdırma, süni intellekt, mühəndislik, maliyyə və
                  təbiət elmlərinin əsasında riyazi modellər dayanır. Riyaziyyat
                  insana yalnız hesablamağı deyil, həm də məntiqli qərar verməyi
                  öyrədir.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-white p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Maraqlı riyazi faktlar
                  </h3>
                </div>
                <ul className="space-y-2 text-sm text-text-secondary">
                  {MATH_FACTS.map((fact) => (
                    <li key={fact} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-primary" />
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
                  className="rounded-lg border border-border bg-white p-5"
                >
                  <span className="text-xs font-medium text-text-secondary">
                    {item.name}
                  </span>
                  <div className="mt-1.5 rounded-md border border-border bg-background px-3 py-2 font-mono text-base font-bold text-primary">
                    {item.formula}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Portal Access Section */}
        <section id="elaqe" className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Contact Card */}
              <div className="rounded-lg border border-border bg-white p-6">
                <h2 className="text-2xl font-bold text-text-primary">Əlaqə</h2>
                <p className="mt-2 text-sm text-text-secondary">
                  Dərslər, qeydiyyat və ətraflı məlumat üçün birbaşa əlaqə
                  saxlaya bilərsiniz.
                </p>

                <div className="mt-6 space-y-3">
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-md border border-border bg-background p-4 transition-colors hover:border-primary"
                  >
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-success/10 text-success">
                        <MessageCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="block text-xs text-text-secondary">
                          WhatsApp
                        </span>
                        <span className="text-sm font-semibold text-text-primary">
                          +994 51 568 83 88
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-primary">
                      Yaz →
                    </span>
                  </a>

                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-md border border-border bg-background p-4 transition-colors hover:border-primary"
                  >
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary-light/60 text-primary">
                        <Instagram className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="block text-xs text-text-secondary">
                          Instagram
                        </span>
                        <span className="text-sm font-semibold text-text-primary">
                          @zeyneb.riyaziyyat
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-primary">
                      Keçid →
                    </span>
                  </a>
                </div>
              </div>

              {/* Login Portal Card */}
              <div className="flex flex-col justify-between rounded-lg border border-border bg-white p-6">
                <div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-primary">
                    <LogIn className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl font-bold text-text-primary">
                    Platformaya giriş
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                    Mövcud şagird və ya admin hesabınızla daxil olaraq video
                    dərslərə, materiallara, testlərə və nəticələrə baxa
                    bilərsiniz.
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    href="/login"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:w-auto"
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
      <footer className="border-t border-border bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-text-secondary sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} MathEdu — Zeynəb Əliyeva. Bütün
            hüquqlar qorunur.
          </span>
          <div className="flex items-center gap-4">
            <a href="#ana-sehife" className="hover:text-primary">
              Ana səhifə
            </a>
            <Link href="/login" className="hover:text-primary">
              Giriş
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
