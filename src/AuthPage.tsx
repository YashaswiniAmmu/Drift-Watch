import { useState } from "react";
import { C, AVATARS, SUBJECTS_LIST } from "./constants";
import { dbGetAll, dbSet } from "./db";
import { genId, today } from "./utils";
import { Card, Input, Btn, Select2 } from "./components/UI";
import { Zap, GraduationCap, School, ArrowRight, Chrome } from "lucide-react";

export function AuthPage({ onLogin }: any) {
  const [mode, setMode] = useState("login"); // login | register-student | register-teacher
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  
  // login fields
  const [email, setEmail] = useState(""); 
  const [pass, setPass] = useState("");
  
  // student register
  const [sName, setSName] = useState(""); 
  const [sRoll, setSRoll] = useState(""); 
  const [sEmail, setSEmail] = useState(""); 
  const [sPass, setSPass] = useState(""); 
  const [sAvatar, setSAvatar] = useState(AVATARS[0]);
  
  // teacher register
  const [tName, setTName] = useState(""); 
  const [tEmail, setTEmail] = useState(""); 
  const [tPass, setTPass] = useState(""); 
  const [tSubject, setTSubject] = useState(SUBJECTS_LIST[0]); 
  const [tAvatar, setTAvatar] = useState(AVATARS[6]);

  async function handleLogin() {
    if (!email || !pass) { setErr("Please fill all fields."); return; }
    setLoading(true); setErr("");
    const users = await dbGetAll("user:");
    const u = users.find((x: any) => x.email === email && x.password === pass);
    if (u) { onLogin(u, u.role); }
    else { setErr("Invalid email or password."); setLoading(false); }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    const gEmail = `google_${Date.now()}@gmail.com`;
    const existing = await dbGetAll("user:");
    const found = existing.find((u: any) => u.loginMethod === "google");
    if (found) { onLogin(found, found.role); return; }
    const nu = { 
      id: `u_${genId()}`, 
      role, 
      name: "Google User", 
      email: gEmail, 
      password: "", 
      rollNumber: "G001",
      avatar: AVATARS[2], 
      subjects: [], 
      badges: [], 
      loginMethod: "google", 
      createdAt: today() 
    };
    await dbSet(`user:${nu.id}`, nu);
    onLogin(nu, role);
  }

  async function registerStudent() {
    if (!sName || !sRoll || !sEmail || !sPass) { setErr("All fields required."); return; }
    setLoading(true); setErr("");
    const all = await dbGetAll("user:");
    if (all.find((u: any) => u.email === sEmail)) { setErr("Email already registered."); setLoading(false); return; }
    const nu = { 
      id: `u_${genId()}`, 
      role: "student", 
      name: sName, 
      rollNumber: sRoll, 
      email: sEmail, 
      password: sPass, 
      avatar: sAvatar, 
      subjects: [], 
      badges: [], 
      streak: 0, 
      lastQuizDate: "", 
      createdAt: today() 
    };
    await dbSet(`user:${nu.id}`, nu);
    onLogin(nu, "student");
  }

  async function registerTeacher() {
    if (!tName || !tEmail || !tPass || !tSubject) { setErr("All fields required."); return; }
    setLoading(true); setErr("");
    const all = await dbGetAll("user:");
    if (all.find((u: any) => u.email === tEmail)) { setErr("Email already registered."); setLoading(false); return; }
    const nu = { 
      id: `u_${genId()}`, 
      role: "teacher", 
      name: tName, 
      email: tEmail, 
      password: tPass, 
      avatar: tAvatar, 
      subject: tSubject, 
      onLeave: false, 
      createdAt: today() 
    };
    await dbSet(`user:${nu.id}`, nu);
    onLogin(nu, "teacher");
  }

  const isLogin = mode === "login";
  const isStudentReg = mode === "register-student";
  const isTeacherReg = mode === "register-teacher";

  return (
    <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#007AFF] opacity-[0.03] blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#AF52DE] opacity-[0.03] blur-[120px] rounded-full"></div>
      </div>

      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-br from-[#007AFF] to-[#5856D6] rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-[#007AFF]20 mx-auto mb-4">
            <Zap size={36} />
          </div>
          <h1 className="font-black text-3xl tracking-tighter text-white mb-1 uppercase">DRIFTWATCH</h1>
          <p className="text-[10px] font-bold text-[#8E8E93] tracking-[0.3em] uppercase">AI Learning Ecosystem v2</p>
        </div>

        {isLogin && (
          <div className="flex bg-[#141417] p-1 rounded-2xl border border-[#232328] mb-6">
            <button 
              onClick={() => setRole("student")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${
                role === "student" ? "bg-[#007AFF] text-white shadow-lg shadow-[#007AFF]20" : "text-[#8E8E93] hover:text-white"
              }`}
            >
              <GraduationCap size={18} />
              Student
            </button>
            <button 
              onClick={() => setRole("teacher")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${
                role === "teacher" ? "bg-[#AF52DE] text-white shadow-lg shadow-[#AF52DE]20" : "text-[#8E8E93] hover:text-white"
              }`}
            >
              <School size={18} />
              Teacher
            </button>
          </div>
        )}

        <Card className="shadow-2xl shadow-black/50">
          {err && (
            <div className="bg-[#FF3B30]10 border border-[#FF3B30]30 rounded-xl p-4 text-[#FF3B30] text-xs font-bold mb-6 flex items-center gap-3">
              <span className="text-lg">⚠️</span> {err}
            </div>
          )}

          {isLogin && (
            <div className="space-y-5">
              <Input 
                label="Email Address" 
                value={email} 
                onChange={(e: any) => setEmail(e.target.value)} 
                type="email" 
                placeholder="you@school.edu" 
              />
              <Input 
                label="Password" 
                value={pass} 
                onChange={(e: any) => setPass(e.target.value)} 
                type="password" 
                placeholder="••••••••" 
              />
              <Btn 
                onClick={handleLogin} 
                loading={loading} 
                className="w-full py-4 text-base"
                variant={role === "teacher" ? "purple" : "primary"}
              >
                Sign In <ArrowRight size={18} className="ml-1" />
              </Btn>
              
              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#232328]"></div></div>
                <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-widest"><span className="bg-[#141417] px-4 text-[#48484A]">Or continue with</span></div>
              </div>

              <Btn 
                onClick={handleGoogleLogin} 
                variant="outline" 
                className="w-full py-3.5"
                icon={Chrome}
              >
                Google Account
              </Btn>

              <div className="text-center text-sm text-[#8E8E93] mt-6">
                New to DriftWatch?{" "}
                <button 
                  onClick={() => { setMode(role === "student" ? "register-student" : "register-teacher"); setErr(""); }}
                  className="text-[#007AFF] font-bold hover:underline"
                >
                  Create Account
                </button>
              </div>
            </div>
          )}

          {isStudentReg && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-[#007AFF]10 text-[#007AFF] rounded-lg flex items-center justify-center"><GraduationCap size={18} /></div>
                <h3 className="font-black text-lg">Student Registration</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Full Name" value={sName} onChange={(e: any) => setSName(e.target.value)} placeholder="Alex Chen" />
                <Input label="Roll Number" value={sRoll} onChange={(e: any) => setSRoll(e.target.value)} placeholder="CS2024001" />
              </div>
              <Input label="Email" value={sEmail} onChange={(e: any) => setSEmail(e.target.value)} type="email" placeholder="you@school.edu" />
              <Input label="Password" value={sPass} onChange={(e: any) => setSPass(e.target.value)} type="password" placeholder="Min 6 characters" />
              
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest ml-1">Choose Avatar</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATARS.slice(0, 12).map(a => (
                    <button 
                      key={a} 
                      onClick={() => setSAvatar(a)} 
                      className={`text-2xl w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        sAvatar === a ? "bg-[#007AFF]20 border-2 border-[#007AFF]" : "bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#48484A]"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <Btn onClick={registerStudent} loading={loading} className="w-full py-4 mt-2">Create Student Account</Btn>
              <button 
                onClick={() => { setMode("login"); setErr(""); }}
                className="w-full text-center text-xs font-bold text-[#8E8E93] hover:text-white transition-colors"
              >
                ← Back to Login
              </button>
            </div>
          )}

          {isTeacherReg && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-[#AF52DE]10 text-[#AF52DE] rounded-lg flex items-center justify-center"><School size={18} /></div>
                <h3 className="font-black text-lg">Teacher Registration</h3>
              </div>
              <Input label="Full Name" value={tName} onChange={(e: any) => setTName(e.target.value)} placeholder="Dr. Sarah Johnson" />
              <Input label="Email" value={tEmail} onChange={(e: any) => setTEmail(e.target.value)} type="email" placeholder="teacher@school.edu" />
              <Input label="Password" value={tPass} onChange={(e: any) => setTPass(e.target.value)} type="password" placeholder="Min 6 characters" />
              <Select2 label="Your Subject" value={tSubject} onChange={(e: any) => setTSubject(e.target.value)} options={SUBJECTS_LIST} />
              
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest ml-1">Choose Avatar</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATARS.slice(6, 18).map(a => (
                    <button 
                      key={a} 
                      onClick={() => setTAvatar(a)} 
                      className={`text-2xl w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        tAvatar === a ? "bg-[#AF52DE]20 border-2 border-[#AF52DE]" : "bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#48484A]"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <Btn onClick={registerTeacher} loading={loading} variant="purple" className="w-full py-4 mt-2">Create Teacher Account</Btn>
              <button 
                onClick={() => { setMode("login"); setErr(""); }}
                className="w-full text-center text-xs font-bold text-[#8E8E93] hover:text-white transition-colors"
              >
                ← Back to Login
              </button>
            </div>
          )}
        </Card>

        {isLogin && (
          <div className="mt-8 p-6 bg-[#141417] border border-[#232328] rounded-3xl text-center">
            <p className="text-[10px] font-bold text-[#48484A] uppercase tracking-widest mb-4">Quick Demo Login</p>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => { setEmail("student@demo.com"); setPass("demo123"); setRole("student"); }}
                className="px-4 py-2 bg-[#007AFF]10 border border-[#007AFF]30 rounded-xl text-[10px] font-bold text-[#007AFF] hover:bg-[#007AFF]20 transition-all"
              >
                Student Demo
              </button>
              <button 
                onClick={() => { setEmail("teacher@demo.com"); setPass("demo123"); setRole("teacher"); }}
                className="px-4 py-2 bg-[#AF52DE]10 border border-[#AF52DE]30 rounded-xl text-[10px] font-bold text-[#AF52DE] hover:bg-[#AF52DE]20 transition-all"
              >
                Teacher Demo
              </button>
            </div>
            <p className="text-[10px] text-[#48484A] mt-4 font-medium italic">Click to autofill, then Sign In</p>
          </div>
        )}
      </div>
    </div>
  );
}
