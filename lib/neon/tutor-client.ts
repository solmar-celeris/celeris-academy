"use client";
export async function tutorAccess(action:"validate"|"redeem",code:string,email:string){
  try{
    const r=await fetch("/api/academy/tutor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,code,email}),cache:"no-store"});
    const data=await r.json();
    return r.ok?null:(typeof data.error==="string"?data.error:"Não foi possível validar o código de tutor.");
  }catch{return "Não foi possível conectar à Academy.";}
}
