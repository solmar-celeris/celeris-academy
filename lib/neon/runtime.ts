import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
export async function runtimeEnv():Promise<Record<string,unknown>> {
  try { const {env}=await getCloudflareContext({async:true});return {...process.env,...env}; } catch {return process.env;}
}
