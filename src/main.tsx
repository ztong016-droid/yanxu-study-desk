import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, subjects, type Book, type Entry, type History, type Question, type Settings, type State, type SubjectId } from './data.ts';
import { dateKey, entries, findEvidence, localQuestions, parseBook, shuffle, studyMix, uid, words } from './engine.ts';
import { explain, generate, readMaterial } from './services.ts';
import { Badge, Dashboard, Empty, navigation, icons as I, type Page } from './ui.tsx';
import { defaults, latestWrong, Practice, Profile, QuizBuilder, SearchView, Study, type QuizOptions } from './views.tsx';
import './styles.css';

const storageKey = 'yanxu-desk-v1';
const masteryScore = (state: State, section: string) => {
  const recent = state.attempts.filter(item => !item.deleted && item.question.section === section).slice(-10);
  return recent.length ? Math.round(100 * recent.filter(item => item.correct).length / recent.length) : null;
};
function readState(): State {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<State>;
      const seed = initialState();
      return { ...seed, ...parsed, settings: { ...seed.settings, ...(parsed.settings ?? {}) }, history: parsed.history ?? [] };
    }
  }
  catch { /* Start with a readable workspace if storage is unavailable. */ }
  return initialState();
}
const validPage = (page: string): page is Page => navigation.some(item => item.id === page);
function pageFromHash(): Page { const current = location.hash.slice(1); return validPage(current) ? current : 'home'; }

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === dialog.current) close(); }} aria-labelledby="dialog-title">
    <div className="modal-inner"><div className="modal-heading"><h2 id="dialog-title">{title}</h2><button className="icon-button" aria-label="关闭" title="关闭" onClick={close}><I.X size={20} /></button></div>{children}</div>
  </dialog>;
}

function ImportMaterial({ subject, save, close, existing }: { subject: SubjectId; save: (b: Book) => void; close: () => void; existing: Book[] }) {
  const [id, setId] = useState(subject);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File>();
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Book>();
  const [duplicate, setDuplicate] = useState<string>();
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (preview) { try { save(preview); } catch { setError('本地空间不足，未保存教材。请缩小导入范围。'); } return; }
    setBusy(true);
    try {
      if (mode === 'file' && !file) throw new Error('请选择一个文件。');
      const raw = mode === 'file' && file ? await readMaterial(file) : text;
      const next = parseBook(raw, title.trim() || file?.name.replace(/\.[^.]+$/, '') || '未命名教材', id);
      next.sourceName = file?.name || '粘贴文本';
      next.importedAt = Date.now();
      setPreview(next);
      const same = existing.find(book => !book.deleted && book.subject === id && (book.name === next.name || book.sourceName === next.sourceName));
      setDuplicate(same?.name);
    } catch (err) { setError(err instanceof Error ? err.message : '导入失败。'); }
    finally { setBusy(false); }
  }
  return <Modal title={preview ? '确认教材目录' : '导入教材'} close={close}>
    <form className="modal-form" onSubmit={submit}>
      {preview ? <><label className="field">资料名称<input value={preview.name} onChange={e => setPreview({ ...preview, name: e.target.value })} /></label><p>{preview.chapters.length} 章 · {preview.chapters.reduce((n, c) => n + c.sections.length, 0)} 节</p>{duplicate && <p className="error">发现同科目资料「{duplicate}」，确认后会保留原资料并新增这一份，不会覆盖已有进度。</p>}<div className="import-preview">{preview.chapters.map((c, chapterIndex) => <details key={c.id} open><summary><input value={c.title} aria-label={`第 ${chapterIndex + 1} 章标题`} onChange={e => setPreview({ ...preview, chapters: preview.chapters.map((item, index) => index === chapterIndex ? { ...item, title: e.target.value } : item) })} /><span className="chapter-actions"><button type="button" className="icon-button" title="上移章节" aria-label="上移章节" disabled={chapterIndex === 0} onClick={() => setPreview({ ...preview, chapters: reorder(preview.chapters, chapterIndex, chapterIndex - 1) })}><I.ArrowUp size={14} /></button><button type="button" className="icon-button" title="下移章节" aria-label="下移章节" disabled={chapterIndex === preview.chapters.length - 1} onClick={() => setPreview({ ...preview, chapters: reorder(preview.chapters, chapterIndex, chapterIndex + 1) })}><I.ArrowDown size={14} /></button></span></summary>{c.sections.map(s => <p key={s.id}>{s.title}</p>)}</details>)}</div></> : <>
        <div className="segmented-row segments"><button type="button" className={mode === 'file' ? 'selected' : ''} onClick={() => setMode('file')}>选择文件</button><button type="button" className={mode === 'paste' ? 'selected' : ''} onClick={() => setMode('paste')}>粘贴文本</button></div>
        <label className="field">所属科目<select value={id} onChange={e => setId(e.target.value as SubjectId)}>{subjects.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}</select></label>
        <label className="field">教材标题<input value={title} onChange={e => setTitle(e.target.value)} placeholder="留空则使用文件名" /></label>
        {mode === 'file' ? <label className="file-zone"><I.Upload size={24} /><b>{file?.name ?? '选择教材文件'}</b><span>TXT / MD / DOCX / 文本型 PDF</span><input type="file" aria-label="教材文件" accept=".txt,.md,.docx,.pdf" onChange={e => setFile(e.target.files?.[0])} /></label> : <label className="field">教材正文<textarea rows={7} placeholder={'第一章 公共管理\n第一节 公共物品\n…'} value={text} onChange={e => setText(e.target.value)} required /></label>}
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions">{preview && <button type="button" className="button subtle" onClick={() => setPreview(undefined)}>返回编辑</button>}<button type="submit" className="button primary" disabled={busy}>{busy ? '正在读取…' : preview ? '保存教材' : '生成目录'}<I.ArrowRight size={16} /></button></div>
    </form>
  </Modal>;
}

