-- Baseline reconstruída a partir da branch de testes Neon. Não aplicar sobre banco existente.

-- Pré-requisito: Better Auth gerenciado já provisionado (neon_auth.user).

BEGIN;

DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='academy_app') THEN CREATE ROLE academy_app NOLOGIN NOBYPASSRLS NOINHERIT; END IF; END $$;

GRANT academy_app TO neondb_owner;

CREATE SCHEMA private;

CREATE SCHEMA academy_migration;

REVOKE ALL ON SCHEMA private,academy_migration FROM PUBLIC;

GRANT USAGE ON SCHEMA private,public TO academy_app;

CREATE TABLE "academy_migration"."applied_sources" (
  "source_filename" text NOT NULL,
  "source_sha" text NOT NULL,
  "applied_at" timestamp with time zone DEFAULT now() NOT NULL,
  "note" text NOT NULL
);

CREATE TABLE "private"."assessment_answer_keys" (
  "question_id" uuid NOT NULL,
  "correct_answer" jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."assessment_attempts" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "assessment_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "score" numeric,
  "submitted_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."assessment_questions" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "assessment_id" uuid NOT NULL,
  "prompt" text NOT NULL,
  "options" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "position" integer DEFAULT 0 NOT NULL
);

CREATE TABLE "public"."assessments" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "course_id" uuid,
  "module_id" uuid,
  "created_by" uuid,
  "title" text NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."certificates" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "course_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "issued_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."course_modules" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "course_id" uuid NOT NULL,
  "title" text NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."courses" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "slug" text NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "sector_id" uuid,
  "status" text DEFAULT 'draft'::text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."enrollments" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "course_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "assigned_by" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."lesson_progress" (
  "user_id" uuid NOT NULL,
  "lesson_id" uuid NOT NULL,
  "completed_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."lessons" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "module_id" uuid NOT NULL,
  "title" text NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "content_type" text DEFAULT 'article'::text NOT NULL,
  "content" text DEFAULT ''::text NOT NULL,
  "media_path" text,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."profiles" (
  "id" uuid NOT NULL,
  "email" text NOT NULL,
  "full_name" text DEFAULT ''::text NOT NULL,
  "role" text DEFAULT 'student'::text NOT NULL,
  "status" text DEFAULT 'invited'::text NOT NULL,
  "sector_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "public"."sectors" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "academy_migration"."applied_sources" ADD CONSTRAINT "applied_sources_applied_at_not_null" NOT NULL applied_at;

ALTER TABLE "academy_migration"."applied_sources" ADD CONSTRAINT "applied_sources_note_not_null" NOT NULL note;

ALTER TABLE "academy_migration"."applied_sources" ADD CONSTRAINT "applied_sources_pkey" PRIMARY KEY (source_filename);

ALTER TABLE "academy_migration"."applied_sources" ADD CONSTRAINT "applied_sources_source_filename_not_null" NOT NULL source_filename;

ALTER TABLE "academy_migration"."applied_sources" ADD CONSTRAINT "applied_sources_source_sha_not_null" NOT NULL source_sha;

ALTER TABLE "private"."assessment_answer_keys" ADD CONSTRAINT "assessment_answer_keys_correct_answer_not_null" NOT NULL correct_answer;

ALTER TABLE "private"."assessment_answer_keys" ADD CONSTRAINT "assessment_answer_keys_pkey" PRIMARY KEY (question_id);

ALTER TABLE "private"."assessment_answer_keys" ADD CONSTRAINT "assessment_answer_keys_question_id_not_null" NOT NULL question_id;

ALTER TABLE "private"."assessment_answer_keys" ADD CONSTRAINT "assessment_answer_keys_updated_at_not_null" NOT NULL updated_at;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_answers_not_null" NOT NULL answers;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_assessment_id_not_null" NOT NULL assessment_id;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_id_not_null" NOT NULL id;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_score_check" CHECK (((score >= (0)::numeric) AND (score <= (100)::numeric)));

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_submitted_at_not_null" NOT NULL submitted_at;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_not_null" NOT NULL user_id;

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_assessment_id_not_null" NOT NULL assessment_id;

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_id_not_null" NOT NULL id;

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_options_not_null" NOT NULL options;

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_position_not_null" NOT NULL "position";

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_prompt_not_null" NOT NULL prompt;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_check" CHECK (((course_id IS NOT NULL) OR (module_id IS NOT NULL)));

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_description_not_null" NOT NULL description;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_id_not_null" NOT NULL id;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_title_not_null" NOT NULL title;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_course_id_not_null" NOT NULL course_id;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_course_id_user_id_key" UNIQUE (course_id, user_id);

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_id_not_null" NOT NULL id;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_issued_at_not_null" NOT NULL issued_at;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_user_id_not_null" NOT NULL user_id;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_course_id_not_null" NOT NULL course_id;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_description_not_null" NOT NULL description;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_id_not_null" NOT NULL id;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_position_not_null" NOT NULL "position";

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_title_not_null" NOT NULL title;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_description_not_null" NOT NULL description;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_id_not_null" NOT NULL id;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_slug_key" UNIQUE (slug);

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_slug_not_null" NOT NULL slug;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_status_not_null" NOT NULL status;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_title_not_null" NOT NULL title;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_course_id_not_null" NOT NULL course_id;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_course_id_user_id_key" UNIQUE (course_id, user_id);

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_id_not_null" NOT NULL id;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_user_id_not_null" NOT NULL user_id;

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_completed_at_not_null" NOT NULL completed_at;

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_not_null" NOT NULL lesson_id;

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_pkey" PRIMARY KEY (user_id, lesson_id);

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_not_null" NOT NULL user_id;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_content_not_null" NOT NULL content;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_content_type_not_null" NOT NULL content_type;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_description_not_null" NOT NULL description;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_id_not_null" NOT NULL id;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_module_id_not_null" NOT NULL module_id;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_position_not_null" NOT NULL "position";

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_title_not_null" NOT NULL title;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_email_not_null" NOT NULL email;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_full_name_not_null" NOT NULL full_name;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_id_not_null" NOT NULL id;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_role_check" CHECK ((role = ANY (ARRAY['student'::text, 'tutor'::text, 'admin'::text])));

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_role_not_null" NOT NULL role;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_status_check" CHECK ((status = ANY (ARRAY['invited'::text, 'active'::text, 'inactive'::text])));

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_status_not_null" NOT NULL status;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_updated_at_not_null" NOT NULL updated_at;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_active_not_null" NOT NULL active;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_created_at_not_null" NOT NULL created_at;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_description_not_null" NOT NULL description;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_id_not_null" NOT NULL id;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_name_key" UNIQUE (name);

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_name_not_null" NOT NULL name;

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_pkey" PRIMARY KEY (id);

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_position_not_null" NOT NULL "position";

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_slug_key" UNIQUE (slug);

ALTER TABLE "public"."sectors" ADD CONSTRAINT "sectors_slug_not_null" NOT NULL slug;

ALTER TABLE "private"."assessment_answer_keys" ADD CONSTRAINT "assessment_answer_keys_question_id_fkey" FOREIGN KEY (question_id) REFERENCES assessment_questions(id) ON DELETE CASCADE;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_assessment_id_fkey" FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE RESTRICT;

ALTER TABLE "public"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE RESTRICT;

ALTER TABLE "public"."assessment_questions" ADD CONSTRAINT "assessment_questions_assessment_id_fkey" FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE RESTRICT;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_course_id_fkey" FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT;

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_created_by_fkey" FOREIGN KEY (created_by) REFERENCES profiles(id);

ALTER TABLE "public"."assessments" ADD CONSTRAINT "assessments_module_id_fkey" FOREIGN KEY (module_id) REFERENCES course_modules(id) ON DELETE RESTRICT;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_course_id_fkey" FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT;

ALTER TABLE "public"."certificates" ADD CONSTRAINT "certificates_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE RESTRICT;

ALTER TABLE "public"."course_modules" ADD CONSTRAINT "course_modules_course_id_fkey" FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE "public"."courses" ADD CONSTRAINT "courses_sector_id_fkey" FOREIGN KEY (sector_id) REFERENCES sectors(id) ON DELETE SET NULL;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_assigned_by_fkey" FOREIGN KEY (assigned_by) REFERENCES profiles(id);

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_course_id_fkey" FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT;

ALTER TABLE "public"."enrollments" ADD CONSTRAINT "enrollments_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE RESTRICT;

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_fkey" FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE RESTRICT;

ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE RESTRICT;

ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_module_id_fkey" FOREIGN KEY (module_id) REFERENCES course_modules(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES neon_auth."user"(id) ON DELETE RESTRICT;

ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_sector_id_fkey" FOREIGN KEY (sector_id) REFERENCES sectors(id) ON DELETE SET NULL;

CREATE INDEX courses_sector_id_idx ON public.courses USING btree (sector_id);

CREATE INDEX course_modules_course_id_idx ON public.course_modules USING btree (course_id);

CREATE INDEX lessons_module_id_idx ON public.lessons USING btree (module_id);

CREATE INDEX profiles_sector_id_idx ON public.profiles USING btree (sector_id);

CREATE INDEX enrollments_assigned_by_idx ON public.enrollments USING btree (assigned_by);

CREATE INDEX assessments_course_id_idx ON public.assessments USING btree (course_id);

CREATE INDEX assessments_module_id_idx ON public.assessments USING btree (module_id);

CREATE INDEX assessments_created_by_idx ON public.assessments USING btree (created_by);

CREATE INDEX assessment_questions_assessment_id_idx ON public.assessment_questions USING btree (assessment_id);

CREATE INDEX assessment_attempts_assessment_id_idx ON public.assessment_attempts USING btree (assessment_id);

CREATE INDEX certificates_course_id_idx ON public.certificates USING btree (course_id);

CREATE INDEX lesson_progress_lesson_id_idx ON public.lesson_progress USING btree (lesson_id);

ALTER TABLE "academy_migration"."applied_sources" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "private"."assessment_answer_keys" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."assessment_attempts" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."assessment_questions" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."assessments" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."certificates" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."course_modules" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."courses" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."enrollments" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."lesson_progress" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."lessons" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."sectors" ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.academy_user_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT u.id FROM neon_auth."user" u WHERE u.id=nullif(current_setting('academy.user_id',true),'')::uuid AND NOT coalesce(u.banned,false) $function$;

CREATE OR REPLACE FUNCTION private.is_academy_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=private.academy_user_id() AND p.role='admin' AND p.status='active') $function$;

