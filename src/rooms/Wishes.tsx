import { useEffect, useState } from 'react';
import { newEntry, withEntry, type State, type Wish } from '../model';
import { Dialog, EntryRows, PageTitle, formText, type Save } from '../ui';

function Start({ wish, save, close }: { wish: Wish; save: Save; close: () => void }) {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(120);
  useEffect(() => {
    if (!until) return;
    const clock = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) window.clearInterval(clock);
    }, 250);
    return () => window.clearInterval(clock);
  }, [until]);
  return <Dialog title={wish.title} close={close}>
    <p className="preserve">{wish.next || '选一个你现在愿意做的小动作。'}</p>
    {until ? <p className="metric" aria-label="剩余时间">{left ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '两分钟到了，可以收工。'}</p>
      : <button className="quiet" onClick={() => setUntil(Date.now() + 120000)}>开始两分钟</button>}
    <form className="stack" onSubmit={async event => {
      event.preventDefault();
      const entry = newEntry('start', formText(event.currentTarget, 'text'), { wishId: wish.id });
      if (await save(data => withEntry(data, entry), '收下 1 点启动经验')) close();
    }}>
      <label>想给这次启动留句话吗？（可选）<textarea rows={2} name="text" /></label>
      <button className="button">记下这次启动</button>
    </form>
  </Dialog>;
}

export function Wishes({ state, save }: { state: State; save: Save }) {
  const [editing, setEditing] = useState<Wish | 'new' | null>(null);
  const [starting, setStarting] = useState<Wish | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const existing = editing === 'new' ? null : editing;
  return <>
    <PageTitle icon="lantern" title="许愿" description="写下你想走向哪里。想到下一步时，再把它添上。">
      <button className="button" onClick={() => setEditing('new')}>许一个愿</button>
    </PageTitle>
    {state.wishes.length ? <div className="custom-grid">{state.wishes.map(wish => {
      const entries = state.entries.filter(entry => entry.kind === 'start' && entry.wishId === wish.id);
      return <article className="panel" key={wish.id}>
        <div className="section-title"><h2>{wish.title}</h2><button className="quiet" onClick={() => setEditing(wish)}>编辑愿望</button></div>
        <p className="preserve">{wish.next || '还没有写下下一步。'}</p>
        <p className="metric">启动经验 · {entries.length}{wish.target ? ' / ' + wish.target : ''}</p>
        {wish.target && <progress aria-label={wish.title + '启动进度'} value={Math.min(entries.length, wish.target)} max={wish.target} />}
        <div className="actions"><button className="button" onClick={() => setStarting(wish)}>我开始了</button>
          <button className="quiet" aria-expanded={history === wish.id} onClick={() => setHistory(history === wish.id ? null : wish.id)}>启动足迹</button></div>
        {history === wish.id && <EntryRows entries={entries} empty="你愿意开始的每一次都会记在这里。" />}
      </article>;
    })}</div> : <section className="panel empty">许愿树空着一个位置，等你写下一件想做的事。</section>}
    {editing && <Dialog title={existing ? '编辑愿望' : '许一个愿'} close={() => setEditing(null)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const title = formText(event.currentTarget, 'title');
        const next = formText(event.currentTarget, 'next');
        const target = Number(formText(event.currentTarget, 'target')) || null;
        if (!title) return;
        const wish = { id: existing?.id ?? crypto.randomUUID(), title, next, target };
        if (await save(data => ({ ...data, wishes: existing
          ? data.wishes.map(item => item.id === wish.id ? wish : item) : [wish, ...data.wishes] }), '愿望挂好了')) setEditing(null);
      }}>
        <label>愿望名称<input required name="title" defaultValue={existing?.title} maxLength={80} /></label>
        <label>下一小步（可选）<textarea name="next" defaultValue={existing?.next} rows={3} /></label>
        <label>累计启动目标（可选）<input name="target" type="number" min={1} max={100000} defaultValue={existing?.target ?? ''} /></label>
        <button className="button">保存愿望</button>
      </form>
    </Dialog>}
    {starting && <Start wish={starting} save={save} close={() => setStarting(null)} />}
  </>;
}