function Configure({ initial, initialKey, save, close }: { initial: Settings; initialKey: string; save: (v: Settings, k: string) => void; close: () => void }) {
  const [settings, setSettings] = useState(initial);
  const [key, setKey] = useState(initialKey);
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    const endpoint = settings.endpoint.trim();
    if (endpoint) {
      let url: URL;
      try { url = new URL(endpoint); } catch { setError('请输入完整的接口地址。'); return; }
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) { setError('请输入 HTTPS 或本机 HTTP 地址。'); return; }
      if (!settings.model.trim() || url.search || url.hash || url.username || url.password) { setError('请填写模型名，并使用不带查询参数或凭据的接口地址。'); return; }
    }
    save({ endpoint, model: settings.model.trim(), dailyGoal: settings.dailyGoal || 15, theme: settings.theme || 'soft' }, key.trim());
  }
  return <Modal title="AI 接口" close={close}><form className="modal-form" onSubmit={submit}>
    <label className="field">兼容 Chat Completions 的接口<input type="url" placeholder="https://provider.example/v1" value={settings.endpoint} onChange={e => setSettings({ ...settings, endpoint: e.target.value })} /></label>
    <label className="field">模型<input value={settings.model} onChange={e => setSettings({ ...settings, model: e.target.value })} /></label>
    <label className="field">API Key（仅当前页面）<input type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} /></label>
    <label className="field">每日目标（分钟）<input type="number" min="1" max="180" value={settings.dailyGoal} onChange={e => setSettings({ ...settings, dailyGoal: Math.max(1, Math.min(180, Number(e.target.value) || 15)) })} /></label>
    <p className="muted">使用 AI 时，相关教材片段会发送到这个服务。留空则使用本地模式。</p>{error && <p className="error" role="alert">{error}</p>}
    <div className="modal-actions"><button className="button primary" type="submit"><I.Check size={16} />保存设置</button></div>
  </form></Modal>;
}

function reorder<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

