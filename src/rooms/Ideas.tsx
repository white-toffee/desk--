import { useState } from 'react';
import { newEntry, stamp, withEntry, type Entry, type State } from '../model';
import { Dialog, PageTitle, downloadFile, formText, type Save } from '../ui';

function sortedIdeas(state: State) {
  const ideas = state.entries.filter(entry => entry.kind === 'idea');
  const saved = state.ideaOrder ?? [];
  const rank = new Map(saved.map((id, index) => [id, index]));
  return ideas.sort((a, b) => (rank.get(a.id) ?? -1) - (rank.get(b.id) ?? -1));
}

export function Ideas({ state, save }: { state: State; save: Save }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const ideas = sortedIdeas(state);
  const active = ideas.find(entry => entry.id === open);
  const matches = ideas.filter(entry => [entry.text, ...entry.notes?.map(note => note.text) ?? []]
    .some(text => text.toLowerCase().includes(query.trim().toLowerCase())));
  const parts = selected.map(id => ideas.find(entry => entry.id === id)).filter((entry): entry is Entry => Boolean(entry));

  function reorder(id: string, destination: string) {
    if (id === destination) return;
    void save(data => {
      const order = sortedIdeas(data).map(entry => entry.id);
      const index = order.indexOf(destination);
      const from = order.indexOf(id);
      if (index < 0 || from < 0) return data;
      order.splice(from, 1);
      order.splice(index, 0, id);
      return { ...data, ideaOrder: order };
    }, '纸条顺序已保存');
  }

  function exportIdeas() {
    const rows = parts.length ? parts : matches;
    const text = rows.map(entry => {
      const sources = entry.parts?.map(id => ideas.find(item => item.id === id)?.text).filter(Boolean) ?? [];
      return [stamp(entry.created), entry.text, ...sources.map(source => '来源：' + source),
        ...entry.notes?.map(note => stamp(note.created) + ' · ' + note.text) ?? []].join('\n\n');
    }).join('\n\n---\n\n');
    downloadFile('拾灯客栈-灵感纸条.md', '# 灵感纸条\n\n' + text);
  }

  return <>
    <PageTitle icon="spark" title="宝匣" description="随手收下一张纸条，等想到新东西时再回来接着写。">
      <button className="quiet" disabled={!matches.length && !parts.length} onClick={exportIdeas}>
        {parts.length ? '导出选中纸条' : '导出灵感'}
      </button>
    </PageTitle>
    <section className="panel">
      <form className="inline-form" onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const text = formText(form, 'idea');
        if (text && await save(data => withEntry(data, newEntry('idea', text)), '纸条已收入宝匣')) form.reset();
      }}>
        <label>放进一张纸条<textarea name="idea" rows={2} required placeholder="一句灵感、一段摘录，或者一个链接" /></label>
        <button className="button">收进宝匣</button>
      </form>
      <div className="idea-toolbar">
        <input placeholder="搜索纸条或续写" aria-label="搜索灵感" value={query} onChange={event => setQuery(event.target.value)} />
        <button className="quiet" disabled={parts.length < 2} onClick={() => setMerging(true)}>拼接选中{parts.length ? ' · ' + parts.length : ''}</button>
      </div>
      {matches.length ? <div className="paper-grid">{matches.map((entry, index) =>
        <article key={entry.id} className={'paper paper-' + index % 4 + (dragging === entry.id ? ' dragging' : '')}
          draggable={!query.trim()} onDragStart={event => { event.dataTransfer.setData('text/plain', entry.id); setDragging(entry.id); }}
          onDragEnd={() => setDragging(null)} onDragOver={event => { if (dragging) event.preventDefault(); }}
          onDrop={event => { event.preventDefault(); if (dragging) reorder(dragging, entry.id); setDragging(null); }}>
          <label className="paper-select"><input type="checkbox" aria-label={'选中纸条 ' + (index + 1)} checked={selected.includes(entry.id)}
            onChange={event => setSelected(event.target.checked ? [...selected, entry.id] : selected.filter(id => id !== entry.id))} />
            <time dateTime={entry.created}>{stamp(entry.created)}</time></label>
          <p className="preserve">{entry.text}</p>
          <div className="paper-actions"><button className="ink-link" onClick={() => setOpen(entry.id)}>打开纸条{entry.notes?.length ? ' · ' + entry.notes.length : ''}</button>
            {!query.trim() && index > 0 && <button className="ink-link" aria-label={'上移纸条 ' + (index + 1)}
              onClick={() => reorder(entry.id, matches[index - 1].id)}>↑</button>}</div>
        </article>)}</div> : <p className="empty">{query ? '没找到匹配的纸条。' : '宝匣还是空的，写下一句就可以。'}</p>}
    </section>
    {merging && <Dialog title="拼接灵感" close={() => setMerging(false)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const text = formText(event.currentTarget, 'combined');
        if (!text || parts.length < 2) return;
        const combined = newEntry('idea', text, { parts: parts.map(entry => entry.id) });
        if (await save(data => withEntry(data, combined), '拼接后的纸条已保存')) {
          setMerging(false);
          setSelected([]);
        }
      }}>
        <label>把这些点子接在一起<textarea name="combined" required rows={6} defaultValue={parts.map(entry => entry.text).join('\n\n')} /></label>
        <button className="button">保存为新纸条</button>
      </form>
    </Dialog>}
    {active && <Dialog title="灵感纸条" close={() => setOpen(null)}>
      <p className="preserve">{active.text}</p>
      {active.parts?.length ? <div className="tags">{active.parts.map(id => {
        const source = ideas.find(entry => entry.id === id);
        return source && <button key={id} className="quiet" onClick={() => setOpen(id)}>来源 · {source.text.slice(0, 16)}</button>;
      })}</div> : null}
      {active.notes?.map((note, index) => <div className="note" key={index}><time>{stamp(note.created)}</time><p className="preserve">{note.text}</p></div>)}
      {state.wishes.length > 0 && <form className="inline-form" onSubmit={event => {
        event.preventDefault();
        const wishId = formText(event.currentTarget, 'wish');
        void save(data => ({ ...data, wishes: data.wishes.map(item => item.id === wishId ? { ...item, next: active.text } : item),
          entries: data.entries.map(entry => entry.id === active.id ? { ...entry, wishId } : entry) }), '已设为愿望的下一步');
      }}>
        <label>用在一个愿望上<select name="wish" key={active.id} defaultValue={active.wishId ?? state.wishes[0].id}>
          {state.wishes.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label><button className="quiet">设为下一步</button>
      </form>}
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const text = formText(form, 'note');
        if (!text) return;
        const note = { text, created: new Date().toISOString() };
        if (await save(data => ({ ...data, entries: data.entries.map(entry => entry.id === active.id
          ? { ...entry, notes: [...entry.notes ?? [], note] } : entry) }), '已保存续写')) form.reset();
      }}>
        <label>续写这张纸条<textarea name="note" rows={3} required placeholder="现在又想到什么？" /></label><button className="button">添加续写</button>
      </form>
    </Dialog>}
  </>;
}
