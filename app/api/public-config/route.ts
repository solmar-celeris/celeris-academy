import { runtimeEnv } from "../../../lib/neon/runtime";
export const dynamic = "force-dynamic";
export async function GET() {
  const env = await runtimeEnv();
  const present = (name: string) => typeof env[name] === "string" && (env[name] as string).trim().length > 0;
  const variables = {
    DATABASE_URL: present("DATABASE_URL"),
    NEON_AUTH_BASE_URL: present("NEON_AUTH_BASE_URL"),
    NEON_AUTH_COOKIE_SECRET: present("NEON_AUTH_COOKIE_SECRET"),
  };
  return Response.json({
    provider: "neon",
    release: "neon-migration-v2",
    configured: Object.values(variables).every(Boolean),
    variables,
  }, { headers: { "Cache-Control": "no-store" } });
}