type SpeechInput = {
  lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void;
};
const speechWindow = window as Window & { SpeechRecognition?: new () => SpeechInput; webkitSpeechRecognition?: new () => SpeechInput };
function Voice({ state, active, aiKey, close }: { state: State; active?: Entry; aiKey: string; close: () => void }) {
  const [transcript, setTranscript] = useState('');
  const [lines, setLines] = useState<{ query: string; answer: string; quote?: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState('');
  const listener = useRef<SpeechInput | null>(null);
  useEffect(() => () => { listener.current?.abort(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }, []);
  function speak(text: string) {
    if (!('speechSynthesis' in window)) { setNote('当前浏览器不支持朗读。'); return; }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'zh-CN'; utterance.rate = .85;
    utterance.onerror = event => { if (!['canceled', 'interrupted'].includes(event.error)) setNote('当前浏览器无法朗读，你仍可查看文字。'); };
    speechSynthesis.speak(utterance);
  }
  function mic() {
    const Speech = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Speech) { setNote('当前浏览器不支持语音输入，可以打字提问。'); return; }
    if (listening) { listener.current?.stop(); return; }
    setNote('');
    try {
      const instance = new Speech(); listener.current = instance; instance.lang = 'zh-CN';
      instance.onresult = e => setTranscript(e.results[0][0].transcript);
      instance.onerror = () => setNote('未能获取语音，请检查麦克风权限，或打字提问。');
      instance.onend = () => setListening(false);
      instance.start(); setListening(true);
    } catch { setListening(false); setNote('麦克风暂不可用。'); }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    const query = transcript.trim();
    if (!query || !active || busy) return;
    setBusy(true); setTranscript(''); setNote('');
    const quote = findEvidence(query, [active], 1)[0]?.quote ?? active.section.text;
    let answer = `我们先从「${active.section.title}」的一句话开始。${quote}${active.section.example ? `换成生活中的场景：${active.section.example}` : ''}`;
    let evidence = quote;
    if (state.settings.endpoint) try {
      const result = await explain(state.settings, aiKey, `${lines.slice(-3).map(l => `问：${l.query}\n答：${l.answer}`).join('\n')}\n当前问题：${query}`, [active]);
      answer = result.parts.map(p => p.text).join('\n'); evidence = result.parts.map(p => p.quote).join('\n');
    } catch { setNote('AI 暂不可用，已切换到原文陪读。'); }
    setLines(previous => [...previous, { query, answer, quote: evidence }]); setBusy(false); speak(answer);
  }
  return <Modal title="语音陪学" close={close}><div className="modal-form">
    {active ? <><div className="voice-heading"><Badge subject={active.book.subject} /><b>{active.section.title}</b><button className="quiet" onClick={() => speak(`${active.section.example ?? ''}${active.section.text}`)}>朗读原文</button></div>
    {lines.length > 0 && <div className="conversation" aria-live="polite">{lines.map((line, i) => <div key={i}><b>{line.query}</b><p>{line.answer}</p>{line.quote && <blockquote>{line.quote}</blockquote>}</div>)}</div>}
    <form className="voice-input" onSubmit={send}><button type="button" className={`icon-button ${listening ? 'listening' : ''}`} aria-label={listening ? '停止录音' : '开始录音'} title={listening ? '停止录音' : '开始录音'} onClick={mic}><I.Mic size={20} /></button><input value={transcript} aria-label="陪学提问" placeholder="哪里还没弄懂？" onChange={e => setTranscript(e.target.value)} /><button className="button primary" disabled={busy || !transcript.trim()} type="submit">{busy ? '聆听中…' : '提问'}</button></form></> : <Empty>先打开一个小节</Empty>}
    {note && <p className="muted" role="status">{note}</p>}
  </div></Modal>;
}

function Cards({ state, all, close, record }: { state: State; all: Entry[]; close: () => void; record: (q: Question, response: string, correct: boolean) => void }) {
  const [cards] = useState(() => latestWrong(state.attempts).filter(a => all.some(e => e.section.id === a.question.section)));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[index];
  const source = all.find(e => e.section.id === card?.question.section);
  return <Modal title="错题闪卡" close={close}>
    {!card ? <Empty>{cards.length ? '这一轮闪卡已完成' : '还没有可以回顾的错题'}</Empty> : <div className="modal-form">
      <div className="evidence-kicker">{source && <Badge subject={source.book.subject} />}<span>{index + 1} / {cards.length}</span></div>
      <button className="flashcard" onClick={() => setFlipped(!flipped)} aria-pressed={flipped}><strong>{flipped ? card.question.answer : card.question.prompt}</strong>{flipped ? <small>{card.question.evidence}</small> : <small><I.RotateCcw size={15} /> 翻面</small>}</button>
      {flipped && <div className="modal-actions"><button className="button subtle" onClick={() => { setIndex(index + 1); setFlipped(false); }}>还不熟</button><button className="button primary" onClick={() => { record(card.question, card.question.answer, true); setIndex(index + 1); setFlipped(false); }}><I.Check size={16} />记住了</button></div>}
    </div>}
  </Modal>;
}

type Run = { id: string; title: string; questions: Question[]; note?: string };
function App() {
  const [state, setState] = useState(readState);
  const [page, setPage] = useState(pageFromHash);
  const [modal, setModal] = useState<'import' | 'settings' | 'voice' | 'cards' | null>(null);
  const [aiKey, setAIKey] = useState('');
  const [query, setQuery] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [notice, setNotice] = useState('');
  const [options, setOptions] = useState<QuizOptions>(() => {
    try { return { ...defaults, ...(JSON.parse(localStorage.getItem(`${storageKey}:quiz`) || '{}') as Partial<QuizOptions>) }; }
    catch { return defaults; }
  });
  const [pending, setPending] = useState(false);
  const [run, setRun] = useState<Run>();
  const all = useMemo(() => entries(state.books), [state.books]);
  const active = all.find(e => e.book.subject === state.subject && e.section.id === state.cursors[state.subject]) ?? all.find(e => e.book.subject === state.subject);
  const currentProgress = all.filter(e => state.done.includes(e.section.id)).length;
  const activeId = active?.section.id;
  const pageRef = useRef(page);
  pageRef.current = page;

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [state]);
  useEffect(() => {
    try { localStorage.setItem(`${storageKey}:quiz`, JSON.stringify(options)); } catch { setStorageError(true); }
  }, [options]);
  useEffect(() => {
    const applyHash = () => { setPage(pageFromHash()); setRun(undefined); window.scrollTo(0, 0); };
    window.addEventListener('popstate', applyHash); window.addEventListener('hashchange', applyHash);
    return () => { window.removeEventListener('popstate', applyHash); window.removeEventListener('hashchange', applyHash); };
  }, []);
  useEffect(() => {
    if (!(run || (page === 'study' && activeId) || modal === 'cards' || modal === 'voice')) return;
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      const today = dateKey();
      setState(s => ({ ...s, seconds: { ...s.seconds, [today]: (s.seconds[today] ?? 0) + 1 } }));
    };
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [page, activeId, run, modal]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer); }, [notice]);
  function go(next: Page) { setRun(undefined); setPage(next); if (location.hash !== `#${next}`) history.pushState(null, '', `#${next}`); window.scrollTo(0, 0); }
  function selectSubject(subject: SubjectId) {
    setState(s => ({ ...s, subject }));
    go('study');
  }
  function open(entry: Entry) {
    setState(s => ({ ...s, subject: entry.book.subject, cursors: { ...s.cursors, [entry.book.subject]: entry.section.id }, visits: s.visits.concat({ id: uid(), section: entry.section.id, time: Date.now() }) }));
    go('study');
  }
  function finish() {
    if (!active) return;
    const inSubject = all.filter(e => e.book.subject === state.subject);
    const next = inSubject[inSubject.findIndex(e => e.section.id === active.section.id) + 1];
    const event: History = { id: uid(), kind: '完成', text: `完成「${active.section.title}」`, time: Date.now() };
    setState(s => ({ ...s, done: [...new Set([...s.done, active.section.id])], cursors: { ...s.cursors, [s.subject]: next?.section.id ?? active.section.id }, history: s.history.concat(event) }));
    if (next) window.scrollTo(0, 0);
    setNotice(next ? '进度已保存，进入下一小节' : '进度已保存，这是本资料范围最后一节');
  }
  function startRun(title: string, questions: Question[], note?: string) {
    if (!questions.length) { setNotice(note || '当前范围没有符合条件的题目。'); return; }
    setRun({ id: uid(), title, questions, note }); window.scrollTo(0, 0);
  }
  async function startCustom() {
    if (pending) return;
    const scope = all.filter(e => options.ids.includes(e.section.id));
    if (!scope.length) return;
    const custom = options.custom.split(/[、，,；;\n]+/).map(t => t.trim()).filter(Boolean);
    const focus = [...options.topics, ...custom];
    const local = localQuestions(scope, 'choice', options.difficulty, focus);
    const relevant = (q: Question) => !focus.length || focus.some(t => `${q.prompt} ${q.answer} ${q.evidence}`.includes(t) || words(t).some(w => w.length >= 2 && `${q.answer} ${q.evidence}`.includes(w)));
    const previous = state.attempts.filter(a => !a.deleted && a.question.kind === 'choice' && a.question.difficulty === options.difficulty && options.ids.includes(a.question.section) && relevant(a.question));
    const seen = new Set(state.attempts.filter(a => !a.deleted).map(a => a.question.id));
    let bank = options.filter === '只做错题' ? latestWrong(previous).map(a => a.question) : local;
    let note = '';
    if (focus.length && !local.length && !state.settings.endpoint) {
      startRun('单选练习', [], `所选小节的教材原文没有讲到「${focus.join('、')}」，请换范围或换侧重点。`);
      return;
    }
    if (options.filter !== '只做错题' && state.settings.endpoint) {
      setPending(true);
      try {
        const aiQuestions: Question[] = [];
        for (let i = 0; i < scope.length && aiQuestions.length < options.count; i += 10) {
          aiQuestions.push(...await generate(state.settings, aiKey, scope.slice(i, i + 10), options.count - aiQuestions.length, options.difficulty, focus));
        }
        bank = [...aiQuestions, ...local];
      } catch { note = 'AI 暂不可用，已切换为本地教材题。'; }
      finally { setPending(false); }
    }
    if (pageRef.current !== 'quiz') return;
    if (options.filter === '只做未做') bank = bank.filter(q => !seen.has(q.id));
    bank = [...new Map(bank.map(q => [q.id, q])).values()];
    if (options.order === '随机') bank = shuffle(bank);
    else if (options.order === '优先薄弱点') bank.sort((a, b) => (masteryScore(state, a.section) ?? -1) - (masteryScore(state, b.section) ?? -1));
    else bank.sort((a, b) => options.ids.indexOf(a.section) - options.ids.indexOf(b.section));
    const countNote = bank.length < options.count ? `本次范围有 ${bank.length} 道符合条件的题。` : '';
    startRun('单选练习', bank.slice(0, options.count), [note, countNote].filter(Boolean).join(' '));
  }
  const record = (question: Question, response: string, correct: boolean) => setState(s => ({ ...s, attempts: s.attempts.concat({ id: uid(), question, response, correct, time: Date.now() }) }));
  const close = () => setModal(null);
  function saveBook(book: Book) {
    const first = book.chapters[0].sections[0];
    const event: History = { id: uid(), kind: '导入', text: `导入「${book.name}」到${subjects.find(s => s.id === book.subject)?.name}`, time: Date.now() };
    const next = { ...state, books: [book, ...state.books], subject: book.subject, cursors: { ...state.cursors, [book.subject]: first.id }, history: state.history.concat(event) };
    localStorage.setItem(storageKey, JSON.stringify(next));
    setState(next); close(); go('study'); setNotice('教材已导入');
  }
  function toggle(kind: 'books' | 'visits' | 'attempts', id: string) {
    const label = kind === 'books' ? '资料' : kind === 'visits' ? '学习记录' : '作答记录';
    setState(s => {
      const items = s[kind];
      const current = items.find(item => item.id === id);
      const nextDeleted = !current?.deleted;
      const event: History = { id: uid(), kind: nextDeleted ? '删除' : '恢复', text: `${nextDeleted ? '删除' : '恢复'}${label}`, time: Date.now() };
      return { ...s, [kind]: items.map(item => item.id === id ? { ...item, deleted: nextDeleted } : item), history: s.history.concat(event) };
    });
  }
  const action = (name: 'drill' | 'cards' | 'voice') => name === 'drill' ? startRun('随手 10 题', studyMix(state, all, 10)) : setModal(name);

  return <div className="app-shell">
    <aside className="rail"><button className="wordmark" onClick={() => go('home')}><span className="brand-mark"><I.BookOpen size={22} strokeWidth={1.7} /></span><span><b>研序</b><small>STUDY ATELIER</small></span></button>
      <div className="nav-caption">工作台</div><nav aria-label="桌面导航">{navigation.map(({ id, name, Icon }) => <button key={id} onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}><Icon size={19} strokeWidth={1.8} /><span>{name}</span>{page === id && <i />}</button>)}</nav>
      <div className="rail-bottom"><div className="rail-progress"><div><I.Target size={16} /><b>坚持有迹</b></div><span>已学 {currentProgress} 小节</span></div><button className="rail-account" onClick={() => go('profile')}><span className="avatar">研</span><span><b>我的工作台</b><small>个人空间</small></span><I.ChevronRight size={16} /></button></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><span>工作台</span><I.ChevronRight size={14} /><b>{navigation.find(n => n.id === page)?.name}</b></div><button className="mobile-brand" onClick={() => go('home')}><span className="brand-mark"><I.BookOpen size={17} /></span>研序</button><div className="top-tools"><button className="top-search" onClick={() => go('search')} title="搜索教材"><I.Search size={17} /><span>搜索教材</span></button><button className="avatar" title="我的空间" aria-label="我的空间" onClick={() => go('profile')}>研</button></div></header>
      <main className={`content page-${page}`}>
        {storageError && <div className="storage-warning" role="alert">本地存储不足或不可用。新进度可能无法保存。</div>}
        {run ? <Practice key={run.id} {...run} all={all} record={record} exit={() => { setRun(undefined); window.scrollTo(0, 0); }} /> :
          page === 'home' ? <Dashboard state={state} all={all} active={active} open={open} select={selectSubject} navigate={go} action={action} onImport={() => setModal('import')} /> :
          page === 'study' ? <Study key={activeId ?? state.subject} state={state} active={active} subject={selectSubject} open={open} finish={finish} practice={kind => active && startRun(kind === 'choice' ? '单选练习' : '打字填空', localQuestions([active], kind, '基础'))} voice={() => setModal('voice')} aiKey={aiKey} onImport={() => setModal('import')} /> :
          page === 'search' ? <SearchView state={state} all={all} aiKey={aiKey} open={open} query={query} setQuery={setQuery} /> :
          page === 'quiz' ? <QuizBuilder state={state} all={all} options={options} change={setOptions} start={startCustom} pending={pending} note="" /> :
          <Profile state={state} all={all} open={open} onImport={() => setModal('import')} onSettings={() => setModal('settings')} onCards={() => setModal('cards')} toggle={toggle} />}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="手机导航">{navigation.map(({ id, short, Icon }) => <button key={id} onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}><Icon size={21} strokeWidth={1.8} /><span>{short}</span></button>)}</nav>
    {notice && <div className="toast" role="status">{notice}</div>}
    {modal === 'import' && <ImportMaterial subject={state.subject} existing={state.books} save={saveBook} close={close} />}
    {modal === 'settings' && <Configure initial={state.settings} initialKey={aiKey} save={(settings, key) => { setState(s => ({ ...s, settings })); setAIKey(key); close(); }} close={close} />}
    {modal === 'voice' && <Voice state={state} active={active} aiKey={aiKey} close={close} />}
    {modal === 'cards' && <Cards state={state} all={all} close={close} record={record} />}
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