CREATE OR REPLACE FUNCTION private.can_access_course(target_course_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT EXISTS(SELECT 1 FROM public.courses c JOIN public.profiles p ON p.id=private.academy_user_id() WHERE c.id=target_course_id AND p.status='active' AND (p.role='admin' OR (c.status='published' AND (c.sector_id IS NULL OR c.sector_id=p.sector_id)))) $function$;

CREATE OR REPLACE FUNCTION private.sync_own_profile()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ INSERT INTO public.profiles(id,email,full_name,status) SELECT u.id,u.email,u.name,CASE WHEN u."emailVerified" THEN 'active' ELSE 'invited' END FROM neon_auth."user" u WHERE u.id=private.academy_user_id() AND NOT coalesce(u.banned,false) ON CONFLICT(id) DO UPDATE SET email=excluded.email,full_name=excluded.full_name,status=CASE WHEN public.profiles.status='invited' AND excluded.status='active' THEN 'active' ELSE public.profiles.status END,updated_at=now() $function$;

CREATE OR REPLACE FUNCTION private.prevent_sector_exposure()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ BEGIN IF EXISTS(SELECT 1 FROM public.courses WHERE sector_id=OLD.id) THEN RAISE EXCEPTION 'Desvincule as trilhas explicitamente antes de excluir o setor.'; END IF; RETURN OLD; END $function$;

REVOKE ALL ON FUNCTION private."academy_user_id"() FROM PUBLIC;

REVOKE ALL ON FUNCTION private."is_academy_admin"() FROM PUBLIC;

REVOKE ALL ON FUNCTION private."can_access_course"(target_course_id uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION private."sync_own_profile"() FROM PUBLIC;

REVOKE ALL ON FUNCTION private."prevent_sector_exposure"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION private."academy_user_id"() TO academy_app;

GRANT EXECUTE ON FUNCTION private."is_academy_admin"() TO academy_app;

GRANT EXECUTE ON FUNCTION private."can_access_course"(target_course_id uuid) TO academy_app;

GRANT EXECUTE ON FUNCTION private."sync_own_profile"() TO academy_app;

CREATE POLICY "assessment_attempts_own_read" ON "public"."assessment_attempts" AS PERMISSIVE FOR SELECT TO academy_app USING ((private.is_academy_admin() OR ((user_id = private.academy_user_id()) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = assessment_attempts.user_id) AND (p.status = 'active'::text)))))));

