import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  BookOpen, 
  FileText, 
  BarChart3, 
  Youtube, 
  Bell, 
  Calendar, 
  MessageSquare, 
  LogOut, 
  Award,
  PlayCircle,
  Zap,
  Wind,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trophy,
  Clock,
  Check,
  X,
  AlertTriangle
} from "lucide-react";
import confetti from 'canvas-confetti';
import { C, SUBJECTS_LIST, YOUTUBE_LINKS, BADGES_DEF } from "./constants";
import { dbGetAll, dbSet, dbGet } from "./db";
import { genId, today, yesterday, fmtDate, calcDrift, driftInfo } from "./utils";
import { Spinner, Badge2, Card, Btn, Modal } from "./components/UI";
import { ScoreTrend, WeeklyAnalysis, NormalVsDrifting } from "./components/Charts";
import { DriftRing, StreakBadge } from "./components/Stats";
import { AIChatbot } from "./components/AIChatbot";

export function StudentApp({ user, onLogout }: any) {
  const [tab, setTab] = useState("dashboard");
  const [theme, setTheme] = useState("dark");
  const [profile, setProfile] = useState<any>(user);
  const [tests, setTests] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showChat, setShowChat] = useState(false);
  const [driftAlarm, setDriftAlarm] = useState<any>(null);
  const [prevDrift, setPrevDrift] = useState<number | null>(null);

  const [activeTest, setActiveTest] = useState<any>(null);
  const [quizState, setQuizState] = useState<any>(null);
  const [activeVideo, setActiveVideo] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [user.id]);

  async function loadData() {
    setLoading(true);
    const p = await dbGet(`user:${user.id}`) || user;
    setProfile(p);
    
    const allTests = await dbGetAll("test:");
    const mySubs = await dbGetAll(`sub:${user.id}:`);
    const myNotifs = await dbGetAll(`notif:${user.id}:`);
    const myMsgs = await dbGetAll(`msg:${user.id}:`);
    const allScheds = await dbGetAll("schedule:");

    setTests(allTests);
    setSubs(mySubs);
    setNotifs(myNotifs.sort((a,b) => b.date.localeCompare(a.date)));
    setMessages(myMsgs.sort((a,b) => b.date.localeCompare(a.date)));
    setSchedules(allScheds.filter(s => p.subjects?.includes(s.subject)));

    // Check for drift change
    const currentDrift = calcDrift(mySubs, p.driftPenalty || 0);
    if (prevDrift !== null && currentDrift > prevDrift) {
      setDriftAlarm({ old: prevDrift, new: currentDrift });
    }
    setPrevDrift(currentDrift);

    setLoading(false);
  }

  async function enrollSubject(subj: string) {
    const currentSubjects = profile.subjects || [];
    if (currentSubjects.includes(subj)) return;
    const updated = [...currentSubjects, subj];
    const up = { ...profile, subjects: updated };
    setProfile(up);
    await dbSet(`user:${user.id}`, up);
    // Refresh schedules
    const allScheds = await dbGetAll("schedule:");
    setSchedules(allScheds.filter(s => updated.includes(s.subject)));
  }

  async function unenrollSubject(subj: string) {
    const currentSubjects = profile.subjects || [];
    const updated = currentSubjects.filter((s: string) => s !== subj);
    const up = { ...profile, subjects: updated };
    setProfile(up);
    await dbSet(`user:${user.id}`, up);
    // Refresh schedules
    const allScheds = await dbGetAll("schedule:");
    setSchedules(allScheds.filter(s => updated.includes(s.subject)));
  }

  function startQuiz(test: any) {
    setActiveTest(test);
    setQuizState({ qIdx: 0, answers: [], startTime: Date.now(), done: false, result: null });
  }

  async function submitAnswer(sel: number) {
    if (!quizState || quizState.done) return;
    const q = activeTest.questions[quizState.qIdx];
    const correct = sel === q.ans;
    
    if (correct) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#007AFF', '#5856D6', '#34C759']
      });
    }

    const newAnswers = [...quizState.answers, { sel, correct }];

    if (quizState.qIdx + 1 < activeTest.questions.length) {
      setQuizState((s: any) => ({ ...s, qIdx: s.qIdx + 1, answers: newAnswers }));
    } else {
      const endTime = Date.now();
      const timeTaken = Math.round((endTime - quizState.startTime) / 1000); // in seconds
      const correctCount = newAnswers.filter(a => a.correct).length;
      const pct = Math.round((correctCount / activeTest.questions.length) * 100);
      
      // Guessing Analysis: If avg time per question < 4 seconds
      const avgTimePerQ = timeTaken / activeTest.questions.length;
      const isGuessing = avgTimePerQ < 4;

      const sub = { 
        id: genId(), 
        studentId: user.id, 
        studentName: profile.name, 
        testId: activeTest.id, 
        testTitle: activeTest.title,
        subject: activeTest.subject, 
        topic: activeTest.topic, 
        score: correctCount, 
        total: activeTest.questions.length,
        pct, 
        date: today(), 
        answers: newAnswers, 
        passed: pct >= 70,
        timeTaken,
        isGuessing
      };
      await dbSet(`sub:${user.id}:${sub.id}`, sub);
      setSubs(s => [...s, sub]);

      // If guessing is found, drift score increases (worsens) and a badge is lost
      let newBadges = [...(profile.badges || [])];
      let driftPenalty = 0;
      if (isGuessing) {
        driftPenalty = 0.2; // Increase drift score (worsen)
        if (newBadges.length > 0) {
          newBadges.pop(); // Lose 1 badge
        }
      }

      // If drift is high, notify teacher
      if (pct < 50 || isGuessing) {
        const teachers = await dbGetAll("user:");
        const myTeacher = teachers.find((u: any) => u.role === "teacher" && u.subject === activeTest.subject);
        if (myTeacher) {
          const aid = genId();
          await dbSet(`alert:${myTeacher.id}:${aid}`, {
            id: aid,
            studentId: user.id,
            studentName: profile.name,
            testTitle: activeTest.title,
            score: pct,
            date: today(),
            type: 'drift_alert',
            read: false
          });
        }
      }

      // Update streak and badges
      let newStreak = profile.streak || 0;
      if (profile.lastQuizDate === yesterday()) newStreak++;
      else if (profile.lastQuizDate !== today()) newStreak = 1;

      if (pct === 100 && !newBadges.includes("perfect")) newBadges.push("perfect");
      if (newStreak >= 3 && !newBadges.includes("streak3")) newBadges.push("streak3");

      const up = { 
        ...profile, 
        lastQuizDate: today(), 
        streak: newStreak, 
        badges: newBadges,
        driftPenalty: (profile.driftPenalty || 0) + driftPenalty
      };
      setProfile(up);
      await dbSet(`user:${user.id}`, up);
      setQuizState((s: any) => ({ ...s, done: true, result: sub }));
    }
  }

  const STab = ({ t, icon: Icon, label, badge }: any) => (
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

  async function markAllRead(type: 'msg' | 'notif') {
    if (type === 'msg') {
      const unread = messages.filter(m => !m.read);
      for (const m of unread) {
        await dbSet(`msg:${user.id}:${m.id}`, { ...m, read: true });
      }
      setMessages(messages.map(m => ({ ...m, read: true })));
    } else {
      const unread = notifs.filter(n => !n.read);
      for (const n of unread) {
        await dbSet(`notif:${user.id}:${n.id}`, { ...n, read: true });
      }
      setNotifs(notifs.map(n => ({ ...n, read: true })));
    }
  }

  const drift = calcDrift(subs, profile.driftPenalty || 0);
  const isGoodProgress = drift < 0.3;
  const avgDrift = subs.length > 0 ? parseFloat((subs.reduce((a, b) => a + calcDrift([b], profile.driftPenalty || 0), 0) / subs.length).toFixed(2)) : 0.1;
  const { label: dLabel, color: dColor } = driftInfo(drift);
  const unreadNotifs = notifs.filter(n => !n.read).length;
  const mySubjects = profile.subjects || [];
  const myTests = tests.filter(t => mySubjects.includes(t.subject));
  const pendingTests = myTests.filter(t => !subs.find(s => s.testId === t.id && s.passed));

  return (
    <div className={`min-h-screen transition-colors duration-500 ${theme === 'light' ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#0A0A0B] text-white'} font-sans`}>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <div className={`w-72 border-r flex flex-col p-4 ${theme === 'light' ? 'bg-white border-[#E5E5E7]' : 'bg-[#141417] border-[#232328]'}`}>
          <div className="px-4 py-6 mb-4">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-[#007AFF] rounded-lg flex items-center justify-center">
                <Zap size={20} className="text-white" />
              </div>
              <span className="font-black text-xl tracking-tighter">DRIFTWATCH</span>
            </div>
            <div className="text-[10px] font-bold text-[#8E8E93] tracking-[0.2em] uppercase">Student Ecosystem</div>
          </div>
          
          <div className="flex items-center gap-3 px-4 py-4 bg-[#1C1C1E] rounded-2xl mb-6 border border-[#2C2C2E]">
            <div className="w-12 h-12 bg-gradient-to-br from-[#007AFF] to-[#5856D6] rounded-xl flex items-center justify-center text-2xl shadow-inner">
              {profile.avatar}
            </div>
            <div className="overflow-hidden">
              <div className="font-bold text-sm truncate">{profile.name}</div>
              <div className="text-[10px] font-medium text-[#8E8E93] uppercase tracking-wider">Student ID: {user.id.slice(-6)}</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
            <STab t="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <STab t="subjects" icon={BookOpen} label="My Subjects" />
            <STab t="tests" icon={FileText} label="Assessments" badge={pendingTests.length} />
            <STab t="progress" icon={BarChart3} label="Progress Analysis" />
            <STab t="videos" icon={Youtube} label="Video Library" />
            <STab t="badges" icon={Award} label="Achievements" />
            <STab t="relaxation" icon={Wind} label="Brain Break" />
            <STab t="messages" icon={MessageSquare} label="Messages" badge={messages.filter(m => !m.read).length} onClick={() => markAllRead('msg')} />
            <STab t="notifs" icon={Bell} label="Notifications" badge={unreadNotifs} onClick={() => markAllRead('notif')} />
          </div>
          
          <div className="pt-4 border-t border-[#232328]">
            <button 
              onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all text-[#8E8E93] hover:text-white mb-2"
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
                    Learning <span className="text-[#007AFF]">Dashboard</span>
                  </h1>
                  <p className="text-[#8E8E93] text-sm font-medium">
                    Welcome back, <span className="text-white">{profile.name}</span>. You have <span className="text-[#007AFF]">{pendingTests.length}</span> pending assessments.
                  </p>
                </div>
                <div className="bg-[#1C1C1E] px-4 py-2 rounded-xl border border-[#2C2C2E] text-xs font-bold text-[#8E8E93]">
                  {fmtDate(today())}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 mb-8">
                <Card className="col-span-2 flex items-center gap-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-5">
                    <BarChart3 size={120} />
                  </div>
                  <DriftRing value={drift} label={dLabel} color={dColor} />
                  <div className="flex-1">
                    <h3 className="text-xl font-black mb-2">Concept <span className="text-[#007AFF]">Drift Analysis</span></h3>
                    <p className="text-sm text-[#8E8E93] leading-relaxed mb-4">
                      Current Score: <span className="text-white font-bold">{drift}</span>. 
                      Average Score: <span className="text-[#007AFF] font-bold">{avgDrift}</span>.
                      {drift <= 0.3 ? " Your learning is stable." : " Drift detected. Review topics."}
                    </p>
                    <div className="flex gap-4">
                      <Btn variant="primary" size="sm" onClick={() => setTab("progress")}>Full Analysis</Btn>
                      <Btn variant="outline" size="sm" onClick={() => setShowChat(true)}>AI Consult</Btn>
                    </div>
                  </div>
                </Card>
                <Card className="flex flex-col justify-center items-center text-center">
                  <StreakBadge count={profile.streak || 0} />
                  <div className="mt-4">
                    <div className="text-2xl font-black">{subs.length}</div>
                    <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Total Assessments</div>
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 space-y-6">
                  <Card noPadding>
                    <div className="px-6 py-4 border-b border-[#232328] flex items-center justify-between">
                      <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93]">Recent Activity</h3>
                      <Btn variant="ghost" onClick={() => setTab("progress")}>View All</Btn>
                    </div>
                    <div className="p-6">
                      <ScoreTrend data={subs} />
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card>
                    <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93] mb-4">Upcoming Schedule</h3>
                    <div className="space-y-3">
                      {schedules.slice(0, 3).map(s => (
                        <div key={s.id} className="p-3 bg-[#1C1C1E] rounded-xl border border-[#2C2C2E]">
                          <div className="text-xs font-bold text-[#007AFF] mb-1 uppercase tracking-tighter">{s.type}</div>
                          <div className="text-sm font-bold mb-1">{s.title}</div>
                          <div className="flex items-center gap-2 text-[10px] text-[#8E8E93]">
                            <Calendar size={10} />
                            <span>{s.datetime}</span>
                          </div>
                        </div>
                      ))}
                      {schedules.length === 0 && <div className="text-center py-4 text-[#8E8E93] text-xs italic">No upcoming sessions.</div>}
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {tab === "subjects" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">📚 My <span className="text-[#007AFF]">Subjects</span></h2>
                <p className="text-[#8E8E93] text-sm">Enroll in subjects to access tests and learning materials.</p>
              </div>

              <div className="grid grid-cols-3 gap-6">
                {SUBJECTS_LIST.map(s => {
                  const enrolled = mySubjects.includes(s);
                  return (
                    <Card key={s} className={`hover:border-[#007AFF]40 transition-all ${enrolled ? "border-[#007AFF]20" : ""}`}>
                      <div className="w-12 h-12 bg-[#1C1C1E] rounded-xl flex items-center justify-center text-2xl mb-4">
                        {s === "Mathematics" ? "🔢" : s === "Physics" ? "⚛️" : s === "Chemistry" ? "🧪" : s === "Biology" ? "🧬" : "💻"}
                      </div>
                      <h3 className="font-bold text-lg mb-2">{s}</h3>
                      <p className="text-xs text-[#8E8E93] mb-6 leading-relaxed">
                        Master the core concepts of {s} through interactive assessments and AI-guided learning.
                      </p>
                      <Btn 
                        variant={enrolled ? "outline" : "primary"} 
                        className="w-full"
                        onClick={() => enrolled ? unenrollSubject(s) : enrollSubject(s)}
                      >
                        {enrolled ? "Unenroll" : "Enroll Now"}
                      </Btn>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "tests" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">📝 Available <span className="text-[#007AFF]">Assessments</span></h2>
                <p className="text-[#8E8E93] text-sm">Complete these tests to track your learning progress.</p>
              </div>

              <div className="grid grid-cols-3 gap-6">
                {myTests.map(t => {
                  const sub = subs.find(s => s.testId === t.id);
                  return (
                    <Card key={t.id} className="hover:border-[#007AFF]40 transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <Badge2 color={C.accent}>{t.subject}</Badge2>
                        {sub && <Badge2 color={sub.passed ? C.green : C.red}>{sub.pct}%</Badge2>}
                      </div>
                      <h3 className="font-bold text-lg mb-1">{t.title}</h3>
                      <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest mb-4">Topic: {t.topic}</div>
                      <div className="flex items-center gap-4 text-xs text-[#8E8E93] mb-6">
                        <div className="flex items-center gap-1"><FileText size={12} /> {t.questions.length} Qs</div>
                        <div className="flex items-center gap-1"><Calendar size={12} /> {fmtDate(t.date)}</div>
                      </div>
                      <Btn 
                        variant={sub ? "outline" : "primary"} 
                        className="w-full"
                        onClick={() => startQuiz(t)}
                      >
                        {sub ? "Retake Test" : "Start Test"}
                      </Btn>
                    </Card>
                  );
                })}
                {myTests.length === 0 && (
                  <div className="col-span-3 text-center py-20 bg-[#141417] rounded-3xl border border-dashed border-[#232328]">
                    <div className="text-4xl mb-4">📭</div>
                    <h3 className="font-bold text-lg mb-2">No tests available</h3>
                    <p className="text-[#8E8E93] text-sm mb-6">Enroll in more subjects to see assessments here.</p>
                    <Btn variant="outline" onClick={() => setTab("subjects")}>Browse Subjects</Btn>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "progress" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">📊 Progress <span className="text-[#007AFF]">Analysis</span></h2>
                <p className="text-[#8E8E93] text-sm">Deep dive into your learning patterns and performance trends.</p>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <Card>
                  <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93] mb-6">Normal vs Drifting Behavior</h3>
                  <NormalVsDrifting data={subs} />
                </Card>
                <Card>
                  <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93] mb-6">Weekly Performance Analysis</h3>
                  <WeeklyAnalysis data={subs} />
                </Card>
              </div>

              <Card noPadding>
                <div className="px-6 py-4 border-b border-[#232328]">
                  <h3 className="font-bold text-sm uppercase tracking-widest text-[#8E8E93]">Detailed Submission History</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest border-b border-[#232328]">
                        <th className="px-6 py-4">Assessment</th>
                        <th className="px-6 py-4">Subject</th>
                        <th className="px-6 py-4">Score</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#232328]">
                      {subs.map(s => (
                        <tr key={s.id} className="text-sm hover:bg-[#1C1C1E] transition-colors">
                          <td className="px-6 py-4 font-bold">{s.testTitle}</td>
                          <td className="px-6 py-4 text-[#8E8E93]">{s.subject}</td>
                          <td className="px-6 py-4 font-black text-[#007AFF]">{s.pct}%</td>
                          <td className="px-6 py-4 text-[#8E8E93]">{fmtDate(s.date)}</td>
                          <td className="px-6 py-4">
                            <Badge2 color={s.pct >= 70 ? C.green : s.pct >= 40 ? C.amber : C.red}>
                              {s.pct >= 70 ? "Excellent" : s.pct >= 40 ? "Average" : "Needs Review"}
                            </Badge2>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {tab === "videos" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">📺 Video <span className="text-[#FF3B30]">Library</span></h2>
                <p className="text-[#8E8E93] text-sm">Curated educational content for your enrolled subjects.</p>
              </div>

              <div className="grid grid-cols-3 gap-6">
                {(mySubjects.length > 0 
                  ? YOUTUBE_LINKS.filter(v => mySubjects.includes(v.subject))
                  : YOUTUBE_LINKS.slice(0, 6)
                ).map(v => (
                  <Card 
                    key={v.id} 
                    noPadding 
                    className="group cursor-pointer hover:border-[#FF3B30]40 transition-all overflow-hidden"
                    onClick={() => setActiveVideo(v)}
                  >
                    <div className="aspect-video bg-black relative overflow-hidden">
                      <img 
                        src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} 
                        alt={v.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-12 h-12 bg-[#FF3B30] rounded-full flex items-center justify-center shadow-xl shadow-[#FF3B30]40 transform scale-90 group-hover:scale-100 transition-transform">
                          <PlayCircle size={32} className="text-white fill-white" />
                        </div>
                      </div>
                      <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] font-bold">
                        {v.subject}
                      </div>
                    </div>
                    <div className="p-4">
                      <h4 className="font-bold text-sm line-clamp-2 mb-1 group-hover:text-[#FF3B30] transition-colors">{v.title}</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-widest">{v.subject} Academy</div>
                        <a 
                          href={`https://www.youtube.com/watch?v=${v.id}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-[#FF3B30] hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          YouTube Link
                        </a>
                      </div>
                    </div>
                  </Card>
                ))}
                {YOUTUBE_LINKS.filter(v => mySubjects.includes(v.subject)).length === 0 && (
                  <div className="col-span-3 text-center py-20 bg-[#141417] rounded-3xl border border-dashed border-[#232328]">
                    <div className="text-4xl mb-4">🎬</div>
                    <h3 className="font-bold text-lg mb-2">No videos found</h3>
                    <p className="text-[#8E8E93] text-sm mb-6">Enroll in subjects to see relevant video content here.</p>
                    <Btn variant="outline" onClick={() => setTab("subjects")}>Browse Subjects</Btn>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "badges" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">🏆 Your <span className="text-[#FF9500]">Achievements</span></h2>
                <p className="text-[#8E8E93] text-sm">Unlock badges by completing assessments and maintaining streaks.</p>
              </div>

              <div className="grid grid-cols-4 gap-6">
                {BADGES_DEF.map(b => {
                  const isEarned = profile.badges?.includes(b.id);
                  return (
                    <Card key={b.id} className={`text-center ${!isEarned ? "opacity-40 grayscale" : "border-[#FF9500]40 shadow-lg shadow-[#FF9500]05"}`}>
                      <div className="text-5xl mb-4">{b.icon}</div>
                      <h4 className="font-bold text-sm mb-1">{b.name}</h4>
                      <p className="text-[10px] text-[#8E8E93]">{b.desc}</p>
                      {!isEarned && <div className="mt-4 text-[9px] font-black text-[#8E8E93] uppercase tracking-widest">Locked</div>}
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "messages" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h1 className="text-3xl font-black tracking-tight mb-2">Instructor <span className="text-[#AF52DE]">Messages</span></h1>
                <p className="text-[#8E8E93] text-sm">Direct communication and notes from your teachers.</p>
              </div>
              <div className="space-y-4">
                {messages.length === 0 && notifs.filter(n => n.type === 'announcement').length === 0 ? (
                  <Card className="text-center py-12">
                    <MessageSquare size={48} className="mx-auto text-[#2C2C2E] mb-4" />
                    <p className="text-[#8E8E93]">No messages or notes yet.</p>
                  </Card>
                ) : (
                  <>
                    {messages.map(m => (
                      <Card key={m.id} className="flex gap-4 items-start border-l-4 border-l-[#AF52DE]">
                        <div className="w-10 h-10 bg-[#AF52DE]10 text-[#AF52DE] rounded-full flex items-center justify-center font-bold">
                          {m.fromName[0]}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold">{m.fromName}</h4>
                              <Badge2 color={C.purple}>Direct Message</Badge2>
                            </div>
                            <span className="text-[10px] font-bold text-[#8E8E93]">{fmtDate(m.date)}</span>
                          </div>
                          <p className="text-sm text-[#8E8E93] leading-relaxed">{m.text}</p>
                        </div>
                      </Card>
                    ))}
                    {notifs.filter(n => n.type === 'announcement').map(n => (
                      <Card key={n.id} className="flex gap-4 items-start border-l-4 border-l-[#007AFF]">
                        <div className="w-10 h-10 bg-[#007AFF]10 text-[#007AFF] rounded-full flex items-center justify-center font-bold">
                          {n.fromName[0]}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold">{n.fromName}</h4>
                              <Badge2 color={C.accent}>Class Note</Badge2>
                            </div>
                            <span className="text-[10px] font-bold text-[#8E8E93]">{fmtDate(n.date)}</span>
                          </div>
                          <h5 className="font-bold text-sm mb-1">{n.title}</h5>
                          <p className="text-sm text-[#8E8E93] leading-relaxed">{n.msg}</p>
                        </div>
                      </Card>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {tab === "notifs" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl font-black tracking-tight mb-2">🔔 Your <span className="text-[#AF52DE]">Notifications</span></h2>
                <p className="text-[#8E8E93] text-sm">Stay updated with announcements and alerts from your instructors.</p>
              </div>

              <div className="space-y-4">
                {notifs.map(n => (
                  <Card key={n.id} className={!n.read ? "border-l-4 border-l-[#AF52DE]" : ""}>
                    <div className="flex gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${
                        n.type === 'test' ? 'bg-[#007AFF]10 text-[#007AFF]' : 
                        n.type === 'schedule' ? 'bg-[#34C759]10 text-[#34C759]' : 
                        'bg-[#AF52DE]10 text-[#AF52DE]'
                      }`}>
                        {n.type === 'test' ? <FileText size={20} /> : n.type === 'schedule' ? <Calendar size={20} /> : <Bell size={20} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold text-sm">{n.fromName}</h4>
                          <span className="text-[10px] text-[#8E8E93]">{fmtDate(n.date)}</span>
                        </div>
                        <p className="text-sm text-[#8E8E93] leading-relaxed">{n.msg}</p>
                      </div>
                    </div>
                  </Card>
                ))}
                {notifs.length === 0 && <div className="text-center py-20 text-[#8E8E93] italic">No notifications yet.</div>}
              </div>
            </div>
          )}

          {tab === "relaxation" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto text-center">
              <div className="mb-12">
                <h2 className="text-3xl font-black tracking-tight mb-4">🧠 Brain <span className="text-[#34C759]">Break</span></h2>
                <p className="text-[#8E8E93] text-lg">Take a short break to clear your mind and reduce stress.</p>
              </div>
              
              {!isGoodProgress ? (
                <Card className="p-12 border-dashed border-[#FF3B30]40">
                  <div className="w-20 h-20 bg-[#FF3B30]10 text-[#FF3B30] rounded-full flex items-center justify-center mx-auto mb-6">
                    <XCircle size={40} />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Games Locked</h3>
                  <p className="text-[#8E8E93] mb-6">You need a drift score below 0.3 to access games. Keep studying!</p>
                  <Btn onClick={() => setTab("dashboard")}>Back to Dashboard</Btn>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-8">
                  <Card className="p-12 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-[#34C759]05 to-transparent opacity-50" />
                    
                    <div className="relative z-10">
                      <div className="w-48 h-48 rounded-full border-4 border-[#34C759]20 flex items-center justify-center relative">
                        <div className="absolute inset-0 rounded-full border-4 border-[#34C759] animate-ping opacity-20" />
                        <div className="w-32 h-32 bg-[#34C759] rounded-full flex items-center justify-center shadow-2xl shadow-[#34C759]40 animate-pulse">
                          <Wind size={64} className="text-white" />
                        </div>
                      </div>
                      
                      <div className="mt-12 space-y-4">
                        <h3 className="text-2xl font-black text-white">Mindful Breathing</h3>
                        <p className="text-[#8E8E93] max-w-xs mx-auto">Inhale as the circle expands, exhale as it contracts. Repeat for 1 minute.</p>
                        <div className="pt-8">
                          <Btn variant="primary" className="bg-[#34C759] hover:bg-[#34C759]ee shadow-[#34C759]20">Start Session</Btn>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-8 border-[#007AFF]20">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 bg-[#007AFF]10 text-[#007AFF] rounded-xl flex items-center justify-center">
                        <Zap size={24} />
                      </div>
                      <div className="text-left">
                        <h4 className="font-bold">Quick Math Challenge</h4>
                        <p className="text-xs text-[#8E8E93]">Warm up your brain with rapid calculations.</p>
                      </div>
                      <Btn className="ml-auto" size="sm">Play Now</Btn>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quiz Modal */}
      {activeTest && quizState && (
        <Modal isOpen={true} onClose={() => { setActiveTest(null); setQuizState(null); }} title={activeTest.title}>
          {!quizState.done ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <Badge2 color={C.accent}>{activeTest.subject}</Badge2>
                <div className="text-xs font-bold text-[#8E8E93]">Question {quizState.qIdx + 1} of {activeTest.questions.length}</div>
              </div>
              <h3 className="text-xl font-bold mb-8 leading-relaxed">{activeTest.questions[quizState.qIdx].q}</h3>
              <div className="space-y-3">
                {activeTest.questions[quizState.qIdx].opts.map((opt: string, i: number) => (
                  <button 
                    key={i}
                    onClick={() => submitAnswer(i)}
                    className="w-full text-left px-6 py-4 rounded-2xl bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#007AFF] hover:bg-[#007AFF]05 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-lg bg-[#2C2C2E] group-hover:bg-[#007AFF] group-hover:text-white flex items-center justify-center text-xs font-bold transition-colors">
                        {String.fromCharCode(65 + i)}
                      </div>
                      <span className="font-medium">{opt}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-4xl mb-4 ${
                quizState.result.passed ? "bg-[#34C759]10 text-[#34C759]" : "bg-[#FF3B30]10 text-[#FF3B30]"
              }`}>
                {quizState.result.passed ? <Trophy size={40} /> : <XCircle size={40} />}
              </div>
              <h3 className="text-2xl font-black mb-1">Assessment Complete</h3>
              <div className={`text-4xl font-black mb-2 ${quizState.result.passed ? "text-[#34C759]" : "text-[#FF3B30]"}`}>
                {quizState.result.pct}%
              </div>
              
              {quizState.result.isGuessing && (
                <div className="mb-6 inline-flex items-center gap-2 px-3 py-1 bg-[#FF3B30]10 text-[#FF3B30] rounded-full text-[10px] font-bold uppercase tracking-widest border border-[#FF3B30]20">
                  <AlertTriangle size={12} /> Guessing Detected! Drift Score Increased.
                </div>
              )}
              
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-[#1C1C1E] p-4 rounded-2xl border border-[#2C2C2E]">
                  <div className="text-[#34C759] mb-1"><Check size={20} className="mx-auto" /></div>
                  <div className="text-xl font-bold">{quizState.result.score}</div>
                  <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Correct</div>
                </div>
                <div className="bg-[#1C1C1E] p-4 rounded-2xl border border-[#2C2C2E]">
                  <div className="text-[#FF3B30] mb-1"><X size={20} className="mx-auto" /></div>
                  <div className="text-xl font-bold">{quizState.result.total - quizState.result.score}</div>
                  <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Wrong</div>
                </div>
                <div className="bg-[#1C1C1E] p-4 rounded-2xl border border-[#2C2C2E]">
                  <div className="text-[#007AFF] mb-1"><Clock size={20} className="mx-auto" /></div>
                  <div className="text-xl font-bold">{quizState.result.timeTaken}s</div>
                  <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Time</div>
                </div>
              </div>

              <div className="text-left mb-8 max-h-60 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-widest text-[#8E8E93] mb-4">Review Questions</h4>
                {activeTest.questions.map((q: any, i: number) => {
                  const ans = quizState.result.answers[i];
                  return (
                    <div key={i} className={`p-4 rounded-2xl border ${ans.correct ? "bg-[#34C759]05 border-[#34C759]20" : "bg-[#FF3B30]05 border-[#FF3B30]20"}`}>
                      <div className="flex items-start gap-3 mb-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${ans.correct ? "bg-[#34C759] text-white" : "bg-[#FF3B30] text-white"}`}>
                          {i + 1}
                        </div>
                        <p className="text-sm font-medium leading-relaxed">{q.q}</p>
                      </div>
                      <div className="ml-9 space-y-2">
                        <div className="text-xs">
                          <span className="text-[#8E8E93]">Your answer:</span> <span className={ans.correct ? "text-[#34C759] font-bold" : "text-[#FF3B30] font-bold"}>{q.opts[ans.sel]}</span>
                        </div>
                        {!ans.correct && (
                          <div className="text-xs">
                            <span className="text-[#8E8E93]">Correct answer:</span> <span className="text-[#34C759] font-bold">{q.opts[q.ans]}</span>
                          </div>
                        )}
                        <div className="p-3 bg-black/20 rounded-xl text-[11px] text-[#8E8E93] italic leading-relaxed">
                          <span className="font-bold not-italic text-white/50 mr-1">Explanation:</span>
                          {q.explanation || "This question tests your understanding of core concepts in this topic. Review the related materials for a deeper dive."}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Btn className="w-full" onClick={() => { setActiveTest(null); setQuizState(null); }}>Return to Dashboard</Btn>
            </div>
          )}
        </Modal>
      )}

      {/* Drift Alarm Modal */}
      {driftAlarm && (
        <Modal isOpen={true} onClose={() => setDriftAlarm(null)} title="⚠️ Concept Drift Alert">
          <div className="text-center p-4">
            <div className="w-20 h-20 bg-[#FF3B30]20 text-[#FF3B30] rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
              <AlertTriangle size={40} />
            </div>
            <h3 className="text-2xl font-black mb-2">Learning Pattern Change!</h3>
            <p className="text-[#8E8E93] mb-8">
              Your concept drift score has increased from <span className="text-white font-bold">{driftAlarm.old}</span> to <span className="text-[#FF3B30] font-bold">{driftAlarm.new}</span>. 
              This indicates a shift in your learning behavior. We recommend reviewing recent topics or asking the AI Tutor for help.
            </p>
            <div className="flex gap-4">
              <Btn className="flex-1" onClick={() => { setDriftAlarm(null); setShowChat(true); }}>Ask AI Tutor</Btn>
              <Btn variant="outline" className="flex-1" onClick={() => setDriftAlarm(null)}>I'll Review Now</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Video Modal */}
      {activeVideo && (
        <Modal isOpen={true} onClose={() => setActiveVideo(null)} title={activeVideo.title}>
          <div className="aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl">
            <iframe 
              width="100%" 
              height="100%" 
              src={`https://www.youtube.com/embed/${activeVideo.id}?autoplay=1`} 
              title="YouTube video player" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
              allowFullScreen
            ></iframe>
          </div>
          <div className="mt-6">
            <div className="flex items-center gap-2 mb-2">
              <Badge2 color={C.red}>{activeVideo.subject}</Badge2>
              <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">Educational Content</div>
            </div>
            <h3 className="text-xl font-bold mb-4">{activeVideo.title}</h3>
            <p className="text-sm text-[#8E8E93] leading-relaxed">
              This video covers key concepts in {activeVideo.subject}. Watch carefully and take notes to improve your understanding and stabilize your learning patterns.
            </p>
          </div>
        </Modal>
      )}

      {/* AI Tutor Toggle */}
      <button 
        onClick={() => setShowChat(true)}
        className="fixed bottom-8 right-8 flex items-center gap-3 bg-[#007AFF] text-white px-6 py-4 rounded-2xl shadow-2xl shadow-[#007AFF]40 hover:scale-105 active:scale-95 transition-all z-40 group border border-white/10"
      >
        <div className="relative">
          <Sparkles size={28} />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#34C759] border-2 border-[#007AFF] rounded-full animate-pulse"></div>
        </div>
        <div className="text-left">
          <div className="text-[10px] font-black uppercase tracking-widest opacity-70">AI Tutor</div>
          <div className="text-sm font-bold">Ask Anything</div>
        </div>
      </button>

      <AIChatbot isOpen={showChat} onClose={() => setShowChat(false)} user={profile} />
    </div>
  );
}
