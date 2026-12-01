-- Ensure authenticated and service_role have table-level privileges
-- (RLS policies still control row-level access)

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT ON public.tests TO authenticated;
GRANT SELECT ON public.test_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.test_attempts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.test_results TO authenticated;

GRANT ALL ON public.tests TO service_role;
GRANT ALL ON public.test_questions TO service_role;
GRANT ALL ON public.test_attempts TO service_role;
GRANT ALL ON public.test_results TO service_role;
