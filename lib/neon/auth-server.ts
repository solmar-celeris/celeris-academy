import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { runtimeEnv } from "./runtime";
export async function getNeonAuth(){
  const env=await runtimeEnv();const baseUrl=env.NEON_AUTH_BASE_URL,secret=env.NEON_AUTH_COOKIE_SECRET;
  if(typeof baseUrl!=="string"||typeof secret!=="string"||secret.length<32)throw Error("Neon Auth não configurado.");
  return createNeonAuth({baseUrl,cookies:{secret}});
}
