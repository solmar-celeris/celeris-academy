import { neon } from "@neondatabase/serverless";
import { academySession, active, sameOrigin, respondError, AcademyError } from "../../../../lib/neon/academy-server";
import { runtimeEnv } from "../../../../lib/neon/runtime";
export const dynamic = "force-dynamic";
const ok = () => Response.json({ok:true}, {headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request) {
  try {
    sameOrigin(req);
    const body=await req.json();
    const code=typeof body.code==="string"?body.code.trim():"";
    if(!/^[a-f0-9]{64}$/.test(code)) throw new AcademyError(403,"Código de tutor inválido.");
    if(body.action==="validate"){
      const env=await runtimeEnv();
      if(typeof env.DATABASE_URL!=="string"||!env.DATABASE_URL)throw new AcademyError(503,"Cadastro indisponível.");
      const sql=neon(env.DATABASE_URL);
      const rows=await sql`SELECT private.valid_tutor_code(${code}) AS valid`;
      if(!rows[0]?.valid)throw new AcademyError(403,"Código de tutor inválido.");
      return ok();
    }
    if(body.action!=="redeem")throw new AcademyError(400,"Operação inválida.");
    const session=await academySession();active(session);
    if(typeof body.email!=="string"||session.profile.email.toLowerCase()!==body.email.trim().toLowerCase())throw new AcademyError(403,"Entre na conta correta antes de ativar a tutoria.");
    const rows=await session.query("SELECT private.redeem_tutor_code($1) AS valid",[code]);
    if(!rows[0]?.valid)throw new AcademyError(403,"Código de tutor inválido ou conta indisponível.");
    return ok();
  }catch(e){return respondError(e);}
}
