"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Search, TrendingUp, FlaskConical, BookMarked, Bell, LogOut, User2 } from "lucide-react";

const NAV = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/scan",      icon: Search,          label: "Market Scan" },
  { href: "/stock",     icon: TrendingUp,      label: "Stock Detail" },
  { href: "/backtest",  icon: FlaskConical,    label: "Backtest" },
  { href: "/watchlist", icon: BookMarked,      label: "Watchlist" },
  { href: "/alerts",    icon: Bell,            label: "Alerts" },
];

export default function Sidebar() {
  const path   = usePathname();
  const router = useRouter();

  const logout = () => {
    localStorage.removeItem("tma_token");
    localStorage.removeItem("tma_user");
    router.push("/login");
  };

  const user = typeof window !== "undefined"
    ? JSON.parse(localStorage.getItem("tma_user") || "null") : null;

  return (
    <aside className="sidebar">
      <div className="logo-wrap">
        <div className="logo-mark">TRADEMIND</div>
        <div className="logo-sub">AI Signal Engine v2.0</div>
      </div>

      <nav className="nav-group">
        <div className="nav-label">Platform</div>
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className={`nav-link${path.startsWith(href) ? " on" : ""}`}
          >
            <Icon size={15} strokeWidth={2} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-foot">
        {user && (
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12, padding:"10px 10px", background:"var(--glass)", borderRadius:"var(--r)", border:"1px solid var(--border)" }}>
            <div style={{ width:30, height:30, borderRadius:"50%", background:"var(--accent-dim)", border:"1px solid var(--border2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <User2 size={13} color="var(--accent)" />
            </div>
            <div>
              <div style={{ fontSize:13, fontWeight:600 }}>{user.name}</div>
              <div style={{ fontSize:10, color:"var(--text3)", fontFamily:"var(--f-mono)", textTransform:"uppercase", letterSpacing:"0.5px" }}>{user.plan} plan</div>
            </div>
          </div>
        )}
        <button onClick={logout} className="nav-link" style={{ width:"100%", background:"none", border:"none", cursor:"pointer" }}>
          <LogOut size={15} />Logout
        </button>
      </div>
    </aside>
  );
}
