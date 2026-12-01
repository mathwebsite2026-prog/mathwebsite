-- ============================================================
-- Riyaziyyat Platforması — Mərhələ 3: Tam RLS Politikaları
-- Supabase SQL Editor-da 001_initial_schema.sql-dən sonra icra et
-- ============================================================

-- ============================================================
-- 0. SXEM VƏ CƏDVƏL İCAZƏLƏRİ (GRANT)
-- ============================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================
-- 1. KÖMƏKÇİ FUNKSİYALAR (RLS rekursiyasının qarşısını almaq üçün)
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND status = 'active'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'active'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_my_class_id()
RETURNS uuid AS $$
  SELECT class_id FROM public.profiles
  WHERE id = auth.uid()
    AND status = 'active'
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- ============================================================
-- 2. PROFILES
-- ============================================================
DROP POLICY IF EXISTS "profiles_self_read" ON public.profiles;

CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_admin_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_admin_delete" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 3. CLASSES
-- ============================================================
DROP POLICY IF EXISTS "authenticated_read_classes" ON public.classes;

CREATE POLICY "classes_select" ON public.classes
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_active_user() AND is_active = true));

CREATE POLICY "classes_admin_all" ON public.classes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 4. SUBJECTS
-- ============================================================
DROP POLICY IF EXISTS "authenticated_read_subjects" ON public.subjects;

CREATE POLICY "subjects_select" ON public.subjects
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_active_user() AND is_active = true));

CREATE POLICY "subjects_admin_all" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 5. TOPICS
-- ============================================================
DROP POLICY IF EXISTS "authenticated_read_topics" ON public.topics;

CREATE POLICY "topics_select" ON public.topics
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_active_user() AND is_active = true));

CREATE POLICY "topics_admin_all" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 6. VIDEOS & VIDEO_CLASSES
-- ============================================================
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

CREATE POLICY "videos_admin_all" ON public.videos
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "video_classes_select" ON public.video_classes
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.is_active_user() AND class_id = public.get_my_class_id())
  );

CREATE POLICY "video_classes_admin_all" ON public.video_classes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 7. MATERIALS & MATERIAL_CLASSES
-- ============================================================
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

CREATE POLICY "materials_admin_all" ON public.materials
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "material_classes_select" ON public.material_classes
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.is_active_user() AND class_id = public.get_my_class_id())
  );

CREATE POLICY "material_classes_admin_all" ON public.material_classes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 8. TESTS & TEST_CLASSES
-- ============================================================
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

CREATE POLICY "tests_admin_all" ON public.tests
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "test_classes_select" ON public.test_classes
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.is_active_user() AND class_id = public.get_my_class_id())
  );

CREATE POLICY "test_classes_admin_all" ON public.test_classes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 9. TEST_RESULTS
-- ============================================================
CREATE POLICY "test_results_select" ON public.test_results
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.is_active_user() AND student_id = auth.uid())
  );

CREATE POLICY "test_results_admin_all" ON public.test_results
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
