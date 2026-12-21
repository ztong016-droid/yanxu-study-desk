import { useState, type FormEvent } from 'react';
import { subjects, type Attempt, type Difficulty, type Entry, type Question, type State, type SubjectId } from './data.ts';
import { concepts, findEvidence, grade, mastery, sentences } from './engine.ts';
import { explain, type AIAnswer } from './services.ts';
import { Badge, Empty, Meter, SectionHeading, SubjectIcon, icons as I, subjectFor, tones } from './ui.tsx';

export function SubjectTabs({ selected, pick }: { selected: SubjectId; pick: (id: SubjectId) => void }) {
  return <div className="subject-tabs" aria-label="科目">{subjects.map(s => <button key={s.id} className={selected === s.id ? 'selected' : ''} style={tones(s.id)} onClick={() => pick(s.id)} aria-pressed={selected === s.id}><SubjectIcon id={s.id} size={16} />{s.name}</button>)}</div>;
}

export function Study({ state, active, subject, open, finish, practice, voice, aiKey, onImport }: {
  state: State; active?: Entry; subject: (id: SubjectId) => void; open: (entry: Entry) => void; finish: () => void;
  practice: (kind: Question['kind']) => void; voice: () => void; aiKey: string; onImport: () => void;
}) {
  const [understanding, setUnderstanding] = useState('');
  const [help, setHelp] = useState<AIAnswer | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [outline, setOutline] = useState(false);
  const books = state.books.filter(b => !b.deleted && b.subject === state.subject);
  const score = active && mastery(state.attempts, active.section.id);
  const summary = active ? sentences(active.section.text)[0] : '';
  async function more() {
    if (!active || loading) return;
    setLoading(true); setError('');
    try { setHelp(await explain(state.settings, aiKey, `我这样理解「${active.section.title}」：${understanding || '我还不太懂'}。先回应我的理解，再用生活例子讲解，最后对应到教材。`, [active])); }
    catch { setError('暂时无法取得有原文依据的 AI 讲解。下方仍可阅读教材。'); }
    finally { setLoading(false); }
  }
  const directory = <div className="directory"><div className="directory-head"><I.LibraryBig size={17} /><b>教材目录</b><button className="icon-button" aria-label="导入教材" title="导入教材" onClick={onImport}><I.Upload size={16} /></button></div>
    {books.map(b => <div className="directory-book" key={b.id}><div className="directory-book-title">{b.name}</div>{b.chapters.map(ch => <details key={ch.id} open={(!active || active.chapter.id === ch.id) || undefined}><summary><I.ChevronRight size={14} /><span>{ch.title}</span></summary>{ch.sections.map(s => <button className={`directory-section ${active?.section.id === s.id ? 'current' : ''}`} key={s.id} onClick={() => { open({ book: b, chapter: ch, section: s }); setOutline(false); }}><span>{s.title}</span>{state.done.includes(s.id) ? <I.Check size={14} /> : null}</button>)}</details>)}</div>)}
  </div>;
  return <>
    <div className="page-heading"><div><div className="date-label"><I.BookOpen size={16} /> 教材学习</div><h1>学习<span className="title-dot">.</span></h1></div><button className="button subtle mobile-outline" onClick={() => setOutline(!outline)}><I.LibraryBig size={16} />目录</button></div>
    <SubjectTabs selected={state.subject} pick={subject} />
    <div className="study-grid"><aside className={outline ? 'outline expanded' : 'outline'}>{directory}</aside>
      {!active ? <Empty>这个科目还没有教材 <button className="button primary" onClick={onImport}><I.Upload size={16} />导入教材</button></Empty> :
      <article className="lesson" style={tones(active.book.subject)}>
        <header className="lesson-header"><div className="lesson-kicker"><Badge subject={active.book.subject} /><span>{active.chapter.title}</span>{active.book.example && <Badge>示例</Badge>}</div><h2>{active.section.title}</h2><div className="lesson-status"><I.Clock3 size={15} /> 学习时长计入今日打卡 {score != null && <span>· 掌握度 {score}% {score >= 80 ? '已掌握' : score >= 50 ? '建议复习' : '需要巩固'}</span>}</div></header>
        <div className="lesson-steps">
          <section><div className="step-index">01</div><div className="step-content"><h3>你会怎么理解？</h3><p>试着用自己的话解释「{active.section.title}」。哪一部分最不确定？</p><textarea rows={3} value={understanding} onChange={e => setUnderstanding(e.target.value)} placeholder="写下你的第一反应…" />{state.settings.endpoint && <button className="button subtle" onClick={more} disabled={loading}><I.Sparkles size={16} />{loading ? '正在阅读原文…' : '回应我的理解'}</button>}{error && <p role="alert" className="error">{error}</p>}</div></section>
          <section><div className="step-index">02</div><div className="step-content"><h3>放到生活里</h3>{active.section.example ? <p className="example">{active.section.example}</p> : <p className="example">想一件你最近经历的事。它符合「{concepts(active.section)[0] ?? active.section.title}」的哪些条件？有没有不符合的地方？</p>}{help?.parts.map((item, i) => <div className="answer-part" key={i}><h4>{item.title}</h4><p>{item.text}</p><blockquote>{item.quote}</blockquote></div>)}<button className="quiet" onClick={voice}><I.Mic size={16} /> 听讲解 / 语音提问</button></div></section>
          <section><div className="step-index">03</div><div className="step-content"><h3>回到教材原文</h3><blockquote>{active.section.text}</blockquote><cite>{active.book.name} / {active.chapter.title}</cite>
            <div className="concept-list">{concepts(active.section).map(term => <details key={term}><summary><I.ChevronRight size={15} />{term}</summary><p>{sentences(active.section.text).filter(s => s.includes(term)).slice(0, 3).join('') || summary}</p>{active.section.example && <p className="muted">{active.section.example}</p>}</details>)}</div>
          </div></section>
          <section><div className="step-index">04</div><div className="step-content"><h3>检验一下</h3><div className="inline-actions"><button className="button subtle" onClick={() => practice('choice')}><I.ClipboardList size={16} />单选练习</button><button className="button subtle" onClick={() => practice('fill')}><I.PanelTop size={16} />打字填空</button></div></div></section>
        </div>
        <div className="lesson-footer"><button className="button primary" onClick={finish}>{state.done.includes(active.section.id) ? '下一小节' : '完成小节'} <I.ArrowRight size={17} /></button></div>
      </article>}
    </div>
  </>;
}

