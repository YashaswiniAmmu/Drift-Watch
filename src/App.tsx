import { useState, useEffect } from "react";
import { dbGet, dbSet, dbDelete } from "./db";
import { AuthPage } from "./AuthPage";
import { StudentApp } from "./StudentApp";
import { TeacherApp } from "./TeacherApp";
import { C } from "./constants";
import { Spinner } from "./components/UI";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const session = await dbGet("session:current");
        if (session && session.userId) {
          const u = await dbGet(`user:${session.userId}`);
          if (u) {
            setUser(u);
            setRole(u.role);
          }
        }
      } catch (e) {
        console.error("Session check error:", e);
      }
      setChecking(false);
    })();
  }, []);

  async function handleLogin(u: any, r: string) {
    setUser(u);
    setRole(r);
    await dbSet("session:current", { userId: u.id, role: r });
  }

  async function handleLogout() {
    setUser(null);
    setRole(null);
    try {
      await dbDelete("session:current");
    } catch (e) {
      console.error("Logout error:", e);
    }
  }

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Rajdhani', sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 48, height: 48, background: `linear-gradient(135deg,${C.accent},#1d4ed8)`, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, margin: "0 auto 14px" }}>🧠</div>
          <div style={{ fontFamily: "'Orbitron', monospace", color: C.accent, fontSize: 14, letterSpacing: 2 }}>DRIFTWATCH</div>
          <div style={{ marginTop: 16 }}><Spinner /></div>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage onLogin={handleLogin} />;
  if (role === "student") return <StudentApp user={user} onLogout={handleLogout} />;
  if (role === "teacher") return <TeacherApp user={user} onLogout={handleLogout} />;

  return null;
}
