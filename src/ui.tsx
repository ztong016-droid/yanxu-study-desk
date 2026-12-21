import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Bookmark, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, ClipboardList, Clock3, Ellipsis, FlaskConical, House, Landmark, Languages, Layers3, LibraryBig, Mic, Search, Settings2, Sparkles, Target, Upload, UserRound, X, Zap, Compass, PanelTop, RotateCcw } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { subjects, type Entry, type State, type SubjectId } from './data.ts';
import { dateKey, mastery } from './engine.ts';

export const icons = { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Bookmark, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, ClipboardList, Clock3, Ellipsis, FlaskConical, House, Landmark, Languages, Layers3, LibraryBig, Mic, Search, Settings2, Sparkles, Target, Upload, UserRound, X, Zap, Compass, PanelTop, RotateCcw };
export type Page = 'home' | 'study' | 'search' | 'quiz' | 'profile';
export const navigation = [{ id: 'home', name: '学习总览', short: '首页', Icon: House }, { id: 'study', name: '教材学习', short: '学习', Icon: BookOpen }, { id: 'search', name: '教材搜索', short: '搜索', Icon: Search }, { id: 'quiz', name: '试题册', short: '试题册', Icon: ClipboardList }, { id: 'profile', name: '我的空间', short: '我的', Icon: UserRound }] as const;
export const subjectFor = (id: SubjectId) => subjects.find(s => s.id === id)!;
const subjectIcons = { landmark: Landmark, languages: Languages, layers: Layers3, compass: Compass, flask: FlaskConical };
export const tones = (id: SubjectId) => {
  const s = subjectFor(id);
  return { '--tint': s.tint, '--ink': s.ink, '--tone': s.tone } as CSSProperties;
};
export function SubjectIcon({ id, size = 19 }: { id: SubjectId; size?: number }) {
  const Icon = subjectIcons[subjectFor(id).icon];
  return <Icon size={size} strokeWidth={1.75} />;
}
export function Badge({ children, subject }: { children?: ReactNode; subject?: SubjectId }) {
  return <span className={`badge ${subject ? 'subject-badge' : ''}`} style={subject ? tones(subject) : undefined}>{children ?? (subject ? subjectFor(subject).name : '')}</span>;
}
export function Meter({ value }: { value: number }) { return <div className="meter" role="progressbar" aria-label="进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{ width: `${value}%` }} /></div>; }
export function Empty({ children }: { children: ReactNode }) { return <div className="empty"><BookOpen size={23} />{children}</div>; }
export function SectionHeading({ title, extra }: { title: string; extra?: ReactNode }) { return <div className="section-heading"><h2>{title}</h2>{extra}</div>; }

function BookArt() {
  return <svg className="book-art" viewBox="0 0 380 248" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="cover" x1="142" y1="73" x2="289" y2="213" gradientUnits="userSpaceOnUse"><stop stopColor="#A693EB"/><stop offset="1" stopColor="#6B50C3"/></linearGradient>
      <linearGradient id="paper" x1="104" y1="98" x2="251" y2="172" gradientUnits="userSpaceOnUse"><stop stopColor="#fff"/><stop offset="1" stopColor="#E7DDF9"/></linearGradient>
      <linearGradient id="rightPaper" x1="228" y1="109" x2="336" y2="165" gradientUnits="userSpaceOnUse"><stop stopColor="#E3D6FC"/><stop offset=".42" stopColor="#FAF7FF"/><stop offset="1" stopColor="#FFFCFF"/></linearGradient>
      <linearGradient id="bookmark" x1="267" y1="51" x2="305" y2="126" gradientUnits="userSpaceOnUse"><stop stopColor="#FFCFAD"/><stop offset="1" stopColor="#F3A389"/></linearGradient>
      <filter id="bookShadow" x="37" y="99" width="327" height="162" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="13"/></filter>
    </defs>
    <path d="M42 150C73 114 134 42 234 44c61 1 87 35 65 51-22 16-66-5-70-25-7-36 52-57 127-51" stroke="#bda9ee" strokeWidth="1.2" strokeDasharray="4 6" opacity=".65"/>
    <path d="M42 175c105 44 225 37 309-74" stroke="#fff" strokeWidth="1.2" opacity=".66"/>
    <ellipse cx="209" cy="183" rx="129" ry="31" fill="#8059CB" opacity=".25" filter="url(#bookShadow)" />
    <path d="M67 134c29-30 106-60 158-37 43-33 92-31 119-12l-13 90c-42-5-85 16-116 36-8 5-19 6-26 1-34-24-91-34-134-28l12-50Z" fill="url(#cover)"/>
    <path d="M72 126c37-29 100-52 154-28 33-25 78-38 112-24l-12 92c-42-4-87 20-117 36-8 4-13 4-18 0-35-24-86-33-129-25l10-51Z" fill="#F7EFFF"/>
    <path d="M81 108c45-24 106-34 145-10l-27 97c-33-22-83-35-131-26l13-61Z" fill="url(#paper)"/>
    <path d="M226 98c27-28 77-44 113-33l-15 93c-45-5-91 17-125 37l27-97Z" fill="url(#rightPaper)"/>
    <path d="M226 98l-27 97M82 155c44-5 85 5 114 22m-109-36c42-6 87 5 114 22m-109-36c39-6 76 2 112 20m-109-32c38-8 78 1 113 18m12 44c30-16 65-30 97-29m-94 15c29-17 63-29 97-28m-93 13c30-16 61-26 95-26m-91 12c28-17 61-25 94-26" stroke="#B09BDD" strokeOpacity=".63" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M270 78c8-4 16-7 24-9l-10 60-11-9-13 11 10-53Z" fill="url(#bookmark)"/>
    <path d="M114 53c0 12-6 18-17 19 11 1 17 7 17 19 1-12 7-18 18-19-11-1-17-7-18-19Z" fill="#FCFBFF"/>
    <path d="M281 26c0 8-4 13-12 14 8 1 12 5 12 13 1-8 6-12 14-13-8-1-13-6-14-14Z" fill="#fff"/>
    <path d="M346 122c0 8-4 12-12 13 8 1 12 5 12 13 1-8 5-12 13-13-8-1-12-5-13-13Z" fill="#fff"/>
    <circle cx="163" cy="49" r="3" fill="#FCFBFF"/><circle cx="74" cy="94" r="2.5" fill="#B59BEA"/><circle cx="332" cy="38" r="3" fill="#fff"/>
  </svg>;
}

export function Dashboard({ state, all, active, open, select, navigate, action, onImport }: {
  state: State; all: Entry[]; active?: Entry; open: (entry: Entry) => void; select: (id: SubjectId) => void;
  navigate: (page: Page) => void; action: (name: 'drill' | 'cards' | 'voice') => void; onImport: () => void;
}) {
  const now = new Date();
  const period = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(now);
  const elapsed = state.seconds[dateKey(now)] ?? 0;
  const minutes = Math.floor(elapsed / 60);
  const dailyGoal = state.settings.dailyGoal || 15;
  const chapterSections = active?.chapter.sections ?? [];
  const chapterDone = chapterSections.filter(s => state.done.includes(s.id)).length;
  const review = all.map(e => ({ ...e, score: mastery(state.attempts, e.section.id) })).filter(e => e.score !== null && e.score < 80).sort((a, b) => a.score! - b.score!);
  const weekday = (now.getDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, i) => { const date = new Date(now); date.setDate(now.getDate() - weekday + i); return date; });
  const tasks = [
    { name: '随手 10 题', copy: '混合练习', key: 'drill', Icon: Zap, color: 'peach' },
    { name: '错题闪卡', copy: '回顾易错点', key: 'cards', Icon: Layers3, color: 'violet' },
    { name: '语音陪学', copy: '聊聊没弄懂的', key: 'voice', Icon: Mic, color: 'mint' },
  ] as const;
  return <>
    <div className="page-heading dashboard-heading">
      <div><div className="date-label"><CalendarDays size={15} /> {period}</div><h1>学习总览<span className="title-dot">.</span></h1><p>专注今天这一小节。</p></div>
      <button className="button subtle import-button" onClick={onImport}><Upload size={16} /><span>导入教材</span></button>
    </div>
    <div className="overview-grid">
      <section className="continuation" aria-label="继续学习">
        <BookArt />
        <div className="continuation-inner">
          <div className="banner-label"><span><BookOpen size={15} /></span> 上次学到</div>
          <h2>{active?.section.title ?? '开启你的第一节'}</h2>
          <p>{active ? `${subjectFor(active.book.subject).name} / ${active.chapter.title}` : '还没有教材'}</p>
          <div className="banner-bottom"><button className="button primary" onClick={() => active ? open(active) : onImport()}>{active ? '继续学习' : '导入教材'} <ArrowRight size={16} /></button><span>{active ? `本章 ${chapterDone}/${chapterSections.length} 节` : ''}</span></div>
        </div>
      </section>
      <section className="daily" aria-label="每日打卡">
          <div className="daily-header"><span className="daily-icon"><Target size={19} /></span><div><h2>每日 {dailyGoal} 分钟</h2><p>{elapsed >= dailyGoal * 60 ? '今日打卡已完成' : '今日学习'}</p></div>
          <div className="progress-ring" style={{ '--ring': `${Math.min(100, elapsed / (dailyGoal * .6))}%` } as CSSProperties}><span>{elapsed >= dailyGoal * 60 ? <Check size={20} /> : `${Math.round(Math.min(100, elapsed / (dailyGoal * .6)))}%`}</span></div>
        </div>
        <div className="day-time"><strong>{minutes}</strong><span> / {dailyGoal} 分钟</span></div>
        <div className="week">{days.map((day, i) => <div key={dateKey(day)} className={`day ${i === weekday ? 'today' : ''} ${(state.seconds[dateKey(day)] ?? 0) >= 900 ? 'checked' : ''}`}><span>{'一二三四五六日'[i]}</span><b>{(state.seconds[dateKey(day)] ?? 0) >= 900 ? <Check size={13} /> : day.getDate()}</b></div>)}</div>
      </section>
    </div>
    <section className="desktop-margin">
      <SectionHeading title="我的科目" extra={<span className="section-meta">5 门科目</span>} />
      <div className="subjects-grid">{subjects.map(s => {
        const inSubject = all.filter(e => e.book.subject === s.id);
        const count = inSubject.filter(e => state.done.includes(e.section.id)).length;
        const percentage = inSubject.length ? Math.round(count / inSubject.length * 100) : 0;
        return <button key={s.id} className={`subject-tile ${state.subject === s.id ? 'active-subject' : ''}`} style={tones(s.id)} onClick={() => select(s.id)}>
          <div className="tile-top"><span className="subject-icon"><SubjectIcon id={s.id} /></span><ArrowUpRight size={15} /></div>
          <div className="tile-title">{s.name}</div>
          <div className="tile-stats"><span>{count}/{inSubject.length} 小节</span><strong>{percentage}%</strong></div>
          <Meter value={percentage} />
        </button>;
      })}</div>
    </section>
    <div className="dashboard-bottom desktop-margin">
      <section>
        <SectionHeading title="待巩固" extra={<button className="quiet" onClick={() => navigate('profile')}>查看画像 <ChevronRight size={15} /></button>} />
        <div className="row-panel">{review.length ? review.slice(0, 3).map(e => <button className="review-row" key={e.section.id} onClick={() => open(e)}>
          <span className="subject-icon small" style={tones(e.book.subject)}><SubjectIcon id={e.book.subject} size={17} /></span>
          <span className="review-name"><b>{e.section.title}</b><small>{subjectFor(e.book.subject).name} · {e.chapter.title}</small></span>
          <span className="review-score">{e.score}% 掌握</span><ChevronRight size={16} />
        </button>) : <Empty>暂时没有需要巩固的小节</Empty>}</div>
      </section>
      <section>
        <SectionHeading title="随手练" />
        <div className="row-panel">{tasks.map(({ name, copy, key, Icon, color }) => <button className="review-row" key={key} onClick={() => action(key)}><span className={`shortcut-icon ${color}`}><Icon size={17} /></span><span className="review-name"><b>{name}</b><small>{copy}</small></span><ChevronRight size={16} /></button>)}</div>
      </section>
    </div>
  </>;
}
