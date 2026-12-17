"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { neonAuthClient as auth } from "../../lib/neon/auth-client";

type Profile = { id: string; full_name: string; role: string; status: string; sector_id: string | null };
type Course = { id: string; title: string; description: string; module_count: number };
type Preview = { profile: Profile | null; courses: Course[] };
type Mode = "login" | "signup" | "verify" | "recovery";
export default function NeonPreview() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  async function refresh() {
    const response = await fetch("/api/neon-preview/profile", { method: "POST", cache: "no-store" });
    if (response.status === 401) { setPreview(null); return; }
    if (!response.ok) throw new Error("Falha na consulta.");
    setPreview(await response.json() as Preview);
  }
  useEffect(() => { refresh().catch(() => setMessage("Ambiente Neon indisponível.")); }, []);
  async function execute(fn: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await fn(); } catch { setMessage("Não foi possível concluir. Confira os dados e tente novamente."); }
    finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void execute(async () => {
      const address = email.trim().toLowerCase();
      if (mode === "signup") {
        await auth.signUp.email({ email: address, name: name.trim(), password });
        setMode("verify"); setPassword("");
        setMessage("Cadastro iniciado. Solicite o código para confirmar seu e-mail.");
      } else if (mode === "verify") {
        await auth.emailOtp.verifyEmail({ email: address, otp: otp.trim() });
        setOtp(""); setMode("login"); setMessage("E-mail confirmado. Entre com sua senha.");
      } else if (mode === "recovery") {
        await auth.emailOtp.resetPassword({ email: address, otp: otp.trim(), password });
        setOtp(""); setPassword(""); setMode("login"); setMessage("Senha redefinida. Entre novamente.");
      } else {
        await auth.signIn.email({ email: address, password });
        setPassword(""); await refresh();
      }
    });
  }
  return <main className="auth-shell">
    <Link className="brand auth-brand" href="/"><img className="brand-logo" src="/solmar-celeris-logo.png" alt="SolMar Celeris"/><span className="brand-copy"><strong>SOLMAR CELERIS</strong><small>ACADEMY</small></span></Link>
    <section className="auth-card">
      <div className="eyebrow"><span/> AMBIENTE DE TESTES · NEON</div>
      <h1 className="auth-title">Celeris<br/><em>Academy.</em></h1>
      {preview ? <>
        <p className="auth-description">{preview.profile?.full_name || "Sessão reconhecida"} · {preview.profile?.role || "Perfil indisponível"} · {preview.profile?.status || "Pendente"}</p>
        {preview.profile?.status !== "active" && <p>Confirme seu e-mail e entre novamente para liberar o perfil.</p>}
        <div className="admin-list">{preview.courses.map(course => <div className="admin-list-row" key={course.id}><div><strong>{course.title}</strong><small>{course.module_count} módulos</small></div></div>)}</div>
        <button className="text-button" disabled={busy} onClick={() => void execute(async () => { await auth.signOut(); setPreview(null); setMode("login"); })}>Sair</button>
        <button className="text-button" disabled={busy} onClick={() => { setMode("verify"); setPreview(null); }}>Confirmar e-mail</button>
      </> : <>
        <div className="auth-tabs" aria-label="Acesso de testes">
          <button type="button" className="text-button" onClick={() => setMode("login")}>Entrar</button>
          <button type="button" className="text-button" onClick={() => setMode("signup")}>Criar conta</button>
          <button type="button" className="text-button" onClick={() => setMode("verify")}>Confirmar e-mail</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && <><label htmlFor="name">Nome</label><input id="name" required maxLength={120} value={name} onChange={e => setName(e.target.value)}/></>}
          <label htmlFor="email">E-mail</label><input id="email" required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/>
          {(mode === "verify" || mode === "recovery") && <>
            <button className="text-button" type="button" disabled={busy || !email.trim()} onClick={() => void execute(async () => {
              if (mode === "verify") await auth.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: "email-verification" });
              else await auth.emailOtp.requestPasswordReset({ email: email.trim().toLowerCase() });
              setMessage("Confira seu e-mail para receber o código.");
            })}>Enviar código</button>
            <label htmlFor="otp">Código recebido</label><input id="otp" required autoComplete="one-time-code" value={otp} onChange={e => setOtp(e.target.value)}/>
          </>}
          {mode !== "verify" && <><label htmlFor="password">{mode === "recovery" ? "Nova senha" : "Senha"}</label><input id="password" required type="password" minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)}/></>}
          <button className="primary-button auth-submit" disabled={busy} type="submit">{busy ? "Processando..." : mode === "signup" ? "Criar conta" : mode === "verify" ? "Confirmar" : mode === "recovery" ? "Redefinir senha" : "Entrar"}</button>
        </form>
        <button className="text-button" onClick={() => { setMode("recovery"); setPassword(""); }}>Esqueci minha senha</button>
      </>}
      {message && <p role="status" className="auth-message">{message}</p>}
      <Link className="back-link" href="/">← Voltar ao início</Link>
    </section>
  </main>;
}
