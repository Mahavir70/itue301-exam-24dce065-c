import { useState } from "react";
import { Navigate } from "react-router-dom";
import { ArrowRight, Box, Eye, EyeOff, LockKeyhole, Mail, Package, Route, UserRound } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Brand from "../components/Brand";

function ParcelIllustration() {
  return <div className="illustration" aria-hidden="true"><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/>
    <div className="ground-shadow"/><div className="box-scene"><div className="cube">
      <div className="face lid"><i/></div><div className="face right-side"><i/><span>↑ ↑</span></div>
      <div className="face front"><div className="tape"/><div className="waybill"><b><Package size={12}/>SwiftParcel</b><div className="label-lines"/><div className="barcode"/></div><div className="box-print"><Box size={17}/> SP</div></div>
    </div></div></div>;
}

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [visible, setVisible] = useState(false);
  const [fields, setFields] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = event => setFields({ ...fields, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setError(""); setBusy(true);
    try {
      if (registering) await api("/auth/register", { method: "POST", body: fields });
      login(await api("/auth/login", { method: "POST", body: { email: fields.email, password: fields.password } }));
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  if (token) return <Navigate to={role === "agent" ? "/agent" : "/my-parcels"} replace/>;
  return <main className="auth-page"><section className="auth-side"><Brand/>
    <div className="auth-body"><div className="eyebrow"><i/> CUSTOMER &amp; AGENT PORTAL</div>
      <h1>{registering ? "Create your account" : "Welcome back"}</h1><p>{registering ? "Register to book and track your first parcel." : "Sign in to manage your shipments."}</p>
      <div className="tabs">{["Sign in", "Register"].map((tab, i) => <button key={tab} disabled={busy} aria-pressed={registering === Boolean(i)} className={registering === Boolean(i) ? "selected" : ""} onClick={() => { setRegistering(Boolean(i)); setError(""); }}>{tab}</button>)}</div>
      <form onSubmit={submit}>{registering && <label>Full name<div className="field"><UserRound/><input required name="name" autoComplete="name" placeholder="Your full name" value={fields.name} onChange={change}/></div></label>}
        <label>Email address<div className="field"><Mail/><input required type="email" name="email" autoComplete="email" placeholder="you@example.com" value={fields.email} onChange={change}/></div></label>
        <label>Password<div className="field"><LockKeyhole/><input required minLength={registering ? 8 : undefined} type={visible ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} name="password" placeholder={registering ? "At least 8 characters" : "Enter your password"} value={fields.password} onChange={change}/><button type="button" className="icon-button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff/> : <Eye/>}</button></div></label>
        {error && <p className="notice error" role="alert">{error}</p>}
        <button className="primary full" disabled={busy}>{busy ? "Please wait…" : registering ? "Create account" : "Sign in"}<ArrowRight size={18}/></button>
      </form></div><small className="auth-foot">SwiftParcel Courier Services</small></section>
    <aside className="auth-art"><div className="art-kicker"><Route size={17}/> REGIONAL COURIER NETWORK</div><ParcelIllustration/><div className="art-copy"><h2>Delivering with<br/><em>Confidence.</em></h2><p>Book a parcel and follow its journey<br/>from your local hub to its destination.</p></div></aside>
  </main>;
}
