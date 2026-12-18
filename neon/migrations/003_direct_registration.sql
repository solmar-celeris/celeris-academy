-- Cadastro direto e código de tutor (o papel interno continua admin).
-- O código é provisionado separadamente; somente seu SHA-256 é armazenado.
CREATE TABLE IF NOT EXISTS private.tutor_access_code (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  code_hash bytea NOT NULL CHECK(octet_length(code_hash)=32),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.tutor_access_code ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.tutor_access_code FROM PUBLIC, academy_app;

CREATE OR REPLACE FUNCTION private.sync_own_profile()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $function$
  INSERT INTO public.profiles(id,email,full_name,status)
  SELECT u.id,u.email,u.name,'active' FROM neon_auth."user" u
  WHERE u.id=private.academy_user_id() AND NOT coalesce(u.banned,false)
  ON CONFLICT(id) DO UPDATE SET email=excluded.email,full_name=excluded.full_name,
  status=CASE WHEN public.profiles.status='invited' THEN 'active' ELSE public.profiles.status END,
  updated_at=now()
$function$;

CREATE OR REPLACE FUNCTION private.valid_tutor_code(p_code text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT coalesce(length(p_code)=64 AND EXISTS(
    SELECT 1 FROM private.tutor_access_code WHERE singleton AND code_hash=sha256(convert_to(p_code,'UTF8'))
  ),false)
$function$;
REVOKE ALL ON FUNCTION private.valid_tutor_code(text) FROM PUBLIC, academy_app;

CREATE OR REPLACE FUNCTION private.redeem_tutor_code(p_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  IF NOT private.valid_tutor_code(p_code) OR private.academy_user_id() IS NULL THEN RETURN false; END IF;
  UPDATE public.profiles SET role='admin',updated_at=now()
  WHERE id=private.academy_user_id() AND status='active' AND role IN ('student','tutor','admin');
  RETURN FOUND;
END;
$function$;
REVOKE ALL ON FUNCTION private.redeem_tutor_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.redeem_tutor_code(text) TO academy_app;
