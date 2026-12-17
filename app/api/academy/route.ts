import { academySession, active, admin, AcademyError, requireId, sameOrigin, respondError } from "../../../lib/neon/academy-server";
export const dynamic="force-dynamic";
const fields=(value:unknown,max=10000,required=false)=>{if(typeof value!=="string"||value.length>max||(required&&!value.trim()))throw new AcademyError(400,"Campo inválido.");return value.trim();};
const lessonCols="l.id,l.title,l.description,l.content_type,l.content,l.media_path,l.position";
const moduleCols="m.id,m.title,m.description,m.position";
const lessonJson="COALESCE((SELECT jsonb_agg(to_jsonb(l) ORDER BY l.position,l.id) FROM (SELECT "+lessonCols+" FROM public.lessons l WHERE l.module_id=m.id) l),'[]'::jsonb)";
const moduleJson="COALESCE((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.position,m.id) FROM (SELECT "+moduleCols+","+lessonJson+" AS lessons FROM public.course_modules m WHERE m.course_id=c.id) m),'[]'::jsonb)";
const ok=(data:unknown)=>Response.json({data},{headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){try{
  sameOrigin(req);const b=await req.json();const s=await academySession();
  if(b.op==="profile")return ok(s.profile);
  active(s);const q=s.query;
  if(b.op==="sectors")return ok(await q("SELECT id,name,description,active,position FROM public.sectors ORDER BY position,name"));
  if(b.op==="courses") {
    if(b.admin){admin(s);return ok(await q("SELECT id,title,description,sector_id,status FROM public.courses ORDER BY created_at DESC"));}
    const sector=b.sector==null?null:requireId(b.sector);
    return ok(await q("SELECT c.id,c.title,c.description,c.sector_id,c.status,"+moduleJson+" AS course_modules FROM public.courses c WHERE c.status='published' AND c.sector_id IS NOT DISTINCT FROM $1::uuid ORDER BY c.created_at",[sector]));
  }
  if(b.op==="modules")return ok(await q("SELECT "+moduleCols+","+lessonJson+" AS lessons FROM public.course_modules m WHERE m.course_id=$1 ORDER BY m.position,m.id",[requireId(b.course)]));
  if(b.op==="lessons")return ok(await q("SELECT "+lessonCols+" FROM public.lessons l WHERE l.module_id=$1 ORDER BY l.position,l.id",[requireId(b.module)]));
  if(b.op==="chooseSector"){const id=b.sector===""||b.sector==null?null:requireId(b.sector);const r=await q("UPDATE public.profiles SET sector_id=$1 WHERE id=private.academy_user_id() AND ($1::uuid IS NULL OR EXISTS(SELECT 1 FROM public.sectors WHERE id=$1 AND active)) RETURNING id",[id]);if(!r.length)throw new AcademyError(400,"Setor indisponível.");return ok(r);}
  admin(s);let rows;
  if(b.op==="createSector")rows=await q("INSERT INTO public.sectors(name,slug,description) VALUES($1,$2,$3) RETURNING id",[fields(b.name,200,true),fields(b.slug,250,true),fields(b.description)]);
  else if(b.op==="createCourse")rows=await q("INSERT INTO public.courses(title,slug,description,sector_id,status) VALUES($1,$2,$3,$4,'published') RETURNING id",[fields(b.title,200,true),fields(b.slug,250,true),fields(b.description),b.sector_id==null?null:requireId(b.sector_id)]);
  else if(b.op==="createModule")rows=await q("INSERT INTO public.course_modules(course_id,title,description,position) SELECT c.id,$2,$3,coalesce((SELECT max(position)+1 FROM public.course_modules WHERE course_id=c.id),1) FROM public.courses c WHERE c.id=$1 RETURNING id",[requireId(b.course_id),fields(b.title,200,true),fields(b.description)]);
  else if(b.op==="createLesson"){
    const module=requireId(b.module_id),title=fields(b.title,200,true),description=fields(b.description),content=fields(b.content,100000),path=b.media_path==null?null:fields(b.media_path,250,true);
    const type=b.content_type;if(!["article","video","resource"].includes(type)||((type==="article")!==(path===null)))throw new AcademyError(400,"Tipo de conteúdo inválido.");
    if(path&&!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{1,12}$/i.test(path))throw new AcademyError(400,"Arquivo inválido.");
    rows=await q("INSERT INTO public.lessons(module_id,title,description,content_type,content,media_path,position) SELECT m.id,$2,$3,$4,$5,$6,coalesce((SELECT max(position)+1 FROM public.lessons WHERE module_id=m.id),1) FROM public.course_modules m WHERE m.id=$1 AND ($6::text IS NULL OR split_part($6,'/',1)=m.course_id::text) RETURNING id",[module,title,description,type,content,path]);
  }else if(b.op==="delete"){
    const statements:Record<string,string>={sectors:"DELETE FROM public.sectors WHERE id=$1 RETURNING id",courses:"DELETE FROM public.courses WHERE id=$1 RETURNING id",course_modules:"DELETE FROM public.course_modules WHERE id=$1 RETURNING id",lessons:"DELETE FROM public.lessons WHERE id=$1 RETURNING id"};
    if(!Object.hasOwn(statements,b.table))throw new AcademyError(400,"Operação inválida.");rows=await q(statements[b.table],[requireId(b.id)]);
  }else throw new AcademyError(400,"Operação inválida.");
  if(!rows.length)throw new AcademyError(409,"Registro indisponível ou operação não permitida.");return ok(rows);
}catch(e){return respondError(e);}}
