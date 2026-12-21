export const subjects = [
  { id: 'politics', name: '政治', tint: '#fbe8ee', ink: '#a44365', tone: '#d8799b', icon: 'landmark' },
  { id: 'english', name: '英语', tint: '#e7efff', ink: '#4663a6', tone: '#7899ed', icon: 'languages' },
  { id: 'management', name: '公共管理学', tint: '#eee8fd', ink: '#6f50b1', tone: '#9a7ce0', icon: 'layers' },
  { id: 'policy', name: '公共政策', tint: '#ffeedf', ink: '#9a592f', tone: '#dd9a65', icon: 'compass' },
  { id: 'methods', name: '公共管理研究方法', tint: '#e5f4ec', ink: '#397658', tone: '#69aa87', icon: 'flask' },
] as const;

export type SubjectId = typeof subjects[number]['id'];
export type Difficulty = '基础' | '适中' | '挑战';
export type Section = { id: string; title: string; text: string; example?: string; terms?: string[] };
export type Chapter = { id: string; title: string; sections: Section[] };
export type Book = { id: string; name: string; subject: SubjectId; chapters: Chapter[]; example?: boolean; sourceName?: string; importedAt?: number; deleted?: boolean };
export type Entry = { book: Book; chapter: Chapter; section: Section };
export type Question = { id: string; section: string; prompt: string; options: string[]; answer: string; evidence: string; rationale: string; kind: 'choice' | 'fill'; difficulty: Difficulty };
export type Attempt = { id: string; question: Question; response: string; correct: boolean; time: number; deleted?: boolean };
export type Visit = { id: string; section: string; time: number; deleted?: boolean };
export type History = { id: string; kind: '导入' | '改名' | '完成' | '删除' | '恢复'; text: string; time: number; deleted?: boolean };
export type Settings = { endpoint: string; model: string; dailyGoal: number; theme: 'light' | 'soft' };
export type State = {
  books: Book[]; subject: SubjectId; cursors: Partial<Record<SubjectId, string>>;
  done: string[]; attempts: Attempt[]; visits: Visit[]; history: History[]; seconds: Record<string, number>;
  settings: Settings;
};

