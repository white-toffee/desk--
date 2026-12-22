import { useEffect, useRef, useState } from 'react';
import { askModel, hosts, type Host, type Message } from '../ai';
import { newEntry, stamp, withEntry, type Entry, type State } from '../model';
import { Dialog, PageTitle, downloadFile, formText, type Save } from '../ui';

function scenePrompt(story: Entry) {
  return [
    '请把我的愿景改编成一组可单独生图的分镜。场景保持中式客栈、暖红灯笼、金色窗光、温馨像素 RPG 风格。',
    '保留第一人称愿景以及故事中出现的真实细节。请写清人物、场景和动作，人物外形在各格保持连贯。',
    '建议四格：我所在的此刻；我向往的一个具体画面；出现阻力的时候；我愿意先做的一个小动作。',
    '原故事：' + story.text,
    story.next ? '我愿意先做：' + story.next : '',
  ].filter(Boolean).join('\n\n');
}

export function Chat({ host, close, conversation, setConversation }: {
  host: Host; close: () => void; conversation: Message[]; setConversation: (messages: Message[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function send(messages: Message[]) {
    const abort = new AbortController();
    request.current = abort;
    setBusy(true);
    setError('');
    try {
      const content = await askModel(host, messages, abort.signal);
      if (!abort.signal.aborted) setConversation([...messages, { role: 'assistant', content }]);
    } catch (problem) {
      if (!abort.signal.aborted) setError((problem as Error).message);
    } finally {
      if (!abort.signal.aborted) setBusy(false);
    }
  }
  return <Dialog title={'和' + hosts[host].name + '说话'} close={close}>
    <div className="conversation" aria-live="polite">
      <p className="chat-line preserve">{hosts[host].intro}</p>
      {conversation.map((message, index) => <p key={index} className={'chat-line preserve ' + message.role}>{message.content}</p>)}
      {busy && <p className="muted">正在等回复…</p>}
    </div>
    {error && <div className="warning" role="alert">{error}
      <button className="quiet" disabled={busy} onClick={() => void send(conversation)}>重试</button>
    </div>}
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      if (!draft.trim() || busy) return;
      const messages = [...conversation, { role: 'user' as const, content: draft.trim() }];
      setConversation(messages);
      setDraft('');
      void send(messages);
    }}>
      <label>说一句<textarea value={draft} rows={3} maxLength={4000} onChange={event => setDraft(event.target.value)} placeholder="今天我想聊聊……" /></label>
      <p className="muted">发送后，本次对话会交给已配置的模型服务。对话留在本次打开的页面里。</p>
      <button className="button" disabled={busy || !draft.trim()}>发送</button>
    </form>
  </Dialog>;
}

export function Stage({ state, save }: { state: State; save: Save }) {
  const [seed, setSeed] = useState<Entry | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [storyboard, setStoryboard] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function closePrompt() {
    request.current?.abort();
    setSelected(null);
    setStoryboard('');
    setError('');
    setBusy(false);
  }

  return <>
    <PageTitle icon="quill" title="上舞台" description="把愿景讲成一段能看见的故事，再留一步给现实中的自己。" />
    <section className="panel">
      <form className="stack" key={seed?.id ?? 'fresh'} onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const text = formText(form, 'story');
        if (!text) return;
        const next = formText(form, 'next');
        if (await save(data => withEntry(data, newEntry('dream', text, { next, sourceId: seed?.id })), '这一场故事已留在客栈')) {
          setSeed(null);
          form.reset();
        }
      }}>
        <label>如果愿景正在发生，你会看到什么？<textarea name="story" required rows={5} maxLength={3400}
          defaultValue={seed?.text} placeholder="我在哪里？身边有谁？我正在做一件怎样的事？" /></label>
        <label>下次我愿意先试哪一步？（可选）<input name="next" maxLength={300} defaultValue={seed?.next} placeholder="写一个能开始的小动作" /></label>
        <div className="actions"><button className="button">保存这次登台</button>
          {seed && <button className="quiet" type="button" onClick={() => setSeed(null)}>另写一个故事</button>}</div>
      </form>
    </section>
    <section className="panel stage-stories"><h2>登台故事</h2>
      {state.entries.filter(entry => entry.kind === 'dream').map(entry => <article className="note" key={entry.id}>
        <time>{stamp(entry.created)}</time><p className="preserve">{entry.text}</p>
        {entry.next && <p className="muted preserve">下一小步 · {entry.next}</p>}
        <div className="actions">
          <button className="quiet" onClick={() => { setSeed(entry); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>再讲一遍</button>
          <button className="quiet" onClick={() => downloadFile('登台故事-生图提示.txt', scenePrompt(entry))}>导出生图提示</button>
          <button className="quiet" onClick={() => setSelected(entry)}>生成漫画分镜</button>
        </div>
      </article>)}
      {!state.entries.some(entry => entry.kind === 'dream') && <p className="empty">你讲过的故事会留在这里。</p>}
    </section>
    {selected && <Dialog title="漫画分镜" close={closePrompt}>
      <p className="muted">把这段愿景交给已配置的模型，生成四格画面说明和对白。</p>
      {error && <p className="warning" role="alert">{error}</p>}
      {storyboard && <pre className="storyboard preserve">{storyboard}</pre>}
      <div className="actions"><button className="button" disabled={busy} onClick={async () => {
        const abort = new AbortController();
        request.current = abort;
        setBusy(true);
        setError('');
        try {
          const text = await askModel('storyboard', [{ role: 'user', content: scenePrompt(selected) }], abort.signal);
          if (!abort.signal.aborted) setStoryboard(text);
        } catch (problem) {
          if (!abort.signal.aborted) setError((problem as Error).message);
        } finally {
          if (!abort.signal.aborted) setBusy(false);
        }
      }}>{busy ? '正在写分镜…' : '交给说书人'}</button>
        {storyboard && <button className="quiet" onClick={() => downloadFile('登台故事-漫画分镜.md', storyboard)}>导出分镜</button>}</div>
    </Dialog>}
  </>;
}
