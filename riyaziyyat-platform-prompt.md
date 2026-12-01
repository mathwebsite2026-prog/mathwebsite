# Riyaziyyat Onlayn Tədris Platforması — Optimallaşdırılmış Prompt

## Rol
Sən peşəkar Full-Stack Developer kimi işləyirsən. Məqsədin müəllim (admin) və şagirdlər üçün sadə, təhlükəsiz və real işləyən onlayn riyaziyyat tədris platforması yaratmaqdır.

---

## 0. İŞƏ BAŞLAMAZDAN ƏVVƏL

1. Mövcud layihə qovluğunu, faylları və `PROJECT_CONTEXT.md`-ni oxu.
2. Mövcud işlək kodu silmə, mərhələlərlə işlə.
3. Hər mərhələnin sonunda `PROJECT_CONTEXT.md` faylını yenilə:
   - Görülən işlər
   - Yaradılan fayllar
   - Verilənlər bazası dəyişiklikləri
   - Məlum xətalar
   - Növbəti addım
4. Placeholder, saxta statistika, işləməyən düymə buraxma.
5. Kritik yoxlamalar serverdə aparılsın.
6. Supabase açarları və ya digər konfiqurasiya lazım olduqda məndən istə — saxta məlumatlarla sistemi işləyirmiş kimi göstərmə.

---

## 1. TEXNOLOGİYA

- **Framework:** Next.js 14 (App Router)
- **Dil:** TypeScript
- **Stil:** Tailwind CSS
- **Verilənlər bazası:** Supabase (PostgreSQL)
- **Auth:** Supabase Authentication
- **Fayl yaddaşı:** Supabase Storage
- **Deploy:** Vercel

---

## 2. İSTİFADƏÇİ ROLLARI

### Admin (Müəllim)
- Yeganə admin hesabı — quraşdırma zamanı yaradılır.
- Şagird hesabları yaradır və idarə edir.
- Video, material, test, nəticə əlavə edir.

### Şagird
- Hesab yalnız admin tərəfindən yaradılır — açıq qeydiyyat yoxdur.
- Yalnız öz sinfinə aid məzmunu görür.
- Öz nəticələrini görür, dəyişdirə bilmir.

---

## 3. AUTENTİFİKASİYA

- **Login forması:** login adı + şifrə (hər iki rol üçün)
- **Texniki həll:** Supabase Auth-da istifadəçi e-poçtu `{login}@platform.local` formatında saxlanılır — bu yalnız daxili identifikator kimi işlədilir, real e-poçt deyil.
- Şifrələr açıq saxlanılmır, Supabase tərəfindən hash edilir.
- Login adları unikal olmalıdır.
- Admin rolu `profiles.role` sahəsindən server tərəfindən oxunur — brauzer tərəfindən dəyişdirilə bilməz.
- Bloklanmış şagirdin girişi server middleware-də dayandırılır.
- Şagird öz şifrəsini profilindən dəyişə bilər.
- Admin şagirdin şifrəsini sıfırlaya bilər (Supabase Admin API ilə).

---

## 4. VERİLƏNLƏR BAZASI SXEMİ

```sql
-- İstifadəçi profili
profiles (
  id uuid PRIMARY KEY REFERENCES auth.users,
  first_name text NOT NULL,
  last_name text NOT NULL,
  login text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'student')),
  class_id uuid REFERENCES classes,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'inactive')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  last_seen_at timestamptz
)

-- Siniflər
classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
)

-- Fənlər
subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
)

-- Mövzular
topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES subjects,
  name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
)

-- Video dərslər
videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  youtube_url text NOT NULL,
  embed_url text NOT NULL,
  subject_id uuid REFERENCES subjects,
  topic_id uuid REFERENCES topics,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
)

-- Video → Sinif əlaqəsi
video_classes (
  video_id uuid REFERENCES videos ON DELETE CASCADE,
  class_id uuid REFERENCES classes ON DELETE CASCADE,
  PRIMARY KEY (video_id, class_id)
)

-- Materiallar (PDF / şəkil)
materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  file_path text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('pdf', 'image')),
  file_size integer NOT NULL,
  subject_id uuid REFERENCES subjects,
  topic_id uuid REFERENCES topics,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
)

-- Material → Sinif əlaqəsi
material_classes (
  material_id uuid REFERENCES materials ON DELETE CASCADE,
  class_id uuid REFERENCES classes ON DELETE CASCADE,
  PRIMARY KEY (material_id, class_id)
)

-- Testlər (Google Forms linkləri)
tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  forms_url text NOT NULL,
  subject_id uuid REFERENCES subjects,
  topic_id uuid REFERENCES topics,
  test_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
)

-- Test → Sinif əlaqəsi
test_classes (
  test_id uuid REFERENCES tests ON DELETE CASCADE,
  class_id uuid REFERENCES classes ON DELETE CASCADE,
  PRIMARY KEY (test_id, class_id)
)

-- Test nəticələri
test_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES profiles,
  test_id uuid NOT NULL REFERENCES tests,
  score numeric NOT NULL CHECK (score >= 0),
  max_score numeric NOT NULL CHECK (max_score > 0),
  percentage numeric GENERATED ALWAYS AS (round((score / max_score) * 100, 1)) STORED,
  test_date date NOT NULL,
  note text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (student_id, test_id)
)
```