CREATE POLICY "certificates_own_read" ON "public"."certificates" AS PERMISSIVE FOR SELECT TO academy_app USING ((private.is_academy_admin() OR ((user_id = private.academy_user_id()) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = certificates.user_id) AND (p.status = 'active'::text)))))));

CREATE POLICY "course_modules_admin_manage" ON "public"."course_modules" AS PERMISSIVE FOR ALL TO academy_app USING (private.is_academy_admin()) WITH CHECK (private.is_academy_admin());

CREATE POLICY "modules_read" ON "public"."course_modules" AS PERMISSIVE FOR SELECT TO academy_app USING (private.can_access_course(course_id));

CREATE POLICY "courses_admin_manage" ON "public"."courses" AS PERMISSIVE FOR ALL TO academy_app USING (private.is_academy_admin()) WITH CHECK (private.is_academy_admin());

CREATE POLICY "courses_read" ON "public"."courses" AS PERMISSIVE FOR SELECT TO academy_app USING (private.can_access_course(id));

CREATE POLICY "enrollments_own_read" ON "public"."enrollments" AS PERMISSIVE FOR SELECT TO academy_app USING ((private.is_academy_admin() OR ((user_id = private.academy_user_id()) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = enrollments.user_id) AND (p.status = 'active'::text)))))));

