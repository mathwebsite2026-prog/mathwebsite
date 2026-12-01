-- ============================================================
-- Riyaziyyat Platforması — Standart Siniflər (5–11) və Ümumi Kontent RLS
-- Supabase SQL Editor-da icra edin
-- ============================================================

-- 1. Əgər classes cədvəli boşdursa, 5-dən 11-ə qədər sinifləri əlavə et
INSERT INTO public.classes (name, is_active)
SELECT v.name, true
FROM (
  VALUES
    ('5-ci sinif'),
    ('6-cı sinif'),
    ('7-ci sinif'),
    ('8-ci sinif'),
    ('9-cu sinif'),
    ('10-cu sinif'),
    ('11-ci sinif')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM public.classes);

-- 2. Videolar: sinif seçilibsə yalnız həmin sinfə, seçilməyibsə (ümumi) hamıya görünsün
DROP POLICY IF EXISTS "videos_select" ON public.videos;
CREATE POLICY "videos_select" ON public.videos
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_active_user()
      AND status = 'active'
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.video_classes vc
          WHERE vc.video_id = videos.id
        )
        OR EXISTS (
          SELECT 1 FROM public.video_classes vc
          WHERE vc.video_id = videos.id
            AND vc.class_id = public.get_my_class_id()
        )
      )
    )
  );

-- 3. Materiallar: sinif seçilibsə yalnız həmin sinfə, seçilməyibsə (ümumi) hamıya görünsün
DROP POLICY IF EXISTS "materials_select" ON public.materials;
CREATE POLICY "materials_select" ON public.materials
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_active_user()
      AND status = 'active'
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.material_classes mc
          WHERE mc.material_id = materials.id
        )
        OR EXISTS (
          SELECT 1 FROM public.material_classes mc
          WHERE mc.material_id = materials.id
            AND mc.class_id = public.get_my_class_id()
        )
      )
    )
  );

-- 4. Material Storage: ümumi materialların faylları da aktiv şagirdlərə açıq olsun
DROP POLICY IF EXISTS "materials_storage_student_select" ON storage.objects;
CREATE POLICY "materials_storage_student_select"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'materials'
  AND public.is_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.materials m
    WHERE m.file_path = storage.objects.name
      AND m.status = 'active'
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.material_classes mc
          WHERE mc.material_id = m.id
        )
        OR EXISTS (
          SELECT 1 FROM public.material_classes mc
          WHERE mc.material_id = m.id
            AND mc.class_id = public.get_my_class_id()
        )
      )
  )
);

-- 5. Testlər: sinif seçilibsə yalnız həmin sinfə, seçilməyibsə (ümumi) hamıya görünsün
DROP POLICY IF EXISTS "tests_select" ON public.tests;
CREATE POLICY "tests_select" ON public.tests
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_active_user()
      AND status = 'active'
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.test_classes tc
          WHERE tc.test_id = tests.id
        )
        OR EXISTS (
          SELECT 1 FROM public.test_classes tc
          WHERE tc.test_id = tests.id
            AND tc.class_id = public.get_my_class_id()
        )
      )
    )
  );
