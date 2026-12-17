import "server-only";
import { neon } from "@neondatabase/serverless";
import { getNeonAuth } from "./auth-server";
import { runtimeEnv } from "./runtime";
export class AcademyError extends Error {constructor(public status:number,message:string){super(message);}}
export const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function requireId(v:unknown){if(!uuid(v))throw new AcademyError(400,"Identificador inválido.");return v;}
export function sameOrigin(request:Request){if(request.headers.get("origin")!==new URL(request.url).origin)throw new AcademyError(403,"Origem não autorizada.");}
export async function academySession(){
  const auth=await getNeonAuth(),{data:session,error}=await auth.getSession();
  if(error||!session?.user||!uuid(session.user.id))throw new AcademyError(401,"Sessão não autenticada.");
  const env=await runtimeEnv();if(typeof env.DATABASE_URL!=="string"||!env.DATABASE_URL)throw new AcademyError(503,"Banco Neon não configurado.");
  const sql=neon(env.DATABASE_URL),id=session.user.id;
  async function query(statement:string,params:unknown[]=[]){
    const r=await sql.transaction([sql`SET LOCAL ROLE academy_app`,sql`SELECT set_config('academy.user_id', ${id}, true)`,sql`SELECT private.sync_own_profile()`,sql.query(statement,params)]);
    return r[3]??[];
  }
  const profiles=await query("SELECT id,email,full_name,role,status,sector_id FROM public.profiles WHERE id=private.academy_user_id()");
  return {id,profile:profiles[0]??null,query};
}
export function active(s:Awaited<ReturnType<typeof academySession>>){if(s.profile?.status!=="active")throw new AcademyError(403,"Perfil ainda não liberado.");}
export function admin(s:Awaited<ReturnType<typeof academySession>>){active(s);if(s.profile?.role!=="admin")throw new AcademyError(403,"Acesso exclusivo de administrador.");}
export async function readAcademyPreview(){try{const s=await academySession();return {profile:s.profile,courses:s.profile?.status==="active"?await s.query("SELECT c.id,c.title,c.description,count(m.id)::int AS module_count FROM public.courses c LEFT JOIN public.course_modules m ON m.course_id=c.id GROUP BY c.id ORDER BY c.title"):[]};}catch(e){if(e instanceof AcademyError&&e.status===401)return null;throw e;}}
export function respondError(e:unknown){const status=e instanceof AcademyError?e.status:500;return Response.json({error:e instanceof AcademyError?e.message:"Não foi possível concluir a operação."},{status,headers:{"Cache-Control":"no-store"}});}
