import { getNeonAuth } from "../../../../lib/neon/auth-server";
export const dynamic="force-dynamic";
type Handlers=ReturnType<Awaited<ReturnType<typeof getNeonAuth>>["handler"]>;
export const GET:Handlers["GET"]=async(...args)=>(await getNeonAuth()).handler().GET(...args);
export const POST:Handlers["POST"]=async(...args)=>(await getNeonAuth()).handler().POST(...args);
export const PUT:Handlers["PUT"]=async(...args)=>(await getNeonAuth()).handler().PUT(...args);
export const PATCH:Handlers["PATCH"]=async(...args)=>(await getNeonAuth()).handler().PATCH(...args);
export const DELETE:Handlers["DELETE"]=async(...args)=>(await getNeonAuth()).handler().DELETE(...args);