**İndekslər:** `profiles(login)`, `profiles(class_id)`, `topics(subject_id)`, `test_results(student_id)`, `test_results(test_id)`

---

## 5. TƏHLÜKƏSİZLİK

- Supabase RLS bütün cədvəllərdə aktiv olsun.
- Admin əməliyyatları üçün `service_role` key yalnız server-side (API routes, Server Actions) istifadə edilsin — heç vaxt frontend-də olmasın.
- Şagird öz `profiles` sətirini görə bilər, lakin `role`, `status` sahələrini dəyişə bilməz.
- Şagird yalnız öz sinfinə aid video/material/test görə bilər (RLS + server-side filtr).
- Şagird yalnız öz nəticələrini görə bilər.
- Fayl yükləmələrində MIME type, uzantı (.pdf, .jpg, .jpeg, .png) və ölçü (maks. 20 MB) yoxlanılsın.
- Middleware ilə bloklanmış hesabların bütün route-lara girişi dayandırılsın.

---

## 6. DİZAYN PRİNSİPLƏRİ

**Üslub:** Sadə, təmiz, peşəkar. Süni intellekt şablonuna bənzəməsin.

**Rəng palitrası:**
- Əsas: `#1e40af` (tünd mavi)
- Fon: `#f8fafc` (açıq boz-ağ)
- Sərhəd: `#e2e8f0`
- Mətn: `#0f172a`, `#475569`
- Uğur: `#16a34a`, Xəta: `#dc2626`, Xəbərdarlıq: `#d97706`

**Qaydalar:**
- Düymələr: `rounded` (4–6px), oval və kapsul yox
- Kartlar: `rounded-md` (6–8px), minimal kölgə
- `rounded-full` istifadə etmə
- Həddindən artıq gradient, animasiya, neon rəng yox
- İkonlar: yalnız lazım olduğu yerdə, kiçik (Lucide React)
- Emoji: navigasiyada və başlıqlarda yox
- Bütün interfeys Azərbaycan dilindədir
- Xəta mesajları Azərbaycan dilindədir

**Responsive:**
- Desktop: sol sabit sidebar + sağda məzmun
- Planşet: yığcam sidebar
- Mobil: hamburger menyu, bir sütun layout

---

## 7. FUNKSİYALAR

### Admin Paneli (Menyu)
1. Dashboard
2. Şagirdlər
3. Siniflər
4. Fənlər və Mövzular
5. Video Dərslər
6. Materiallar
7. Testlər
8. Nəticələr
9. Parametrlər
10. Çıxış

### Dashboard
Real məlumatlar: şagird sayı, aktiv şagird, sinif sayı, video sayı, material sayı, aktiv test sayı.
Son əlavə edilmiş: videolar, materiallar, testlər, nəticələr.
Saxta statistika, qrafik, analitika yox.

### Şagirdlər
Cədvəl: ad, soyad, login, sinif, status, yaradılma tarixi, son aktivlik.
Əməliyyatlar: əlavə et, redaktə et, şifrə sıfırla, blokla/blokdan çıxar, deaktiv et.
Filtr: sinifə görə, statusa görə. Axtarış. Səhifələndirmə.

### Siniflər
Əlavə et, adını dəyiş, deaktiv et. Sinifdəki şagirdlər.
Sinif silinməsin — deaktiv edilsin.

