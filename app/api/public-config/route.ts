import { runtimeEnv } from "../../../lib/neon/runtime";
export const dynamic="force-dynamic";
export async function GET(){const env=await runtimeEnv();return Response.json({provider:"neon",release:"neon-migration-v1",configured:!!(env.DATABASE_URL&&env.NEON_AUTH_BASE_URL&&env.NEON_AUTH_COOKIE_SECRET)},{headers:{"Cache-Control":"no-store"}});}
