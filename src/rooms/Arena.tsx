import { useState } from 'react';
import { isToday, milestones, newEntry, outcomes, rewards, stamp, withEntry, type Challenge, type Entry, type Outcome, type State } from '../model';
import { Dialog, Icon, PageTitle, formText, type Save } from '../ui';

export function rejectionStats(state: State) {
  const attempts = state.entries.filter(entry => entry.kind === 'attempt');
  return { attempts, rejected: attempts.filter(entry => entry.outcome === 'rejected').length };
}

export function Arena({ state, save }: { state: State; save: Save }) {
  const { attempts, rejected } = rejectionStats(state);
  const [challenge, setChallenge] = useState<Challenge | 'new' | null>(null);
  const [showAttempts, setShowAttempts] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const next = milestones.find(number => number > rejected);

  function addAttempt(outcome: Outcome) {
    const entry = newEntry('attempt', '', { outcome });
    void save(data => withEntry(data, entry), '已记录一次真实的开口');
    setShowAttempts(true);
  }

  return <>
    <PageTitle icon="chest" title="擂台" description="记录你愿意试的事。中断几天，回来还能接着记。">
      <button className="button" onClick={() => setChallenge('new')}>新建挑战</button>
    </PageTitle>
    <section className="panel arena-main">
      <div className="section-title"><h2>1000 次拒绝</h2><span className="muted">已开口 {attempts.length} 次</span></div>
      <div className="section-title metric"><span>明确拒绝</span><strong>{rejected} / 1000</strong></div>
      <progress aria-label="拒绝次数" value={Math.min(rejected, 1000)} max={1000} />
      <div className="actions"><button className="button" onClick={() => addAttempt('pending')}>已开口</button>
        <button className="quiet" onClick={() => addAttempt('rejected')}>新记一次拒绝</button>
        <button className="quiet" aria-expanded={showAttempts} onClick={() => setShowAttempts(value => !value)}>开口记录</button></div>
      <p className="muted">收到答复后，可以在原记录上改结果。{next && '下个宝箱在第 ' + next + ' 次。'}</p>
      <div className="chests">{milestones.map((number, index) => {
        const claimed = state.claimed.includes(number);
        const reward = rewards[index % rewards.length];
        return <button key={number} className="chest" disabled={claimed || rejected < number} title={reward}
          onClick={() => void save(data => data.claimed.includes(number) || rejectionStats(data).rejected < number ? data :
            { ...data, claimed: [...data.claimed, number] }, '打开宝箱 · ' + reward)}>
          <Icon name="chest" /><strong>{number} 次</strong><small>{claimed ? '已领取' : rejected >= number ? '领取' : '未开启'}</small>
        </button>;
      })}</div>
      {showAttempts && <ul className="entry-rows">{attempts.map(entry => <li key={entry.id}>
        <div><span className="muted">{stamp(entry.created)}</span><p className="preserve">{entry.text || '主动开口'}</p></div>
        <div className="actions"><select aria-label="开口结果" value={entry.outcome} onChange={event => {
          const outcome = event.target.value as Outcome;
          void save(data => ({ ...data, entries: data.entries.map(item => item.id === entry.id ? { ...item, outcome } : item) }), '结果已更新');
        }}>{Object.entries(outcomes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <button className="quiet" onClick={() => setEditing(entry)}>备注</button></div>
      </li>)}
      {!attempts.length && <li className="empty">第一次开口后，可以回来记一笔。</li>}</ul>}
    </section>
    <div className="custom-grid">{state.challenges?.map(item => {
      const entries = state.entries.filter(entry => entry.challengeId === item.id);
      const done = entries.some(entry => isToday(entry.created));
      return <article className="panel" key={item.id}>
        <div className="section-title"><h2>{item.title}</h2><button className="quiet" onClick={() => setChallenge(item)}>编辑</button></div>
        <p className="metric">{entries.length} / {item.target} 次</p>
        <progress aria-label={item.title + '进度'} value={Math.min(entries.length, item.target)} max={item.target} />
        <button className="button" disabled={done} onClick={() => {
          const entry = newEntry('checkin', item.title, { challengeId: item.id });
          void save(data => data.entries.some(old => old.challengeId === item.id && isToday(old.created)) ? data : withEntry(data, entry), '今天的尝试已经记下');
        }}>{done ? '今天已打卡' : '记今天一次'}</button>
      </article>;
    })}</div>
    {challenge && <Dialog title={challenge === 'new' ? '新建挑战' : '编辑挑战'} close={() => setChallenge(null)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const title = formText(event.currentTarget, 'title');
        const target = Number(formText(event.currentTarget, 'target'));
        if (!title || !Number.isSafeInteger(target) || target < 1) return;
        const item = { id: challenge === 'new' ? crypto.randomUUID() : challenge.id, title, target };
        if (await save(data => ({ ...data, challenges: challenge === 'new'
          ? [...data.challenges ?? [], item] : data.challenges?.map(old => old.id === item.id ? item : old) }), '挑战已保存')) setChallenge(null);
      }}>
        <label>挑战名称<input required name="title" maxLength={80} defaultValue={challenge === 'new' ? '' : challenge.title} /></label>
        <label>累计次数<input required name="target" type="number" min={1} max={100000} defaultValue={challenge === 'new' ? 10 : challenge.target} /></label>
        <button className="button">保存挑战</button>
      </form>
    </Dialog>}
    {editing && <Dialog title="给这次开口留个备注" close={() => setEditing(null)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const text = formText(event.currentTarget, 'text');
        if (await save(data => ({ ...data, entries: data.entries.map(item =>
          item.id === editing.id ? { ...item, text } : item) }), '备注已更新')) setEditing(null);
      }}>
        <label>经过<textarea name="text" defaultValue={editing.text} rows={3} /></label>
        <button className="button">保存备注</button>
      </form>
    </Dialog>}
  </>;
}
