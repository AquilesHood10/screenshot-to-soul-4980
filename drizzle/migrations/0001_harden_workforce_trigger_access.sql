CREATE SCHEMA IF NOT EXISTS extensions;
ALTER EXTENSION pg_trgm SET SCHEMA extensions;
REVOKE EXECUTE ON FUNCTION public.employee_audit(),public.employee_normalize() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.employee_audit(),public.employee_normalize() TO service_role;