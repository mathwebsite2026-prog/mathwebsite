# Quraşdırma Təlimatı

## 1. Supabase Layihəsinin Qurulması

1. [supabase.com](https://supabase.com) saytına daxil ol
2. **New project** düyməsinə bas
3. Layihə adını, şifrəsini və regionu seç (ən yaxın)
4. Layihə hazır olduqdan sonra:
   - **Settings → API** bölməsinə keç
   - `Project URL` → `.env.local`-da `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` açarı → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` açarı → `SUPABASE_SERVICE_ROLE_KEY`

## 2. `.env.local` Faylını Yarat

```bash
# .env.example-ı kopyala
cp .env.example .env.local
```

Sonra dəyərləri doldur:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` heç vaxt frontend-də istifadə edilməməlidir.

## 3. Verilənlər Bazası Sxemini Tətbiq Et

1. Supabase panelindən **SQL Editor** bölməsinə keç
2. `supabase/migrations/001_initial_schema.sql` faylının içindəki SQL-i kopyala
3. SQL Editor-a yapışdır və **Run** düyməsinə bas

## 4. Supabase Storage Bucket Yarat

1. Supabase panelindən **Storage** bölməsinə keç
2. **New bucket** → adı: `materials`
3. **Public bucket**: Xeyr (private saxla)

## 5. Admin Hesabı Yarat

Supabase SQL Editor-da aşağıdakı SQL-i icra et:

```sql
-- Əvvəlcə Supabase Auth-da istifadəçi yarat
-- Authentication → Users → Invite user
-- Email: admin@platform.local
-- Şifrəni özün təyin et

-- Sonra profiles cədvəlinə admin sırını əlavə et:
INSERT INTO public.profiles (id, first_name, last_name, login, role, status)
VALUES (
  'AUTH_KULLANICI_ID_BURAYA',  -- Auth-dan kopyala
  'Admin',
  'Admin',
  'admin',
  'admin',
  'active'
);
```

> Admin e-poçtu Supabase-də `admin@platform.local` kimi saxlanılır.
> Giriş üçün login adı: `admin`, şifrə: özün təyin etdikdin.

## 6. Asılılıqları Quraşdır

```bash
npm install
```

## 7. Lokal Serveri Başlat

```bash
npm run dev
```

Brauzdə [http://localhost:3000](http://localhost:3000) ünvanını aç.

## 8. Vercel Deploy

1. [vercel.com](https://vercel.com)-da GitHub reposunu bağla
2. **Environment Variables** bölməsinə `.env.local`-dakı dəyişənləri əlavə et
3. **Deploy** düyməsinə bas

---

## Qovluq Strukturu

```
mathwebsite/
├── src/
│   ├── app/
│   │   ├── (auth)/login/        # Giriş səhifəsi
│   │   ├── (admin)/admin/       # Admin paneli
│   │   │   ├── dashboard/
│   │   │   ├── students/
│   │   │   ├── classes/
│   │   │   ├── subjects/
│   │   │   ├── videos/
│   │   │   ├── materials/
│   │   │   ├── tests/
│   │   │   ├── results/
│   │   │   └── settings/
│   │   ├── (student)/student/   # Şagird paneli
│   │   │   ├── dashboard/
│   │   │   ├── videos/
│   │   │   ├── materials/
│   │   │   ├── tests/
│   │   │   ├── results/
│   │   │   └── profile/
│   │   └── api/auth/
│   ├── components/
│   │   ├── ui/                  # Ümumi UI komponentləri
│   │   ├── shared/              # Hər iki panel üçün
│   │   ├── admin/               # Admin-spesifik
│   │   └── student/             # Şagird-spesifik
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        # Browser client
│   │   │   └── server.ts        # Server client + Admin client
│   │   └── utils.ts
│   ├── types/
│   │   └── database.ts          # Bütün TypeScript tipləri
│   └── middleware.ts             # Auth middleware (Mərhələ 3)
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── public/
├── .env.example
├── .env.local                   # Git-ə əlavə edilmir
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── SETUP.md
└── PROJECT_CONTEXT.md
```
