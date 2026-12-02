# PROJECT_CONTEXT.md

> Bu fayl agent tərəfindən idarə edilir. Hər mərhələnin sonunda yenilənir.
> Yeni söhbətdə bu faylı agentə ver ki, hardayıq bilsin.

---

## ✅ Tamamlanan Mərhələlər

### Mərhələ 1 — Arxitektura (30.11.2026)

**Görülən işlər:**
- Next.js 14 (App Router) layihə strukturu yaradıldı
- Bütün qovluqlar əl ilə yaradıldı (admin + şagird route-ları)
- TypeScript tipləri yazıldı (`src/types/database.ts`)
- Supabase client faylları yaradıldı (`client.ts`, `server.ts`)
- Utility funksiyalar yazıldı (`utils.ts`)
- Tailwind konfiqurasiyası tamamlandı (rəng palitrası daxil)
- DB migration faylı hazırlandı
- `.env.example`, `SETUP.md`, `.gitignore` yaradıldı

**Verilənlər bazası:**
- `001_initial_schema.sql` hazırdır — Supabase SQL Editor-da icra edilməlidir
- Cədvəllər: `profiles`, `classes`, `subjects`, `topics`, `videos`, `video_classes`, `materials`, `material_classes`, `tests`, `test_classes`, `test_results`
- RLS aktiv edilib (tam politikalar Mərhələ 3-də)
- `updated_at` trigger-ləri quraşdırılıb
- `handle_new_user()` trigger — yeni istifadəçi yaradıldıqda profil avtomatik əlavə olunur

---

### Mərhələ 2 — Əsas quruluş və dizayn (30.11.2026)

**Görülən işlər:**
- `src/app/globals.css` — Tailwind bazası, custom scrollbar, focus ring və utility-lər
- `src/app/layout.tsx` — Root layout (`az` dili, Inter şrifti, metadata)
- `src/app/page.tsx` — Ana səhifə (`/login`-ə yönləndirir)
- `src/app/(auth)/login/page.tsx` və `layout.tsx` — Giriş səhifəsi UI (şifrə göstər/gizlə, xəta bildirişi, loading state)
- `src/components/ui/` — `Button`, `Input`, `Card` (`CardHeader`, `CardDivider`), `Badge` və `index.ts`
- `src/components/shared/` — `Sidebar` (admin/student naviqasiyası), `Header` (breadcrumbs, actions), `PageWrapper`, `PageContent` və `index.ts`

**Hələ edilməyənlər (növbəti mərhələlər üçün):**
- `npm install` icra edilməyib (istifadəçi özü etməlidir)
- Supabase layihəsi qurulmayıb (istifadəçi özü etməlidir)
- `.env.local` doldurulmayıb
- Admin hesabı yaradılmayıb
- Storage bucket yaradılmayıb

**Məlum xətalar:** Yoxdur

---

### Mərhələ 3 — Auth və RLS Politikaları (30.11.2026)

**Görülən işlər:**
- `supabase/migrations/002_rls_policies.sql` — Bütün 11 cədvəl üçün tam RLS politikaları və rekursiyasız köməkçi funksiyalar (`is_admin()`, `is_active_user()`, `get_my_class_id()`)
- `src/middleware.ts` — Supabase Auth sessiya yeniləməsi və rol əsaslı route qorunması (`/admin/*`, `/student/*`, `/login`)
- `src/lib/auth.ts` — Server-side auth helper-lər (`getCurrentProfile`, `requireAdmin`, `requireStudent`)
- `src/app/(auth)/login/page.tsx` — Real Supabase `signInWithPassword` inteqrasiyası, aktivlik və rol yoxlanışı
- `src/components/shared/Sidebar.tsx` — Çıxış (`signOut`) düyməsi əlavə edildi

---

### Mərhələ 4 — Admin Paneli (Əsas İdarəetmə) (30.11.2026)