### Fənlər və Mövzular
Fənn: əlavə et, adını dəyiş, deaktiv et.
Mövzu: fənnə bağlı, əlavə et, redaktə et, deaktiv et.

### Video Dərslər
Əlavə etmə forması: ad, açıqlama, YouTube linki (yoxlanılır + embed URL-ə çevrilir), sinif(lər), fənn, mövzu, status.
Hədəf: bütün şagirdlər və ya seçilmiş siniflər.
Əməliyyatlar: əlavə, redaktə, deaktiv/aktiv, sil.
Filtr: sinifə, fənnə, mövzuya görə. Axtarış. Səhifələndirmə.

### Materiallar
Fayl növü: PDF, JPG, JPEG, PNG. Maks. 20 MB.
Əlavə etmə forması: ad, açıqlama, fayl, sinif(lər), fənn, mövzu, status.
PDF: brauzerdə önizlənə bilər. Yüklənə bilər.
Fayllar Supabase Storage-da saxlanılır.

### Testlər
Google Forms linki əlavə edilir (URL formatı yoxlanılır).
Forma: ad, açıqlama, Forms linki, sinif(lər), fənn, mövzu, tarix (istəyə bağlı), status.
Şagird panelində aktiv testlər görünür, link yeni tabda açılır.

### Nəticələr (Admin)
Admin nəticə əlavə edir: şagirdi seç, testi seç, bal, maks. bal, tarix, qeyd.
Faiz avtomatik hesablanır.
Eyni şagird+test üçün təkrar nəticə yaranmır — mövcud nəticə redaktə edilir.
Cədvəl: şagird, sinif, test, fənn, bal, maks. bal, faiz, tarix.
Filtr: şagirdə, sinfə, testə, fənnə, tarixə görə.
Redaktə və sil (silərkən təsdiq istənilsin).

### Şagird Paneli (Menyu)
1. Ana səhifə
2. Video Dərslər
3. Materiallar
4. Testlər
5. Nəticələrim
6. Profil
7. Çıxış

Ana səhifə: şagirdin adı, sinfi, aktiv testlər, yeni videolar, yeni materiallar, son nəticələr.
Video, material, test: yalnız öz sinfinə aid olanlar. Fənn/mövzu filtr. Axtarış.
Nəticələrim: yalnız öz nəticələri, tarixə görə sıralı.
Profil: ad, soyad, sinif, login (oxunaqlı), şifrə dəyişmə.

---

## 8. İCRA MƏRHƏLƏLƏRİ

**Mərhələ 1 — Arxitektura**
- Qovluq strukturu, DB sxemi, `PROJECT_CONTEXT.md`, `.env.example`

**Mərhələ 2 — Əsas quruluş və dizayn**
- Tailwind konfiqurasiyası, layout komponentləri, giriş səhifəsi

**Mərhələ 3 — Autentifikasiya**
- Admin girişi, şagird girişi, middleware, RLS politikaları

**Mərhələ 4 — Sinif, fənn, mövzu idarəetməsi**

**Mərhələ 5 — Video dərslər və materiallar**

**Mərhələ 6 — Test sistemi (Google Forms)**

**Mərhələ 7 — Nəticələr sistemi**

**Mərhələ 8 — Dashboard, yoxlamalar, deploy**

Hər mərhələnin sonunda `PROJECT_CONTEXT.md` yenilənsin.

---

## 9. FAYDALLAR

`.env.example`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Quraşdırma təlimatı (`SETUP.md`) yaradılsın:
- Supabase layihəsinin qurulması
- Migration-ların işlədilməsi
- Admin hesabının yaradılması
- Vercel deploy addımları

---

## 10. QƏBULEDİLMƏ MEYARLARl

- Admin daxil ola bilir, şagird admin panelinə girə bilmir
- Bloklanmış şagird daxil ola bilmir
- Admin şagird yarada, redaktə edə, bloka salа bilir
- YouTube video embed düzgün işləyir
- PDF önizlənir və yüklənir
- Google Forms linki yeni tabda açılır
- Admin nəticə əlavə edir, faiz avtomatik çıxır
- Şagird yalnız öz nəticələrini görür
- Bütün interfeys Azərbaycan dilindədir
- Mobil, planşet, kompüterdə düzgün görünür
- Oval düymə, həddindən artıq animasiya, neon rəng yoxdur
