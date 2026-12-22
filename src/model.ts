export type Kind = 'note' | 'idea' | 'attempt' | 'start' | 'review' | 'joy' | 'expense' | 'dream' | 'checkin';
export type Outcome = 'pending' | 'accepted' | 'rejected';
export type Wish = { id: string; title: string; next: string; target: number | null };
export type Entry = {
  id: string;
  kind: Kind;
  text: string;
  created: string;
  wishId?: string;
  outcome?: Outcome;
  sourceId?: string;
  saved?: boolean;
  amount?: number;
  challengeId?: string;
  notes?: { text: string; created: string }[];
  parts?: string[];
  next?: string;
};
export type Challenge = { id: string; title: string; target: number };
export type HallCard = 'joy' | 'idea' | 'arena' | 'dream' | 'wish';
export type State = {
  version: 1; wishes: Wish[]; entries: Entry[]; claimed: number[];
  challenges?: Challenge[]; cards?: HallCard[]; ideaOrder?: string[];
};
export const hallCards: Record<HallCard, string> = {
  joy: '客栈账户', idea: '最近的灵感', arena: '擂台进度', dream: '最近登台', wish: '我的愿望',
};

export const milestones = [1, 5, 10, 25, 50, 100, 250, 500, 1000];
export const rewards = ['给自己泡一杯喜欢的茶', '听一首喜欢的歌', '吃一顿喜欢的早餐'];
export const kinds: Record<Kind, string> = {
  note: '日常记录', idea: '灵感', attempt: '开口挑战', start: '愿望启动', review: '晚间复盘',
  joy: '每日幸福', expense: '能量支出', dream: '登台故事', checkin: '擂台打卡',
};
export const outcomes: Record<Outcome, string> = {
  pending: '待回音', accepted: '已接受', rejected: '明确拒绝',
};
export const empty: State = { version: 1, wishes: [], entries: [], claimed: [] };

export function localDay(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function newEntry(kind: Kind, text = '', extra: Partial<Entry> = {}): Entry {
  return { id: crypto.randomUUID(), kind, text, created: new Date().toISOString(), ...extra };
}

export const readableDate = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
export const stamp = (created: string) => readableDate.format(new Date(created));
export const isToday = (created: string) => localDay(new Date(created)) === localDay(new Date());
export const withEntry = (data: State, entry: Entry): State => ({ ...data, entries: [entry, ...data.entries] });

export function isBackup(value: unknown): value is State {
  if (!value || typeof value !== 'object') return false;
  const data = value as State;
  if (data.version !== 1 || !Array.isArray(data.entries) || !Array.isArray(data.wishes) ||
      !Array.isArray(data.claimed)) return false;
  if (!data.wishes.every(wish => wish && typeof wish.id === 'string' && wish.id &&
      typeof wish.title === 'string' && wish.title.trim() && typeof wish.next === 'string' &&
      (wish.target === null || (Number.isSafeInteger(wish.target) && wish.target > 0)))) return false;
  const wishIds = new Set(data.wishes.map(wish => wish.id));
  if (!data.entries.every(entry => entry && typeof entry.id === 'string' && entry.id &&
      Object.hasOwn(kinds, entry.kind) && typeof entry.text === 'string' &&
      typeof entry.created === 'string' && Number.isFinite(Date.parse(entry.created)) &&
      (entry.wishId === undefined || wishIds.has(entry.wishId)) &&
      (entry.sourceId === undefined || typeof entry.sourceId === 'string') &&
      (entry.saved === undefined || typeof entry.saved === 'boolean') &&
      (entry.kind === 'attempt' ? Object.hasOwn(outcomes, entry.outcome ?? '') : entry.outcome === undefined))) return false;
  const entryIds = new Set(data.entries.map(entry => entry.id));
  const challenges = data.challenges ?? [];
  if (!Array.isArray(challenges) || !challenges.every(item => item && typeof item.id === 'string' &&
    typeof item.title === 'string' && item.title.trim() && Number.isSafeInteger(item.target) && item.target > 0)) return false;
  const challengeIds = new Set(challenges.map(item => item.id));
  if (challengeIds.size !== challenges.length) return false;
  if (data.cards !== undefined && (!Array.isArray(data.cards) || new Set(data.cards).size !== data.cards.length ||
    !data.cards.every(card => Object.hasOwn(hallCards, card)))) return false;
  if (data.ideaOrder !== undefined && (!Array.isArray(data.ideaOrder) || new Set(data.ideaOrder).size !== data.ideaOrder.length ||
    !data.ideaOrder.every(id => entryIds.has(id)))) return false;
  return entryIds.size === data.entries.length && wishIds.size === data.wishes.length &&
    data.entries.every(entry => !entry.sourceId || entryIds.has(entry.sourceId)) &&
    data.entries.every(entry =>
      (entry.kind !== 'expense' || (Number.isSafeInteger(entry.amount) && entry.amount! > 0)) &&
      (entry.kind !== 'checkin' || challengeIds.has(entry.challengeId ?? '')) &&
      (entry.next === undefined || typeof entry.next === 'string') &&
      (entry.parts === undefined || (Array.isArray(entry.parts) && entry.parts.every(id => id !== entry.id && entryIds.has(id)))) &&
      (entry.notes === undefined || (Array.isArray(entry.notes) && entry.notes.every(note => note &&
        typeof note.text === 'string' && typeof note.created === 'string' && Number.isFinite(Date.parse(note.created)))))) &&
    new Set(data.claimed).size === data.claimed.length &&
    data.claimed.every(number => milestones.includes(number));
}
