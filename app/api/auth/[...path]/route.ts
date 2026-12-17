import { getNeonAuth } from "../../../../lib/neon/auth-server";

export const dynamic = "force-dynamic";
type Handlers = ReturnType<ReturnType<typeof getNeonAuth>["handler"]>;
export const GET: Handlers["GET"] = (...args) => getNeonAuth().handler().GET(...args);
export const POST: Handlers["POST"] = (...args) => getNeonAuth().handler().POST(...args);
export const PUT: Handlers["PUT"] = (...args) => getNeonAuth().handler().PUT(...args);
export const PATCH: Handlers["PATCH"] = (...args) => getNeonAuth().handler().PATCH(...args);
export const DELETE: Handlers["DELETE"] = (...args) => getNeonAuth().handler().DELETE(...args);
