import type { Attempt, Book, Difficulty, Entry, Question, Section, State, SubjectId } from './data.ts';

export const uid = () => crypto.randomUUID();
export const dateKey = (date = new Date()) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
export const entries = (books: Book[]) => books.filter(b => !b.deleted).flatMap(book => book.chapters.flatMap(chapter => chapter.sections.map(section => ({ book, chapter, section }))));
export const sentences = (text: string) => text.match(/[^。！？!?；;\n]+[。！？!?；;]?/g)?.map(s => s.trim()).filter(Boolean) ?? [];
const normal = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '');

export function mastery(attempts: Attempt[], id: string) {
  const recent = attempts.filter(a => !a.deleted && a.question.section === id).slice(-10);
  return recent.length ? Math.round(100 * recent.filter(a => a.correct).length / recent.length) : null;
}

export function words(text: string) {
  const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
  return [...segmenter.segment(text)].flatMap(({ segment, isWordLike }) => isWordLike && segment.length > 1 ? [segment] : []);
}

export function concepts(section: Section) {
  return section.terms?.length ? section.terms : [...new Set(words(section.title).concat(words(section.text)))].filter(w => section.text.includes(w)).slice(0, 7);
}

const synonyms = [
  ['不付钱', '不付费', '未付费', '免费享用', '阻止他人', '排除不了', '非排他性', '搭便车'],
  ['抢', '用完', '挤占', '拥挤', '非竞争性'],
  ['因果', '导致', '引起', '混杂因素', '归因'],
  ['一致性', '稳定', '准确', '信度', '效度'],
  ['效率', '公平', '公共价值', '公平性'],
  ['实操', '实验', '实践', '检验'],
];
const ignored = new Set(['什么', '怎么', '为什么', '哪个', '哪些', '一下', '解释', '讲讲', '是否', '意思', '原文', '区别', '有何', '之间', '关系']);
export function findEvidence(query: string, pool: Entry[], limit = 6) {
  const clean = normal(query);
  if (!clean) return [];
  const tokens = new Set(words(query).map(normal).filter(t => !ignored.has(t)));
  const expanded = new Set(synonyms.filter(group => group.some(w => clean.includes(w))).flat());
  const rank = (text: string) => {
    const value = normal(text);
    return (value.includes(clean) ? 16 : 0) + [...tokens].reduce((n, token) => n + (value.includes(token) ? 3 : 0), 0)
      + [...expanded].reduce((n, token) => n + (value.includes(token) ? 1.4 : 0), 0);
  };
  return pool.map(entry => {
    const fragments = sentences(entry.section.text).slice(0, 300);
    const [quote, match] = fragments.map(s => [s, rank(s)] as const).sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    return { ...entry, quote, score: rank(entry.section.title) * 2 + match + (rank(entry.chapter.title) >= 3 ? 1 : 0) };
  }).filter(x => x.score >= 1.4 && x.quote).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function parseBook(text: string, name: string, subject: SubjectId): Book {
  const id = uid();
  const book: Book = { id, name, subject, chapters: [] };
  let chapterTitle = '正文';
  let sectionTitle = '';
  let buffer: string[] = [];
  let current: Book['chapters'][number] | undefined;
  const flush = () => {
    const value = buffer.join('\n').trim();
    buffer = [];
    if (!value) return;
    if (!current) {
      current = { id: `${id}:c${book.chapters.length}`, title: chapterTitle, sections: [] };
      book.chapters.push(current);
    }
    const parts = value.match(/[\s\S]{1,2300}(?:[。！？\n]|$)|[\s\S]{1,2300}/g) ?? [];
    parts.forEach((part, index) => {
      if (!part.trim()) return;
      const title = sectionTitle || (parts.length === 1 ? chapterTitle : `阅读片段 ${index + 1}`);
      current!.sections.push({ id: `${current!.id}:s${current!.sections.length}`, title: sectionTitle && index ? `${title}（续 ${index + 1}）` : title, text: part.trim() });
    });
  };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) { if (buffer.length) buffer.push(''); continue; }
    const markdown = /^(#{1,6})\s+(.+)$/.exec(line);
    const isChapter = /^第[零一二三四五六七八九十百\d]+[章节篇部](?:\s|[：:、.]|[\p{Script=Han}])/u.test(line) && !line.includes('。') && line.length < 85;
    const isSection = /^(?:第[零一二三四五六七八九十百\d]+节|[一二三四五六七八九十]+、|\d+\.\d+(?:\.\d+)*\s)/.test(line) && !line.includes('。') && line.length < 85;
    if ((isChapter && !isSection) || (markdown && markdown[1].length === 1)) {
      flush(); current = undefined; chapterTitle = markdown?.[2] ?? line; sectionTitle = '';
    } else if (isSection || markdown) {
      flush(); sectionTitle = markdown?.[2] ?? line;
    } else buffer.push(line);
  }
  flush();
  if (!book.chapters.length) throw new Error('没有找到可阅读的正文。扫描版 PDF 需要先进行文字识别。');
  return book;
}

