"use client";
import { neonAuthClient as auth } from "./auth-client";
type Result={data:any;error:{message:string}|null};
async function call(body:Record<string,unknown>):Promise<Result>{try{const r=await fetch("/api/academy",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});const d=await r.json();return r.ok?{data:d.data,error:null}:{data:null,error:{message:d.error??"Operação indisponível."}};}catch{return {data:null,error:{message:"Não foi possível conectar à Academy."}};}}
class Query implements PromiseLike<Result>{
  private action="select";private projection="";private values:Record<string,unknown>={};private filters:Record<string,unknown>={};private descending=false;
  constructor(private table:string){}
  select(p:string){this.projection=p;return this;}
  order(_key:string,options?:{ascending?:boolean}){if(options?.ascending===false)this.descending=true;return this;}
  eq(key:string,value:unknown){this.filters[key]=value;return this;}
  is(key:string,value:unknown){return this.eq(key,value);}
  insert(values:Record<string,unknown>){this.action="insert";this.values=values;return this;}
  update(values:Record<string,unknown>){this.action="update";this.values=values;return this;}
  delete(){this.action="delete";return this;}
  maybeSingle(){return this.execute();}
  then<TResult1=Result,TResult2=never>(onfulfilled?:((value:Result)=>TResult1|PromiseLike<TResult1>)|null,onrejected?:((reason:any)=>TResult2|PromiseLike<TResult2>)|null){return this.execute().then(onfulfilled,onrejected);}
  private execute():Promise<Result>{
    if(this.action==="select"){
      if(this.table==="profiles")return call({op:"profile"});
      if(this.table==="sectors")return call({op:"sectors"});
      if(this.table==="courses")return call({op:"courses",admin:this.descending&&!this.projection.includes("course_modules"),sector:this.filters.sector_id??null});
      if(this.table==="course_modules"){if(!this.filters.course_id)return Promise.resolve({data:[],error:null});return call({op:"modules",course:this.filters.course_id});}
      if(this.table==="lessons")return call({op:"lessons",module:this.filters.module_id});
    }
    if(this.action==="update"&&this.table==="profiles")return call({op:"chooseSector",sector:this.values.sector_id});
    if(this.action==="delete")return call({op:"delete",table:this.table,id:this.filters.id});
    if(this.action==="insert"){const names:Record<string,string>={sectors:"createSector",courses:"createCourse",course_modules:"createModule",lessons:"createLesson"};return call({...this.values,op:names[this.table]});}
    return Promise.resolve({data:null,error:{message:"Operação não suportada."}});
  }
}
const fail=(error:unknown)=>({data:null,error:{message:error instanceof Error?error.message:"Não foi possível concluir."}});
const result=async(fn:()=>Promise<any>)=>{try{const r=await fn();return {data:r.data,error:r.error?{message:r.error.message??"Não foi possível concluir."}:null};}catch(e){return fail(e);}};
const mediaUrl=(path:string)=>"/api/academy/media?path="+encodeURIComponent(path);
const client={
  auth:{
    async getUser(){const r=await result(()=>auth.getSession());return {data:{user:r.data?.user??null},error:r.error};},
    signInWithPassword:({email,password}:{email:string;password:string})=>result(()=>auth.signIn.email({email,password})),
    signUp:({email,password,options}:{email:string;password:string;options:{data:{full_name:string};emailRedirectTo:string}})=>result(()=>auth.signUp.email({email,password,name:options.data.full_name})),
    signOut:()=>result(()=>auth.signOut()),
    sendVerification:(email:string)=>result(()=>auth.emailOtp.sendVerificationOtp({email:email.trim().toLowerCase(),type:"email-verification"})),
    verifyEmail:(email:string,otp:string)=>result(()=>auth.emailOtp.verifyEmail({email:email.trim().toLowerCase(),otp:otp.trim()})),
    resetPasswordForEmail:(email:string,_options?:unknown)=>result(()=>auth.emailOtp.requestPasswordReset({email:email.trim().toLowerCase()})),
    resetPassword:(email:string,otp:string,password:string)=>result(()=>auth.emailOtp.resetPassword({email:email.trim().toLowerCase(),otp:otp.trim(),password}))
  },
  from:(table:string)=>new Query(table),
  storage:{from:(_bucket:string)=>({
    async upload(path:string,file:File,_options:unknown):Promise<Result>{try{const r=await fetch(mediaUrl(path),{method:"PUT",headers:{"Content-Type":file.type||"application/octet-stream"},body:file});const d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:{message:d.error??"Falha no envio."}};}catch(e){return fail(e);}},
    async remove(paths:string[]):Promise<Result>{try{const r=await Promise.all(paths.map(path=>fetch(mediaUrl(path),{method:"DELETE"})));return r.every(x=>x.ok)?{data:null,error:null}:{data:null,error:{message:"Não foi possível remover todos os arquivos."}};}catch(e){return fail(e);}},
    async createSignedUrl(path:string,_seconds:number){return {data:{signedUrl:mediaUrl(path)},error:null};}
  })}
};
export async function getAcademy(){return client;}
