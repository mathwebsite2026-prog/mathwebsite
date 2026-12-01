-- ============================================================
-- Riyaziyyat Platforması — İlkin DB Sxemi
-- Supabase SQL Editor-da bu faylı icra et
-- ============================================================

-- UUID extension (Supabase-də avtomatik aktiv olur)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. SINIFLƏR
-- ============================================================
CREATE TABLE IF NOT EXISTS public.classes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. İSTİFADƏÇİ PROFİLİ
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  first_name   text NOT NULL,
  last_name    text NOT NULL,
  login        text UNIQUE NOT NULL,
  role         text NOT NULL CHECK (role IN ('admin', 'student')),
  class_id     uuid REFERENCES public.classes ON DELETE SET NULL,
  status       text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'inactive')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz
);

-- ============================================================
-- 3. FƏNLƏR
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subjects (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. MÖVZULAR
-- ============================================================
CREATE TABLE IF NOT EXISTS public.topics (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects ON DELETE CASCADE,
  name       text NOT NULL,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 5. VİDEO DƏRSLƏR
-- ============================================================
CREATE TABLE IF NOT EXISTS public.videos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  description text,
  youtube_url text NOT NULL,
  embed_url   text NOT NULL,
  subject_id  uuid REFERENCES public.subjects ON DELETE SET NULL,
  topic_id    uuid REFERENCES public.topics ON DELETE SET NULL,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Video → Sinif əlaqəsi
CREATE TABLE IF NOT EXISTS public.video_classes (
  video_id uuid NOT NULL REFERENCES public.videos ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes ON DELETE CASCADE,
  PRIMARY KEY (video_id, class_id)
);

-- ============================================================
-- 6. MATERİALLAR (PDF / Şəkil)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.materials (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  description text,
  file_path   text NOT NULL,
  file_type   text NOT NULL CHECK (file_type IN ('pdf', 'image')),
  file_size   integer NOT NULL CHECK (file_size > 0),
  subject_id  uuid REFERENCES public.subjects ON DELETE SET NULL,
  topic_id    uuid REFERENCES public.topics ON DELETE SET NULL,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Material → Sinif əlaqəsi
CREATE TABLE IF NOT EXISTS public.material_classes (
  material_id uuid NOT NULL REFERENCES public.materials ON DELETE CASCADE,
  class_id    uuid NOT NULL REFERENCES public.classes ON DELETE CASCADE,
  PRIMARY KEY (material_id, class_id)
);

-- ============================================================
-- 7. TESTLƏR (Google Forms)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  description text,
  forms_url   text NOT NULL,
  subject_id  uuid REFERENCES public.subjects ON DELETE SET NULL,
  topic_id    uuid REFERENCES public.topics ON DELETE SET NULL,
  test_date   date,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Test → Sinif əlaqəsi
CREATE TABLE IF NOT EXISTS public.test_classes (
  test_id  uuid NOT NULL REFERENCES public.tests ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes ON DELETE CASCADE,
  PRIMARY KEY (test_id, class_id)
);

-- ============================================================
-- 8. TEST NƏTİCƏLƏRİ
-- ============================================================
CREATE TABLE IF NOT EXISTS public.test_results (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  test_id    uuid NOT NULL REFERENCES public.tests ON DELETE CASCADE,
  score      numeric NOT NULL CHECK (score >= 0),
  max_score  numeric NOT NULL CHECK (max_score > 0),
  percentage numeric GENERATED ALWAYS AS (ROUND((score / max_score) * 100, 1)) STORED,
  test_date  date NOT NULL,
  note       text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, test_id)
);

-- ============================================================
-- 9. İNDEKSLƏR
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_login    ON public.profiles(login);
CREATE INDEX IF NOT EXISTS idx_profiles_class_id ON public.profiles(class_id);
CREATE INDEX IF NOT EXISTS idx_topics_subject_id ON public.topics(subject_id);
CREATE INDEX IF NOT EXISTS idx_results_student   ON public.test_results(student_id);
CREATE INDEX IF NOT EXISTS idx_results_test      ON public.test_results(test_id);

-- ============================================================
-- 10. updated_at OTOMATİK YENİLƏNMƏSİ
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER videos_updated_at
  BEFORE UPDATE ON public.videos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER test_results_updated_at
  BEFORE UPDATE ON public.test_results
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- 11. YENİ İSTİFADƏÇİ ÜÇÜN PROFİL OTOMATİK YARATMA
-- (Admin yeni şagird yaratdıqda profiles-ə əlavə etmək üçün)
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Profil yalnız metadata mövcud olduqda yaradılır
  IF NEW.raw_user_meta_data IS NOT NULL AND
     NEW.raw_user_meta_data->>'first_name' IS NOT NULL THEN
    INSERT INTO public.profiles (id, first_name, last_name, login, role, class_id, status)
    VALUES (
      NEW.id,
      NEW.raw_user_meta_data->>'first_name',
      NEW.raw_user_meta_data->>'last_name',
      NEW.raw_user_meta_data->>'login',
      COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
      CASE
        WHEN NEW.raw_user_meta_data->>'class_id' IS NOT NULL
        THEN (NEW.raw_user_meta_data->>'class_id')::uuid
        ELSE NULL
      END,
      COALESCE(NEW.raw_user_meta_data->>'status', 'active')
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 12. RLS — Row Level Security
-- (Mərhələ 3-də tamamlanacaq — burada aktivləşdirilir)
-- ============================================================
ALTER TABLE public.profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_classes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_classes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_results   ENABLE ROW LEVEL SECURITY;

-- Müvəqqəti: hər kəs öz cədvəlini görsün (Mərhələ 3-də dəqiqləşdiriləcək)
CREATE POLICY "authenticated_read_classes" ON public.classes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "authenticated_read_subjects" ON public.subjects
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "authenticated_read_topics" ON public.topics
  FOR SELECT TO authenticated USING (true);

-- profiles: hər istifadəçi yalnız özünü görür
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

-- ============================================================
-- SON: Bu SQL-i Supabase SQL Editor-da icra et
-- Mərhələ 3-də tam RLS politikaları əlavə ediləcək
-- ============================================================