const contrasts: Record<string, string[]> = {
  '非排他性': ['非竞争性', '消费的可排除性', '服务的容量限制'],
  '非竞争性': ['非排他性', '消费的拥挤性', '成本的可分摊性'],
  '公共利益': ['组织利润', '个人偏好', '部门预算'],
  '公共问责': ['利润最大化', '顾客流失率', '股东表决'],
  '实践': ['主观确信', '定义本身', '个人经验的权威'],
  '分层抽样': ['便利抽样', '滚雪球抽样', '简单随机抽样'],
};
export function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function localQuestions(scope: Entry[], kind: Question['kind'], difficulty: Difficulty, focus: string[] = []): Question[] {
  const allTerms = [...new Set(scope.flatMap(e => concepts(e.section)))];
  return scope.flatMap(({ section }) => {
    const extracted = concepts(section);
    const matches = focus.filter(term => term && section.text.includes(term));
    const related = extracted.filter(term => focus.some(part => normal(part).includes(normal(term))));
    const terms = focus.length ? [...new Set([...matches, ...related])] : extracted;
    return terms.flatMap(answer => {
      const definition = sentences(section.text).find(s => s.startsWith(`${answer}是指`));
      const quote = definition || sentences(section.text).find(s => s.includes(answer) && s.length > answer.length + 3);
      if (!quote) return [];
      const blank = quote.split(answer).join('______');
      const distractors = [...new Set([...(contrasts[answer] ?? []), ...extracted, ...allTerms, '充分条件', '机会成本', '行政成本', '个体偏好'])].filter(t => t !== answer && !quote.includes(t)).slice(0, 3);
      const question: Question = { id: `${section.id}:${kind}:${difficulty}:${answer}`, section: section.id, kind, difficulty, answer, evidence: quote, rationale: `原文这里讨论的是「${answer}」。${quote}`, options: kind === 'choice' ? shuffle([answer, ...distractors]) : [], prompt: difficulty === '挑战' && kind === 'choice' ? `判断下列概念中，哪一项能使这句话与教材原意一致？\n${blank}` : blank };
      return [question];
    });
  });
}

export const grade = (question: Question, response: string) => normal(question.answer) === normal(response);
export function studyMix(state: State, scope: Entry[], count: number) {
  const bank = localQuestions(scope, 'choice', '适中').concat(localQuestions(scope, 'fill', '基础'));
  const score = (q: Question) => mastery(state.attempts, q.section) ?? -1;
  const weak = shuffle(bank.filter(q => score(q) < 50)).sort((a, b) => score(a) - score(b));
  const review = shuffle(bank.filter(q => score(q) >= 50 && score(q) < 80)).sort((a, b) => score(a) - score(b));
  const selected = weak.slice(0, Math.round(count * 0.8)).concat(review.slice(0, count - Math.round(count * 0.8)));
  const ids = new Set(selected.map(q => q.id));
  return selected.concat([...weak, ...review].filter(q => !ids.has(q.id))).slice(0, count);
}