**Görülən işlər:**
- `src/components/ui/Modal.tsx` — Yenidən istifadə edilə bilən modal komponenti (`src/components/ui/index.ts`-dən ixrac edildi)
- `src/app/admin/layout.tsx` — Admin route-ları üçün `requireAdmin()` yoxlaması, `Sidebar` və `PageWrapper`
- `src/app/admin/dashboard/page.tsx` — Admin Dashboard (şagird, sinif, fənn, mövzu, video, material, test sayları, son 5 şagird və sürətli keçidlər)
- `src/app/admin/classes/page.tsx` və `src/components/admin/ClassesManager.tsx` — Siniflər CRUD (yaratma, redaktə, aktiv/deaktiv etmə, silmə, axtarış)
- `src/app/admin/subjects/page.tsx` və `src/components/admin/SubjectsManager.tsx` — Fənlər və Mövzular CRUD (iki panelli idarəetmə, yaratma, redaktə, aktiv/deaktiv, silmə)
- `src/app/api/admin/students/route.ts` və `src/app/api/admin/students/[id]/route.ts` — Admin service-role API route-ları (`POST`, `PATCH`, `DELETE`)
- `src/app/admin/students/page.tsx` və `src/components/admin/StudentsManager.tsx` — Şagirdlər CRUD (yaratma, redaktə, şifrə yeniləmə, bloklama/bloku açma, sinif/status filtri, silmə)
- `src/types/database.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts` — `@supabase/supabase-js` v2.120 + `@supabase/ssr` v0.5.2 tip uyğunsuzluğu düzəldildi (`npx tsc --noEmit` xətasız keçir)

---

### Mərhələ 5 — Admin Paneli (Kontent və Nəticələr) (01.12.2026)

**Görülən işlər:**
- `supabase/migrations/003_storage_policies.sql` — `materials` private bucket və Storage RLS politikaları (admin tam icazə, aktiv şagirdlər öz sinfinə təyin edilmiş materialları oxuya bilər)
- `src/components/admin/ContentFormFields.tsx` — Kontent formaları üçün ortaq `SubjectTopicSelect` (fənnə görə mövzu filtrasiyası) və `ClassCheckboxGroup` (siniflərə təyin etmə) komponentləri
- `src/app/admin/videos/page.tsx` və `src/components/admin/VideosManager.tsx` — Videolar CRUD (YouTube linki, avtomatik embed URL, modal içi canlı önizləmə, fənn/sinif/status filtrləri, siniflərə təyin)
- `src/app/admin/materials/page.tsx` və `src/components/admin/MaterialsManager.tsx` — Materiallar CRUD (Supabase Storage `materials` bucket-ə PDF/şəkil yükləmə, signed URL ilə açma, ölçü/növ yoxlanışı, siniflərə təyin, silindikdə faylın da silinməsi)
- `src/app/admin/tests/page.tsx` və `src/components/admin/TestsManager.tsx` — Testlər CRUD (Google Forms linki, test tarixi, siniflərə təyin, fənn/sinif/status filtrləri)
- `src/app/admin/results/page.tsx` və `src/components/admin/ResultsManager.tsx` — Test Nəticələri CRUD (şagird və test seçimi, bal/maksimum bal, canlı faiz hesablanması, qeyd, unikal nəticə yoxlanışı)

---

### Mərhələ 6 — Şagird Paneli (01.12.2026)

