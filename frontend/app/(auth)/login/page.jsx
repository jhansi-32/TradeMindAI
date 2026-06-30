"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authAPI } from "../../../lib/api";

export default function LoginPage() {
  const [mode, setMode]     = useState("login");
  const [form, setForm]     = useState({ name:"", email:"", password:"" });
  const [error, setError]   = useState("");
  const [loading, setLoad]  = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault(); setError(""); setLoad(true);
    try {
      const fn = mode === "login" ? authAPI.login : authAPI.register;
      const { data } = await fn(form);
      localStorage.setItem("tma_token", data.token);
      localStorage.setItem("tma_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (e) {
      setError(e.response?.data?.message || "Something went wrong");
    } finally { setLoad(false); }
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--bg)" }}>
      {/* Glow */}
      <div style={{ position:"fixed", top:"30%", left:"50%", transform:"translateX(-50%)", width:600, height:400, background:"radial-gradient(ellipse,rgba(0,212,255,0.05) 0%,transparent 70%)", pointerEvents:"none" }} />

      <div style={{ width:"100%", maxWidth:400, padding:"0 24px" }}>
        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <div style={{ fontFamily:"var(--f-display)", fontSize:42, letterSpacing:4, background:"linear-gradient(135deg,var(--accent),var(--buy))", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
            TRADEMIND
          </div>
          <div style={{ fontFamily:"var(--f-mono)", fontSize:10, color:"var(--text3)", letterSpacing:3, textTransform:"uppercase", marginTop:4 }}>
            AI · Powered · Stock · Analysis
          </div>
        </div>

        <div className="card">
          {/* Mode toggle */}
          <div style={{ display:"flex", background:"var(--card2)", borderRadius:"var(--r)", padding:4, marginBottom:24 }}>
            {["login","register"].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(""); }}
                style={{ flex:1, padding:"8px", borderRadius:"var(--r)", border:"none", background: mode===m ? "var(--card)" : "transparent",
                  color: mode===m ? "var(--text)" : "var(--text2)", fontFamily:"var(--f-body)", fontSize:13.5, fontWeight:500, cursor:"pointer", textTransform:"capitalize", transition:"all 0.15s" }}>
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
            {mode === "register" && (
              <div>
                <div className="card-label" style={{ marginBottom:6 }}>Full Name</div>
                <input className="inp" placeholder="Jhansi" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
              </div>
            )}
            <div>
              <div className="card-label" style={{ marginBottom:6 }}>Email</div>
              <input className="inp" type="email" placeholder="you@gmail.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
            </div>
            <div>
              <div className="card-label" style={{ marginBottom:6 }}>Password</div>
              <input className="inp" type="password" placeholder="••••••••" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
            </div>
            {error && (
              <div style={{ background:"var(--sell-dim)", border:"1px solid rgba(255,45,85,0.3)", borderRadius:"var(--r)", padding:"10px 14px", fontSize:13, color:"var(--sell)" }}>
                {error}
              </div>
            )}
            <button type="submit" className="btn btn-accent" style={{ width:"100%", justifyContent:"center", marginTop:4, opacity:loading?0.7:1 }} disabled={loading}>
              {loading ? "Loading…" : mode==="login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>

        <p style={{ textAlign:"center", fontSize:11, color:"var(--text3)", fontFamily:"var(--f-mono)", marginTop:20 }}>
          TradeMindAI · NSE · Random Forest + LSTM + FinBERT
        </p>
      </div>
    </div>
  );
}
