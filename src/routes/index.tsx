import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BookOpen, LayoutDashboard, History, Timer, Target, Flame, Clock3, ArrowUpRight, Plus, Sparkles, CalendarDays, Bell, Search, Pencil, Trash2, Check, Play, Pause, RotateCcw, ChevronRight, ShieldCheck, GraduationCap } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SUBJECTS, STORAGE_KEY, dateKey, initialData, summarize, filterEntries, validateEntry, validateGoal, examMessage, type StudyData, type Subject, type Entry } from '@/lib/study';

export const Route = createFileRoute('/')({
  validateSearch: (raw: Record<string, unknown>): { q?: string; subject?: string; from?: string; to?: string } => ({
    ...(typeof raw['q'] === 'string' && raw['q'] ? { q: raw['q'] } : {}),
    ...(typeof raw['subject'] === 'string' && raw['subject'] ? { subject: raw['subject'] } : {}),
    ...(typeof raw['from'] === 'string' && raw['from'] ? { from: raw['from'] } : {}),
    ...(typeof raw['to'] === 'string' && raw['to'] ? { to: raw['to'] } : {}),
  }),
  head: () => ({ meta: [ { title: 'StudySprint — Smart Study Planner' }, { name: 'description', content: 'Build better study habits. Track your subjects, reach weekly goals, and find your next revision with StudySprint.' }, { property: 'og:title', content: 'StudySprint — Smart Study Planner' }, { property: 'og:description', content: 'Your study sessions, weekly goals and revision plan in one calm workspace.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' } ] }),
  component: StudySprint,
});
function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field">{label}<div className="date-field"><input type="date" aria-label={label} value={value} onChange={e => onChange(e.target.value)} /><Popover><PopoverTrigger asChild><button type="button" className="calendar-trigger" aria-label={`Open ${label} calendar`}><CalendarDays size={17}/></button></PopoverTrigger><PopoverContent className="w-auto p-0" align="end"><Calendar mode="single" selected={value ? new Date(`${value}T12:00:00`) : undefined} onSelect={d => onChange(d ? dateKey(d) : '')} className="pointer-events-auto" /></PopoverContent></Popover></div></label>;
}
function Panel({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) { return <section id={id} className={`panel ${className}`}>{children}</section>; }
function StudySprint() {
  const [today, setToday] = useState('');
  const [data, setData] = useState<StudyData>({ entries: [], goal: 10, exam: '' });
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [date, setDate] = useState('');
  const [subject, setSubject] = useState<Subject>('Maths');
  const [minutes, setMinutes] = useState('');
  const [confidence, setConfidence] = useState(3);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [goalInput, setGoalInput] = useState('10');
  const [goalError, setGoalError] = useState('');
  const [examInput, setExamInput] = useState('');
  const [examNotice, setExamNotice] = useState('');
  const [seconds, setSeconds] = useState(1500);
  const [running, setRunning] = useState(false);
  const [timerMessage, setTimerMessage] = useState('');
  const deadline = useRef(0);
  const formRef = useRef<HTMLElement>(null);
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  useEffect(() => {
    const now = dateKey(); setToday(now); setDate(now);
    let stored = initialData(now);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const parsed = JSON.parse(raw) as StudyData; if (Array.isArray(parsed.entries) && Number.isFinite(parsed.goal) && parsed.goal > 0 && typeof parsed.exam === 'string') stored = parsed; }
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch { setStorageError('Browser storage is unavailable. Changes may not remain after refresh.'); }
    setData(stored); setGoalInput(String(stored.goal)); setExamInput(stored.exam); setReady(true);
    const refreshDay = window.setInterval(() => setToday(dateKey()), 1000 * 30);
    return () => window.clearInterval(refreshDay);
  }, []);
  useEffect(() => {
    if (!running) return;
    const tick = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      if (left === 0) { setRunning(false); setSeconds(1500); setTimerMessage('Done! Take break'); }
      else setSeconds(left);
    }, 200);
    return () => window.clearInterval(tick);
  }, [running]);
  function save(next: StudyData) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setStorageError(''); } catch { setStorageError('Browser storage is unavailable. Changes may not remain after refresh.'); }
    setData(next);
  }
  const stats = summarize(data.entries, data.goal, today || '2000-01-01');
  const shown = filterEntries(data.entries, filters.q, filters.subject, filters.from, filters.to);
  const maxMinutes = Math.max(1, ...stats.chart.map(s => s.minutes));
  function add(e: FormEvent) {
    e.preventDefault(); const message = validateEntry(date, minutes, today); setError(message); setNotice(''); if (message) return;
    const entry: Entry = { id: editing ?? crypto.randomUUID(), date, subject, minutes: Number(minutes), confidence, order: editing ? (data.entries.find(e => e.id === editing)?.order ?? 0) : Math.max(0, ...data.entries.map(e => e.order)) + 1 };
    save({ ...data, entries: editing ? data.entries.map(e => e.id === editing ? entry : e) : [...data.entries, entry] });
    setNotice(editing ? 'Entry updated!' : 'Entry added!'); setMinutes(''); setEditing(null);
  }
  function edit(entry: Entry) { setEditing(entry.id); setDate(entry.date); setSubject(entry.subject); setMinutes(String(entry.minutes)); setConfidence(entry.confidence); setError(''); setNotice(''); formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function changeFilter(key: 'q' | 'subject' | 'from' | 'to', value: string) { void navigate({ to: '/', search: { ...filters, [key]: value || undefined }, replace: true, resetScroll: false }); }
  const prettyDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return <div className="app-shell">
    <aside className="sidebar"><a className="brand" href="#dashboard"><span className="brand-icon"><BookOpen size={25}/></span><span>StudySprint<small>Smart Study Planner</small></span></a><div className="nav-caption">YOUR WORKSPACE</div><nav><a className="active" href="#dashboard"><LayoutDashboard size={19}/>Overview</a><a href="#entry"><Plus size={19}/>Add study entry</a><a href="#history"><History size={19}/>Study history</a><a href="#focus"><Timer size={19}/>Focus timer</a></nav><div className="sidebar-note"><span className="note-icon"><GraduationCap size={25}/></span><h3>A little every day.<br/>A lot over time.</h3><p>Your next chapter starts with one study session.</p><span className="tiny-leaf">✧</span></div><div className="sidebar-bottom"><ShieldCheck size={17}/><span>Your study space, just for you.<small>Saved on this browser</small></span></div></aside>
    <div className="workspace"><header className="topbar"><span><span className="mobile-brand">StudySprint<small>Smart Study Planner</small></span><span className="breadcrumb">Workspace</span><ChevronRight size={14}/>Overview</span><span className="local-badge"><span/>Personal study space</span></header>
    <main id="dashboard"><div className="page-heading"><div><div className="eyebrow">SMALL STEPS. BIG PROGRESS.</div><h1>Make time for your future<span>.</span></h1><p>A clear picture of your studies. A smarter plan for what’s next.</p></div><div className="today"><CalendarDays size={17}/>{today ? prettyDate(today) : 'Your study dashboard'}</div></div>
    {storageError && <p className="error" role="alert">{storageError}</p>}
    <div className="stat-grid"><Panel className="stat"><span className="stat-icon green"><Clock3 size={19}/></span><span className="stat-label">Last 7 days</span><strong data-testid="total-time">{Math.floor(stats.minutes / 60)}h {stats.minutes % 60}m</strong><small>Today + previous 6 days</small></Panel><Panel className="stat"><span className="stat-icon blue"><BookOpen size={19}/></span><span className="stat-label">Total entries</span><strong data-testid="entry-count">{data.entries.length}<span className="unit"> sessions</span></strong><small>Every session counts</small></Panel><Panel className="stat"><span className="stat-icon amber"><Target size={19}/></span><span className="stat-label">Weekly goal</span><strong>{data.goal}h<span className="stat-percent">{stats.percentage}%</span></strong><div role="progressbar" aria-label="Weekly goal progress" aria-valuenow={Math.min(100, stats.percentage)} aria-valuemin={0} aria-valuemax={100} className="progress"><div style={{ width: `${Math.min(100, stats.percentage)}%` }}/></div><small>{stats.short === 0 ? 'Goal Achieved!' : `${stats.short.toFixed(1)} hours to go`}</small></Panel><Panel className="stat"><span className="stat-icon violet"><Flame size={19}/></span><span className="stat-label">Study streak</span><strong>{stats.streak}<span className="unit"> day{stats.streak === 1 ? '' : 's'}</span></strong><small data-testid="streak">Study Streak: {stats.streak} day(s)</small></Panel></div>
    <section className="alerts" aria-label="Smart alerts"><div className="alert-title"><Bell size={18}/><strong>A little nudge</strong><span>Smart alerts</span></div><p>{stats.goalMessage}</p>{stats.revision.map(message => <p key={message} className="revision"><span className="alert-dot"/>{message}</p>)}</section>
    <div className="content-grid"><div className="main-column"><section ref={formRef} id="entry" className="panel entry-panel"><div className="panel-heading"><div><h2><span className="heading-icon"><Plus size={19}/></span>Add Study Entry</h2><p>Turn your effort into progress. Log a session.</p></div><span className="section-badge">{editing ? 'EDITING SESSION' : 'LET’S STUDY'}</span></div><form onSubmit={add} noValidate><div className="form-grid"><DateField label="Date" value={date} onChange={setDate}/><label className="field">Subject<select aria-label="Subject" value={subject} onChange={e => setSubject(e.target.value as Subject)}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></label><label className="field">Minutes studied<input aria-label="Minutes studied" type="number" placeholder="e.g. 45" value={minutes} onChange={e => setMinutes(e.target.value)}/></label><div className="field">Confidence<span className="confidence-buttons" role="group" aria-label="Confidence">{[1,2,3,4,5].map(n => <button type="button" key={n} aria-label={`Confidence ${n}`} aria-pressed={confidence === n} className={confidence === n ? 'selected' : ''} onClick={() => setConfidence(n)}>{n}</button>)}</span><small>1 = lowest · 5 = highest</small></div></div>{error && <p className="error" role="alert">{error}</p>}{notice && <p className="success" role="status">{notice}</p>}<div className="form-bottom"><span><ShieldCheck size={14}/>Only you can see your entries</span><div>{editing && <button className="secondary-button" type="button" onClick={() => { setEditing(null); setMinutes(''); setError(''); }}>Cancel edit</button>}<button className="primary-button" type="submit" disabled={!ready}><Plus size={17}/>{editing ? 'Save Entry' : 'Add Entry'}</button></div></div></form></section>
    <Panel className="chart-panel"><div className="panel-heading"><div><h2>Subject Chart</h2><p>Where your time went in the last 7 days.</p></div><span className="plain-badge">Minutes studied</span></div>{stats.chart.length ? stats.chart.map(s => <div className="chart-row" key={s.subject}><div><span className={`subject-dot subject-${s.subject.toLowerCase()}`}/><strong>{s.subject}</strong><span>{s.minutes} min</span></div><div className="chart-track"><div className={`chart-fill subject-${s.subject.toLowerCase()}`} style={{ width: `${s.minutes / maxMinutes * 100}%` }}/></div></div>) : <p className="empty">No study time in the last 7 days</p>}<div className="weakest"><span className="weakest-icon"><ArrowUpRight size={19}/></span><div><small>A LITTLE EXTRA ATTENTION</small><p data-testid="weakest">{stats.weakest ? <><strong>{stats.weakest.subject}</strong><span>Lowest Confidence: {stats.weakest.confidence}</span></> : 'Add an entry to find your weakest subject'}</p></div></div></Panel>
    <Panel id="history" className="history-panel"><div className="panel-heading"><div><h2>History <span className="count-badge">{shown.length}</span></h2><p>Your effort, one session at a time.</p></div><History size={20} className="muted-icon"/></div><div className="filter-area"><h3>Filter</h3><div className="search-field"><Search size={17}/><input aria-label="Search subjects" placeholder="Search a subject…" value={filters.q ?? ''} onChange={e => changeFilter('q', e.target.value)}/></div><div className="filter-grid"><label className="field">Subject filter<select aria-label="Subject filter" value={filters.subject ?? ''} onChange={e => changeFilter('subject', e.target.value)}><option value="">All Subjects</option>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></label><DateField label="From Date" value={filters.from ?? ''} onChange={v => changeFilter('from', v)}/><DateField label="To Date" value={filters.to ?? ''} onChange={v => changeFilter('to', v)}/></div><button className="clear-button" type="button" onClick={() => void navigate({ to: '/', search: {}, replace: true, resetScroll: false })}><RotateCcw size={14}/>Clear Filter</button></div><div className="history-labels"><span>SUBJECT / DATE</span><span>STUDY TIME</span><span>CONFIDENCE</span><span>ACTIONS</span></div><div data-testid="history-list">{shown.length ? shown.map(e => <article className="history-row" key={e.id} data-testid="history-row"><div className="entry-subject"><span className={`subject-tile subject-${e.subject.toLowerCase()}`}><BookOpen size={19}/></span><div><strong>{e.subject}</strong><small>{prettyDate(e.date)}</small></div></div><span className="history-minutes">{e.minutes} min</span><span className="confidence-chip">Confidence {e.confidence}</span><div className="row-actions"><button aria-label={`Edit ${e.subject} entry`} onClick={() => edit(e)}><Pencil size={15}/><span>Edit</span></button><button aria-label={`Delete ${e.subject} entry`} className="delete" onClick={() => { save({ ...data, entries: data.entries.filter(item => item.id !== e.id) }); if (editing === e.id) { setEditing(null); setMinutes(''); } setNotice('Entry deleted!'); }}><Trash2 size={15}/><span>Delete</span></button></div></article>) : <div className="empty"><BookOpen size={26}/><p>No entries yet</p></div>}</div><div className="history-footer">{shown.length} of {data.entries.length} sessions<span><Check size={14}/>Saved in your browser</span></div></Panel></div>
    <div className="tools-column"><Panel className="coach-panel"><div className="coach-heading"><span><Sparkles size={20}/></span><span>YOUR PERSONAL STUDY GUIDE</span></div><h2>A smarter next step.</h2><p data-testid="coach">{stats.coach}</p><div className="coach-footer"><span className="live-dot"/>AI study coach · Based on your entries</div></Panel><Panel id="focus" className="timer-panel"><h2><Timer size={19}/>Focus Timer</h2><p>One task. No distractions. You’ve got this.</p><div className={`timer-ring ${running ? 'timer-active' : ''}`}><span data-testid="timer">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span><small>FOCUS SESSION</small></div><button className="primary-button" onClick={() => { if (!running) { deadline.current = Date.now() + seconds * 1000; setTimerMessage(''); } setRunning(!running); }}>{running ? <Pause size={16}/> : <Play size={16}/>} {running ? 'Pause Timer' : seconds === 1500 ? 'Start Timer' : 'Resume Timer'}</button><button className="clear-button timer-reset" onClick={() => { setRunning(false); setSeconds(1500); setTimerMessage(''); }}><RotateCcw size={14}/>Reset timer</button>{timerMessage && <p role="status" className="success">{timerMessage}</p>}<div className="timer-tip">25 minutes of focus. A little closer to your goal.</div></Panel><Panel className="goal-panel"><h2><Target size={19}/>Your Weekly Goal</h2><p>Give your week a little direction.</p><form noValidate onSubmit={e => { e.preventDefault(); const error = validateGoal(goalInput); setGoalError(error); if (!error) { save({ ...data, goal: Number(goalInput) }); setGoalError(''); } }}><label className="field">Study hours per week<div className="hours-input"><input type="number" aria-label="Study hours per week" step="any" value={goalInput} onChange={e => setGoalInput(e.target.value)}/><span>hours</span></div></label>{goalError && <p className="error" role="alert">{goalError}</p>}<button className="secondary-button" type="submit"><Check size={16}/>Save Goal</button></form></Panel><Panel className="exam-panel"><h2><CalendarDays size={19}/>Exam Countdown</h2><div className="exam-countdown" data-testid="exam-countdown">{examMessage(data.exam, today || '2000-01-01')}</div><p>A date to work toward, not worry about.</p><DateField label="Exam date" value={examInput} onChange={setExamInput}/><button className="secondary-button" onClick={() => { if (!examInput) { setExamNotice('Select an exam date!'); return; } save({ ...data, exam: examInput }); setExamNotice('Exam date saved!'); }}>Save Exam Date</button>{examNotice && <p role="status" className={examInput ? 'success' : 'error'}>{examNotice}</p>}</Panel></div></div>
    <footer className="page-footer"><span><BookOpen size={15}/>StudySprint <span className="footer-divider">/</span>Made for a more focused you.</span><span>Small steps make a difference.</span></footer>
    </main></div></div>;
}