**Görülən işlər:**
- `src/app/student/layout.tsx` — Şagird route-ları üçün `requireStudent()` yoxlaması, `Sidebar` (`role="student"`) və `PageWrapper`
- `src/app/student/dashboard/page.tsx` — Şagird Dashboard (sinif məlumatı, video/material/test sayları, orta nəticə %, son 5 test nəticəsi)
- `src/app/student/videos/page.tsx` və `src/components/student/StudentVideosView.tsx` — Sinifə təyin edilmiş dərs videoları (axtarış, fənn filtri, modal içi YouTube embed pleyer)
- `src/app/student/materials/page.tsx` və `src/components/student/StudentMaterialsView.tsx` — Sinifə təyin edilmiş PDF/şəkil materialları (axtarış, fənn və növ filtrləri, signed URL ilə açma)
- `src/app/student/tests/page.tsx` və `src/components/student/StudentTestsView.tsx` — Sinifə təyin edilmiş Google Forms testləri (axtarış, fənn filtri, "Testə başla" keçidi)
- `src/app/student/results/page.tsx` — Şagirdin öz test nəticələri (ümumi test sayı, orta və ən yüksək faiz, ətraflı cədvəl)
- `src/app/student/profile/page.tsx` — Şagirdin şəxsi profil məlumatları

---

### Mərhələ 7 — Yekunlaşdırma və Deploy Hazırlığı (01.12.2026)

**Görülən işlər:**
- `src/app/admin/settings/page.tsx` və `src/components/admin/SettingsManager.tsx` — Admin Parametrlər səhifəsi (profil ad/soyad yeniləmə, şifrə yeniləmə, sistem statusu)
- `npx tsc --noEmit` — TypeScript tip yoxlanışı xətasız keçdi
- `npm run build` — Windows sandbox mühitində `.next` qovluğuna `EPERM: operation not permitted, mkdir` verdiyi üçün lokalda istifadəçi tərəfindən təsdiqlənməlidir

**Supabase & Vercel Deploy Yoxlama Siyahısı:**
- [ ] `npm install` icra edilib
- [ ] Supabase layihəsi yaradılıb və `001_initial_schema.sql`, `002_rls_policies.sql`, `003_storage_policies.sql` icra edilib
- [ ] `.env.local` (və Vercel Environment Variables) doldurulub: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- [ ] İlk Admin hesabı Supabase Auth-da yaradılıb və `profiles` cədvəlində `role = 'admin'` təyin edilib
- [ ] `npm run build` lokalda xətasız keçir
- [ ] Vercel-ə deploy edilib və `/login` üzərindən giriş yoxlanılıb

---

### Mərhələ 8 — Yeni İctimai Ana Səhifə (MathEdu) (01.12.2026)

**Görülən işlər:**
- `public/logo.jpg` — İstifadəçinin təqdim etdiyi MathEdu loqosu əlavə edildi
- `src/app/icon.svg` — Sadələşdirilmiş SVG favicon yaradıldı
- `src/components/home/LandingPage.tsx` — Mövcud dizayn dilinə və rəng palitrasına uyğun, tam responsive ictimai ana səhifə (Navbar + mobil menyu, Hero, Müəllim haqqında, Tədris istiqamətləri, Riyaziyyat dünyası, Nəticələr strukturu, Əlaqə — WhatsApp/Instagram, və mövcud `/login` səhifəsinə yönləndirən Giriş düymələri)
- `src/app/page.tsx` — Yönləndirmə (`/login`) əvəzinə yeni ictimai ana səhifə və SEO metadata əlavə edildi
- `src/app/api/admin/students/[id]/route.ts` — `PATCH` metodunda şifrə yenilənməzdən əvvəl `role === 'student'` yoxlanışı əlavə edildi
- `npx tsc --noEmit` — Xətasız keçdi

---

### Mərhələ 9 — Mobil və Planşet Uyğunluğu (Responsive Layout) (01.12.2026)

**Görülən işlər:**
- `src/components/shared/Sidebar.tsx` — Masaüstü (`lg+`) ekranlarda sol sabit menyu saxlanıldı; telefon və planşetlərdə (`< lg`) sol menyu gizlədildi və əvəzinə:
  - Aşağıda sabit naviqasiya paneli (`fixed bottom-0`) əlavə edildi (şagirdlərdə bütün 6 bölmə, adminlərdə planşetdə bütün 9 bölmə, telefonlarda isə 4 əsas bölmə + "Digər" açılan alt menyu vərəqi)
  - Sağ yuxarı küncdə hesab menyusu (istifadəçi avatarı, adı, login/e-poçt, Profilim/Parametrlər keçidi və Çıxış düyməsi) əlavə edildi
