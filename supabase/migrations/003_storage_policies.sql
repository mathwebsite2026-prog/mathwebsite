-- ============================================================
-- Mərhələ 5: Supabase Storage Politikaları ('materials' bucket)
-- Bu SQL-i Supabase SQL Editor-da icra edin
-- ============================================================

-- 'materials' bucket-i mövcud deyilsə yarat (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', false)
ON CONFLICT (id) DO NOTHING;

-- Admin bütün faylları yükləyə, oxuya, yeniləyə və silə bilər
CREATE POLICY "materials_storage_admin_all"
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'materials'
  AND public.is_admin()
)
WITH CHECK (
  bucket_id = 'materials'
  AND public.is_admin()
);

-- Aktiv şagirdlər öz sinfinə təyin edilmiş materialları oxuya/yükləyə bilər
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
