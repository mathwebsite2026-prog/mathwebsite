-- ============================================================
-- Mərhələ 10: İnteraktiv PDF Testlər, Cavab Kartı və 100 Ballıq Sistem
-- Bu SQL-i Supabase SQL Editor-da icra edin
-- ============================================================

-- 1. public.tests cədvəlini yenilə
ALTER TABLE public.tests
  ALTER COLUMN forms_url DROP NOT NULL;

ALTER TABLE public.tests
  ADD COLUMN IF NOT EXISTS pdf_path text,
  ADD COLUMN IF NOT EXISTS total_questions integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS closed_questions integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS open_questions integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS duration_minutes integer NOT NULL DEFAULT 60;

-- 2. Test sualları cədvəli
CREATE TABLE IF NOT EXISTS public.test_questions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id         uuid NOT NULL REFERENCES public.tests ON DELETE CASCADE,
  question_number integer NOT NULL,
  question_type   text NOT NULL CHECK (question_type IN ('closed', 'open')),
  correct_answer  text NOT NULL,
  points          numeric(6,2) NOT NULL CHECK (points >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (test_id, question_number)
);

CREATE INDEX IF NOT EXISTS idx_test_questions_test_id ON public.test_questions(test_id);

-- 3. Şagirdin test cəhdləri (taymer və cavablar)
CREATE TABLE IF NOT EXISTS public.test_attempts (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id      uuid NOT NULL REFERENCES public.tests ON DELETE CASCADE,
  student_id   uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  started_at   timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  answers      jsonb NOT NULL DEFAULT '{}'::jsonb,
  score        numeric(6,2),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (test_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON public.test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_student_id ON public.test_attempts(student_id);

-- updated_at trigger for test_attempts
DROP TRIGGER IF EXISTS set_updated_at_test_attempts ON public.test_attempts;
CREATE TRIGGER set_updated_at_test_attempts
  BEFORE UPDATE ON public.test_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. RLS Politikaları
ALTER TABLE public.test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;

-- test_questions: Yalnız admin tam idarə edə bilər (şagirdlər doğru cavabı görməməlidir; API route server-side yoxlayacaq)
CREATE POLICY "test_questions_admin_all"
ON public.test_questions
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- test_attempts: Admin hamısını görə/silə bilər; şagird öz cəhdini görə, yarada və yeniləyə bilər
CREATE POLICY "test_attempts_admin_all"
ON public.test_attempts
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "test_attempts_student_own"
ON public.test_attempts
FOR ALL
TO authenticated
USING (student_id = auth.uid() AND public.is_active_user())
WITH CHECK (student_id = auth.uid() AND public.is_active_user());

-- 5. 'tests' Storage Bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('tests', 'tests', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "tests_storage_admin_all"
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'tests'
  AND public.is_admin()
)
WITH CHECK (
  bucket_id = 'tests'
  AND public.is_admin()
);

CREATE POLICY "tests_storage_student_select"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'tests'
  AND public.is_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.tests t
    WHERE t.pdf_path = storage.objects.name
      AND t.status = 'active'
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.test_classes tc
          WHERE tc.test_id = t.id
        )
        OR EXISTS (
          SELECT 1 FROM public.test_classes tc
          WHERE tc.test_id = t.id
            AND tc.class_id = public.get_my_class_id()
        )
      )
  )
);