type Seed = [string, string, string, string];
const seeds: Record<SubjectId, [string, Seed[]][]> = {
  politics: [
    ['马克思主义基本原理', [
      ['物质与意识', '物质具有客观实在性，不依赖于人的意识。意识是物质世界长期发展的产物，也是人脑对客观世界的反映。', '气温不会因为你希望放晴而升高；但你可以看天气预报，决定穿什么。', '客观实在性'],
      ['实践与认识', '实践是认识的来源、动力和目的，也是检验认识真理性的唯一标准。认识又能反过来指导实践。', '觉得某种复习法有效，可以实际试一周，再用回忆测试来检验。', '实践'],
    ]],
    ['政治经济学', [
      ['商品的二因素', '商品具有使用价值和价值两个因素。使用价值是商品的有用性，价值体现凝结在商品中的无差别的人类劳动。', '一把伞能遮雨，这是它的使用价值；作为交换物，它还具有价值。', '使用价值'],
      ['劳动的二重性', '具体劳动创造使用价值，抽象劳动形成商品的价值。二者是同一劳动过程的两个方面。', '裁缝缝制衣服是具体劳动；撇开具体形式看人类劳动力的耗费，则是抽象劳动。', '抽象劳动'],
    ]],
  ],
  english: [
    ['阅读理解', [
      ['主旨与段落功能', '主旨题要求概括全文中心，而不是复述某个细节。段落功能题关注该段在论证中的作用，例如提出问题、提供证据或回应反驳。', '一篇文章开头写了一个糟糕的通勤故事，但全文在讨论弹性办公，故事只是引入。', '全文中心'],
      ['定位与同义替换', '细节题先定位相关语句，再核对选项与原文的语义是否等价。词面相似不等于语义一致，需要检查范围和程度。', '原文说 some students，选项写 all students，话题相同但范围不同。', '语义'],
    ]],
    ['写作表达', [
      ['论证段落结构', '一个论证段落通常包括主题句、解释或证据，以及与中心论点的衔接。证据需要明确支持该段主张。', '讨论公共交通时，可以先提出缩短通勤的主张，再补充线路密度数据。', '主题句'],
      ['衔接与连贯', '衔接可以通过指代、复现和连接词实现。连贯不仅依赖显性的连接形式，还依赖句意之间的逻辑联系。', '即使写了 however，前后两句没有转折关系，段落也不会更连贯。', '逻辑联系'],
    ]],
  ],
  management: [
    ['公共管理导论', [
      ['公共管理的内涵', '公共管理是公共组织及其他社会主体为实现公共利益而开展的组织、协调和服务活动。公共管理不仅关注效率，也关注公平、责任与公共价值。', '街道改善社区助餐时，可以与餐馆、志愿者协作，同时兼顾价格、覆盖率和老人能否到达。', '公共利益'],
      ['公共管理与私人管理', '公共管理以公共利益为主要目标，通常面向多元利益相关者并接受公共问责。私人管理主要服务于组织目标，也受到法律和社会责任约束。', '公交线路即使客流少，仍可能为了保障偏远社区的出行而保留。', '公共问责'],
      ['公共价值', '公共价值关注公共行动对社会创造的利益及其正当性。评价公共价值时，应综合考量服务效果、公平性以及公众信任。', '办事大厅效率提升了，但老人使用不了自助设备，整体公共价值未必提高。', '公平性'],
    ]],
    ['公共部门与公共物品', [
      ['公共物品的基本特征', '纯公共物品具有非排他性与非竞争性。非排他性是指难以阻止未付费者享用；非竞争性是指增加一人的消费不会减少他人可获得的数量或利益。非排他性可能带来搭便车问题。', '一座灯塔亮起来后，经过的船通常都能看见。没有付费的船也很难被挡住，一艘船看到灯光也不妨碍另一艘船。', '非排他性|非竞争性|搭便车'],
      ['准公共物品', '准公共物品不同时完全满足非排他性与非竞争性。服务在容量充足时可能近似非竞争，达到容量限制后则会出现拥挤。', '平时空旷的公园里，多一个人影响不大；节假日拥挤时，情况就不一样。', '拥挤'],
      ['公共物品的供给', '由于搭便车，市场可能无法提供足量的公共物品。公共部门可通过财政筹资、购买服务或协调社会组织来支持公共物品供给。', '防洪设施保护整个区域，常通过公共预算筹资，不依赖每户自愿购买。', '财政筹资'],
    ]],
    ['公共组织与绩效', [
      ['绩效的衡量', '绩效衡量可以区分投入、产出与结果。产出是直接交付的服务或产品，结果则指行动产生的实际变化。', '培训场次属于产出，就业率变化更接近结果。', '产出|结果'],
      ['组织协调', '跨部门协调旨在减少信息不对称与目标冲突。明确职责、建立信息共享机制，可以降低协作成本。', '暴雨时交警、气象和排水部门共享信息，有助于一起安排交通和排涝。', '信息共享'],
    ]],
  ],
  policy: [
    ['政策过程', [
      ['议程设置', '议程设置是公共问题进入决策者关注范围的过程。问题被公众讨论，不必然进入政府正式议程。', '居民经常抱怨过街不安全，只有当相关部门正式讨论改造时，才进入正式议程。', '正式议程'],
      ['政策执行', '政策执行是将政策目标和决定转化为实际行动的过程。执行受资源、组织协调和执行者理解等因素影响。', '有了垃圾分类规则，还需要垃圾桶、收运安排和社区协调才能落地。', '资源'],
    ]],
    ['政策评估', [
      ['过程与结果评估', '过程评估考察政策实施得如何，结果评估考察政策对象发生了哪些变化。观察到变化不等于已经证明政策造成了变化。', '测量课后服务覆盖率属于过程视角，比较参与者成绩变化属于结果视角。', '过程评估|结果评估'],
      ['政策工具', '政策工具是政府用来实现政策目标的手段，例如规制、经济激励和信息提供。工具选择应考虑目标、成本与目标群体。', '减少一次性用品可以采用收费、限制销售或提示是否需要餐具。', '经济激励'],
    ]],
  ],
  methods: [
    ['研究设计', [
      ['研究问题与假设', '研究问题指出需要回答的现象或关系。研究假设对变量关系作出可检验的预测。', '公共交通更方便是否会减少驾车，是问题；新增地铁站会降低周边通勤开车比例，是假设。', '可检验'],
      ['信度与效度', '信度反映测量的一致性，效度反映测量是否真正测到了目标概念。高信度不自动意味着高效度。', '一台总是多显示两公斤的秤很稳定，但读数不准确。', '一致性|效度'],
    ]],
    ['资料收集与分析', [
      ['概率抽样', '概率抽样要求总体单位具有已知且非零的入样概率。分层抽样先划分层，再从各层抽取样本。', '校园调查按年级分组后在每个年级随机抽人，是分层抽样的例子。', '分层抽样'],
      ['相关与因果', '相关关系表示变量之间存在共同变化，但不必然意味着因果关系。因果推断通常需要考虑时间顺序和可能的混杂因素。', '夏天冰淇淋销量和游泳人数都上升，两者可能都受气温影响。', '混杂因素'],
    ]],
  ],
};

export const demoBooks: Book[] = subjects.map(({ id, name }) => ({
  id: `sample-${id}`, name: `${name} · 示例讲义`, subject: id, example: true, sourceName: '内置示例资料', importedAt: Date.now(),
  chapters: seeds[id].map(([title, items], ci) => ({
    id: `${id}-c${ci}`, title,
    sections: items.map(([sectionTitle, text, example, terms], si) => ({
      id: `${id}-${ci}-${si}`, title: sectionTitle, text, example, terms: terms.split('|'),
    })),
  })),
}));

const demoScores: [string, number, number][] = [['management-0-0', 4, 5], ['management-0-1', 3, 5], ['management-0-2', 4, 5], ['english-0-0', 2, 4]];
export const initialState = (): State => ({
  books: demoBooks, subject: 'management',
  cursors: { management: 'management-1-0' },
  done: ['politics-0-0', 'english-0-0', 'english-0-1', 'management-0-0', 'management-0-1', 'management-0-2', 'policy-0-0'],
  attempts: demoScores.flatMap(([id, correct, total]) => {
    const section = demoBooks.flatMap(book => book.chapters.flatMap(ch => ch.sections)).find(item => item.id === id)!;
    const answer = section.terms![0];
    const question: Question = { id: `demo-${id}`, section: id, prompt: `请回忆「${section.title}」中的关键概念。`, answer, options: [], rationale: section.text, evidence: section.text, kind: 'fill', difficulty: '基础' };
    return Array.from({ length: total }, (_, i) => ({ id: `${id}-sample-${i}`, question, response: i < correct ? answer : '记忆不完整', correct: i < correct, time: 0 }));
  }),
  visits: [], history: [], seconds: {}, settings: { endpoint: '', model: '', dailyGoal: 15, theme: 'soft' },
});