- `src/components/shared/PageWrapper.tsx` — `ml-60` yalnız masaüstünə (`lg:ml-60`) tətbiq edildi; mobil və planşetlərdə aşağı naviqasiya panelinin məzmunu örtməməsi üçün `pb-24 lg:pb-6` və uyğunlaşdırılmış boşluqlar (`px-4 py-4 sm:px-6 sm:py-6`) əlavə edildi
- `src/components/shared/Header.tsx` — Mobil/planşet top bar ilə toqquşmaması üçün `lg:sticky lg:top-0` edildi, başlıq və düymələr kiçik ekranlarda alt-alta/səliqəli yığılacaq şəkildə yeniləndi
- `src/components/ui/Modal.tsx` — Kiçik ekranlarda uzun formaların kəsilməməsi üçün `max-h-[90vh]` və daxili `overflow-y-auto` əlavə edildi
- `src/app/globals.css` — `.auth-card` kiçik ekranlar üçün `p-6 sm:p-8` olaraq yeniləndi
- `npx tsc --noEmit` — Xətasız keçdi

---

## 🎉 Bütün Mərhələlər Tamamlandı

---

## 📦 Texnologiya

| | |
|---|---|
| Framework | Next.js 14 (App Router) |
| Dil | TypeScript |
| Stil | Tailwind CSS |
| DB | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Deploy | Vercel |

## 🎨 Rəng Palitrası
- Əsas: `#1e40af`
- Fon: `#f8fafc`
- Sərhəd: `#e2e8f0`
- Mətn: `#0f172a`, `#475569`
- Uğur: `#16a34a` | Xəta: `#dc2626` | Xəbərdarlıq: `#d97706`


---

## Mərhələ 10: İnteraktiv PDF Testlər, Cavab Kartı və Naviqasiya Təkmilləşdirmələri

- **Verilənlər Bazası (`005_interactive_tests.sql`):**
  - `tests` cədvəlinə `pdf_path`, `total_questions`, `closed_questions`, `open_questions`, `starts_at`, `duration_minutes` sütunları əlavə edildi.
  - `test_questions` (qapalı/açıq suallar, doğru cavab, kəsr ballar `numeric(6,2)`) və `test_attempts` (taymer və cavabların saxlanması) cədvəlləri yaradıldı.
  - `tests` private Storage bucket və RLS politikaları əlavə edildi.
- **Müəllim Test İdarəetməsi:**
  - Tam səhifə formatında test yaratma (`/admin/tests/new`) və redaktə (`/admin/tests/[id]/edit`) səhifələri (`TestFormPage.tsx`).
  - 100 ballıq sistem (kəsr ədədlər `.` və `,` dəstəyi ilə), riyazi işarələr klaviaturası (`MathSymbolKeyboard.tsx`).
  - Test statistikası səhifəsi (`/admin/tests/[id]`): iştirakçı sayı, orta/ən yüksək/ən aşağı bal və bal sırası ilə sıralanmış iştirakçı cədvəli.
- **Şagird Test Səhifəsi və Cavab Kartı:**
  - `/student/tests/[id]` (`TestRunner.tsx`): geri sayım taymeri, PDF böyütmə, 10-luq bloklarla qapalı suallar + açıq suallar üçün riyazi klaviatura.
  - Server-side yoxlama (`/api/tests/[id]/submit`) və nəticələrin avtomatik `test_results`-a yazılması.
