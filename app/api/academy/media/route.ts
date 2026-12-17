import { academySession, active, admin, AcademyError, sameOrigin, respondError } from "../../../../lib/neon/academy-server";
import { runtimeEnv } from "../../../../lib/neon/runtime";
export const dynamic="force-dynamic";
type ObjectBody={body:ReadableStream<Uint8Array>;size:number;httpMetadata?:{contentType?:string};range?:{offset?:number;length?:number}};
type Bucket={get(key:string,options?:{range?:Headers}):Promise<ObjectBody|null>;put(key:string,body:ReadableStream<Uint8Array>,options:{httpMetadata:{contentType:string}}):Promise<unknown>;delete(key:string):Promise<unknown>};
async function bucket(){const env=await runtimeEnv(),b=env.ACADEMY_MEDIA as Bucket|undefined;if(!b||typeof b.get!=="function")throw new AcademyError(503,"Armazenamento privado da Academy ainda não configurado.");return b;}
function key(req:Request){const k=new URL(req.url).searchParams.get("path");if(!k||!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{1,12}$/i.test(k))throw new AcademyError(400,"Caminho inválido.");return k;}
const safeVideo=(v:string)=>["video/mp4","video/webm","video/ogg","video/quicktime"].includes(v);
export async function GET(req:Request){try{
 const path=key(req),s=await academySession();active(s);
 const allowed=await s.query("SELECT id FROM public.lessons WHERE media_path=$1 LIMIT 1",[path]);if(!allowed.length)throw new AcademyError(404,"Arquivo não encontrado.");
 const b=await bucket(),o=await b.get(path,{range:req.headers});if(!o)throw new AcademyError(404,"Arquivo não encontrado.");
 const type=o.httpMetadata?.contentType??"application/octet-stream",video=safeVideo(type);
 const h=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Type":video?type:"application/octet-stream","Accept-Ranges":"bytes"});
 if(!video)h.set("Content-Disposition","attachment");
 const offset=o.range?.offset,length=o.range?.length;
 if(req.headers.has("range")&&typeof offset==="number"&&typeof length==="number"&&length>0){h.set("Content-Range","bytes "+offset+"-"+(offset+length-1)+"/"+o.size);h.set("Content-Length",String(length));return new Response(o.body,{status:206,headers:h});}
 h.set("Content-Length",String(o.size));return new Response(o.body,{headers:h});
}catch(e){return respondError(e);}}
export async function PUT(req:Request){try{
 sameOrigin(req);const path=key(req),s=await academySession();admin(s);const course=path.split("/")[0];const exists=await s.query("SELECT id FROM public.courses WHERE id=$1",[course]);if(!exists.length)throw new AcademyError(404,"Trilha indisponível.");
 const length=Number(req.headers.get("content-length"));if(!Number.isFinite(length)||length<=0||length>95*1024*1024||!req.body)throw new AcademyError(413,"Envie um arquivo de até 95 MB.");
 const type=req.headers.get("content-type")??"application/octet-stream";const b=await bucket();if(await b.get(path))throw new AcademyError(409,"O arquivo já existe.");
 await b.put(path,req.body,{httpMetadata:{contentType:safeVideo(type)?type:"application/octet-stream"}});return Response.json({path});
}catch(e){return respondError(e);}}
export async function DELETE(req:Request){try{sameOrigin(req);const path=key(req),s=await academySession();admin(s);const refs=await s.query("SELECT id FROM public.lessons WHERE media_path=$1 LIMIT 1",[path]);if(refs.length)throw new AcademyError(409,"Arquivo ainda vinculado a uma aula.");await (await bucket()).delete(path);return Response.json({ok:true});}catch(e){return respondError(e);}}