const suggested = ['不付费也能享用公共物品吗？', '信度和效度有什么区别？', '如何区分产出和结果？'];
export function SearchView({ all, state, aiKey, open, query, setQuery }: { all: Entry[]; state: State; aiKey: string; open: (e: Entry) => void; query: string; setQuery: (s: string) => void }) {
  const [searched, setSearched] = useState(query);
  const [learned, setLearned] = useState(false);
  const [enhanced, setEnhanced] = useState<{ result: AIAnswer; query: string; learned: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const pool = all.filter(e => !learned || state.done.includes(e.section.id));
  const results = findEvidence(searched, pool);
  const intent = searched ? (searched.includes('区别') || searched.includes('差异') ? '比较教材中相关概念的区别' : searched.includes('为什么') || searched.includes('原因') ? '寻找教材中的原因与作用' : searched.includes('谁') || searched.includes('主导') ? '寻找教材中关于主体与作用的说明' : `理解「${searched}」并定位教材原文`) : '';
  const submit = (e: FormEvent) => { e.preventDefault(); setSearched(query.trim()); setNote(''); };
  async function enhance() {
    setBusy(true); setNote('');
    try { setEnhanced({ result: await explain(state.settings, aiKey, searched, results.length ? results : pool.slice(0, 8)), query: searched, learned }); }
    catch { setNote('AI 暂时未给出有原文依据的回答。你仍可查看本地检索结果。'); }
    finally { setBusy(false); }
  }
  const answer = enhanced?.query === searched && enhanced.learned === learned ? enhanced.result : null;
  return <>
    <div className="page-heading"><div><div className="date-label"><I.Search size={16} /> 跨科检索</div><h1>教材搜索<span className="title-dot">.</span></h1></div></div>
    <form className="search-bar" onSubmit={submit}><I.Search size={20} /><input value={query} onChange={e => setQuery(e.target.value)} aria-label="搜索教材" placeholder="输入概念，或直接问一个问题" /><button className="button primary" type="submit">搜索</button></form>
    <div className="search-filters"><label className="check-label"><input type="checkbox" checked={learned} onChange={e => setLearned(e.target.checked)} />只看学过范围</label>{searched && <span>{results.length} 处相关原文</span>}</div>
    {!searched ? <div className="search-suggestions"><SectionHeading title="试着问问" />{suggested.map(text => <button className="button subtle" key={text} onClick={() => { setQuery(text); setSearched(text); }}>{text}<I.ArrowUpRight size={15} /></button>)}</div> : <>
      <div className="intent-note"><I.Sparkles size={15} /><span>我先把它理解为：<b>{intent}</b></span></div>
      <SectionHeading title="原文与答案" extra={state.settings.endpoint && pool.length > 0 ? <button className="button subtle" disabled={busy} onClick={enhance}><I.Sparkles size={15} />{busy ? '整理中…' : 'AI 整理答案'}</button> : undefined} />
      {note && <p className="error" role="alert">{note}</p>}
      {!results.length && !answer && <Empty>没有找到相关原文。试试换一个概念，或扩大搜索范围。</Empty>}
      <div className="evidence-list">{answer ? answer.parts.map((part, i) => {
        const source = pool.find(e => e.section.id === part.source);
        return <article className="evidence" key={i}><h3>{part.title}</h3><p>{part.text}</p><blockquote>{part.quote}</blockquote>{source && <button className="quiet" onClick={() => open(source)}>{source.book.name} / {source.chapter.title} / {source.section.title}<I.ArrowUpRight size={14} /></button>}</article>;
      }) : results.map((entry, i) => <article className="evidence" key={entry.section.id}><div className="evidence-kicker"><Badge subject={entry.book.subject} /><span>依据 {String(i + 1).padStart(2, '0')}</span></div><h3>{entry.section.title}</h3><blockquote>{entry.quote}</blockquote><button className="quiet" onClick={() => open(entry)}>{entry.book.name} / {entry.chapter.title}<I.ArrowUpRight size={14} /></button></article>)}</div>
    </>}
  </>;
}

export type QuizOptions = { ids: string[]; difficulty: Difficulty; topics: string[]; custom: string; count: number; order: '顺序' | '随机' | '优先薄弱点'; filter: '全部' | '只做未做' | '只做错题' };
export const defaults: QuizOptions = { ids: [], difficulty: '适中', topics: [], custom: '', count: 10, order: '随机', filter: '全部' };
function Segments<T extends string | number>({ options, value, change, name }: { options: readonly T[]; value: T; change: (v: T) => void; name: string }) {
  return <div className="segments" aria-label={name}>{options.map(option => <button key={option} onClick={() => change(option)} aria-pressed={value === option} className={value === option ? 'selected' : ''}>{option}</button>)}</div>;
}
export function QuizBuilder({ all, state, options, change, start, pending, note }: { all: Entry[]; state: State; options: QuizOptions; change: (o: QuizOptions) => void; start: () => void; pending: boolean; note: string }) {
  const selected = all.filter(e => options.ids.includes(e.section.id));
  const available = [...new Set(selected.flatMap(e => concepts(e.section)))];
  const availableFocus = options.custom.split(/[、，,；;\n]+/).map(item => item.trim()).filter(Boolean);
  const candidateCount = selected.reduce((count, entry) => count + (options.topics.length || availableFocus.length ? concepts(entry.section).filter(term => options.topics.includes(term) || availableFocus.some(focus => term.includes(focus) || focus.includes(term))).length : concepts(entry.section).length), 0);
  const books = state.books.filter(b => !b.deleted);
  function select(ids: string[], checked: boolean) {
    const next = checked ? [...new Set([...options.ids, ...ids])] : options.ids.filter(id => !ids.includes(id));
    const nextTopics = new Set(all.filter(e => next.includes(e.section.id)).flatMap(e => concepts(e.section)));
    change({ ...options, ids: next, topics: options.topics.filter(t => nextTopics.has(t)) });
  }
  return <>
    <div className="page-heading"><div><div className="date-label"><I.ClipboardList size={16} /> 定向练习</div><h1>试题册<span className="title-dot">.</span></h1><p>按章节和考点组一套单选题。</p></div><Badge>单项选择</Badge></div>
    <div className="quiz-grid">
      <section><SectionHeading title="练习范围" extra={<span className="section-meta">已选 {selected.length} 节</span>} />
        <div className="outline-list">{subjects.map(subject => <details className="quiz-subject" key={subject.id} style={tones(subject.id)} open={subject.id === state.subject || undefined}>
          <summary><span className="subject-icon small"><SubjectIcon id={subject.id} size={17} /></span><b>{subject.name}</b><I.ChevronRight size={16} /></summary>
          {books.filter(b => b.subject === subject.id).map(b => <div key={b.id} className="quiz-book"><div className="directory-book-title">{b.name}</div>{b.chapters.map(ch => {
            const ids = ch.sections.map(s => s.id);
            const count = ids.filter(id => options.ids.includes(id)).length;
            return <details className="quiz-chapter" key={ch.id} open={count > 0 || undefined}><summary><I.ChevronRight size={14} /><span>{ch.title}</span></summary><label className="check-label whole-chapter"><input type="checkbox" checked={count === ids.length} ref={node => { if (node) node.indeterminate = count > 0 && count < ids.length; }} onChange={e => select(ids, e.target.checked)} />勾选整章</label>{ch.sections.map(s => <label className="check-label sub-check" key={s.id}><input type="checkbox" checked={options.ids.includes(s.id)} onChange={e => select([s.id], e.target.checked)} />{s.title}</label>)}</details>;
          })}</div>)}
          {!books.some(b => b.subject === subject.id) && <div className="quiz-book muted">没有教材</div>}
        </details>)}</div>
      </section>
      <section className="quiz-config"><SectionHeading title="练习设置" />
        <div className="form-panel">
          <div className="field"><label>难度</label><Segments options={['基础', '适中', '挑战'] as const} value={options.difficulty} change={difficulty => change({ ...options, difficulty })} name="难度" /></div>
          <div className="field"><label>知识点</label><div className="chip-wrap">{available.length ? available.map(term => <button className={`chip ${options.topics.includes(term) ? 'selected' : ''}`} key={term} aria-pressed={options.topics.includes(term)} onClick={() => change({ ...options, topics: options.topics.includes(term) ? options.topics.filter(t => t !== term) : options.topics.concat(term) })}>{term}</button>) : <span className="muted">尚未选择小节</span>}</div><input value={options.custom} onChange={e => change({ ...options, custom: e.target.value })} placeholder="自写考点，如：公共物品非排他性" aria-label="自写考点" /></div>
          <div className="field"><label>题量</label><Segments options={[5, 10, 15]} value={options.count} change={count => change({ ...options, count })} name="题量" /></div>
          <div className="field"><label>出题顺序</label><Segments options={['顺序', '随机', '优先薄弱点'] as const} value={options.order} change={order => change({ ...options, order })} name="出题顺序" /></div>
          <div className="field"><label>题目范围</label><Segments options={['全部', '只做未做', '只做错题'] as const} value={options.filter} change={filter => change({ ...options, filter })} name="题目范围" /></div>
        </div>
      </section>
    </div>
    <div className="floating-start"><div><b>已选 {selected.length} 节 · {new Set(selected.map(e => e.book.subject)).size} 科</b><span>{note || `单选 · ${options.difficulty} · ${options.topics.length || availableFocus.length ? `侧重 ${options.topics.concat(availableFocus).join('、')}` : '不限定侧重点'} · ${candidateCount} 道已有题`}</span></div><button className="button primary" disabled={!selected.length || pending} onClick={start}>{pending ? '正在出题…' : '开始练习'}<I.ArrowRight size={16} /></button></div>
  </>;
}

export function Practice({ title, questions, all, record, exit, note }: { title: string; questions: Question[]; all: Entry[]; record: (q: Question, response: string, correct: boolean) => void; exit: () => void; note?: string }) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const q = questions[index];
  const source = all.find(e => e.section.id === q?.section);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!q || !input.trim() || result !== null) return;
    const correct = grade(q, input);
    setResult(correct); setRight(v => v + Number(correct)); record(q, input, correct);
  }
  return <div className="practice">
    <div className="page-heading"><div><button className="quiet" onClick={exit}><I.ArrowLeft size={16} />返回</button><h1>{title}<span className="title-dot">.</span></h1></div>{q && <Badge>{index + 1} / {questions.length}</Badge>}</div>
    {note && <p className="muted" role="status">{note}</p>}
    {q ? <><Meter value={index / questions.length * 100} /><form className="question-card" onSubmit={submit}>
      <div className="evidence-kicker">{source && <Badge subject={source.book.subject} />}<Badge>{q.kind === 'choice' ? '单选' : '填空'}</Badge><span>{q.difficulty}</span></div>
      <h2>{q.prompt}</h2>
      {q.kind === 'choice' ? <div className="options">{q.options.map((option, i) => <button type="button" className={`option ${input === option ? 'picked' : ''} ${result !== null && option === q.answer ? 'correct' : ''} ${result === false && input === option ? 'incorrect' : ''}`} key={option} onClick={() => setInput(option)} disabled={result !== null} aria-pressed={input === option}><span>{'ABCD'[i]}</span>{option}</button>)}</div> : <input aria-label="填空答案" placeholder="输入答案" value={input} onChange={e => setInput(e.target.value)} disabled={result !== null} />}
      {result === null ? <button type="submit" className="button primary" disabled={!input.trim()}>提交答案 <I.ArrowRight size={16} /></button> : <div className="feedback"><h3 className={result ? 'success' : 'error'}>{result ? '回答正确' : `答案：${q.answer}`}</h3><p>{q.rationale}</p><blockquote>{q.evidence}</blockquote>{source && <cite>{source.book.name} / {source.chapter.title} / {source.section.title}</cite>}<button type="button" className="button primary" onClick={() => { setIndex(v => v + 1); setInput(''); setResult(null); }}>{index === questions.length - 1 ? '查看结果' : '下一题'}<I.ArrowRight size={16} /></button></div>}
    </form></> : <div className="result"><span className="result-icon"><I.Check size={32} /></span><h2>本轮已完成</h2><p>答对 {right} / {questions.length} 题</p><button className="button primary" onClick={exit}>返回 <I.ArrowRight size={16} /></button></div>}
  </div>;
}

