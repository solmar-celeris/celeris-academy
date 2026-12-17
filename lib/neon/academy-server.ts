import "server-only";
import { neon } from "@neondatabase/serverless";
import { getNeonAuth } from "./auth-server";

export async function readAcademyPreview() {
  const { data: session, error } = await getNeonAuth().getSession();
  if (error || !session?.user) return null;
  const userId = session.user.id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return null;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Banco Neon não configurado.");
  const sql = neon(url);
  // A identidade vem exclusivamente da sessão verificada pelo servidor.
  // SET LOCAL e set_config(..., true) limitam o contexto à mesma transação.
  const results = await sql.transaction([
    sql`SET LOCAL ROLE academy_app`,
    sql`SELECT set_config('academy.user_id', ${userId}, true)`,
    sql`SELECT private.sync_own_profile()`,
    sql`SELECT id, full_name, role, status, sector_id FROM public.profiles WHERE id = private.academy_user_id()`,
    sql`SELECT c.id, c.title, c.description, count(m.id)::int AS module_count
      FROM public.courses c LEFT JOIN public.course_modules m ON m.course_id=c.id
      GROUP BY c.id, c.title, c.description ORDER BY c.title`
  ]);
  const profile = results[3]?.[0] ?? null;
  return { profile, courses: profile?.status === "active" ? results[4] : [] };
}
