"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAcademy } from "../../lib/neon/academy-client";
import { tutorAccess } from "../../lib/neon/tutor-client";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [role,setRole]=useState<"student"|"tutor">("student");
  const [code,setCode]=useState("");
  const [registered,setRegistered]=useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();setMessage("");
    if(password.length<8){setMessage("A senha precisa ter pelo menos 8 caracteres.");return;}
    if(password!==confirmation){setMessage("As senhas não coincidem.");return;}
    const address=email.trim().toLowerCase();
    setBusy(true);
    try{
      const sb=await getAcademy();
      if(role==="tutor"){
        const error=await tutorAccess("validate",code,address);
        if(error){setMessage(error);return;}
      }
      if(!registered){
        const {error}=await sb.auth.signUp({email:address,password,options:{data:{full_name:fullName.trim()},emailRedirectTo:window.location.origin+"/login"}});
        if(error){setMessage("Não foi possível criar a conta. Se já tiver cadastro, entre com seu e-mail e senha.");return;}
        setRegistered(true);
      }
      const {error:loginError}=await sb.auth.signInWithPassword({email:address,password});
      if(loginError){setMessage("Conta criada. Entre pela página de login para continuar.");return;}
      if(role==="tutor"){
        const error=await tutorAccess("redeem",code,address);
        if(error){setMessage(error+" Sua conta foi criada; você pode tentar novamente ou ativar a tutoria na área do aluno.");return;}
      }
      const {data:profile,error}=await sb.from("profiles").select("role,status").maybeSingle();
      if(error||!profile||profile.status!=="active"){setMessage("Conta criada. Entre pela página de login para continuar.");return;}
      router.replace(profile.role==="admin"?"/admin":"/portal");
    }catch{setMessage("Não foi possível concluir o cadastro. Tente novamente.");}
    finally{setBusy(false);}
  }
  return (
    <main className="auth-shell">
      <a className="brand auth-brand" href="/"><img className="brand-logo" src="/solmar-celeris-logo.png" alt="Símbolo SolMar Celeris" /><span className="brand-copy"><strong>SOLMAR CELERIS</strong><small>ACADEMY</small></span></a>
      <section className="auth-card signup-card">
        <div className="eyebrow"><span /> FAÇA PARTE DA ACADEMY</div>
        <h1 className="auth-title">Crie sua<br /><em>conta.</em></h1>
        <p className="auth-description">Cadastre-se diretamente para começar sua jornada de aprendizagem na SolMar Celeris.</p>
        <div className="auth-tabs" aria-label="Acesso à plataforma">
          <Link href="/login">Entrar</Link>
          <span aria-current="page">Criar conta</span>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="signup-role">Tipo de cadastro</label>
            <select id="signup-role" disabled={busy||registered} value={role} onChange={e=>{setRole(e.target.value==="tutor"?"tutor":"student");setCode("");}}><option value="student">Aluno</option><option value="tutor">Tutor (administrador)</option></select>
            {role==="tutor"&&<><label htmlFor="tutor-code">Código de acesso do tutor</label><input id="tutor-code" type="password" autoComplete="off" required value={code} onChange={e=>setCode(e.target.value)} placeholder="Código fornecido pela administração"/></>}
            <label htmlFor="full-name">Nome completo</label>
            <input id="full-name" disabled={busy||registered} type="text" autoComplete="name" required maxLength={120} value={fullName} onChange={event => setFullName(event.target.value)} placeholder="Como podemos chamar você?"/>
            <label htmlFor="signup-email">E-mail</label>
            <input id="signup-email" disabled={busy||registered} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="seuemail@exemplo.com"/>
            <label htmlFor="signup-password">Criar senha</label>
            <input id="signup-password" disabled={busy||registered} type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres"/>
            <label htmlFor="signup-confirmation">Confirmar senha</label>
            <input id="signup-confirmation" disabled={busy||registered} type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="Digite a senha novamente"/>
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Criando conta..." : "Criar minha conta"} <span>→</span></button>
          </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-help">O cadastro é imediato. Alunos escolhem seu setor na área de aprendizagem. Tutores precisam do código de acesso e recebem acesso administrativo.</p>
        <Link className="back-link" href="/">← Voltar ao início</Link>
      </section>
      <footer className="auth-footer">© {new Date().getFullYear()} SOLMAR CELERIS · CELERIS ACADEMY</footer>
    </main>
  );
}
