import { useState } from 'react';
import { isToday, kinds, newEntry, stamp, withEntry, type Entry, type State } from '../model';
import { Dialog, EntryRows, PageTitle, formText, type Save } from '../ui';

export function account(state: State) {
  const income = state.entries.filter(item => item.kind === 'joy');
  const expenses = state.entries.filter(item => item.kind === 'expense');
  const spent = expenses.reduce((sum, entry) => sum + (entry.amount ?? 0), 0);
  return { income, expenses, spent, balance: income.length - spent };
}

export function Ledger({ state, save }: { state: State; save: Save }) {
  const [tab, setTab] = useState<'income' | 'expenses' | 'history'>('income');
  const [reflection, setReflection] = useState<Entry | 'new' | null>(null);
  const { income, expenses, spent, balance } = account(state);
  return <>
    <PageTitle icon="book" title="账簿" description="记下滋养你的事，也记下哪些事需要力气。" />
    <div className="stat-grid">
      <article className="panel"><span>幸福能量</span><strong>{balance}</strong></article>
      <article className="panel"><span>累计收入</span><strong>+{income.length}</strong></article>
      <article className="panel"><span>累计支出</span><strong>−{spent}</strong></article>
    </div>
    <section className="panel">
      <div className="tabs" aria-label="账簿分类">
        <button aria-pressed={tab === 'income'} onClick={() => setTab('income')}>幸福收入</button>
        <button aria-pressed={tab === 'expenses'} onClick={() => setTab('expenses')}>能量支出</button>
        <button aria-pressed={tab === 'history'} onClick={() => setTab('history')}>晚间复盘与收藏</button>
      </div>
      {tab === 'income' && <EntryRows entries={income} empty="在客栈门前放飞一盏灯，幸福就会记在这里。" />}
      {tab === 'expenses' && <>
        <form className="inline-form" onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const text = formText(form, 'text');
          const amount = Number(formText(form, 'amount'));
          if (!text || !Number.isSafeInteger(amount) || amount <= 0) return;
          const entry = newEntry('expense', text, { amount });
          if (await save(data => withEntry(data, entry), '已记入支出')) form.reset();
        }}>
          <label>哪件事需要花力气？<input name="text" placeholder="例如，准备一次不太敢发出的邀请" required /></label>
          <label className="amount">能量<input name="amount" type="number" defaultValue={1} min={1} max={99999} required /></label>
          <button className="button">记支出</button>
        </form>
        <EntryRows entries={expenses} empty="需要时可以在这里记一笔。" />
      </>}
      {tab === 'history' && <>
        <div className="section-title"><h2>今日足迹</h2><button className="quiet" onClick={() => setReflection('new')}>写一句复盘</button></div>
        <ul className="entry-rows">{state.entries.filter(entry => entry.kind !== 'review' && isToday(entry.created)).map(entry =>
          <li key={entry.id}><div><span className="muted">{kinds[entry.kind]} · {stamp(entry.created)}</span>
            <p className="preserve">{entry.text || kinds[entry.kind]}</p></div>
            <button className="quiet" onClick={() => setReflection(entry)}>写感想</button></li>)}</ul>
        <h2 className="history-title">过去的复盘与收藏</h2>
        <EntryRows entries={state.entries.filter(entry => entry.kind === 'note' || entry.kind === 'review' || entry.saved)}
          empty="复盘与收藏会留在这里。" />
      </>}
    </section>
    {reflection && <Dialog title="写下今晚的感想" close={() => setReflection(null)}>
      {reflection !== 'new' && <p className="muted preserve">{reflection.text || kinds[reflection.kind]}</p>}
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const text = formText(event.currentTarget, 'text');
        if (!text) return;
        const entry = newEntry('review', text, { sourceId: reflection === 'new' ? undefined : reflection.id });
        if (await save(data => withEntry(data, entry), '已保存今晚的感想')) setReflection(null);
      }}>
        <label>哪一步值得留下？<textarea name="text" rows={3} required /></label>
        <button className="button">保存感想</button>
      </form>
    </Dialog>}
  </>;
}
