import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Bell, 
  Calendar, 
  MessageSquare, 
  LogOut, 
  Plus, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2,
  Trash2,
  Send,
  Zap
} from "lucide-react";
import { C, TOPICS_MAP } from "./constants";
import { dbGetAll, dbSet } from "./db";
import { genId, today, fmtDate, calcDrift, driftInfo } from "./utils";
import { Spinner, Badge2, Card, Input, Btn, Select2 } from "./components/UI";
import { callAI } from "./ai";

export function TeacherApp({ user, onLogout }: any) {
  const [tab, setTab] = useState("dashboard");
  const [theme, setTheme] = useState("dark");
  const [profile, setProfile] = useState(user);
  const [tests, setTests] = useState<any[]>([]);
  const [allSubs, setAllSubs] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [allNotifs, setAllNotifs] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [newTest, setNewTest] = useState<any>({ title: "", topic: "", questions: [], targetStudents: [] });
  const [manualQ, setManualQ] = useState({ q: "", opts: ["", "", "", ""], ans: 0 });
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState("5");
  const [aiGenLoading, setAiGenLoading] = useState(false);

  const [newSched, setNewSched] = useState<any>({ title: "", subject: profile.subject, datetime: "", type: "remedial", description: "", meetingLink: "", targetStudents: [] });
  const [newNotif, setNewNotif] = useState<any>({ title: "", msg: "" });
  const [msgContent, setMsgContent] = useState("");
  const [msgTo, setMsgTo] = useState("");

  useEffect(() => {
    loadData();
  }, [user.id, profile.subject]);

  useEffect(() => {
    if (tab === "alerts") {
      markAlertsRead();
    }
  }, [tab]);

  async function markAlertsRead() {
    const unread = alerts.filter(a => !a.read);
    if (unread.length === 0) return;
    for (const a of unread) {
      await dbSet(`alert:${user.id}:${a.id}`, { ...a, read: true });
    }
    setAlerts(alerts.map(a => ({ ...a, read: true })));
  }

  async function loadData() {
    setLoading(true);
    const tt = await dbGetAll("test:");
    setTests(tt.filter((t: any) => t.createdBy === user.id));
    const users = await dbGetAll("user:");
    const students = users.filter((u: any) => u.role === "student");
    setAllStudents(students);
    
    const myTestIds = tt.filter((t: any) => t.createdBy === user.id).map((t: any) => t.id);
    const subPromises = students.map((s: any) => dbGetAll(`sub:${s.id}:`));
    const allSubsArr = (await Promise.all(subPromises)).flat();
    setAllSubs(allSubsArr.filter((s: any) => myTestIds.includes(s.testId)));
    
    const notifs = await dbGetAll(`notif:${user.id}:`);
    setAllNotifs(notifs);
    
    const scheds = await dbGetAll("schedule:");
    setSchedules(scheds.filter((s: any) => s.createdBy === user.id));

    const myAlerts = await dbGetAll(`alert:${user.id}:`);
    setAlerts(myAlerts.sort((a,b) => b.date.localeCompare(a.date)));

    setLoading(false);
  }

  const myStudents = allStudents.filter((s: any) => s.subjects?.includes(profile.subject));
  const studentPerf = myStudents.map((s: any) => {
    const ss = allSubs.filter((x: any) => x.studentId === s.id);
    const drift = calcDrift(ss);
    const { label, color } = driftInfo(drift);
    return { ...s, subs: ss, drift, driftLabel: label, driftColor: color };
  });
  const alertStudents = studentPerf.filter((s: any) => s.drift >= 55);
  const unreadAlerts = alerts.filter(a => !a.read).length;

  async function generateAIQuestions() {
    if (!aiTopic.trim()) return;
    setAiGenLoading(true);
    const reply = await callAI([{ role: "user", content: `Generate ${aiCount} multiple-choice questions about "${aiTopic}" for the subject "${profile.subject}". Return ONLY valid JSON array: [{"q":"question","opts":["A","B","C","D"],"ans":0,"explanation":"why correct"}]` }],
      "You are a quiz generator. Return only valid JSON arrays.");
    try {
      const clean = reply.replace(/```json|```/g, "").trim();
      const questions = JSON.parse(clean);
      setNewTest((t: any) => ({ ...t, topic: aiTopic, questions }));
    } catch (e) {
      alert("AI generation failed. Try again.");
    }
    setAiGenLoading(false);
  }

  async function publishTest() {
    if (!newTest.title || !newTest.questions.length) return alert("Title and questions required.");
    const test = { ...newTest, id: genId(), subject: profile.subject, createdBy: user.id, createdAt: today(), active: true };
    await dbSet(`test:${test.id}`, test);
    setTests(t => [...t, test]);
    const targets = test.targetStudents.length > 0 ? test.targetStudents : myStudents.map((s: any) => s.id);
    for (const sid of targets) {
      const nid = genId();
      await dbSet(`notif:${sid}:${nid}`, { id: nid, to: sid, from: user.id, fromName: profile.name, type: "test", msg: `New test: "${test.title}" in ${profile.subject}`, date: today() });
    }
    setNewTest({ title: "", topic: "", questions: [], targetStudents: [] });
    setTab("tests");
  }

  async function publishSchedule() {
    if (!newSched.title || !newSched.datetime) return alert("Title and datetime required.");
    const sched = { ...newSched, id: genId(), createdBy: user.id, createdAt: today() };
    await dbSet(`schedule:${sched.id}`, sched);
    setSchedules(s => [...s, sched]);
    const targets = sched.targetStudents.length > 0 ? sched.targetStudents : myStudents.map((s: any) => s.id);
    for (const sid of targets) {
      const nid = genId();
      await dbSet(`notif:${sid}:${nid}`, { 
        id: nid, 
        to: sid, 
        from: user.id, 
        fromName: profile.name, 
        type: "schedule", 
        msg: `Scheduled: "${sched.title}" on ${sched.datetime}. ${sched.meetingLink ? "Join link provided." : ""}`, 
        date: today() 
      });
    }
    setNewSched({ title: "", subject: profile.subject, datetime: "", type: "remedial", description: "", meetingLink: "", targetStudents: [] });
    alert("Schedule published and notifications sent!");
    setTab("dashboard");
  }

  async function sendNotification() {
    if (!newNotif.title || !newNotif.msg) return alert("Title and message required.");
    const targets = myStudents.map((s: any) => s.id);
    for (const sid of targets) {
      const nid = genId();
      await dbSet(`notif:${sid}:${nid}`, { 
        id: nid, 
        to: sid, 
        from: user.id, 
        fromName: profile.name, 
        type: "announcement", 
        title: newNotif.title, 
        msg: newNotif.msg, 
        date: today() 
      });
    }
    setNewNotif({ title: "", msg: "" });
    alert("Announcement broadcasted to all students!");
  }

  async function sendMessage() {
    if (!msgContent.trim()) return alert("Message is empty.");
    const targets = msgTo ? [msgTo] : myStudents.map((s: any) => s.id);
    for (const sid of targets) {
      const mid = genId();
      await dbSet(`msg:${sid}:${mid}`, { id: mid, to: sid, from: user.id, fromName: profile.name, type: "message", text: msgContent, date: today(), read: false });
    }
    setMsgContent(""); setMsgTo("");
    alert("Message sent!");
  }

  async function markAlertRead(aid: string) {
    const a = alerts.find(x => x.id === aid);
    if (!a) return;
    const updated = { ...a, read: true };
    await dbSet(`alert:${user.id}:${aid}`, updated);
    setAlerts(prev => prev.map(x => x.id === aid ? updated : x));
  }

  const TTab = ({ t, icon: Icon, label, badge }: any) => (
    <button 
      onClick={() => setTab(t)} 
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all mb-1 ${
        tab === t 
          ? "bg-[#007AFF] text-white shadow-lg shadow-[#007AFF]20" 
          : "text-[#8E8E93] hover:bg-[#1C1C1E] hover:text-white"
      }`}
    >
      <Icon size={18} />
      <span className="flex-1 text-left">{label}</span>
      {badge > 0 && <span className="bg-[#FF3B30] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{badge}</span>}
    </button>
  );

  if (loading) return <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center"><Spinner size={40} /></div>;

  return (
    <div className={`min-h-screen transition-colors duration-500 ${theme === 'light' ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#0A0A0B] text-white'} font-sans`}>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <div className={`w-72 border-r flex flex-col p-4 ${theme === 'light' ? 'bg-white border-[#E5E5E7]' : 'bg-[#141417] border-[#232328]'}`}>
          <div className="px-4 py-6 mb-4">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-[#AF52DE] rounded-lg flex items-center justify-center">
                <Sparkles size={20} className="text-white" />
              </div>
              <div>
                <div className="font-black text-xl tracking-tighter uppercase leading-none">DriftWatch</div>
                <div className="text-[8px] font-bold text-[#8E8E93] tracking-[0.2em] uppercase">Instructor Portal</div>
              </div>
            </div>
          </div>
          
          <div className={`flex items-center gap-3 px-4 py-4 rounded-2xl mb-6 border ${theme === 'light' ? 'bg-[#F5F5F7] border-[#E5E5E7]' : 'bg-[#1C1C1E] border-[#2C2C2E]'}`}>
            <div className="w-12 h-12 bg-gradient-to-br from-[#AF52DE] to-[#5856D6] rounded-xl flex items-center justify-center text-2xl shadow-inner">
              {profile.avatar}
            </div>
            <div className="overflow-hidden">
              <div className="font-bold text-sm truncate">{profile.name}</div>
              <div className="text-[10px] font-medium text-[#007AFF] uppercase tracking-wider">{profile.subject}</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
            <TTab t="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <TTab t="alerts" icon={Bell} label="Student Alerts" badge={unreadAlerts} />
            <TTab t="create" icon={Plus} label="Create Test" />
            <TTab t="tests" icon={FileText} label="My Tests" />
            <TTab t="students" icon={Users} label="Students" badge={alertStudents.length} />
            <TTab t="notifications" icon={Send} label="Announcements" />
            <TTab t="schedule" icon={Calendar} label="Schedule" />
            <TTab t="messages" icon={MessageSquare} label="Messages" />
          </div>
          
          <div className="pt-4 border-t border-[#232328]">
            <button 
              onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-2 ${theme === 'light' ? 'hover:bg-[#F5F5F7] text-[#8E8E93] hover:text-[#1D1D1F]' : 'hover:bg-white/5 text-[#8E8E93] hover:text-white'}`}
            >
              {theme === 'dark' ? <Sparkles size={18} /> : <Zap size={18} />}
              <span className="text-sm font-bold">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
            <button 
              onClick={onLogout} 
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[#FF3B30] hover:bg-[#FF3B30]10 transition-all"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className={`flex-1 overflow-y-auto p-8 custom-scrollbar ${theme === 'light' ? 'bg-[#F5F5F7]' : 'bg-[#0A0A0B]'}`}>
          {tab === "dashboard" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 flex items-end justify-between">
                <div>
                  <h1 className="text-3xl font-black tracking-tight mb-2">
                    Instructor <span className="text-[#AF52DE]">Dashboard</span>
                  </h1>
                  <p className="text-[#8E8E93] text-sm font-medium">
                    Welcome back, <span className="text-white">{profile.name}</span>. Monitoring <span className="text-[#007AFF]">{profile.subject}</span> performance.
                  </p>
                </div>
                <div className="bg-[#1C1C1E] px-4 py-2 rounded-xl border border-[#2C2C2E] text-xs font-bold text-[#8E8E93]">
                  {fmtDate(today())}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-6 mb-8">
                <Card className="relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Users size={64} />
                  </div>
                  <div className="text-3xl font-black text-[#007AFF] mb-1">{myStudents.length}</div>
                  <div className="text-xs font-bold text-[#8E8E93] uppercase tracking-wider">Enrolled Students</div>
                </Card>
                <Card className="relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <FileText size={64} />
                  </div>
                  <div className="text-3xl font-black text-[#AF52DE] mb-1">{tests.length}</div>
                  <div className="text-xs font-bold text-[#8E8E93] uppercase tracking-wider">Active Tests</div>
                </Card>
                <Card className="relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <CheckCircle2 size={64} />
                  </div>
                  <div className="text-3xl font-black text-[#34C759] mb-1">{allSubs.length}</div>
                  <div className="text-xs font-bold text-[#8E8E93] uppercase tracking-wider">Total Submissions</div>
                </Card>
                <Card className="relative overflow-hidden group border-[#FF3B30]20 bg-[#FF3B30]05">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <AlertTriangle size={64} className="text-[#FF3B30]" />
                  </div>
                  <div className="text-3xl font-black text-[#FF3B30] mb-1">{alertStudents.length}</div>
                  <div className="text-xs font-bold text-[#8E8E93] uppercase tracking-wider">Concept Drift Alerts</div>
                </Card>
              </div>

              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 space-y-6">
                  <Card noPadding>
                    <div className="px-6 py-4 border-b border-[#232328] flex items-center justify-between">
                      <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93]">Student Performance Matrix</h3>
                      <Btn variant="ghost" onClick={() => setTab("students")}>View All</Btn>
                    </div>
                    <div className="divide-y divide-[#232328]">
                      {studentPerf.slice(0, 5).map((s: any) => (
                        <div key={s.id} className="px-6 py-4 flex items-center gap-4 hover:bg-[#1C1C1E] transition-colors">
                          <div className="w-10 h-10 bg-[#2C2C2E] rounded-xl flex items-center justify-center text-xl shadow-sm">
                            {s.avatar}
                          </div>
                          <div className="flex-1">
                            <div className="font-bold text-sm">{s.name}</div>
                            <div className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-tighter">
                              {s.subs.length} Submissions · Avg: {s.subs.length > 0 ? Math.round(s.subs.reduce((a:any,b:any)=>a+b.pct,0)/s.subs.length) : 0}%
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-[10px] font-bold text-[#8E8E93] uppercase mb-1">Drift Score</div>
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 bg-[#232328] rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${s.drift * 100}%`, backgroundColor: s.driftColor }} />
                                </div>
                                <span className="text-xs font-black" style={{ color: s.driftColor }}>{s.drift}</span>
                              </div>
                            </div>
                            <Badge2 color={s.driftColor}>{s.driftLabel}</Badge2>
                          </div>
                        </div>
                      ))}
                      {studentPerf.length === 0 && (
                        <div className="p-12 text-center text-[#8E8E93] text-sm">No student data available.</div>
                      )}
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="border-[#FF3B30]20">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-sm uppercase tracking-widest text-[#FF3B30]">Critical Alerts</h3>
                      {unreadAlerts > 0 && <span className="bg-[#FF3B30] text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">{unreadAlerts} New</span>}
                    </div>
                    <div className="space-y-3">
                      {alerts.filter(a => !a.read).slice(0, 3).map((a: any) => (
                        <div key={a.id} className="p-3 bg-[#FF3B30]05 border border-[#FF3B30]10 rounded-xl cursor-pointer hover:bg-[#FF3B30]10 transition-all" onClick={() => setTab("alerts")}>
                          <div className="flex items-center gap-2 mb-1">
                            <AlertTriangle size={12} className="text-[#FF3B30]" />
                            <div className="text-xs font-bold">{a.studentName}</div>
                          </div>
                          <div className="text-[10px] text-[#8E8E93] line-clamp-1">Drift detected in {a.testTitle}</div>
                        </div>
                      ))}
                      {unreadAlerts === 0 && (
                        <div className="p-4 bg-[#34C759]05 border border-[#34C759]10 rounded-xl text-center">
                          <CheckCircle2 size={20} className="text-[#34C759] mx-auto mb-2" />
                          <div className="text-[10px] font-bold text-[#34C759] uppercase tracking-widest">System Secure</div>
                        </div>
                      )}
                      <Btn variant="ghost" className="w-full text-[10px] py-2" onClick={() => setTab("alerts")}>View All Alerts</Btn>
                    </div>
                  </Card>

                  <Card>
                    <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93] mb-4">Urgent Actions</h3>
                    <div className="space-y-3">
                      {alertStudents.slice(0, 3).map((s: any) => (
                        <div key={s.id} className="p-3 bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl">
                          <div className="text-sm font-bold mb-1">{s.name}</div>
                          <div className="text-[10px] text-[#8E8E93] mb-3">Performance dropped by {s.drift}% recently.</div>
                          <div className="flex gap-2">
                            <Btn variant="danger" className="flex-1 py-1.5 text-[10px]" onClick={() => { setMsgTo(s.id); setTab("messages"); }}>Message</Btn>
                            <Btn variant="outline" className="flex-1 py-1.5 text-[10px]" onClick={() => { setNewSched({ ...newSched, title: `Remedial: ${s.name}`, targetStudents: [s.id] }); setTab("schedule"); }}>Schedule</Btn>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {tab === "alerts" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">🚨 Student <span className="text-[#FF3B30]">Alerts</span></h2>
                <p className="text-[#8E8E93] text-sm">Real-time notifications for students experiencing significant concept drift.</p>
              </div>

              <div className="space-y-4">
                {alerts.map(a => (
                  <Card key={a.id} className={`transition-all ${!a.read ? "border-l-4 border-l-[#FF3B30] bg-[#FF3B30]05" : "opacity-80"}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-[#FF3B30]10 text-[#FF3B30] rounded-2xl flex items-center justify-center">
                          <AlertTriangle size={24} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-bold text-base">{a.studentName}</h4>
                            <Badge2 color={C.red}>Drift Alert</Badge2>
                          </div>
                          <p className="text-sm text-[#8E8E93]">
                            Scored <span className="text-white font-bold">{a.score}%</span> in <span className="text-white">"{a.testTitle}"</span>. 
                            Significant performance drop detected.
                          </p>
                          <div className="text-[10px] font-bold text-[#48484A] uppercase tracking-widest mt-2">{fmtDate(a.date)}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {!a.read && <Btn variant="ghost" size="sm" onClick={() => markAlertRead(a.id)}>Mark Read</Btn>}
                        <Btn variant="danger" size="sm" onClick={() => { setMsgTo(a.studentId); setTab("messages"); }}>Intervene</Btn>
                      </div>
                    </div>
                  </Card>
                ))}
                {alerts.length === 0 && (
                  <div className="text-center py-20 bg-[#141417] rounded-3xl border border-dashed border-[#232328]">
                    <div className="text-4xl mb-4">🛡️</div>
                    <h3 className="font-bold text-lg mb-2">No alerts detected</h3>
                    <p className="text-[#8E8E93] text-sm">All students are currently performing within normal parameters.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "create" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">✏️ Create <span className="text-[#007AFF]">New Assessment</span></h2>
                <p className="text-[#8E8E93] text-sm">Design a comprehensive test using AI generation or manual input.</p>
              </div>

              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-2 space-y-6">
                  <Card>
                    <div className="space-y-4">
                      <Input 
                        label="Assessment Title" 
                        value={newTest.title} 
                        onChange={(e: any) => setNewTest((t: any) => ({ ...t, title: e.target.value }))} 
                        placeholder="e.g. Advanced Calculus Quiz" 
                      />
                      <Select2 
                        label="Topic" 
                        value={newTest.topic} 
                        onChange={(e: any) => setNewTest((t: any) => ({ ...t, topic: e.target.value }))}
                        options={["Select Topic", ...(TOPICS_MAP[profile.subject] || [])]}
                      />
                    </div>
                  </Card>

                  <Card noPadding>
                    <div className="px-6 py-4 border-b border-[#232328] flex items-center justify-between bg-[#1C1C1E]/50">
                      <h3 className="font-black text-xs uppercase tracking-widest text-[#007AFF]">Questions ({newTest.questions.length})</h3>
                      <Btn variant="ghost" size="sm" onClick={() => setManualQ({ q: "", opts: ["", "", "", ""], ans: 0 })}>+ Add Manual</Btn>
                    </div>
                    <div className="p-6 space-y-4">
                      {newTest.questions.map((q: any, qi: number) => (
                        <div key={qi} className="p-4 bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl relative group">
                          <button 
                            onClick={() => setNewTest((t: any) => ({ ...t, questions: t.questions.filter((_:any,i:any)=>i!==qi) }))}
                            className="absolute top-4 right-4 text-[#8E8E93] hover:text-[#FF3B30] opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={16} />
                          </button>
                          <div className="font-bold text-sm mb-3 pr-8">{qi + 1}. {q.q}</div>
                          <div className="grid grid-cols-2 gap-2">
                            {q.opts.map((o: string, oi: number) => (
                              <div key={oi} className={`text-xs p-2 rounded-lg border ${q.ans === oi ? "bg-[#34C759]10 border-[#34C759]30 text-[#34C759]" : "bg-[#0A0A0B] border-[#232328] text-[#8E8E93]"}`}>
                                {String.fromCharCode(65 + oi)}. {o}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                      
                      <div className="p-6 bg-[#1C1C1E] border border-dashed border-[#2C2C2E] rounded-2xl">
                        <div className="text-xs font-bold text-[#8E8E93] uppercase mb-4 tracking-widest">Add Manual Question</div>
                        <textarea 
                          className="w-full bg-[#0A0A0B] border border-[#232328] rounded-xl p-3 text-sm mb-4 focus:outline-none focus:border-[#007AFF]"
                          placeholder="Enter question text..."
                          value={manualQ.q}
                          onChange={e => setManualQ({...manualQ, q: e.target.value})}
                        />
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          {manualQ.opts.map((o, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <input 
                                type="radio" 
                                name="ans" 
                                checked={manualQ.ans === i} 
                                onChange={() => setManualQ({...manualQ, ans: i})}
                                className="accent-[#007AFF]"
                              />
                              <input 
                                className="flex-1 bg-[#0A0A0B] border border-[#232328] rounded-lg p-2 text-xs focus:outline-none focus:border-[#007AFF]"
                                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                                value={o}
                                onChange={e => {
                                  const newOpts = [...manualQ.opts];
                                  newOpts[i] = e.target.value;
                                  setManualQ({...manualQ, opts: newOpts});
                                }}
                              />
                            </div>
                          ))}
                        </div>
                        <Btn 
                          variant="secondary" 
                          className="w-full" 
                          onClick={() => {
                            if (!manualQ.q || manualQ.opts.some(o => !o)) return alert("Fill all fields");
                            setNewTest((t: any) => ({ ...t, questions: [...t.questions, manualQ] }));
                            setManualQ({ q: "", opts: ["", "", "", ""], ans: 0 });
                          }}
                        >
                          Add to Assessment
                        </Btn>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="bg-gradient-to-br from-[#AF52DE] to-[#5856D6] border-none text-white">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles size={20} />
                      <h3 className="font-black text-sm uppercase tracking-widest">AI Generator</h3>
                    </div>
                    <p className="text-xs text-white/80 mb-6 leading-relaxed">
                      Generate high-quality multiple choice questions instantly using Gemini AI.
                    </p>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-white uppercase tracking-widest ml-1">Target Topic</label>
                        <Input 
                          placeholder="e.g. Quantum Mechanics" 
                          value={aiTopic} 
                          onChange={(e: any) => setAiTopic(e.target.value)}
                          className="bg-white/20 border-white/30 text-white placeholder:text-white/50 focus:ring-white"
                        />
                      </div>
                      <div className="flex gap-2 items-end">
                        <div className="flex-1 space-y-1">
                          <label className="text-[10px] font-black text-white uppercase tracking-widest ml-1">Count</label>
                          <Select2 
                            value={aiCount} 
                            onChange={(e: any) => setAiCount(e.target.value)}
                            options={["3", "5", "10", "15"]}
                            className="bg-white/20 border-white/30 text-white [&>option]:bg-[#AF52DE] [&>option]:text-white focus:ring-white"
                          />
                        </div>
                        <Btn 
                          onClick={generateAIQuestions} 
                          loading={aiGenLoading}
                          icon={Sparkles}
                          className="flex-1 bg-white text-[#AF52DE] hover:bg-white/90 h-[46px] shadow-xl shadow-white/10 border-2 border-white"
                        >
                          Generate Now
                        </Btn>
                      </div>
                    </div>
                  </Card>

                  <Btn 
                    onClick={publishTest} 
                    size="lg" 
                    className="w-full h-16 text-lg font-black tracking-tight shadow-xl shadow-[#007AFF]20"
                  >
                    Publish Assessment
                  </Btn>
                </div>
              </div>
            </div>
          )}

          {tab === "tests" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-black tracking-tight mb-2">📝 My <span className="text-[#AF52DE]">Assessments</span></h2>
                  <p className="text-[#8E8E93] text-sm">Manage and monitor the tests you've created for your students.</p>
                </div>
                <Btn onClick={() => setTab("create")} icon={Plus}>New Test</Btn>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {tests.map((t: any) => {
                  const testSubs = allSubs.filter(s => s.testId === t.id);
                  const avgScore = testSubs.length > 0 ? Math.round(testSubs.reduce((a, b) => a + b.pct, 0) / testSubs.length) : 0;
                  return (
                    <Card key={t.id} className="hover:border-[#AF52DE]40 transition-all group">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="text-[10px] font-bold text-[#AF52DE] uppercase tracking-widest mb-1">{t.topic}</div>
                          <h3 className="text-xl font-black">{t.title}</h3>
                        </div>
                        <Badge2 color={t.active ? C.green : C.red}>{t.active ? "Active" : "Draft"}</Badge2>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="p-3 bg-[#1C1C1E] rounded-xl border border-[#2C2C2E]">
                          <div className="text-[10px] font-bold text-[#8E8E93] uppercase mb-1">Questions</div>
                          <div className="text-lg font-black">{t.questions.length}</div>
                        </div>
                        <div className="p-3 bg-[#1C1C1E] rounded-xl border border-[#2C2C2E]">
                          <div className="text-[10px] font-bold text-[#8E8E93] uppercase mb-1">Submissions</div>
                          <div className="text-lg font-black">{testSubs.length}</div>
                        </div>
                        <div className="p-3 bg-[#1C1C1E] rounded-xl border border-[#2C2C2E]">
                          <div className="text-[10px] font-bold text-[#8E8E93] uppercase mb-1">Avg Score</div>
                          <div className="text-lg font-black text-[#34C759]">{avgScore}%</div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Btn variant="outline" className="flex-1 text-xs py-2">View Results</Btn>
                        <Btn variant="ghost" className="text-[#FF3B30] hover:bg-[#FF3B30]10" onClick={async () => {
                          if (confirm("Delete this test?")) {
                            await dbSet(`test:${t.id}`, { ...t, deleted: true });
                            setTests(prev => prev.filter(x => x.id !== t.id));
                          }
                        }}>
                          <Trash2 size={16} />
                        </Btn>
                      </div>
                    </Card>
                  );
                })}
                {tests.length === 0 && (
                  <div className="col-span-2 py-20 text-center bg-[#141417] rounded-3xl border border-dashed border-[#232328]">
                    <FileText size={48} className="mx-auto text-[#2C2C2E] mb-4" />
                    <p className="text-[#8E8E93]">No tests created yet.</p>
                    <Btn variant="ghost" className="mt-4" onClick={() => setTab("create")}>Create Your First Test</Btn>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "students" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">👥 Student <span className="text-[#007AFF]">Management</span></h2>
                <p className="text-[#8E8E93] text-sm">Monitor individual progress and intervene when concept drift occurs.</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {studentPerf.map((s: any) => (
                  <Card key={s.id} className="hover:border-[#007AFF]40 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-[#1C1C1E] rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-[#2C2C2E]">
                          {s.avatar}
                        </div>
                        <div>
                          <h3 className="text-xl font-black mb-1">{s.name}</h3>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-[#007AFF]" />
                              <span className="text-xs font-bold text-[#8E8E93] uppercase tracking-widest">{s.subs.length} Tests</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.driftColor }} />
                              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: s.driftColor }}>
                                Drift: {s.drift} ({s.driftLabel})
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Btn variant="secondary" icon={MessageSquare} onClick={() => { setMsgTo(s.id); setTab("messages"); }}>Message</Btn>
                        <Btn variant="outline" icon={Calendar} onClick={() => { setNewSched({ ...newSched, title: `Remedial: ${s.name}`, targetStudents: [s.id] }); setTab("schedule"); }}>Schedule Remedial</Btn>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">🔔 Send <span className="text-[#AF52DE]">Announcement</span></h2>
                <p className="text-[#8E8E93] text-sm">Broadcast important updates to all students enrolled in {profile.subject}.</p>
              </div>
              <Card className="p-8">
                <div className="space-y-6">
                  <Input 
                    label="Announcement Title" 
                    value={newNotif.title} 
                    onChange={(e: any) => setNewNotif({ ...newNotif, title: e.target.value })} 
                    placeholder="e.g. Upcoming Revision Session"
                  />
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#8E8E93] ml-1">Message Content</label>
                    <textarea 
                      value={newNotif.msg} 
                      onChange={e => setNewNotif({ ...newNotif, msg: e.target.value })} 
                      placeholder="Type your announcement here..." 
                      className="w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl p-4 text-sm text-white min-h-[200px] focus:outline-none focus:border-[#AF52DE] transition-colors"
                    />
                  </div>
                  <Btn onClick={sendNotification} icon={Send} className="w-full h-14 bg-[#AF52DE] hover:bg-[#AF52DE]90">
                    Broadcast Announcement
                  </Btn>
                </div>
              </Card>
            </div>
          )}

          {tab === "schedule" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">📅 Schedule <span className="text-[#34C759]">Session</span></h2>
                <p className="text-[#8E8E93] text-sm">Plan remedial classes or extra sessions for students.</p>
              </div>
              <Card className="p-8">
                <div className="space-y-6">
                  <Input 
                    label="Session Title" 
                    value={newSched.title} 
                    onChange={(e: any) => setNewSched({ ...newSched, title: e.target.value })} 
                    placeholder="e.g. Remedial Class: Algebra Basics"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Date & Time" 
                      type="datetime-local"
                      value={newSched.datetime} 
                      onChange={(e: any) => setNewSched({ ...newSched, datetime: e.target.value })} 
                    />
                    <Select2 
                      label="Session Type"
                      value={newSched.type}
                      onChange={(e: any) => setNewSched({ ...newSched, type: e.target.value })}
                      options={["remedial", "quiz", "lecture", "revision"]}
                    />
                  </div>
                  <Input 
                    label="Meeting Link (Optional)" 
                    value={newSched.meetingLink} 
                    onChange={(e: any) => setNewSched({ ...newSched, meetingLink: e.target.value })} 
                    placeholder="e.g. https://meet.google.com/abc-defg-hij"
                  />
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#8E8E93] ml-1">Description (Optional)</label>
                    <textarea 
                      value={newSched.description} 
                      onChange={e => setNewSched({ ...newSched, description: e.target.value })} 
                      placeholder="What will be covered?" 
                      className="w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl p-4 text-sm text-white min-h-[120px] focus:outline-none focus:border-[#34C759] transition-colors"
                    />
                  </div>
                  <Btn onClick={publishSchedule} icon={Calendar} className="w-full h-14 bg-[#34C759] hover:bg-[#34C759]90">
                    Publish to Schedule
                  </Btn>
                </div>
              </Card>
            </div>
          )}

          {tab === "messages" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">💬 Direct <span className="text-[#007AFF]">Messaging</span></h2>
                <p className="text-[#8E8E93] text-sm">Send personalized feedback or instructions to students.</p>
              </div>
              <Card className="p-8">
                <div className="space-y-6">
                  <div className="bg-[#1C1C1E] p-4 rounded-xl border border-[#2C2C2E] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#2C2C2E] rounded-lg flex items-center justify-center text-xl">
                        {msgTo ? allStudents.find(s => s.id === msgTo)?.avatar : "👥"}
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Recipient</div>
                        <div className="text-sm font-bold">{msgTo ? allStudents.find(s => s.id === msgTo)?.name : "All Students"}</div>
                      </div>
                    </div>
                    {msgTo && <Btn variant="ghost" onClick={() => setMsgTo("")}>Clear</Btn>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#8E8E93] ml-1">Message</label>
                    <textarea 
                      value={msgContent} 
                      onChange={e => setMsgContent(e.target.value)} 
                      placeholder="Type your message here..." 
                      className="w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl p-4 text-sm text-white min-h-[200px] focus:outline-none focus:border-[#007AFF] transition-colors"
                    />
                  </div>
                  <Btn onClick={sendMessage} icon={Send} className="w-full h-14">
                    Send Message
                  </Btn>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
