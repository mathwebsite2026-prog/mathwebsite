-- ============================================================
-- Mərhələ 13: Performans İndeksləri və Admin Dashboard RPC
-- ============================================================

-- 1. Profiles indeksləri (rol, status və sıralama sorğuları üçün)
CREATE INDEX IF NOT EXISTS idx_profiles_role        ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_role_status ON public.profiles(role, status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at  ON public.profiles(created_at DESC);

-- 2. Kontent cədvəlləri üçün kompozit indekslər (fənn və mövzu filterləri)
CREATE INDEX IF NOT EXISTS idx_videos_filters    ON public.videos(subject_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_materials_filters ON public.materials(subject_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_tests_filters     ON public.tests(subject_id, topic_id);

-- 3. Test nəticələri tarix indeksi
CREATE INDEX IF NOT EXISTS idx_test_results_test_date ON public.test_results(test_date DESC);

-- 4. Admin Dashboard statistikalarını tək sorğuda qaytaran RPC funksiyası
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS TABLE (
  total_students bigint,
  active_students bigint,
  total_classes bigint,
  total_subjects bigint,
  total_topics bigint,
  total_videos bigint,
  total_materials bigint,
  total_tests bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    (SELECT count(*) FROM public.profiles WHERE role = 'student') AS total_students,
    (SELECT count(*) FROM public.profiles WHERE role = 'student' AND status = 'active') AS active_students,
    (SELECT count(*) FROM public.classes) AS total_classes,
    (SELECT count(*) FROM public.subjects) AS total_subjects,
    (SELECT count(*) FROM public.topics) AS total_topics,
    (SELECT count(*) FROM public.videos) AS total_videos,
    (SELECT count(*) FROM public.materials) AS total_materials,
    (SELECT count(*) FROM public.tests) AS total_tests;
$$;