- **Auth və Naviqasiya:**
  - Çıxış zamanı ana səhifəyə (`/`) yönləndirmə, giriş səhifəsində (`/login`) ana səhifəyə qayıdış linki.
  - Ana səhifədə (`/`) daxil olmuş istifadəçilər üçün baş hərflərdən ibarət yumru hesab ikonu ("Kabinetə gir" və "Çıxış" menyusu ilə).

---

## Mərhələ 11: Materiallar üçün Aç və Yüklə Dəstəyi (01.12.2026)

- **Admin Paneli (`src/components/admin/MaterialsManager.tsx`):**
  - Müəllim (admin) üçün materiallar cədvəlində mövcud **Aç** düyməsinin yanında **Yüklə** düyməsi əlavə edildi.
  - `handleDownloadFile` funksiyası Supabase Storage `createSignedUrl(..., { download: fileName })` vasitəsilə faylı birbaşa cihaz yaddaşına endirir.
- **Şagird Paneli (`src/components/student/StudentMaterialsView.tsx`):**
  - Şagirdlər üçün material kartlarında mövcud **Aç** düyməsinin yanında **Yüklə** düyməsi əlavə edildi.
  - `handleDownload` funksiyası Supabase Storage `createSignedUrl(..., { download: fileName })` vasitəsilə faylı birbaşa cihaz yaddaşına endirir.

- **Kabinetdən Ana Səhifəyə Qayıdış (`src/components/shared/Sidebar.tsx`):**
  - Hesabdan çıxış etmədən birbaşa ana səhifəyə (`/`) qayıtmaq üçün **Ana səhifə** düyməsi əlavə edildi:
    - **PC (`lg+`):** Sol yan panelin alt hissəsində, `Çıxış` düyməsinin üstündə.
    - **Planşet (`sm`–`lg`):** Yuxarı paneldə hesab menyusunun yanında ikon + "Ana səhifə" yazısı ilə və hesab menyusunun daxilində.
    - **Telefon (`< sm`):** Yuxarı paneldə yığcam ev ikonu kimi və hesab menyusunun daxilində.
- **Test Bitirmə və Nəticə Ekranı (`src/components/student/TestRunner.tsx`, `src/app/api/tests/[id]/submit/route.ts`):**
  - `handleSubmit` içində brauzer tərəfindən bloklana bilən `confirm()` dialoqu silindi ki, **Testi bitir** düyməsinə basıldıqda test dərhal tamamlansın və nəticə göstərilsin.
  - Mobil/planşet görünüşündə test bitdikdən sonra cavab kartı pəncərəsi (`setSheetOpen(false)`) avtomatik bağlanır.
  - Nəticə kartında ümumi testlər bölməsinə (`/student/tests`) qayıdan **Çıx** düyməsi əlavə edildi.
  - `/api/tests/[id]/submit` endpoint-ində `test_attempts` və `test_results` yazılma xətalarının yoxlanması əlavə edildi.
- **Siniflər və Şagird Nömrəsi (`006_student_phone.sql`, `StudentsManager.tsx`, `ClassesManager.tsx`, `src/app/admin/classes/page.tsx`, `/api/admin/students`):**
  - `profiles` cədvəlinə `phone` sütunu əlavə edildi (`supabase/migrations/006_student_phone.sql`).
  - Müəllim şagird əlavə edərkən və redaktə edərkən **Nömrə** (`phone`) sahəsi əlavə edildi.
  - **Siniflər** bölməsində istənilən sinfin üzərinə basdıqda həmin sinifdəki şagirdlərin siyahısı (Ad Soyad, Login, Nömrə) modalda açılır və şagirdi birbaşa həmin pəncərədən silmək mümkündür.
  - Şagird profili (`/student/profile`) yalnız oxunaqlıdır — şagird özünə aid heç bir məlumatı dəyişə bilməz.


---

### Mərhələ 13 — Performans Auditi və Optimallaşdırma (01.12.2026)

