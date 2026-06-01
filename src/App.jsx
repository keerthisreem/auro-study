import { useState, useEffect, useRef, useCallback } from "react";

// ─── STORAGE ─────────────────────────────────────────────────
const STORAGE_KEY = "auro_study_data";
const THEME_KEY   = "auro_theme";

const defaultData = {
  tasks: [], academics: [], placementPrep: [], habits: [],
  journalEntries: [], pomodoroSessions: 0, studyHours: [],
};

function loadData() {
  try { const r = localStorage.getItem(STORAGE_KEY); return r ? { ...defaultData, ...JSON.parse(r) } : defaultData; }
  catch { return defaultData; }
}
function saveData(d) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch {} }
function uid() { return Math.random().toString(36).slice(2, 9); }

// ─── THEME ───────────────────────────────────────────────────
function makeTheme(dark) {
  return dark ? {
    PINK: "#f472b6", LAVENDER: "#a78bfa",
    BG: "#0f0a14", CARD: "#1a1025", MUTED: "#8b6fa0",
    TEXT: "#f0e6ff", BORDER: "#2d1f3d", SIDEBAR: "#150e1f",
    INPUT: "#1f1430", SCROLLBAR: "#2d1f3d",
  } : {
    PINK: "#e879a0", LAVENDER: "#c4b5fd",
    BG: "#fdf6fb", CARD: "#ffffff", MUTED: "#9e84a5",
    TEXT: "#2d1a2e", BORDER: "#f0e6f6", SIDEBAR: "#ffffff",
    INPUT: "#fdfaff", SCROLLBAR: "#f0e6f6",
  };
}

const HABIT_COLORS = ["#e879a0","#a78bfa","#34d399","#fbbf24","#60a5fa","#f87171","#fb923c"];

const navItems = [
  { id:"dashboard",  icon:"ti-layout-dashboard", label:"Dashboard"      },
  { id:"planner",    icon:"ti-calendar-event",   label:"Planner"        },
  { id:"timetable",  icon:"ti-table",            label:"Timetable"      },
  { id:"academics",  icon:"ti-book",             label:"Academics"      },
  { id:"placement",  icon:"ti-briefcase",        label:"Placement Prep" },
  { id:"pomodoro",   icon:"ti-clock",            label:"Pomodoro"       },
  { id:"habits",     icon:"ti-flame",            label:"Habits"         },
  { id:"journal",    icon:"ti-notebook",         label:"Journal"        },
  { id:"analytics",  icon:"ti-chart-line",       label:"Analytics"      },
  { id:"fun",        icon:"ti-confetti",         label:"Fun Zone 🎉"    },
];

// ─── HELPERS ─────────────────────────────────────────────────
function calcStreak(sh) {
  if (!sh?.length) return 0;
  const set = new Set(sh.map(s => s.date));
  let s = 0; const t = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(t); d.setDate(t.getDate()-i);
    if (set.has(d.toISOString().split("T")[0])) s++; else break;
  }
  return s;
}
function calcWeekHours(sh) {
  const week = Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return d.toISOString().split("T")[0];});
  return (sh||[]).filter(s=>week.includes(s.date)).reduce((a,b)=>a+(b.hours||0),0);
}

