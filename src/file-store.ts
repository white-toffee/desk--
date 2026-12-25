import { kinds, type State } from './model';
import type { InnDirectoryHandle } from './storage';

export const stateFile = '拾灯客栈完整存档.json';
export const archiveRoot = '客栈分门别类';

const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

export function buildArchive(state: State): Record<string, string> {
  const entries = state.entries;
  const ledger = entries.filter(entry => ['joy', 'expense', 'note', 'review'].includes(entry.kind));
  const ideas = entries.filter(entry => entry.kind === 'idea');
  const arena = entries.filter(entry => entry.kind === 'attempt' || entry.kind === 'checkin');
  const stories = entries.filter(entry => entry.kind === 'dream');
  const starts = entries.filter(entry => entry.kind === 'start');
  const index = [
    '# 拾灯客栈 · 文件索引', '',
    'JSON 副本按房间分类，完整存档用于恢复客栈。',
    '', '- 幸福账簿/每日幸福.json 放灯记录。',
    '- 幸福账簿/能量支出.json 行动支出。',
    '- 幸福账簿/晚间复盘.json 日常记录与晚间感想。',
    '- 宝匣/灵感纸条.json 纸条、续写、拼接和顺序。',
    '- 上舞台/登台故事.json 愿景故事与下一步。',
    '- 擂台/挑战.json 1000 次拒绝、自定义打卡、宝箱。',
    '- 许愿/愿望.json 愿望与启动记录。',
    '- 大厅/布置.json 大厅卡片和纸条顺序。',
    '- ' + stateFile + ' 可完整恢复所有数据。', '',
    '分类文件由客栈维护。想整理文件时先导出副本。编辑分类文件不会写回客栈。',
  ].join('\n');
  return {
    [stateFile]: json(state),
    '说明.md': index,
    '幸福账簿/每日幸福.json': json(ledger.filter(entry => entry.kind === 'joy')),
    '幸福账簿/能量支出.json': json(ledger.filter(entry => entry.kind === 'expense')),
    '幸福账簿/晚间复盘.json': json(ledger.filter(entry => entry.kind === 'note' || entry.kind === 'review')),
    '幸福账簿/全部记录.json': json(ledger),
    '宝匣/灵感纸条.json': json({ order: state.ideaOrder ?? [], entries: ideas }),
    '宝匣/搜索索引.json': json(ideas.map(entry => ({
      id: entry.id, text: entry.text, notes: entry.notes ?? [], created: entry.created,
    }))),
    '上舞台/登台故事.json': json(stories),
    '擂台/挑战.json': json({
      challenges: [{ id: '1000-rejections', title: '1000 次拒绝', target: 1000 }, ...state.challenges ?? []],
      records: arena, claimedChests: state.claimed,
    }),
    '许愿/愿望.json': json({ wishes: state.wishes, starts }),
    '大厅/布置.json': json({ cards: state.cards ?? [], ideaOrder: state.ideaOrder ?? [] }),
    '大厅/最新汇总.json': json({
      happinessEnergy: entries.filter(entry => entry.kind === 'joy').length -
        entries.filter(entry => entry.kind === 'expense').reduce((sum, entry) => sum + (entry.amount ?? 0), 0),
      happiness: entries.find(entry => entry.kind === 'joy') ?? null,
      idea: ideas[0] ?? null,
      story: stories[0] ?? null,
      wishes: state.wishes.length,
    }),
    '大厅/记录种类.json': json(Object.fromEntries(Object.keys(kinds).map(kind =>
      [kinds[kind as keyof typeof kinds], entries.filter(entry => entry.kind === kind)]))),
  };
}

async function put(root: FileSystemDirectoryHandle, path: string, contents: string) {
  let directory = root;
  const segments = path.split('/');
  for (const name of segments.slice(0, -1)) directory = await directory.getDirectoryHandle(name, { create: true });
  const file = await directory.getFileHandle(segments.at(-1)!, { create: true });
  const writable = await file.createWritable();
  await writable.write(contents);
  await writable.close();
}

export async function writeArchive(directory: InnDirectoryHandle, state: State) {
  if (await directory.queryPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('directory_permission_required');
  }
  const root = await directory.getDirectoryHandle(archiveRoot, { create: true });
  const files = buildArchive(state);
  for (const [path, contents] of Object.entries(files)) await put(root, path, contents);
  return Object.keys(files).length;
}

export async function askDirectoryPermission(directory: InnDirectoryHandle) {
  if (await directory.requestPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('directory_permission_required');
  }
}

export async function readArchive(directory: InnDirectoryHandle): Promise<unknown> {
  const root = await directory.getDirectoryHandle(archiveRoot);
  const file = await root.getFileHandle(stateFile);
  return JSON.parse(await (await file.getFile()).text());
}

export type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: { id?: string; mode?: 'readwrite' }) => Promise<InnDirectoryHandle>;
};
