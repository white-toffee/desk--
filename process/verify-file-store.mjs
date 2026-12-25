import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true } });
try {
  const { buildArchive, writeArchive, archiveRoot } = await server.ssrLoadModule('/src/file-store.ts');
  const state = {
    version: 1,
    wishes: [{ id: 'w1', title: '邀请邻居', next: '写一张小卡片', target: 10 }],
    challenges: [{ id: 'c1', title: '发出邀请', target: 20 }],
    cards: ['joy', 'arena'],
    ideaOrder: ['i1'],
    claimed: [1],
    entries: [
      { id: 'j1', kind: 'joy', text: '春天第一朵花', created: '2026-12-22T10:00:00Z' },
      { id: 'e1', kind: 'expense', text: '准备邀请', amount: 2, created: '2026-12-22T10:01:00Z' },
      { id: 'r1', kind: 'review', text: '我愿意开口', created: '2026-12-22T10:02:00Z' },
      { id: 'i1', kind: 'idea', text: '点灯日', notes: [{ text: '再写一条', created: '2026-12-22T10:03:00Z' }], created: '2026-12-22T10:03:00Z' },
      { id: 'd1', kind: 'dream', text: '和朋友做灯', next: '找彩纸', created: '2026-12-22T10:04:00Z' },
      { id: 'a1', kind: 'attempt', text: '问朋友', outcome: 'rejected', created: '2026-12-22T10:05:00Z' },
      { id: 'c2', kind: 'checkin', text: '发出邀请', challengeId: 'c1', created: '2026-12-22T10:06:00Z' },
      { id: 's1', kind: 'start', text: '找到了纸', wishId: 'w1', created: '2026-12-22T10:07:00Z' },
    ],
  };
  const files = buildArchive(state);
  assert.equal(JSON.parse(files['幸福账簿/每日幸福.json'])[0].id, 'j1');
  assert.equal(JSON.parse(files['幸福账簿/能量支出.json'])[0].amount, 2);
  assert.equal(JSON.parse(files['宝匣/灵感纸条.json']).entries[0].notes[0].text, '再写一条');
  assert.equal(JSON.parse(files['擂台/挑战.json']).claimedChests[0], 1);
  assert.equal(JSON.parse(files['许愿/愿望.json']).starts[0].wishId, 'w1');
  assert.equal(JSON.parse(files['大厅/最新汇总.json']).happinessEnergy, -1);
  assert.equal(JSON.parse(files['拾灯客栈完整存档.json']).entries.length, state.entries.length);

  const root = { name: 'D:\\Test', directories: new Map(), data: new Map(),
    queryPermission: async () => 'granted',
    getDirectoryHandle(name, { create } = {}) {
      if (!this.directories.has(name) && !create) throw new DOMException('Missing', 'NotFoundError');
      if (!this.directories.has(name)) {
        const next = { name, directories: new Map(), data: this.data,
          getDirectoryHandle: root.getDirectoryHandle, getFileHandle: root.getFileHandle };
        this.directories.set(name, next);
      }
      return this.directories.get(name);
    },
    getFileHandle(name) {
      const current = this;
      return Promise.resolve({
        createWritable: async () => ({
          contents: '',
          write(value) { this.contents += value; },
          async close() { current.data.set(name, this.contents); },
        }),
        getFile: async () => ({ text: async () => current.data.get(name) }),
      });
    },
  };
  const count = await writeArchive(root, state);
  assert.equal(count, Object.keys(files).length);
  assert.ok(root.directories.has(archiveRoot));
  assert.equal(root.data.get('拾灯客栈完整存档.json'), files['拾灯客栈完整存档.json']);
  assert.match(root.data.get('说明.md'), /幸福账簿/);
  assert.equal(root.data.get('每日幸福.json'), files['幸福账簿/每日幸福.json']);
  assert.equal(root.data.get('挑战.json'), files['擂台/挑战.json']);
  console.log('通过：全部类别保留关联数据；主存档、房间文件与汇总可写入授权文件夹。');
} finally {
  await server.close();
}