// ─── UI PRIMITIVES ────────────────────────────────────────────
function Card({children,style={},T}){
  return <div style={{background:T.CARD,borderRadius:16,border:`1px solid ${T.BORDER}`,padding:"1.25rem",...style}}>{children}</div>;
}
function PageTitle({title,subtitle,T}){
  return <div style={{marginBottom:"1.5rem"}}>
    <h1 style={{fontSize:26,fontWeight:700,color:T.TEXT,margin:0}}>{title}</h1>
    {subtitle&&<p style={{color:T.MUTED,margin:"4px 0 0",fontSize:14}}>{subtitle}</p>}
  </div>;
}
function Inp({style={},T,...props}){
  return <input style={{border:`1px solid ${T.BORDER}`,borderRadius:10,padding:"0.5rem 0.75rem",fontSize:14,outline:"none",color:T.TEXT,background:T.INPUT,width:"100%",boxSizing:"border-box",fontFamily:"'Outfit',sans-serif",...style}} {...props}/>;
}
function Tarea({style={},T,...props}){
  return <textarea style={{border:`1px solid ${T.BORDER}`,borderRadius:10,padding:"0.5rem 0.75rem",fontSize:14,outline:"none",color:T.TEXT,background:T.INPUT,width:"100%",boxSizing:"border-box",resize:"vertical",fontFamily:"'Outfit',sans-serif",...style}} {...props}/>;
}
function Sel({style={},T,children,...props}){
  return <select style={{border:`1px solid ${T.BORDER}`,borderRadius:10,padding:"0.5rem 0.75rem",fontSize:14,color:T.TEXT,background:T.INPUT,outline:"none",fontFamily:"'Outfit',sans-serif",cursor:"pointer",...style}} {...props}>{children}</select>;
}
function Btn({onClick,children,variant="primary",style={},T}){
  const base={borderRadius:10,padding:"0.5rem 1.1rem",fontSize:14,fontWeight:600,cursor:"pointer",border:"none",transition:"opacity 0.15s",fontFamily:"'Outfit',sans-serif",...style};
  if(variant==="primary") return <button onClick={onClick} style={{background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",...base}}>{children}</button>;
  if(variant==="ghost")   return <button onClick={onClick} style={{background:"transparent",color:T.MUTED,border:`1px solid ${T.BORDER}`,...base}}>{children}</button>;
  if(variant==="danger")  return <button onClick={onClick} style={{background:"#fee2e2",color:"#dc2626",...base}}>{children}</button>;
  return <button onClick={onClick} style={base}>{children}</button>;
}

// ─── ROOT ─────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState(loadData);
  const [dark, setDark] = useState(() => localStorage.getItem(THEME_KEY) === "dark");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const T = makeTheme(dark);

  const update = useCallback(fn => {
    setData(prev => { const next = typeof fn==="function"?fn(prev):fn; saveData(next); return next; });
  }, []);

  const toggleDark = () => {
    setDark(d => { localStorage.setItem(THEME_KEY, d?"light":"dark"); return !d; });
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const todayTasks = data.tasks.filter(t=>t.date===todayStr);
  const streak = calcStreak(data.studyHours);
  const weekHours = calcWeekHours(data.studyHours);
  const productivity = todayTasks.length ? Math.round((todayTasks.filter(t=>t.done).length/todayTasks.length)*100) : 0;

  return (
    <div style={{display:"flex",minHeight:"100vh",background:T.BG,fontFamily:"'Outfit',sans-serif",transition:"background 0.3s,color 0.3s"}}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.30.0/tabler-icons.min.css"/>

      {/* Sidebar */}
      <aside style={{width:sidebarOpen?220:64,transition:"width 0.25s",background:T.SIDEBAR,borderRight:`1px solid ${T.BORDER}`,display:"flex",flexDirection:"column",padding:"0 0 1rem",position:"sticky",top:0,height:"100vh",overflow:"hidden",zIndex:10,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10,padding:"1.25rem 1rem 1rem",borderBottom:`1px solid ${T.BORDER}`}}>
          <div style={{width:34,height:34,borderRadius:10,flexShrink:0,background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <i className="ti ti-star" style={{color:"#fff",fontSize:18}}/>
          </div>
          {sidebarOpen&&<div><div style={{fontWeight:700,fontSize:15,color:T.TEXT}}>Auro Study</div><div style={{fontSize:11,color:T.MUTED}}>AI Study Planner</div></div>}
        </div>
        <nav style={{flex:1,padding:"0.75rem 0.5rem",display:"flex",flexDirection:"column",gap:2,overflowY:"auto"}}>
          {navItems.map(n=>(
            <button key={n.id} onClick={()=>setPage(n.id)} title={n.label} style={{display:"flex",alignItems:"center",gap:10,padding:"0.55rem 0.75rem",borderRadius:10,border:"none",cursor:"pointer",background:page===n.id?`${T.PINK}18`:"transparent",color:page===n.id?T.PINK:T.MUTED,fontWeight:page===n.id?600:400,fontSize:14,transition:"all 0.15s",textAlign:"left",whiteSpace:"nowrap",borderLeft:page===n.id?`3px solid ${T.PINK}`:"3px solid transparent",fontFamily:"'Outfit',sans-serif"}}>
              <i className={`ti ${n.icon}`} style={{fontSize:18,flexShrink:0}}/>{sidebarOpen&&n.label}
            </button>
          ))}
        </nav>
        {/* Dark mode toggle */}
        <button onClick={toggleDark} title="Toggle dark mode" style={{margin:"0 0.5rem 6px",padding:"0.5rem",border:`1px solid ${T.BORDER}`,borderRadius:10,background:"transparent",cursor:"pointer",color:T.MUTED,display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"'Outfit',sans-serif",fontSize:13}}>
          <i className={`ti ${dark?"ti-sun":"ti-moon"}`} style={{fontSize:18}}/>{sidebarOpen&&(dark?"Light mode":"Dark mode")}
        </button>
        <button onClick={()=>setSidebarOpen(!sidebarOpen)} style={{margin:"0 0.5rem",padding:"0.5rem",border:`1px solid ${T.BORDER}`,borderRadius:10,background:"transparent",cursor:"pointer",color:T.MUTED,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <i className={`ti ${sidebarOpen?"ti-layout-sidebar-left-collapse":"ti-layout-sidebar-left-expand"}`} style={{fontSize:18}}/>
        </button>
      </aside>

      <main style={{flex:1,padding:"2rem",overflowY:"auto"}}>
        {page==="dashboard" && <Dashboard data={data} update={update} todayStr={todayStr} streak={streak} weekHours={weekHours} productivity={productivity} setPage={setPage} T={T}/>}
        {page==="planner"   && <Planner   data={data} update={update} todayStr={todayStr} T={T}/>}
        {page==="timetable" && <Timetable  data={data} update={update} T={T}/>}
        {page==="academics" && <Academics  data={data} update={update} T={T}/>}
        {page==="placement" && <PlacementPrep data={data} update={update} T={T}/>}
        {page==="pomodoro"  && <Pomodoro  data={data} update={update} T={T}/>}
        {page==="habits"    && <Habits    data={data} update={update} todayStr={todayStr} T={T}/>}
        {page==="journal"   && <Journal   data={data} update={update} T={T}/>}
        {page==="analytics" && <Analytics data={data} T={T}/>}
        {page==="fun"       && <FunZone   data={data} T={T}/>}
      </main>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────
function Dashboard({data,update,todayStr,streak,weekHours,productivity,setPage,T}){
  const hour=new Date().getHours();
  const greeting=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
  const todayTasks=data.tasks.filter(t=>t.date===todayStr);
  const codingSolved=(data.placementPrep||[]).filter(p=>p.done).length;

  const stats=[
    {icon:"ti-clock",    label:"Study hrs (wk)", value:weekHours.toFixed(1)+"h", bg:dark_bg("#fce7f3","#1a0d14",T)},
    {icon:"ti-flame",    label:"Day streak",      value:streak,                   bg:dark_bg("#fff7ed","#1a130a",T)},
    {icon:"ti-code",     label:"Coding solved",   value:codingSolved,             bg:dark_bg("#f0f9ff","#0a1520",T)},
    {icon:"ti-chart-bar",label:"Productivity",    value:productivity+"%",         bg:dark_bg("#f0fdf4","#0a1a0f",T)},
  ];

  const last7=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-6+i);
    const ds=d.toISOString().split("T")[0];
    const found=(data.studyHours||[]).find(s=>s.date===ds);
    return{label:d.toLocaleDateString("en",{weekday:"short"}),hours:found?.hours||0};
  });
  const maxH=Math.max(...last7.map(d=>d.hours),1);

  return(
    <div>
      <div style={{marginBottom:"2rem"}}>
        <h1 style={{fontSize:28,fontWeight:700,color:T.PINK,margin:0}}>{greeting} ✨</h1>
        <p style={{color:T.MUTED,margin:"4px 0 0"}}>Here's a calm overview of your week.</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:"1.5rem"}}>
        {stats.map(s=>(
          <div key={s.label} style={{background:s.bg,borderRadius:16,padding:"1.1rem 1.25rem",border:`1px solid ${T.BORDER}`}}>
            <div style={{display:"flex",justifyContent:"space-between"}}>
              <i className={`ti ${s.icon}`} style={{fontSize:20,color:T.MUTED}}/>
              <span style={{fontSize:11,color:T.MUTED,fontWeight:500}}>LIVE</span>
            </div>
            <div style={{fontSize:30,fontWeight:700,color:T.TEXT,margin:"6px 0 2px"}}>{s.value}</div>
            <div style={{fontSize:13,color:T.MUTED}}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:"1.5rem"}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:4}}>Weekly study hours</div>
          <div style={{fontSize:12,color:T.MUTED,marginBottom:"1rem"}}>A gentle look at your pace</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:6,height:80}}>
            {last7.map(d=>(
              <div key={d.label} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{width:"100%",borderRadius:"6px 6px 0 0",background:`linear-gradient(180deg,${T.PINK}cc,${T.LAVENDER}88)`,height:Math.max((d.hours/maxH)*70,4)}}/>
                <span style={{fontSize:10,color:T.MUTED}}>{d.label}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:4}}>Today's tasks</div>
          <div style={{fontSize:12,color:T.MUTED,marginBottom:"1rem"}}>{todayTasks.filter(t=>t.done).length}/{todayTasks.length} completed</div>
          {todayTasks.length===0
            ?<p style={{color:T.MUTED,fontSize:13}}>No tasks for today. <button onClick={()=>setPage("planner")} style={{background:"none",border:"none",color:T.PINK,cursor:"pointer",fontWeight:600,fontFamily:"'Outfit',sans-serif"}}>Add some →</button></p>
            :todayTasks.slice(0,5).map(t=>(
              <div key={t.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                <div style={{width:14,height:14,borderRadius:4,flexShrink:0,background:t.done?T.PINK:"transparent",border:`2px solid ${t.done?T.PINK:T.BORDER}`}}/>
                <span style={{fontSize:13,color:t.done?T.MUTED:T.TEXT,textDecoration:t.done?"line-through":"none"}}>{t.title}</span>
              </div>
            ))
          }
        </Card>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"0.75rem"}}>Log study hours</div>
          <LogHours update={update} todayStr={todayStr} data={data} T={T}/>
        </Card>
        <Card T={T} style={{background:`linear-gradient(135deg,${T.PINK}11,${T.LAVENDER}22)`}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
            <i className="ti ti-sparkles" style={{color:T.PINK,fontSize:18}}/>
            <span style={{fontWeight:600,color:T.PINK,fontSize:14}}>Daily motivation</span>
          </div>
          <p style={{color:T.TEXT,fontSize:14,margin:0,lineHeight:1.7}}>"Push yourself, because no one else is going to do it for you. Each hour of study today is an investment in your future."</p>
        </Card>
      </div>
    </div>
  );
}

function dark_bg(light,dark_c,T){ return T.BG==="#0f0a14"?dark_c:light; }

// ─── LOG HOURS (fixed) ────────────────────────────────────────
function LogHours({update,todayStr,data,T}){
  const existing=(data.studyHours||[]).find(s=>s.date===todayStr);
  const [h,setH]=useState("");
  const [editing,setEditing]=useState(false);
  const [editVal,setEditVal]=useState("");

  const log=()=>{
    if(!h||isNaN(h)||Number(h)<=0)return;
    update(prev=>{
      const hours=prev.studyHours.filter(s=>s.date!==todayStr);
      const prev_h=existing?existing.hours:0;
      return{...prev,studyHours:[...hours,{date:todayStr,hours:prev_h+Number(h)}]};
    });
    setH("");
  };
  const del=()=>update(prev=>({...prev,studyHours:prev.studyHours.filter(s=>s.date!==todayStr)}));
  const saveEdit=()=>{
    if(!editVal||isNaN(editVal)||Number(editVal)<0)return;
    update(prev=>({...prev,studyHours:[...prev.studyHours.filter(s=>s.date!==todayStr),{date:todayStr,hours:Number(editVal)}]}));
    setEditing(false);
  };

  return(
    <div>
      <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:8}}>
        <Inp T={T} type="number" min="0.1" step="0.1" max="24" placeholder="Hours (e.g. 2.5)" value={h} onChange={e=>setH(e.target.value)} onKeyDown={e=>e.key==="Enter"&&log()} style={{width:160}}/>
        <Btn T={T} onClick={log}>Log</Btn>
      </div>
      {existing&&(
        editing?(
          <div style={{display:"flex",gap:8,alignItems:"center",marginTop:6}}>
            <Inp T={T} type="number" min="0" step="0.1" value={editVal} onChange={e=>setEditVal(e.target.value)} style={{width:100}}/>
            <Btn T={T} onClick={saveEdit}>Save</Btn>
            <Btn T={T} variant="ghost" onClick={()=>setEditing(false)}>Cancel</Btn>
          </div>
        ):(
          <div style={{display:"flex",alignItems:"center",gap:10,marginTop:6}}>
            <span style={{fontSize:13,color:T.MUTED}}>Today: <strong style={{color:T.PINK}}>{existing.hours.toFixed(1)}h</strong></span>
            <button onClick={()=>{setEditVal(existing.hours);setEditing(true);}} style={{background:"none",border:"none",cursor:"pointer",color:T.LAVENDER,fontSize:13,fontFamily:"'Outfit',sans-serif"}}>✏️ Edit</button>
            <button onClick={del} style={{background:"none",border:"none",cursor:"pointer",color:"#f87171",fontSize:13,fontFamily:"'Outfit',sans-serif"}}>🗑 Delete</button>
          </div>
        )
      )}
    </div>
  );
}

// ─── PLANNER ──────────────────────────────────────────────────
function Planner({data,update,todayStr,T}){
  const [form,setForm]=useState({title:"",subject:"",date:todayStr,priority:"medium"});
  const [filterDate,setFilterDate]=useState(todayStr);
  const add=()=>{
    if(!form.title.trim())return;
    update(prev=>({...prev,tasks:[...prev.tasks,{id:uid(),...form,title:form.title.trim(),done:false,createdAt:Date.now()}]}));
    setForm(f=>({...f,title:"",subject:""}));
  };
  const toggle=id=>update(prev=>({...prev,tasks:prev.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)}));
  const remove=id=>update(prev=>({...prev,tasks:prev.tasks.filter(t=>t.id!==id)}));
  const pc={high:"#e11d48",medium:"#f59e0b",low:"#10b981"};
  const filtered=data.tasks.filter(t=>t.date===filterDate).sort((a,b)=>({high:0,medium:1,low:2}[a.priority]-{high:0,medium:1,low:2}[b.priority]));

  return(
    <div>
      <PageTitle T={T} title="Planner" subtitle="Manage your daily tasks"/>
      <div style={{display:"grid",gridTemplateColumns:"340px 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Add Task</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <Inp T={T} placeholder="Task title *" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} onKeyDown={e=>e.key==="Enter"&&add()}/>
            <Inp T={T} placeholder="Subject / Topic" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/>
            <Inp T={T} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
            <Sel T={T} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>
              <option value="high">🔴 High Priority</option>
              <option value="medium">🟡 Medium Priority</option>
              <option value="low">🟢 Low Priority</option>
            </Sel>
            <Btn T={T} onClick={add}>+ Add Task</Btn>
          </div>
        </Card>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
            <Inp T={T} type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)} style={{width:170}}/>
            <span style={{fontSize:13,color:T.MUTED}}>{filtered.filter(t=>t.done).length}/{filtered.length} done</span>
          </div>
          {filtered.length===0?<Card T={T}><p style={{color:T.MUTED,margin:0,fontSize:14}}>No tasks for this date.</p></Card>
            :filtered.map(t=>(
            <div key={t.id} style={{display:"flex",alignItems:"center",gap:10,padding:"0.75rem 1rem",background:T.CARD,borderRadius:12,border:`1px solid ${T.BORDER}`,marginBottom:8}}>
              <button onClick={()=>toggle(t.id)} style={{width:20,height:20,borderRadius:6,flexShrink:0,cursor:"pointer",background:t.done?T.PINK:"transparent",border:`2px solid ${t.done?T.PINK:T.BORDER}`,display:"flex",alignItems:"center",justifyContent:"center"}}>
                {t.done&&<i className="ti ti-check" style={{fontSize:12,color:"#fff"}}/>}
              </button>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:500,color:t.done?T.MUTED:T.TEXT,textDecoration:t.done?"line-through":"none"}}>{t.title}</div>
                {t.subject&&<div style={{fontSize:12,color:T.MUTED}}>{t.subject}</div>}
              </div>
              <div style={{width:8,height:8,borderRadius:"50%",background:pc[t.priority],flexShrink:0}}/>
              <button onClick={()=>remove(t.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#fca5a5",fontSize:16,padding:0}}><i className="ti ti-trash"/></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── ACADEMICS ────────────────────────────────────────────────
function Academics({data,update,T}){
  const [form,setForm]=useState({subject:"",topic:"",status:"not-started",notes:""});
  const [search,setSearch]=useState("");
  const add=()=>{
    if(!form.subject.trim())return;
    update(prev=>({...prev,academics:[...prev.academics,{id:uid(),...form,createdAt:Date.now()}]}));
    setForm({subject:"",topic:"",status:"not-started",notes:""});
  };
  const sc={"not-started":T.MUTED,"in-progress":"#f59e0b","completed":"#10b981","needs-review":"#e11d48"};
  const sl={"not-started":"Not Started","in-progress":"In Progress","completed":"Completed","needs-review":"Needs Review"};
  const filtered=data.academics.filter(a=>a.subject.toLowerCase().includes(search.toLowerCase())||a.topic.toLowerCase().includes(search.toLowerCase()));
  return(
    <div>
      <PageTitle T={T} title="Academics" subtitle="Track your subjects and topics"/>
      <div style={{display:"grid",gridTemplateColumns:"300px 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Add Subject / Topic</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <Inp T={T} placeholder="Subject *" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/>
            <Inp T={T} placeholder="Topic / Chapter" value={form.topic} onChange={e=>setForm({...form,topic:e.target.value})}/>
            <Sel T={T} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>
              <option value="not-started">Not Started</option><option value="in-progress">In Progress</option>
              <option value="completed">Completed</option><option value="needs-review">Needs Review</option>
            </Sel>
            <Tarea T={T} placeholder="Notes" rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
            <Btn T={T} onClick={add}>Add</Btn>
          </div>
        </Card>
        <div>
          <Inp T={T} placeholder="Search subjects…" value={search} onChange={e=>setSearch(e.target.value)} style={{marginBottom:12}}/>
          {filtered.length===0?<Card T={T}><p style={{color:T.MUTED,margin:0}}>No subjects added yet.</p></Card>
            :filtered.map(a=>(
            <div key={a.id} style={{background:T.CARD,borderRadius:12,border:`1px solid ${T.BORDER}`,padding:"0.9rem 1rem",marginBottom:8,display:"flex",alignItems:"center",gap:12}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:600,fontSize:14,color:T.TEXT}}>{a.subject}</div>
                {a.topic&&<div style={{fontSize:12,color:T.MUTED}}>{a.topic}</div>}
                {a.notes&&<div style={{fontSize:12,color:T.MUTED,marginTop:2,fontStyle:"italic"}}>{a.notes}</div>}
              </div>
              <Sel T={T} value={a.status} onChange={e=>update(prev=>({...prev,academics:prev.academics.map(x=>x.id===a.id?{...x,status:e.target.value}:x)}))} style={{fontSize:12,color:sc[a.status],width:140}}>
                <option value="not-started">Not Started</option><option value="in-progress">In Progress</option>
                <option value="completed">Completed</option><option value="needs-review">Needs Review</option>
              </Sel>
              <span style={{fontSize:12,color:sc[a.status],fontWeight:600,minWidth:80}}>{sl[a.status]}</span>
              <button onClick={()=>update(prev=>({...prev,academics:prev.academics.filter(x=>x.id!==a.id)}))} style={{background:"none",border:"none",cursor:"pointer",color:"#fca5a5"}}><i className="ti ti-trash" style={{fontSize:16}}/></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── PLACEMENT PREP ───────────────────────────────────────────
function PlacementPrep({data,update,T}){
  const [form,setForm]=useState({title:"",platform:"",category:"DSA",difficulty:"medium",url:""});
  const cats=["DSA","System Design","OOP","SQL","OS","Networks","HR","Resume","Other"];
  const dc={easy:"#10b981",medium:"#f59e0b",hard:"#e11d48"};
  const add=()=>{
    if(!form.title.trim())return;
    update(prev=>({...prev,placementPrep:[...prev.placementPrep,{id:uid(),...form,done:false,createdAt:Date.now()}]}));
    setForm(f=>({...f,title:"",platform:"",url:""}));
  };
  const grouped=cats.map(c=>({cat:c,items:data.placementPrep.filter(p=>p.category===c)})).filter(g=>g.items.length>0);
  return(
    <div>
      <PageTitle T={T} title="Placement Prep" subtitle="Track your coding & interview prep"/>
      <div style={{display:"grid",gridTemplateColumns:"300px 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Add Problem / Topic</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <Inp T={T} placeholder="Title *" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
            <Inp T={T} placeholder="Platform (LeetCode, GFG…)" value={form.platform} onChange={e=>setForm({...form,platform:e.target.value})}/>
            <Inp T={T} placeholder="Problem URL (optional)" value={form.url} onChange={e=>setForm({...form,url:e.target.value})}/>
            <Sel T={T} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{cats.map(c=><option key={c}>{c}</option>)}</Sel>
            <Sel T={T} value={form.difficulty} onChange={e=>setForm({...form,difficulty:e.target.value})}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </Sel>
            <Btn T={T} onClick={add}>Add</Btn>
          </div>
          <div style={{marginTop:"1rem",padding:"0.75rem",background:T.BG,borderRadius:10,textAlign:"center"}}>
            <div style={{fontSize:28,fontWeight:700,color:T.PINK}}>{data.placementPrep.filter(p=>p.done).length}</div>
            <div style={{fontSize:12,color:T.MUTED}}>of {data.placementPrep.length} solved</div>
          </div>
        </Card>
        <div style={{maxHeight:"72vh",overflowY:"auto"}}>
          {grouped.length===0&&<Card T={T}><p style={{color:T.MUTED,margin:0}}>No problems added yet.</p></Card>}
          {grouped.map(g=>(
            <div key={g.cat} style={{marginBottom:16}}>
              <div style={{fontSize:12,fontWeight:700,color:T.MUTED,marginBottom:6,textTransform:"uppercase",letterSpacing:1}}>{g.cat}</div>
              {g.items.map(p=>(
                <div key={p.id} style={{background:T.CARD,borderRadius:12,border:`1px solid ${T.BORDER}`,padding:"0.75rem 1rem",marginBottom:6,display:"flex",alignItems:"center",gap:10}}>
                  <button onClick={()=>update(prev=>({...prev,placementPrep:prev.placementPrep.map(x=>x.id===p.id?{...x,done:!x.done}:x)}))} style={{width:18,height:18,borderRadius:5,background:p.done?"#10b981":"transparent",border:`2px solid ${p.done?"#10b981":T.BORDER}`,cursor:"pointer",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    {p.done&&<i className="ti ti-check" style={{fontSize:11,color:"#fff"}}/>}
                  </button>
                  <div style={{flex:1}}>
                    <span style={{fontSize:14,color:p.done?T.MUTED:T.TEXT,textDecoration:p.done?"line-through":"none",fontWeight:500}}>{p.title}</span>
                    {p.platform&&<span style={{fontSize:12,color:T.MUTED,marginLeft:8}}>{p.platform}</span>}
                  </div>
                  <span style={{fontSize:12,fontWeight:600,color:dc[p.difficulty]}}>{p.difficulty}</span>
                  {p.url&&<a href={p.url} target="_blank" rel="noreferrer" style={{color:T.PINK,fontSize:16}}><i className="ti ti-external-link"/></a>}
                  <button onClick={()=>update(prev=>({...prev,placementPrep:prev.placementPrep.filter(x=>x.id!==p.id)}))} style={{background:"none",border:"none",cursor:"pointer",color:"#fca5a5"}}><i className="ti ti-trash" style={{fontSize:15}}/></button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── POMODORO ─────────────────────────────────────────────────
function Pomodoro({data,update,T}){
  const [mode,setMode]=useState("work");
  const [running,setRunning]=useState(false);
  const [workMin,setWorkMin]=useState(25);
  const [breakMin,setBreakMin]=useState(5);
  const [timeLeft,setTimeLeft]=useState(25*60);
  const ref=useRef(null);
  const durations={work:workMin*60,short:breakMin*60,long:15*60};
  useEffect(()=>{setTimeLeft(durations[mode]);setRunning(false);},[mode,workMin,breakMin]);
  useEffect(()=>{
    if(running){
      ref.current=setInterval(()=>{
        setTimeLeft(t=>{
          if(t<=1){clearInterval(ref.current);setRunning(false);if(mode==="work")update(prev=>({...prev,pomodoroSessions:(prev.pomodoroSessions||0)+1}));return 0;}
          return t-1;
        });
      },1000);
    }else clearInterval(ref.current);
    return()=>clearInterval(ref.current);
  },[running]);
  const mm=String(Math.floor(timeLeft/60)).padStart(2,"0");
  const ss=String(timeLeft%60).padStart(2,"0");
  const total=durations[mode];const pct=((total-timeLeft)/total)*100;
  const r=90;const circ=2*Math.PI*r;
  return(
    <div>
      <PageTitle T={T} title="Pomodoro Timer" subtitle="Stay focused, take breaks"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card T={T} style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"2rem"}}>
          <div style={{display:"flex",gap:8,marginBottom:"1.5rem"}}>
            {[["work","Focus"],["short","Short Break"],["long","Long Break"]].map(([m,l])=>(
              <button key={m} onClick={()=>setMode(m)} style={{padding:"0.4rem 0.9rem",borderRadius:20,border:"none",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"'Outfit',sans-serif",background:mode===m?`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`:T.BG,color:mode===m?"#fff":T.MUTED}}>{l}</button>
            ))}
          </div>
          <svg width={220} height={220}>
            <circle cx={110} cy={110} r={r} fill="none" stroke={T.BORDER} strokeWidth={8}/>
            <circle cx={110} cy={110} r={r} fill="none" stroke={T.PINK} strokeWidth={8} strokeDasharray={circ} strokeDashoffset={circ-(circ*pct)/100} strokeLinecap="round" transform="rotate(-90 110 110)" style={{transition:"stroke-dashoffset 1s linear"}}/>
            <text x={110} y={108} textAnchor="middle" fill={T.TEXT} fontSize={38} fontWeight={700} fontFamily="Outfit">{mm}:{ss}</text>
            <text x={110} y={132} textAnchor="middle" fill={T.MUTED} fontSize={13} fontFamily="Outfit">{mode==="work"?"Focus time":"Break time"}</text>
          </svg>
          <div style={{display:"flex",gap:12,marginTop:"1.5rem"}}>
            <Btn T={T} onClick={()=>setRunning(!running)}>{running?"⏸ Pause":"▶ Start"}</Btn>
            <Btn T={T} variant="ghost" onClick={()=>{setRunning(false);setTimeLeft(durations[mode]);}}>Reset</Btn>
          </div>
          <div style={{marginTop:"1.5rem",textAlign:"center"}}>
            <div style={{fontSize:28,fontWeight:700,color:T.PINK}}>{data.pomodoroSessions||0}</div>
            <div style={{fontSize:13,color:T.MUTED}}>Pomodoros completed</div>
          </div>
        </Card>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Customize Timer</div>
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            <div><label style={{fontSize:13,color:T.MUTED,display:"block",marginBottom:6}}>Focus: <strong style={{color:T.TEXT}}>{workMin} min</strong></label><input type="range" min={5} max={60} step={5} value={workMin} onChange={e=>setWorkMin(Number(e.target.value))} style={{width:"100%"}}/></div>
            <div><label style={{fontSize:13,color:T.MUTED,display:"block",marginBottom:6}}>Short break: <strong style={{color:T.TEXT}}>{breakMin} min</strong></label><input type="range" min={1} max={15} step={1} value={breakMin} onChange={e=>setBreakMin(Number(e.target.value))} style={{width:"100%"}}/></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── HABITS ───────────────────────────────────────────────────
function Habits({data,update,todayStr,T}){
  const [name,setName]=useState("");const [ci,setCi]=useState(0);
  const add=()=>{if(!name.trim())return;update(prev=>({...prev,habits:[...prev.habits,{id:uid(),name:name.trim(),color:HABIT_COLORS[ci],log:[]}]}));setName("");};
  const last7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toISOString().split("T")[0];});
  const toggleDay=(hid,ds)=>update(prev=>({...prev,habits:prev.habits.map(h=>{if(h.id!==hid)return h;const log=h.log||[];return log.includes(ds)?{...h,log:log.filter(d=>d!==ds)}:{...h,log:[...log,ds]};})}));
  const streak=h=>{let s=0;const t=new Date();for(let i=0;i<365;i++){const d=new Date(t);d.setDate(t.getDate()-i);if((h.log||[]).includes(d.toISOString().split("T")[0]))s++;else break;}return s;};
  return(
    <div>
      <PageTitle T={T} title="Habits" subtitle="Build consistency daily"/>
      <div style={{display:"grid",gridTemplateColumns:"260px 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>New Habit</div>
          <Inp T={T} placeholder="Habit name" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} style={{marginBottom:10}}/>
          <div style={{display:"flex",gap:6,marginBottom:14}}>{HABIT_COLORS.map((c,i)=><button key={c} onClick={()=>setCi(i)} style={{width:22,height:22,borderRadius:"50%",background:c,border:ci===i?`3px solid ${T.TEXT}`:"3px solid transparent",cursor:"pointer"}}/>)}</div>
          <Btn T={T} onClick={add} style={{width:"100%"}}>Add Habit</Btn>
        </Card>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,paddingLeft:8}}>
            <div style={{width:180}}/>
            {last7.map(d=><div key={d} style={{width:32,textAlign:"center",fontSize:11,color:T.MUTED,fontWeight:600}}>{new Date(d+"T12:00:00").toLocaleDateString("en",{weekday:"short"})[0]}</div>)}
          </div>
          {data.habits.length===0?<Card T={T}><p style={{color:T.MUTED,margin:0}}>No habits yet!</p></Card>
            :data.habits.map(h=>{
            const doneToday=(h.log||[]).includes(todayStr);const s=streak(h);
            return(
              <div key={h.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,background:T.CARD,borderRadius:12,border:`1px solid ${T.BORDER}`,padding:"0.7rem 1rem"}}>
                <div style={{width:10,height:10,borderRadius:"50%",background:h.color,flexShrink:0}}/>
                <div style={{width:160,fontSize:14,fontWeight:500,color:T.TEXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.name}</div>
                {last7.map(d=>{const done=(h.log||[]).includes(d);return(
                  <button key={d} onClick={()=>toggleDay(h.id,d)} style={{width:30,height:30,borderRadius:8,flexShrink:0,background:done?h.color:T.BG,border:`1px solid ${done?h.color:T.BORDER}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
                    {done&&<i className="ti ti-check" style={{fontSize:13,color:"#fff"}}/>}
                  </button>
                );})}
                <span style={{fontSize:12,color:T.MUTED,minWidth:55,textAlign:"right"}}>🔥 {s}d</span>
                <button onClick={()=>toggleDay(h.id,todayStr)} style={{padding:"0.3rem 0.8rem",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'Outfit',sans-serif",background:doneToday?h.color:T.BG,color:doneToday?"#fff":T.MUTED}}>{doneToday?"Done ✓":"Mark"}</button>
                <button onClick={()=>update(prev=>({...prev,habits:prev.habits.filter(x=>x.id!==h.id)}))} style={{background:"none",border:"none",cursor:"pointer",color:"#fca5a5"}}><i className="ti ti-trash" style={{fontSize:15}}/></button>
              </div>
            );})}
        </div>
      </div>
    </div>
  );
}

// ─── JOURNAL ──────────────────────────────────────────────────
function Journal({data,update,T}){
  const [content,setContent]=useState("");const [mood,setMood]=useState("😊");const [viewId,setViewId]=useState(null);
  const moods=["😊","😐","😔","😤","🤩","😰","😴"];
  const save=()=>{
    if(!content.trim())return;
    const e={id:uid(),content,mood,ts:Date.now(),date:new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})};
    update(prev=>({...prev,journalEntries:[e,...(prev.journalEntries||[])]}));setContent("");
  };
  const entries=data.journalEntries||[];const viewing=viewId?entries.find(e=>e.id===viewId):null;
  return(
    <div>
      <PageTitle T={T} title="Journal" subtitle="Reflect and capture your thoughts"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>New Entry</div>
          <div style={{display:"flex",gap:8,marginBottom:12}}>{moods.map(m=><button key={m} onClick={()=>setMood(m)} style={{fontSize:22,background:mood===m?T.PINK+"22":"transparent",border:mood===m?`2px solid ${T.PINK}`:"2px solid transparent",borderRadius:8,padding:"3px 7px",cursor:"pointer"}}>{m}</button>)}</div>
          <Tarea T={T} placeholder="What's on your mind today?" rows={9} value={content} onChange={e=>setContent(e.target.value)}/>
          <Btn T={T} onClick={save} style={{marginTop:12,width:"100%"}}>Save Entry</Btn>
        </Card>
        <div style={{maxHeight:"70vh",overflowY:"auto"}}>
          {viewing?(
            <Card T={T}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                <span style={{fontSize:13,color:T.MUTED}}><span style={{fontSize:20}}>{viewing.mood}</span> {viewing.date}</span>
                <button onClick={()=>setViewId(null)} style={{background:"none",border:"none",cursor:"pointer",color:T.MUTED}}><i className="ti ti-x" style={{fontSize:18}}/></button>
              </div>
              <p style={{whiteSpace:"pre-wrap",fontSize:14,color:T.TEXT,lineHeight:1.8,margin:0}}>{viewing.content}</p>
            </Card>
          ):entries.length===0?<Card T={T}><p style={{color:T.MUTED,margin:0}}>No journal entries yet!</p></Card>
            :entries.map(e=>(
            <div key={e.id} onClick={()=>setViewId(e.id)} style={{background:T.CARD,borderRadius:12,border:`1px solid ${T.BORDER}`,padding:"0.9rem 1rem",marginBottom:8,cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{fontSize:20}}>{e.mood}</span><span style={{fontSize:12,color:T.MUTED}}>{e.date}</span></div>
              <p style={{margin:0,fontSize:13,color:T.MUTED,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{e.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── ANALYTICS + EXPORT ───────────────────────────────────────
function Analytics({data,T}){
  const todayStr=new Date().toISOString().split("T")[0];
  const totalTasks=data.tasks.length;const doneTasks=data.tasks.filter(t=>t.done).length;
  const totalSolved=(data.placementPrep||[]).filter(p=>p.done).length;
  const totalHabits=data.habits.length;
  const habitsToday=data.habits.filter(h=>(h.log||[]).includes(todayStr)).length;
  const totalHours=(data.studyHours||[]).reduce((a,b)=>a+(b.hours||0),0);
  const journalCount=(data.journalEntries||[]).length;
  const pomCount=data.pomodoroSessions||0;

  const metrics=[
    {label:"Total study hours",value:totalHours.toFixed(1)+"h",icon:"ti-clock"},
    {label:"Tasks completed",value:`${doneTasks}/${totalTasks}`,icon:"ti-checkbox"},
    {label:"Coding problems",value:`${totalSolved}`,icon:"ti-code"},
    {label:"Pomodoros done",value:pomCount,icon:"ti-player-play"},
    {label:"Journal entries",value:journalCount,icon:"ti-notebook"},
    {label:"Habits today",value:`${habitsToday}/${totalHabits}`,icon:"ti-flame"},
  ];

  const last14=Array.from({length:14},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-13+i);
    const ds=d.toISOString().split("T")[0];
    const found=(data.studyHours||[]).find(s=>s.date===ds);
    return{label:d.toLocaleDateString("en",{month:"short",day:"numeric"}),hours:found?.hours||0};
  });
  const maxH=Math.max(...last14.map(d=>d.hours),1);

  const subjectCompletion=Object.entries(
    data.academics.reduce((map,a)=>{
      if(!map[a.subject])map[a.subject]={total:0,done:0};
      map[a.subject].total++;if(a.status==="completed")map[a.subject].done++;return map;
    },{})
  ).map(([subject,v])=>({subject,pct:Math.round((v.done/v.total)*100)}));

  // Export to CSV
  const exportCSV=()=>{
    const rows=[["Date","Study Hours"],...(data.studyHours||[]).map(s=>[s.date,s.hours])];
    const taskRows=[["",""],["Task","Date","Subject","Priority","Done"],...data.tasks.map(t=>[t.title,t.date,t.subject,t.priority,t.done?"Yes":"No"])];
    const all=[...rows,...taskRows];
    const csv=all.map(r=>r.join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download="auro_study_data.csv";a.click();URL.revokeObjectURL(url);
  };

  // Export to JSON
  const exportJSON=()=>{
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download="auro_study_backup.json";a.click();URL.revokeObjectURL(url);
  };

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"1.5rem"}}>
        <div>
          <h1 style={{fontSize:26,fontWeight:700,color:T.TEXT,margin:0}}>Analytics</h1>
          <p style={{color:T.MUTED,margin:"4px 0 0",fontSize:14}}>Your progress at a glance</p>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={exportCSV} style={{display:"flex",alignItems:"center",gap:6,padding:"0.5rem 1rem",borderRadius:10,border:`1px solid ${T.BORDER}`,background:T.CARD,color:T.TEXT,cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"'Outfit',sans-serif"}}>
            <i className="ti ti-table-export" style={{fontSize:16}}/> Export CSV
          </button>
          <button onClick={exportJSON} style={{display:"flex",alignItems:"center",gap:6,padding:"0.5rem 1rem",borderRadius:10,border:"none",background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"'Outfit',sans-serif"}}>
            <i className="ti ti-download" style={{fontSize:16}}/> Backup JSON
          </button>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        {metrics.map(m=>(
          <div key={m.label} style={{background:T.CARD,borderRadius:14,border:`1px solid ${T.BORDER}`,padding:"1rem 1.25rem"}}>
            <i className={`ti ${m.icon}`} style={{fontSize:20,color:T.PINK}}/>
            <div style={{fontSize:26,fontWeight:700,color:T.TEXT,margin:"4px 0 2px"}}>{m.value}</div>
            <div style={{fontSize:13,color:T.MUTED}}>{m.label}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Study hours — last 14 days</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:3,height:100}}>
            {last14.map((d,i)=>(
              <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                <div style={{width:"100%",borderRadius:"4px 4px 0 0",background:d.hours>0?`linear-gradient(180deg,${T.PINK},${T.LAVENDER}88)`:T.BORDER,height:Math.max((d.hours/maxH)*90,3)}}/>
                {i%2===0&&<span style={{fontSize:9,color:T.MUTED}}>{d.label.split(" ")[1]}</span>}
              </div>
            ))}
          </div>
        </Card>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:"1rem"}}>Academics progress</div>
          {subjectCompletion.length===0?<p style={{color:T.MUTED,fontSize:14,margin:0}}>No subjects tracked yet.</p>
            :subjectCompletion.map(s=>(
            <div key={s.subject} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontSize:13,color:T.TEXT,fontWeight:500}}>{s.subject}</span>
                <span style={{fontSize:13,color:T.MUTED}}>{s.pct}%</span>
              </div>
              <div style={{height:6,background:T.BG,borderRadius:4,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${s.pct}%`,background:`linear-gradient(90deg,${T.PINK},${T.LAVENDER})`,borderRadius:4}}/>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ─── FUN ZONE 🎉 ──────────────────────────────────────────────
const FUN_TABS=[
  {id:"plant",    icon:"🪴", label:"Study Plant"  },
  {id:"doodle",   icon:"🎨", label:"Doodle Pad"   },
  {id:"wheel",    icon:"🎯", label:"Spin Wheel"   },
  {id:"memory",   icon:"🃏", label:"Memory Game"  },
  {id:"snake",    icon:"🐍", label:"Snake"        },
  {id:"puzzle",   icon:"🔢", label:"2048"         },
  {id:"scramble", icon:"✏️", label:"Word Scramble"},
  {id:"quote",    icon:"💭", label:"Quotes"       },
];

const STUDY_QUOTES=[
  "The secret of getting ahead is getting started. — Mark Twain",
  "It always seems impossible until it's done. — Nelson Mandela",
  "Don't watch the clock; do what it does. Keep going. — Sam Levenson",
  "You don't have to be great to start, but you have to start to be great.",
  "Study hard, for the well is deep, and our brains are shallow.",
  "Education is the most powerful weapon you can use to change the world. — Nelson Mandela",
  "The beautiful thing about learning is nobody can take it away from you.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "Push yourself, because no one else is going to do it for you.",
  "Great things never came from comfort zones.",
];



function FunZone({data,T}){
  const [tab,setTab]=useState("plant");
  const [confetti,setConfetti]=useState([]);
  const burst=()=>{
    setConfetti(Array.from({length:24},(_,i)=>({id:i,x:Math.random()*100,color:["#e879a0","#a78bfa","#34d399","#fbbf24","#60a5fa","#fb923c"][i%6],delay:Math.random()*0.5,size:6+Math.random()*8})));
    setTimeout(()=>setConfetti([]),2000);
  };
  return(
    <div>
      <div style={{marginBottom:"1.5rem"}}>
        <h1 style={{fontSize:26,fontWeight:700,color:T.TEXT,margin:0}}>Fun Zone 🎉</h1>
        <p style={{color:T.MUTED,margin:"4px 0 0",fontSize:14}}>Take a break — you earned it!</p>
      </div>
      {/* Confetti overlay */}
      <div style={{position:"fixed",top:0,left:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:9999}}>
        {confetti.map(c=><div key={c.id} style={{position:"absolute",left:`${c.x}%`,top:"-20px",width:c.size,height:c.size,borderRadius:"3px",background:c.color,animation:`confettiFall 1.6s ${c.delay}s ease-in forwards`}}/>)}
      </div>
      <style>{`
        @keyframes confettiFall{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(105vh) rotate(900deg);opacity:0}}
        @keyframes sway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
        @keyframes grow{from{transform:scaleY(0);transform-origin:bottom}to{transform:scaleY(1);transform-origin:bottom}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes spinWheel{from{transform:rotate(0deg)}to{transform:rotate(var(--spin-to))}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
        @keyframes breatheIn{0%{transform:scale(1);opacity:0.7}100%{transform:scale(1.5);opacity:1}}
        @keyframes breatheOut{0%{transform:scale(1.5);opacity:1}100%{transform:scale(1);opacity:0.7}}
        @keyframes flipCard{0%{transform:rotateY(0deg)}100%{transform:rotateY(180deg)}}
      `}</style>

      {/* Tab bar */}
      <div style={{display:"flex",gap:6,marginBottom:20,flexWrap:"wrap"}}>
        {FUN_TABS.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{display:"flex",alignItems:"center",gap:6,padding:"0.5rem 1rem",borderRadius:20,border:"none",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"'Outfit',sans-serif",background:tab===t.id?`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`:T.CARD,color:tab===t.id?"#fff":T.MUTED,border:tab===t.id?"none":`1px solid ${T.BORDER}`,transition:"all 0.2s"}}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab==="plant"    && <StudyPlant   data={data} T={T} burst={burst}/>}
      {tab==="doodle"   && <DoodlePad    T={T}/>}
      {tab==="wheel"    && <SpinWheel    data={data} T={T} burst={burst}/>}
      {tab==="memory"   && <MemoryGame   T={T} burst={burst}/>}
      {tab==="snake"    && <SnakeGame    T={T}/>}
      {tab==="puzzle"   && <Puzzle2048   T={T} burst={burst}/>}
      {tab==="scramble" && <WordScramble T={T} burst={burst}/>}
      {tab==="quote"    && <QuoteWall    T={T}/>}
    </div>
  );
}

// ── 🪴 STUDY PLANT ───────────────────────────────────────────
function StudyPlant({data,T,burst}){
  const totalHours=(data.studyHours||[]).reduce((a,b)=>a+(b.hours||0),0);
  const streak=calcStreak(data.studyHours||[]);
  // Plant level based on total hours
  const lvl=totalHours<2?0:totalHours<5?1:totalHours<10?2:totalHours<20?3:totalHours<40?4:5;
  const stages=["🌱","🌿","🪴","🌳","🌸","🌺"];
  const names=["Seedling","Sprout","Young Plant","Tree","Blooming","Flourishing!"];
  const msgs=["Start studying to grow your plant!","Great start! Keep going!","Looking healthy! Study more!","Strong and growing!","Almost fully bloomed!","Your plant is flourishing! 🎉"];
  const pct=lvl===5?100:Math.min(100,Math.round((totalHours/[0,2,5,10,20,40][Math.max(0,lvl)])*100));
  const nextMilestone=[2,5,10,20,40,Infinity][lvl];

  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <Card T={T} style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"2rem",background:`linear-gradient(180deg,${T.PINK}08,${T.LAVENDER}15)`}}>
        <div style={{fontSize:90,animation:"float 3s ease-in-out infinite",marginBottom:16}}>{stages[lvl]}</div>
        <div style={{fontWeight:700,fontSize:20,color:T.TEXT,marginBottom:4}}>{names[lvl]}</div>
        <div style={{fontSize:13,color:T.MUTED,marginBottom:20,textAlign:"center"}}>{msgs[lvl]}</div>
        <div style={{width:"100%",background:T.BORDER,borderRadius:20,height:14,overflow:"hidden",marginBottom:8}}>
          <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${T.PINK},${T.LAVENDER})`,borderRadius:20,transition:"width 1s ease"}}/>
        </div>
        <div style={{fontSize:12,color:T.MUTED}}>{totalHours.toFixed(1)}h studied{nextMilestone<Infinity?` · ${nextMilestone}h to next level`:""}</div>
        {lvl===5&&<button onClick={burst} style={{marginTop:12,padding:"0.4rem 1.2rem",borderRadius:20,border:"none",background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:"pointer",fontFamily:"'Outfit',sans-serif",fontWeight:600,fontSize:13}}>🎉 Celebrate!</button>}
      </Card>
      <Card T={T}>
        <div style={{fontWeight:600,color:T.TEXT,marginBottom:16}}>Your garden stats 🌿</div>
        {[
          {icon:"⏱",label:"Total hours watered",val:totalHours.toFixed(1)+"h"},
          {icon:"🔥",label:"Current streak",val:`${streak} days`},
          {icon:"🌱",label:"Plant stage",val:`${lvl+1}/6 — ${names[lvl]}`},
          {icon:"📚",label:"Topics completed",val:data.academics.filter(a=>a.status==="completed").length},
          {icon:"💻",label:"Problems solved",val:(data.placementPrep||[]).filter(p=>p.done).length},
          {icon:"🍅",label:"Pomodoros done",val:data.pomodoroSessions||0},
        ].map(s=>(
          <div key={s.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"0.55rem 0",borderBottom:`1px solid ${T.BORDER}`}}>
            <span style={{fontSize:13,color:T.MUTED}}>{s.icon} {s.label}</span>
            <span style={{fontWeight:700,color:T.PINK}}>{s.val}</span>
          </div>
        ))}
        <div style={{marginTop:14,padding:"0.75rem",background:T.LAVENDER+"22",borderRadius:12,fontSize:13,color:T.TEXT,lineHeight:1.6}}>
          💡 <strong>Tip:</strong> Log study hours on the dashboard to grow your plant. Every hour counts!
        </div>
      </Card>
    </div>
  );
}

// ── 🎨 DOODLE PAD ─────────────────────────────────────────────
function DoodlePad({T}){
  const canvasRef=useRef(null);
  const drawing=useRef(false);
  const [color,setColor]=useState("#e879a0");
  const [size,setSize]=useState(4);
  const [tool,setTool]=useState("pen"); // pen | eraser
  const colors=["#e879a0","#a78bfa","#34d399","#fbbf24","#60a5fa","#f87171","#fb923c","#000000","#ffffff"];

  const getPos=(e,canvas)=>{
    const r=canvas.getBoundingClientRect();
    const src=e.touches?e.touches[0]:e;
    return{x:src.clientX-r.left,y:src.clientY-r.top};
  };
  const start=e=>{
    drawing.current=true;
    const c=canvasRef.current;const ctx=c.getContext("2d");
    const {x,y}=getPos(e,c);
    ctx.beginPath();ctx.moveTo(x,y);
  };
  const move=e=>{
    if(!drawing.current)return;
    e.preventDefault();
    const c=canvasRef.current;const ctx=c.getContext("2d");
    const {x,y}=getPos(e,c);
    ctx.lineTo(x,y);
    ctx.strokeStyle=tool==="eraser"?"#fff":color;
    ctx.lineWidth=tool==="eraser"?size*4:size;
    ctx.lineCap="round";ctx.lineJoin="round";
    ctx.stroke();
  };
  const stop=()=>{drawing.current=false;};
  const clear=()=>{const c=canvasRef.current;c.getContext("2d").clearRect(0,0,c.width,c.height);};
  const download=()=>{
    const a=document.createElement("a");a.href=canvasRef.current.toDataURL("image/png");a.download="auro-doodle.png";a.click();
  };

  return(
    <Card T={T} style={{padding:"1.25rem"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12,flexWrap:"wrap"}}>
        <span style={{fontWeight:600,color:T.TEXT}}>🎨 Doodle Pad</span>
        <div style={{display:"flex",gap:4}}>
          {colors.map(c=><button key={c} onClick={()=>{setColor(c);setTool("pen");}} style={{width:22,height:22,borderRadius:"50%",background:c,border:color===c&&tool==="pen"?`3px solid ${T.TEXT}`:`1px solid ${T.BORDER}`,cursor:"pointer"}}/>)}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginLeft:4}}>
          <span style={{fontSize:12,color:T.MUTED}}>Size</span>
          <input type="range" min={1} max={20} value={size} onChange={e=>setSize(Number(e.target.value))} style={{width:70}}/>
          <span style={{fontSize:12,color:T.TEXT,minWidth:16}}>{size}</span>
        </div>
        <button onClick={()=>setTool(t=>t==="eraser"?"pen":"eraser")} style={{padding:"0.3rem 0.8rem",borderRadius:8,border:`1px solid ${T.BORDER}`,background:tool==="eraser"?T.PINK+"22":T.BG,color:tool==="eraser"?T.PINK:T.MUTED,cursor:"pointer",fontSize:13,fontFamily:"'Outfit',sans-serif"}}>
          {tool==="eraser"?"✏️ Pen":"🧹 Eraser"}
        </button>
        <button onClick={clear} style={{padding:"0.3rem 0.8rem",borderRadius:8,border:`1px solid ${T.BORDER}`,background:T.BG,color:T.MUTED,cursor:"pointer",fontSize:13,fontFamily:"'Outfit',sans-serif"}}>🗑 Clear</button>
        <button onClick={download} style={{padding:"0.3rem 0.8rem",borderRadius:8,border:"none",background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:"pointer",fontSize:13,fontFamily:"'Outfit',sans-serif",fontWeight:600}}>💾 Save</button>
      </div>
      <canvas ref={canvasRef} width={820} height={420}
        style={{width:"100%",height:420,borderRadius:12,border:`1px solid ${T.BORDER}`,background:"#fff",cursor:tool==="eraser"?"cell":"crosshair",touchAction:"none"}}
        onMouseDown={start} onMouseMove={move} onMouseUp={stop} onMouseLeave={stop}
        onTouchStart={start} onTouchMove={move} onTouchEnd={stop}
      />
    </Card>
  );
}

// ── 🎯 SPIN WHEEL ─────────────────────────────────────────────
function SpinWheel({data,T,burst}){
  const [spinning,setSpinning]=useState(false);
  const [result,setResult]=useState(null);
  const [angle,setAngle]=useState(0);
  const [customItem,setCustomItem]=useState("");
  const defaultItems=["DSA Practice","Read Notes","Watch Lecture","Revise Formulas","Past Papers","Breaks & Walk","Quiz Yourself","Mind Map"];
  const subjectItems=data.academics.slice(0,4).map(a=>a.subject);
  const [items,setItems]=useState([...new Set([...subjectItems,...defaultItems])].slice(0,8));

  const addItem=()=>{
    if(!customItem.trim()||items.length>=10)return;
    setItems(prev=>[...prev,customItem.trim()]);setCustomItem("");
  };
  const removeItem=i=>setItems(prev=>prev.filter((_,idx)=>idx!==i));

  const spin=()=>{
    if(spinning||items.length<2)return;
    setSpinning(true);setResult(null);
    const extraSpins=5+Math.floor(Math.random()*5);
    const picked=Math.floor(Math.random()*items.length);
    const sliceDeg=360/items.length;
    const targetAngle=angle+extraSpins*360+(360-picked*sliceDeg-sliceDeg/2);
    setAngle(targetAngle);
    setTimeout(()=>{setResult(items[picked]);setSpinning(false);burst();},4000);
  };

  const n=items.length;
  const sliceDeg=360/n;
  const wheelColors=["#e879a0","#a78bfa","#34d399","#fbbf24","#60a5fa","#f87171","#fb923c","#06b6d4","#8b5cf6","#10b981"];
  const R=130,cx=150,cy=150;

  const slicePath=(i)=>{
    const a1=((i*sliceDeg)-90)*Math.PI/180;
    const a2=(((i+1)*sliceDeg)-90)*Math.PI/180;
    const x1=cx+R*Math.cos(a1),y1=cy+R*Math.sin(a1);
    const x2=cx+R*Math.cos(a2),y2=cy+R*Math.sin(a2);
    return `M${cx},${cy} L${x1},${y1} A${R},${R} 0 0,1 ${x2},${y2} Z`;
  };
  const labelPos=(i)=>{
    const a=((i*sliceDeg+sliceDeg/2)-90)*Math.PI/180;
    return{x:cx+(R*0.65)*Math.cos(a),y:cy+(R*0.65)*Math.sin(a),angle:(i*sliceDeg+sliceDeg/2)};
  };

  return(
    <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:20,alignItems:"start"}}>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
        {/* Pointer */}
        <div style={{position:"relative",width:300,height:300}}>
          <div style={{position:"absolute",top:-12,left:"50%",transform:"translateX(-50%)",zIndex:2,fontSize:24,filter:"drop-shadow(0 2px 4px rgba(0,0,0,0.3))"}}>▼</div>
          <svg width={300} height={300} style={{transform:`rotate(${angle}deg)`,transition:spinning?"transform 4s cubic-bezier(0.17,0.67,0.12,0.99)":"none"}}>
            {items.map((_,i)=>{
              const lp=labelPos(i);
              const txt=items[i].length>10?items[i].slice(0,10)+"…":items[i];
              return(
                <g key={i}>
                  <path d={slicePath(i)} fill={wheelColors[i%wheelColors.length]} stroke="#fff" strokeWidth={2}/>
                  <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle"
                    transform={`rotate(${lp.angle},${lp.x},${lp.y})`}
                    style={{fontSize:9,fontWeight:700,fill:"#fff",fontFamily:"Outfit",pointerEvents:"none"}}>{txt}</text>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={18} fill="#fff" stroke="#e879a0" strokeWidth={3}/>
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" style={{fontSize:14,fill:"#e879a0",fontWeight:700}}>🎯</text>
          </svg>
        </div>
        <button onClick={spin} disabled={spinning||items.length<2} style={{padding:"0.7rem 2rem",borderRadius:20,border:"none",background:spinning?`${T.MUTED}`:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:spinning?"not-allowed":"pointer",fontSize:15,fontWeight:700,fontFamily:"'Outfit',sans-serif",transition:"all 0.2s"}}>
          {spinning?"Spinning…":"🎯 Spin!"}
        </button>
        {result&&<div style={{padding:"0.75rem 1.5rem",background:`linear-gradient(135deg,${T.PINK}22,${T.LAVENDER}33)`,borderRadius:14,textAlign:"center",border:`2px solid ${T.PINK}`}}>
          <div style={{fontSize:12,color:T.MUTED,marginBottom:2}}>You should study:</div>
          <div style={{fontSize:18,fontWeight:700,color:T.PINK}}>{result} 🎉</div>
        </div>}
      </div>
      <Card T={T}>
        <div style={{fontWeight:600,color:T.TEXT,marginBottom:12}}>Wheel items ({items.length}/10)</div>
        <div style={{display:"flex",gap:8,marginBottom:12}}>
          <Inp T={T} placeholder="Add custom item…" value={customItem} onChange={e=>setCustomItem(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addItem()} style={{flex:1}}/>
          <Btn T={T} onClick={addItem}>Add</Btn>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:300,overflowY:"auto"}}>
          {items.map((item,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"0.5rem 0.75rem",background:T.BG,borderRadius:10,border:`1px solid ${T.BORDER}`}}>
              <div style={{width:12,height:12,borderRadius:"50%",background:wheelColors[i%wheelColors.length],flexShrink:0}}/>
              <span style={{flex:1,fontSize:13,color:T.TEXT}}>{item}</span>
              <button onClick={()=>removeItem(i)} style={{background:"none",border:"none",cursor:"pointer",color:"#fca5a5",fontSize:14}}>✕</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ── 🃏 MEMORY GAME (fixed) ────────────────────────────────────
const ALL_EMOJIS=["📚","🎯","💡","⏰","🏆","🧠","🎨","🔥","🌟","💻","🎵","🌈","🦋","🍀","⚡","🎪"];
function makeBoard(){
  const pairs=[...ALL_EMOJIS.slice(0,8),...ALL_EMOJIS.slice(0,8)]; // exactly 8 pairs = 16 cards
  return pairs.sort(()=>Math.random()-0.5).map((e,i)=>({id:i,emoji:e,flipped:false,matched:false}));
}

function MemoryGame({T,burst}){
  const [cards,setCards]=useState(makeBoard);
  const [flipped,setFlipped]=useState([]);
  const [moves,setMoves]=useState(0);
  const [won,setWon]=useState(false);
  const [time,setTime]=useState(0);
  const [running,setRunning]=useState(false);
  const timerRef=useRef(null);

  useEffect(()=>{
    if(running){timerRef.current=setInterval(()=>setTime(t=>t+1),1000);}
    else clearInterval(timerRef.current);
    return()=>clearInterval(timerRef.current);
  },[running]);

  const flip=(id)=>{
    if(flipped.length===2||won)return;
    const card=cards.find(c=>c.id===id);
    if(!card||card.flipped||card.matched)return;
    if(!running)setRunning(true);
    const newFlipped=[...flipped,id];
    setCards(prev=>prev.map(c=>c.id===id?{...c,flipped:true}:c));
    setFlipped(newFlipped);
    if(newFlipped.length===2){
      setMoves(m=>m+1);
      const [a,b]=newFlipped.map(fid=>cards.find(c=>c.id===fid));
      if(a.emoji===b.emoji){
        setTimeout(()=>{
          setCards(prev=>prev.map(c=>newFlipped.includes(c.id)?{...c,matched:true}:c));
          setFlipped([]);
          const allDone=cards.filter(c=>!newFlipped.includes(c.id)).every(c=>c.matched);
          if(allDone||(cards.filter(c=>c.matched).length+2)===cards.length){setRunning(false);setWon(true);burst();}
        },400);
      } else {
        setTimeout(()=>{setCards(prev=>prev.map(c=>newFlipped.includes(c.id)?{...c,flipped:false}:c));setFlipped([]);},800);
      }
    }
  };

  const reset=()=>{setCards(makeBoard());setFlipped([]);setMoves(0);setWon(false);setTime(0);setRunning(false);};
  const mm=String(Math.floor(time/60)).padStart(2,"0"),ss=String(time%60).padStart(2,"0");

  return(
    <Card T={T}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <div style={{fontWeight:600,color:T.TEXT,fontSize:15}}>🃏 Memory Game</div>
        <div style={{display:"flex",gap:16,alignItems:"center"}}>
          <span style={{fontSize:13,color:T.MUTED}}>Moves: <strong style={{color:T.TEXT}}>{moves}</strong></span>
          <span style={{fontSize:13,color:T.MUTED}}>Time: <strong style={{color:T.TEXT}}>{mm}:{ss}</strong></span>
          <Btn T={T} variant="ghost" onClick={reset}>🔄 Reset</Btn>
        </div>
      </div>
      {won&&<div style={{padding:"0.75rem",background:`linear-gradient(135deg,${T.PINK}22,${T.LAVENDER}33)`,borderRadius:12,textAlign:"center",marginBottom:16,border:`2px solid ${T.PINK}`}}>
        <div style={{fontSize:20,fontWeight:700,color:T.PINK}}>🎉 You won in {moves} moves & {mm}:{ss}!</div>
        <button onClick={reset} style={{marginTop:8,padding:"0.4rem 1.2rem",borderRadius:20,border:"none",background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:"pointer",fontFamily:"'Outfit',sans-serif",fontWeight:600,fontSize:13}}>Play Again</button>
      </div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(8,1fr)",gap:8}}>
        {cards.map(c=>(
          <div key={c.id} onClick={()=>flip(c.id)} style={{
            aspectRatio:"1",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:22,cursor:c.matched?"default":"pointer",
            background:c.matched?T.LAVENDER+"44":c.flipped?T.PINK+"22":T.BG,
            border:`2px solid ${c.matched?T.LAVENDER:c.flipped?T.PINK:T.BORDER}`,
            transition:"all 0.2s",transform:c.flipped||c.matched?"none":"scale(0.95)",
            boxShadow:c.flipped&&!c.matched?`0 4px 12px ${T.PINK}44`:"none"
          }}>
            {(c.flipped||c.matched)?c.emoji:"❓"}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── 🐍 SNAKE GAME ────────────────────────────────────────────
const COLS=20,ROWS=16,CELL=22;
function SnakeGame({T}){
  const [snake,setSnake]=useState([[10,8],[9,8],[8,8]]);
  const [dir,setDir]=useState([1,0]);
  const [food,setFood]=useState([15,8]);
  const [running,setRunning]=useState(false);
  const [dead,setDead]=useState(false);
  const [score,setScore]=useState(0);
  const [best,setBest]=useState(0);
  const dirRef=useRef([1,0]);
  const snakeRef=useRef([[10,8],[9,8],[8,8]]);
  const foodRef=useRef([15,8]);
  const gameRef=useRef(null);

  const randFood=(s)=>{
    let f;
    do{f=[Math.floor(Math.random()*COLS),Math.floor(Math.random()*ROWS)];}
    while(s.some(([x,y])=>x===f[0]&&y===f[1]));
    return f;
  };

  useEffect(()=>{
    const onKey=(e)=>{
      const map={"ArrowUp":[0,-1],"ArrowDown":[0,1],"ArrowLeft":[-1,0],"ArrowRight":[1,0],"w":[0,-1],"s":[0,1],"a":[-1,0],"d":[1,0]};
      const nd=map[e.key];
      if(!nd)return;
      e.preventDefault();
      const cd=dirRef.current;
      if(nd[0]===-cd[0]&&nd[1]===-cd[1])return; // no reverse
      dirRef.current=nd;setDir(nd);
    };
    window.addEventListener("keydown",onKey);
    return()=>window.removeEventListener("keydown",onKey);
  },[]);

  useEffect(()=>{
    if(!running)return;
    gameRef.current=setInterval(()=>{
      const s=snakeRef.current;const d=dirRef.current;const f=foodRef.current;
      const head=[s[0][0]+d[0],s[0][1]+d[1]];
      // wall collision
      if(head[0]<0||head[0]>=COLS||head[1]<0||head[1]>=ROWS||s.some(([x,y])=>x===head[0]&&y===head[1])){
        clearInterval(gameRef.current);setRunning(false);setDead(true);
        setBest(b=>Math.max(b,s.length-3));return;
      }
      const ate=head[0]===f[0]&&head[1]===f[1];
      const newSnake=ate?[head,...s]:[head,...s.slice(0,-1)];
      const newFood=ate?randFood(newSnake):f;
      snakeRef.current=newSnake;foodRef.current=newFood;
      setSnake([...newSnake]);setFood(newFood);
      if(ate)setScore(sc=>sc+10);
    },130);
    return()=>clearInterval(gameRef.current);
  },[running]);

  const reset=()=>{
    const s=[[10,8],[9,8],[8,8]];const f=[15,8];
    snakeRef.current=s;foodRef.current=f;dirRef.current=[1,0];
    setSnake(s);setFood(f);setDir([1,0]);setDead(false);setScore(0);setRunning(false);
  };

  const grid=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>{
    if(snake[0][0]===x&&snake[0][1]===y)return"head";
    if(snake.some(([sx,sy],i)=>i>0&&sx===x&&sy===y))return"body";
    if(food[0]===x&&food[1]===y)return"food";
    return"empty";
  }));

  const cellColor={head:T.PINK,body:T.LAVENDER,food:"#f59e0b",empty:T.BG};
  const dirs=[[[0,-1],"↑"],[[0,1],"↓"],[[-1,0],"←"],[[1,0],"→"]];

  return(
    <Card T={T}>
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:14,flexWrap:"wrap"}}>
        <span style={{fontWeight:700,fontSize:16,color:T.TEXT}}>🐍 Snake</span>
        <span style={{fontSize:13,color:T.MUTED}}>Score: <strong style={{color:T.PINK}}>{score}</strong></span>
        <span style={{fontSize:13,color:T.MUTED}}>Best: <strong style={{color:T.LAVENDER}}>{best}</strong></span>
        <span style={{fontSize:12,color:T.MUTED}}>Use Arrow keys or WASD</span>
        <div style={{marginLeft:"auto",display:"flex",gap:8}}>
          {!running&&!dead&&<Btn T={T} onClick={()=>setRunning(true)}>▶ Start</Btn>}
          {running&&<Btn T={T} variant="ghost" onClick={()=>setRunning(false)}>⏸ Pause</Btn>}
          {!running&&dead&&<Btn T={T} onClick={reset}>🔄 Restart</Btn>}
          {!dead&&running===false&&score>0&&<Btn T={T} variant="ghost" onClick={()=>setRunning(true)}>▶ Resume</Btn>}
        </div>
      </div>
      {dead&&<div style={{textAlign:"center",padding:"0.6rem",background:T.PINK+"22",borderRadius:10,marginBottom:10,color:T.PINK,fontWeight:700}}>💀 Game Over! Score: {score} — <button onClick={reset} style={{background:"none",border:"none",color:T.PINK,cursor:"pointer",fontWeight:700,fontFamily:"'Outfit',sans-serif"}}>Play again</button></div>}
      <div style={{display:"inline-block",border:`2px solid ${T.BORDER}`,borderRadius:10,overflow:"hidden",background:T.BG}}>
        {grid.map((row,y)=>(
          <div key={y} style={{display:"flex"}}>
            {row.map((cell,x)=>(
              <div key={x} style={{width:CELL,height:CELL,background:cellColor[cell],borderRadius:cell==="head"?6:cell==="food"?CELL:2,transition:"background 0.05s",display:"flex",alignItems:"center",justifyContent:"center",fontSize:cell==="food"?14:cell==="head"?12:0}}>
                {cell==="food"?"🍎":cell==="head"?"😮":""}
              </div>
            ))}
          </div>
        ))}
      </div>
      {/* Mobile D-pad */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,40px)",gridTemplateRows:"repeat(3,40px)",gap:4,marginTop:12}}>
        {[[null],[...dirs[0]],[null],[...dirs[2]],[null],[...dirs[3]],[null],[...dirs[1]],[null]].map((item,i)=>(
          <button key={i} onClick={item[0]?()=>{const nd=item[0];const cd=dirRef.current;if(nd[0]===-cd[0]&&nd[1]===-cd[1])return;dirRef.current=nd;setDir(nd);}:undefined}
            style={{borderRadius:8,border:`1px solid ${T.BORDER}`,background:item[1]?T.CARD:T.BG,color:T.TEXT,cursor:item[1]?"pointer":"default",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",visibility:item[1]?"visible":"hidden"}}>
            {item[1]||""}
          </button>
        ))}
      </div>
    </Card>
  );
}

// ── 🔢 2048 PUZZLE ───────────────────────────────────────────
function newGrid(){const g=Array.from({length:4},()=>[0,0,0,0]);addTile(g);addTile(g);return g;}
function addTile(g){
  const empty=[];
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)if(g[r][c]===0)empty.push([r,c]);
  if(!empty.length)return;
  const [r,c]=empty[Math.floor(Math.random()*empty.length)];
  g[r][c]=Math.random()<0.9?2:4;
}
function slide(row){
  const r=row.filter(v=>v);
  for(let i=0;i<r.length-1;i++){if(r[i]===r[i+1]){r[i]*=2;r[i+1]=0;}}
  const merged=r.filter(v=>v);
  while(merged.length<4)merged.push(0);
  return merged;
}
function moveGrid(g,dir){
  let ng=g.map(r=>[...r]);let moved=false;
  if(dir==="left"){ng=ng.map(r=>{const s=slide(r);if(s.join()!==r.join())moved=true;return s;});}
  if(dir==="right"){ng=ng.map(r=>{const rev=slide([...r].reverse()).reverse();if(rev.join()!==r.join())moved=true;return rev;});}
  if(dir==="up"){
    for(let c=0;c<4;c++){const col=ng.map(r=>r[c]);const s=slide(col);s.forEach((v,r)=>{if(ng[r][c]!==v)moved=true;ng[r][c]=v;});}
  }
  if(dir==="down"){
    for(let c=0;c<4;c++){const col=ng.map(r=>r[c]).reverse();const s=slide(col).reverse();s.forEach((v,r)=>{if(ng[r][c]!==v)moved=true;ng[r][c]=v;});}
  }
  if(moved)addTile(ng);
  return{ng,moved};
}

function Puzzle2048({T,burst}){
  const [grid,setGrid]=useState(newGrid);
  const [score,setScore]=useState(0);
  const [best,setBest]=useState(0);
  const [won,setWon]=useState(false);
  const [over,setOver]=useState(false);

  const move=(dir)=>{
    if(over)return;
    setGrid(g=>{
      const{ng,moved}=moveGrid(g,dir);
      if(!moved)return g;
      const pts=ng.flat().reduce((a,v)=>a+v,0)-g.flat().reduce((a,v)=>a+v,0);
      setScore(s=>{const ns=s+pts;setBest(b=>Math.max(b,ns));return ns;});
      if(ng.flat().includes(2048)&&!won){setWon(true);burst();}
      const hasMove=ng.some((row,r)=>row.some((v,c)=>v===0||
        (c<3&&v===ng[r][c+1])||(r<3&&v===ng[r+1][c])));
      if(!hasMove)setOver(true);
      return ng;
    });
  };

  useEffect(()=>{
    const k=(e)=>{
      const m={"ArrowLeft":"left","ArrowRight":"right","ArrowUp":"up","ArrowDown":"down"};
      if(m[e.key]){e.preventDefault();move(m[e.key]);}
    };
    window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);
  },[over,won]);

  const reset=()=>{setGrid(newGrid());setScore(0);setWon(false);setOver(false);};

  const tileColor=(v)=>{
    if(v===0)return T.BG;
    const m={2:"#c084fc",4:"#a855f7",8:"#9333ea",16:"#7c3aed",32:"#e879a0",64:"#db2777",128:"#f59e0b",256:"#f97316",512:"#ef4444",1024:"#10b981",2048:"#06b6d4"};
    return m[v]||"#dc2626";
  };
  // Always white text on colored tiles so it works in both light and dark mode
  const tileText=(v)=>v===0?T.BORDER:"#ffffff";

  return(
    <Card T={T}>
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:16,flexWrap:"wrap"}}>
        <span style={{fontWeight:700,fontSize:16,color:T.TEXT}}>🔢 2048</span>
        <div style={{padding:"0.4rem 0.9rem",background:T.PINK+"22",borderRadius:10}}>
          <div style={{fontSize:10,color:T.MUTED,textTransform:"uppercase",letterSpacing:1}}>Score</div>
          <div style={{fontSize:18,fontWeight:700,color:T.PINK}}>{score}</div>
        </div>
        <div style={{padding:"0.4rem 0.9rem",background:T.LAVENDER+"22",borderRadius:10}}>
          <div style={{fontSize:10,color:T.MUTED,textTransform:"uppercase",letterSpacing:1}}>Best</div>
          <div style={{fontSize:18,fontWeight:700,color:T.LAVENDER}}>{best}</div>
        </div>
        <span style={{fontSize:12,color:T.MUTED}}>Arrow keys to move</span>
        <Btn T={T} variant="ghost" onClick={reset} style={{marginLeft:"auto"}}>🔄 New Game</Btn>
      </div>
      {(won||over)&&<div style={{textAlign:"center",padding:"0.75rem",background:won?T.LAVENDER+"33":T.PINK+"22",borderRadius:12,marginBottom:14,color:won?T.LAVENDER:T.PINK,fontWeight:700,fontSize:16}}>
        {won?"🎉 You reached 2048!":"💀 Game Over!"} <button onClick={reset} style={{background:"none",border:"none",color:"inherit",cursor:"pointer",fontWeight:700,fontFamily:"'Outfit',sans-serif",textDecoration:"underline"}}>Play again</button>
      </div>}
      <div style={{display:"inline-grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,background:T.BORDER,borderRadius:12,padding:8}}>
        {grid.flat().map((v,i)=>(
          <div key={i} style={{width:90,height:90,borderRadius:10,background:tileColor(v),display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:v>99?v>999?22:26:30,color:tileText(v),transition:"background 0.1s",boxShadow:v>=2048?"0 0 20px #f97316aa":v>=128?`0 2px 8px ${T.PINK}44`:"none"}}>
            {v||""}
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:8,marginTop:14}}>
        {[["←","left"],["↑","up"],["↓","down"],["→","right"]].map(([l,d])=>(
          <button key={d} onClick={()=>move(d)} style={{flex:1,padding:"0.5rem",borderRadius:10,border:`1px solid ${T.BORDER}`,background:T.CARD,color:T.TEXT,cursor:"pointer",fontSize:18,fontFamily:"'Outfit',sans-serif"}}>{l}</button>
        ))}
      </div>
    </Card>
  );
}

// ── ✏️ WORD SCRAMBLE ─────────────────────────────────────────
const WORD_LIST=[
  {word:"ALGORITHM",hint:"A step-by-step procedure for solving a problem"},
  {word:"RECURSION",hint:"A function that calls itself"},
  {word:"DATABASE",hint:"Organized collection of structured data"},
  {word:"VARIABLE",hint:"A container for storing data values"},
  {word:"FUNCTION",hint:"A reusable block of code"},
  {word:"NETWORK",hint:"A system of connected computers"},
  {word:"COMPILER",hint:"Converts source code to machine code"},
  {word:"ITERATOR",hint:"Used to traverse a collection"},
  {word:"POLYMORPHISM",hint:"OOP concept — many forms"},
  {word:"DEBUGGING",hint:"Finding and fixing errors in code"},
  {word:"INHERITANCE",hint:"OOP: child class gets parent properties"},
  {word:"BANDWIDTH",hint:"Data transfer capacity of a network"},
  {word:"FIBONACCI",hint:"Famous number sequence in nature"},
  {word:"ABSTRACTION",hint:"Hiding complex details, showing essentials"},
  {word:"HASHING",hint:"Mapping data to fixed-size values"},
  {word:"BINARY",hint:"Number system with only 0s and 1s"},
  {word:"SORTING",hint:"Arranging data in a specific order"},
  {word:"SYNTAX",hint:"Rules that define a programming language"},
  {word:"BOOLEAN",hint:"True or False data type"},
  {word:"EXCEPTION",hint:"An error caught at runtime"},
];

function scramble(w){return w.split("").sort(()=>Math.random()-0.5).join("");}

function WordScramble({T,burst}){
  const [idx,setIdx]=useState(()=>Math.floor(Math.random()*WORD_LIST.length));
  const [scr,setScr]=useState(()=>scramble(WORD_LIST[0].word));
  const [input,setInput]=useState("");
  const [result,setResult]=useState(null); // null | "correct" | "wrong"
  const [score,setScore]=useState(0);
  const [showHint,setShowHint]=useState(false);
  const [streak,setStreak]=useState(0);
  const used=useRef(new Set([0]));

  const load=(i)=>{
    let s=scramble(WORD_LIST[i].word);
    while(s===WORD_LIST[i].word)s=scramble(WORD_LIST[i].word);
    setScr(s);setIdx(i);setInput("");setResult(null);setShowHint(false);
  };

  const next=()=>{
    if(used.current.size>=WORD_LIST.length)used.current=new Set();
    let ni;do{ni=Math.floor(Math.random()*WORD_LIST.length);}while(used.current.has(ni));
    used.current.add(ni);load(ni);
  };

  const check=()=>{
    if(!input.trim())return;
    if(input.trim().toUpperCase()===WORD_LIST[idx].word){
      setResult("correct");setScore(s=>s+1);setStreak(s=>s+1);burst();
    }else{setResult("wrong");setStreak(0);}
  };

  const letters=scr.split("");

  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <Card T={T} style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"2rem",gap:16}}>
        <div style={{display:"flex",gap:8,marginBottom:4}}>
          {letters.map((l,i)=>(
            <div key={i} style={{width:38,height:46,borderRadius:10,background:`linear-gradient(135deg,${T.PINK}22,${T.LAVENDER}33)`,border:`2px solid ${T.PINK}44`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:20,color:T.TEXT}}>
              {l}
            </div>
          ))}
        </div>
        {showHint&&<div style={{padding:"0.5rem 1rem",background:T.LAVENDER+"22",borderRadius:10,fontSize:13,color:T.TEXT,textAlign:"center",fontStyle:"italic"}}>💡 {WORD_LIST[idx].hint}</div>}
        <div style={{display:"flex",gap:8,width:"100%"}}>
          <Inp T={T} placeholder="Type the word…" value={input} onChange={e=>setInput(e.target.value.toUpperCase())} onKeyDown={e=>e.key==="Enter"&&check()} style={{flex:1,textTransform:"uppercase",letterSpacing:2,fontWeight:700,fontSize:16,textAlign:"center"}} disabled={!!result}/>
        </div>
        {result&&(
          <div style={{padding:"0.75rem 1.5rem",borderRadius:12,background:result==="correct"?"#d1fae5":"#fee2e2",border:`2px solid ${result==="correct"?"#10b981":"#f87171"}`,textAlign:"center",width:"100%"}}>
            <div style={{fontWeight:700,color:result==="correct"?"#065f46":"#991b1b",fontSize:16}}>
              {result==="correct"?"🎉 Correct!":"❌ Nope! It was: "+WORD_LIST[idx].word}
            </div>
          </div>
        )}
        <div style={{display:"flex",gap:8,width:"100%"}}>
          {!result&&<Btn T={T} onClick={check} style={{flex:1}}>Check ✓</Btn>}
          {!result&&<Btn T={T} variant="ghost" onClick={()=>setShowHint(true)}>💡 Hint</Btn>}
          {result&&<Btn T={T} onClick={next} style={{flex:1}}>Next word →</Btn>}
        </div>
      </Card>
      <Card T={T}>
        <div style={{fontWeight:600,color:T.TEXT,marginBottom:16}}>Your stats</div>
        {[
          {icon:"✅",label:"Words solved",val:score},
          {icon:"🔥",label:"Current streak",val:streak},
          {icon:"📝",label:"Total words",val:WORD_LIST.length},
        ].map(s=>(
          <div key={s.label} style={{display:"flex",justifyContent:"space-between",padding:"0.6rem 0",borderBottom:`1px solid ${T.BORDER}`}}>
            <span style={{fontSize:13,color:T.MUTED}}>{s.icon} {s.label}</span>
            <span style={{fontWeight:700,color:T.PINK}}>{s.val}</span>
          </div>
        ))}
        <div style={{marginTop:16,fontWeight:600,color:T.TEXT,marginBottom:10}}>Word categories</div>
        {["DSA","OOP","Networking","General CS"].map((c,i)=>(
          <div key={c} style={{padding:"0.5rem 0.75rem",background:T.BG,borderRadius:8,marginBottom:6,fontSize:13,color:T.MUTED,display:"flex",justifyContent:"space-between"}}>
            <span>{c}</span><span style={{color:T.PINK}}>✓</span>
          </div>
        ))}
        <div style={{marginTop:12,padding:"0.75rem",background:T.PINK+"15",borderRadius:10,fontSize:13,color:T.TEXT,lineHeight:1.6}}>
          🧠 All words are CS/programming terms — studying while having fun!
        </div>
      </Card>
    </div>
  );
}

// ── 💭 QUOTE WALL ─────────────────────────────────────────────
function QuoteWall({T}){
  const [idx,setIdx]=useState(0);
  const [liked,setLiked]=useState(new Set());
  const [fav,setFav]=useState(false);
  const all=STUDY_QUOTES;
  const toggleLike=()=>setLiked(prev=>{const n=new Set(prev);n.has(idx)?n.delete(idx):n.add(idx);return n;});

  return(
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <Card T={T} style={{background:`linear-gradient(135deg,${T.PINK}10,${T.LAVENDER}20)`,minHeight:200,display:"flex",flexDirection:"column",justifyContent:"space-between"}}>
          <div style={{fontSize:40,marginBottom:8}}>💭</div>
          <p style={{fontSize:16,color:T.TEXT,lineHeight:1.8,fontStyle:"italic",margin:"0 0 16px",flex:1}}>"{all[idx]}"</p>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <button onClick={toggleLike} style={{background:"none",border:`1px solid ${T.BORDER}`,borderRadius:10,padding:"0.4rem 0.8rem",cursor:"pointer",fontSize:16,color:liked.has(idx)?"#e11d48":T.MUTED}}>{liked.has(idx)?"❤️":"🤍"}</button>
            <button onClick={()=>setIdx(i=>(i+1)%all.length)} style={{flex:1,padding:"0.4rem",borderRadius:10,border:"none",background:`linear-gradient(135deg,${T.PINK},${T.LAVENDER})`,color:"#fff",cursor:"pointer",fontFamily:"'Outfit',sans-serif",fontWeight:600,fontSize:13}}>Next quote →</button>
          </div>
        </Card>
        <Card T={T}>
          <div style={{fontWeight:600,color:T.TEXT,marginBottom:12}}>❤️ Liked quotes ({liked.size})</div>
          {liked.size===0?<p style={{color:T.MUTED,fontSize:13}}>Heart quotes to save them here!</p>
            :[...liked].map(i=><div key={i} style={{padding:"0.6rem",background:T.BG,borderRadius:10,marginBottom:6,fontSize:13,color:T.TEXT,fontStyle:"italic",border:`1px solid ${T.BORDER}`}}>"{all[i].slice(0,80)}{all[i].length>80?"…":""}"</div>)}
        </Card>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
        {all.map((q,i)=>(
          <div key={i} onClick={()=>setIdx(i)} style={{padding:"0.75rem",background:idx===i?T.PINK+"18":T.CARD,borderRadius:12,border:`1px solid ${idx===i?T.PINK:T.BORDER}`,cursor:"pointer",transition:"all 0.15s"}}>
            <p style={{fontSize:12,color:T.TEXT,margin:"0 0 6px",lineHeight:1.5,fontStyle:"italic"}}>"{q.slice(0,60)}{q.length>60?"…":""}"</p>
            {liked.has(i)&&<span style={{fontSize:12}}>❤️</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── TIMETABLE ────────────────────────────────────────────────
const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const HOURS=Array.from({length:14},(_,i)=>`${(i+7).toString().padStart(2,"0")}:00`); // 07:00–20:00
const SLOT_COLORS=["#e879a0","#a78bfa","#34d399","#fbbf24","#60a5fa","#f87171","#fb923c","#06b6d4"];

function Timetable({data,update,T}){
  const key="timetable";
  const tt=data[key]||{};
  const save=(d)=>update(prev=>({...prev,[key]:d}));

  const [form,setForm]=useState({day:"Monday",hour:"07:00",subject:"",type:"Lecture",duration:1,color:SLOT_COLORS[0]});
  const [hover,setHover]=useState(null);
  const types=["Lecture","Lab","Self-study","Tutorial","Revision","Break"];

  const slotKey=(day,hour)=>`${day}__${hour}`;

  const addSlot=()=>{
    if(!form.subject.trim())return;
    const nd={...tt};
    for(let i=0;i<form.duration;i++){
      const hIdx=HOURS.indexOf(form.hour)+i;
      if(hIdx>=HOURS.length)break;
      nd[slotKey(form.day,HOURS[hIdx])]={subject:form.subject,type:form.type,color:form.color,isStart:i===0,duration:form.duration};
    }
    save(nd);setForm(f=>({...f,subject:""}));
  };

  const removeSlot=(day,hour)=>{
    const slot=tt[slotKey(day,hour)];if(!slot)return;
    const nd={...tt};
    // remove all hours of this slot
    const startIdx=HOURS.indexOf(hour);
    for(let i=0;i<(slot.duration||1);i++){
      const h=HOURS[startIdx+i];if(h)delete nd[slotKey(day,h)];
    }
    // find start
    for(let i=0;i<HOURS.length;i++){
      if(nd[slotKey(day,HOURS[i])]?.subject===slot.subject)delete nd[slotKey(day,HOURS[i])];
    }
    save(nd);
  };

  // collect subjects for legend
  const subjects=[...new Set(Object.values(tt).map(s=>s.subject))];

  return(
    <div>
      <PageTitle T={T} title="Timetable" subtitle="Plan your weekly schedule"/>
      <div style={{display:"grid",gridTemplateColumns:"260px 1fr",gap:16,alignItems:"start"}}>
        {/* Add slot form */}
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <Card T={T}>
            <div style={{fontWeight:600,color:T.TEXT,marginBottom:12}}>Add Time Slot</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <Sel T={T} value={form.day} onChange={e=>setForm({...form,day:e.target.value})}>
                {DAYS.map(d=><option key={d}>{d}</option>)}
              </Sel>
              <div style={{display:"flex",gap:8}}>
                <Sel T={T} value={form.hour} onChange={e=>setForm({...form,hour:e.target.value})} style={{flex:1}}>
                  {HOURS.map(h=><option key={h}>{h}</option>)}
                </Sel>
                <Sel T={T} value={form.duration} onChange={e=>setForm({...form,duration:Number(e.target.value)})} style={{flex:1}}>
                  {[1,2,3,4].map(n=><option key={n} value={n}>{n}h</option>)}
                </Sel>
              </div>
              <Inp T={T} placeholder="Subject / Activity" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/>
              <Sel T={T} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                {types.map(t=><option key={t}>{t}</option>)}
              </Sel>
              <div>
                <div style={{fontSize:12,color:T.MUTED,marginBottom:6}}>Color</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {SLOT_COLORS.map(c=><button key={c} onClick={()=>setForm({...form,color:c})} style={{width:24,height:24,borderRadius:"50%",background:c,border:form.color===c?`3px solid ${T.TEXT}`:"3px solid transparent",cursor:"pointer"}}/>)}
                </div>
              </div>
              <Btn T={T} onClick={addSlot}>+ Add Slot</Btn>
            </div>
          </Card>
          {subjects.length>0&&<Card T={T}>
            <div style={{fontWeight:600,color:T.TEXT,marginBottom:10}}>Subjects</div>
            {subjects.map(s=>{
              const slot=Object.values(tt).find(x=>x.subject===s);
              return(<div key={s} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                <div style={{width:12,height:12,borderRadius:3,background:slot?.color||T.PINK,flexShrink:0}}/>
                <span style={{fontSize:13,color:T.TEXT}}>{s}</span>
              </div>);
            })}
          </Card>}
        </div>

        {/* Grid */}
        <div style={{overflowX:"auto"}}>
          <div style={{minWidth:700}}>
            {/* Header */}
            <div style={{display:"grid",gridTemplateColumns:`60px repeat(${DAYS.length},1fr)`,gap:2,marginBottom:2}}>
              <div/>
              {DAYS.map(d=>(
                <div key={d} style={{textAlign:"center",fontSize:12,fontWeight:700,color:T.TEXT,padding:"0.5rem 0",background:T.CARD,borderRadius:8}}>
                  {d.slice(0,3)}
                </div>
              ))}
            </div>
            {/* Rows */}
            {HOURS.map(h=>(
              <div key={h} style={{display:"grid",gridTemplateColumns:`60px repeat(${DAYS.length},1fr)`,gap:2,marginBottom:2}}>
                <div style={{fontSize:11,color:T.MUTED,display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:8,fontWeight:600}}>{h}</div>
                {DAYS.map(d=>{
                  const slot=tt[slotKey(d,h)];
                  return(
                    <div key={d}
                      onMouseEnter={()=>setHover(slotKey(d,h))}
                      onMouseLeave={()=>setHover(null)}
                      onClick={()=>slot&&removeSlot(d,h)}
                      style={{
                        height:36,borderRadius:6,
                        background:slot?slot.color+"dd":T.BG,
                        border:`1px solid ${slot?slot.color:T.BORDER}`,
                        display:"flex",alignItems:"center",justifyContent:"center",
                        cursor:slot?"pointer":"default",
                        position:"relative",overflow:"hidden",
                        transition:"all 0.15s",
                        opacity:hover===slotKey(d,h)&&slot?0.75:1,
                      }}
                    >
                      {slot?.isStart&&<div style={{fontSize:10,fontWeight:700,color:"#fff",padding:"0 4px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",textShadow:"0 1px 2px rgba(0,0,0,0.4)"}}>
                        {slot.subject}
                      </div>}
                      {hover===slotKey(d,h)&&slot&&<div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:"#fff",fontWeight:700}}>✕</div>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p style={{fontSize:12,color:T.MUTED,marginTop:8}}>💡 Click on any filled slot to remove it.</p>
        </div>
      </div>
    </div>
  );
}