CREATE POLICY "lesson_progress_own_read" ON "public"."lesson_progress" AS PERMISSIVE FOR SELECT TO academy_app USING ((private.is_academy_admin() OR ((user_id = private.academy_user_id()) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = lesson_progress.user_id) AND (p.status = 'active'::text)))))));

CREATE POLICY "lessons_admin_manage" ON "public"."lessons" AS PERMISSIVE FOR ALL TO academy_app USING (private.is_academy_admin()) WITH CHECK (private.is_academy_admin());

CREATE POLICY "lessons_read" ON "public"."lessons" AS PERMISSIVE FOR SELECT TO academy_app USING ((EXISTS ( SELECT 1
   FROM course_modules m
  WHERE ((m.id = lessons.module_id) AND private.can_access_course(m.course_id)))));

CREATE POLICY "profiles_choose_sector" ON "public"."profiles" AS PERMISSIVE FOR UPDATE TO academy_app USING (((id = private.academy_user_id()) AND (status = 'active'::text))) WITH CHECK (((id = private.academy_user_id()) AND (status = 'active'::text)));

CREATE POLICY "profiles_read" ON "public"."profiles" AS PERMISSIVE FOR SELECT TO academy_app USING (((id = private.academy_user_id()) OR private.is_academy_admin()));

CREATE POLICY "sectors_admin_manage" ON "public"."sectors" AS PERMISSIVE FOR ALL TO academy_app USING (private.is_academy_admin()) WITH CHECK (private.is_academy_admin());

CREATE POLICY "sectors_read_active" ON "public"."sectors" AS PERMISSIVE FOR SELECT TO academy_app USING (((active AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = private.academy_user_id()) AND (p.status = 'active'::text))))) OR private.is_academy_admin()));

CREATE TRIGGER prevent_sector_exposure BEFORE DELETE ON public.sectors FOR EACH ROW EXECUTE FUNCTION private.prevent_sector_exposure();

GRANT SELECT ON public.profiles TO academy_app;

GRANT UPDATE(sector_id) ON public.profiles TO academy_app;

GRANT SELECT,INSERT,UPDATE,DELETE ON public.sectors,public.courses,public.course_modules,public.lessons TO academy_app;

GRANT SELECT ON public.enrollments,public.lesson_progress,public.certificates,public.assessment_attempts TO academy_app;

REVOKE ALL ON private.assessment_answer_keys FROM PUBLIC,academy_app;

COMMIT;