export function latestWrong(attempts: Attempt[]) {
  const seen = new Set<string>();
  return [...attempts].reverse().filter(a => !a.deleted).filter(a => {
    if (seen.has(a.question.id)) return false;
    seen.add(a.question.id);
    return !a.correct;
  });
}

export function Profile({ state, all, open, onImport, onSettings, onCards, toggle }: { state: State; all: Entry[]; open: (e: Entry) => void; onImport: () => void; onSettings: () => void; onCards: () => void; toggle: (kind: 'books' | 'visits' | 'attempts', id: string) => void }) {
  const [tab, setTab] = useState<'画像' | '资料' | '历史' | '错题本'>('画像');
  const weak = all.map(e => ({ ...e, score: mastery(state.attempts, e.section.id) })).filter(e => e.score != null && e.score < 80).sort((a, b) => a.score! - b.score!);
  const attempts = state.attempts.filter(a => !a.deleted && a.time);
  const minutes = Math.floor(Object.values(state.seconds).reduce((sum, time) => sum + time, 0) / 60);
  const find = (id: string) => all.find(e => e.section.id === id);
  const wrong = latestWrong(state.attempts).filter(a => find(a.question.section));
  const history = [...state.history, ...state.visits.map(v => ({ id: v.id, time: v.time, text: `打开「${find(v.section)?.section.title ?? '已移除资料'}」`, kind: '完成' as const })), ...state.attempts.filter(a => a.time).map(a => ({ id: a.id, time: a.time, text: `${a.correct ? '答对' : '答错'}「${find(a.question.section)?.section.title ?? '已移除资料'}」`, kind: a.correct ? '完成' as const : '删除' as const }))].sort((a, b) => b.time - a.time);
  return <>
    <div className="page-heading"><div><div className="date-label"><I.UserRound size={16} /> 个人空间</div><h1>我的<span className="title-dot">.</span></h1></div><button className="button subtle" onClick={onSettings}><I.Settings2 size={16} />AI 设置</button></div>
    <Segments name="个人空间" options={['画像', '资料', '历史', '错题本'] as const} value={tab} change={setTab} />
    <div className="profile-body">
    {tab === '画像' && <><div className="stats-grid"><div><span>已学小节</span><strong>{all.filter(e => state.done.includes(e.section.id)).length}</strong></div><div><span>学习分钟</span><strong>{minutes}</strong></div><div><span>个人正确率</span><strong>{attempts.length ? `${Math.round(100 * attempts.filter(a => a.correct).length / attempts.length)}%` : '—'}</strong></div></div><SectionHeading title="薄弱小节" /><div className="row-panel">{weak.length ? weak.map(e => <button className="review-row" onClick={() => open(e)} key={e.section.id}><span className="subject-icon small" style={tones(e.book.subject)}><SubjectIcon id={e.book.subject} size={16} /></span><span className="review-name"><b>{e.section.title}</b><small>{subjectFor(e.book.subject).name} · {e.score! >= 50 ? '建议复习' : '需要巩固'}</small></span><span className="review-score">{e.score}% 掌握</span><I.ChevronRight size={16} /></button>) : <Empty>还没有薄弱小节</Empty>}</div></>}
    {tab === '资料' && <><SectionHeading title="教材资料" extra={<button className="button subtle" onClick={onImport}><I.Upload size={16} />导入</button>} /><div className="row-panel">{state.books.map(b => <div className="review-row" key={b.id}><span className="subject-icon small" style={tones(b.subject)}><SubjectIcon id={b.subject} size={16} /></span><span className="review-name"><b>{b.name}</b><small>{b.deleted ? '已移除' : `${b.chapters.length} 章 · ${b.sourceName ?? '本地资料'}${b.example ? ' · 示例资料' : ''}`}</small></span><button className="quiet" onClick={() => toggle('books', b.id)}>{b.deleted ? '恢复' : '移除'}</button></div>)}</div></>}
    {tab === '历史' && <><SectionHeading title="学习历史" /><div className="row-panel">{history.length ? history.map(item => <div className="review-row" key={item.id}><span className="review-name"><b>{item.text}</b><small>{item.kind} · {new Date(item.time).toLocaleString('zh-CN')}</small></span></div>) : <Empty>还没有学习记录</Empty>}</div></>}
    {tab === '错题本' && <><SectionHeading title="错题本" extra={<button className="button subtle" onClick={onCards}><I.Layers3 size={16} />开始闪卡</button>} /><div className="evidence-list">{wrong.length ? wrong.map(a => <details className="evidence" key={a.id}><summary>{a.question.prompt}</summary><p>你的答案：{a.response}</p><p>正确答案：{a.question.answer}</p><blockquote>{a.question.evidence}</blockquote></details>) : <Empty>暂时没有错题</Empty>}</div></>}
    </div>
  </>;
}