**Görülən işlər:**
- `src/lib/auth.ts` — `getCurrentProfile()` funksiyası `React.cache()` ilə sarıldı (eyni request daxilində təkrarlanan `getUser()` və `profiles` sorğuları aradan qaldırıldı) və `select('*')` əvəzinə yalnız lazım olan sütunlar seçildi.
- `supabase/migrations/007_performance_indexes_and_rpc.sql` — `profiles(role, status, created_at)`, `videos/materials/tests(subject_id, topic_id)`, `test_results(test_date)` indeksləri və Admin Dashboard statistikalarını tək sorğuda qaytaran `get_admin_dashboard_stats()` RPC funksiyası əlavə edildi.
- `src/app/admin/dashboard/page.tsx` — 9 paralel sorğu 2 sorğuya (`get_admin_dashboard_stats` RPC + son 5 şagird) endirildi.
- `src/app/layout.tsx` — Render-blocking Google Fonts `<link>` teqləri `next/font/google` (`Inter`) ilə əvəz edildi.
- `src/components/home/LandingPage.tsx` və `next.config.mjs` — `<img>` teqləri `next/image` (`<Image />`) ilə əvəz edildi, `avif`/`webp` format dəstəyi aktivləşdirildi.

---

### Mərhələ 14 — Test Bitirmə İcazə Xətasının Düzəldilməsi (01.12.2026)

**Görülən işlər:**
- `supabase/migrations/008_grant_tests_permissions.sql` — Şagird testi yazıb bitirdikdə (`/api/tests/[id]/submit`) yaranan `Test tapılmadı: permission denied for table tests` xətasını aradan qaldırmaq üçün `public.tests`, `public.test_questions`, `public.test_attempts` və `public.test_results` cədvəllərinə `authenticated` və `service_role` rolları üçün SQL `GRANT` icazələri əlavə edildi.


---

### Mərhələ 15 — Ana Səhifənin Qara-Sarı Dizaynı və Footer Yenilənməsi (02.12.2026)

**Görülən işlər:**
- `src/components/home/LandingPage.tsx` — Ana səhifə qara (`#0B0B0C` / `#141417`) və sarı (`yellow-400`) rəng palitrası ilə yenidən dizayn edildi.
- Hero bölməsində incə riyazi tor (grid) fonu və qısa statistika zolağı (`14 il`, `98 bal`, `DİM & MHM`) əlavə edildi; mövcud düymələrin yeri və funksionallığı qorundu.
- Səhifənin altında 4 sütunlu geniş **Footer** bölməsi (brend məlumatı, sürətli keçidlər, tədris istiqamətləri, WhatsApp/Instagram/ünvan əlaqə məlumatları) əlavə edildi.


---

### Mərhələ 16 — Kabinetə Keçid Sürətləndirilməsi, Parametrlər və Sinif Modalı (02.12.2026)

**Görülən işlər:**
- `src/components/home/LandingPage.tsx` — İstifadəçi daxil olduqda `router.prefetch(cabinetHref)` əlavə edildi; "Kabinetə gir" menyusu açılmamışdan əvvəl kabinet marşrutu arxa planda yüklənir və keçid gecikməsi aradan qaldırıldı.
- `src/components/admin/SettingsManager.tsx` — Admin parametrləri səhifəsindən **Sistem və Platforma Statusu** bölməsi silindi.
- `src/components/ui/Modal.tsx` və `src/components/admin/ClassesManager.tsx` — `Modal` komponentinə `xl`, `2xl`, `3xl` ölçü seçimləri əlavə edildi; sinfin üzərinə basıldıqda açılan şagirdlər siyahısı modalı `maxWidth="3xl"` ölçüsünə böyüdüldü və bütün cihaz ölçülərinə uyğunlaşdırıldı.

- `src/components/admin/ResultsManager.tsx` — Nəticə əlavə etmə və redaktə modalında "Maksimum bal" sahəsi silindi; bütün test nəticələrində maksimum bal sabit olaraq `100` (`MAX_SCORE = 100`) götürülür.