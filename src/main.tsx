import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { hosts, type Host, type Message } from './ai';
import { empty, hallCards, isBackup, localDay, newEntry, withEntry, type HallCard, type State } from './model';
import { changeState, readDirectory, readState, saveDirectory, type InnDirectoryHandle } from './storage';
import { Dialog, Icon, asset, downloadFile, type Save } from './ui';
import { archiveRoot, askDirectoryPermission, readArchive, stateFile, writeArchive, type DirectoryPickerWindow } from './file-store';
import { account, Ledger } from './rooms/Ledger';
import { Arena, rejectionStats } from './rooms/Arena';
import { Ideas } from './rooms/Ideas';
import { Chat, Stage } from './rooms/Stage';
import { Wishes } from './rooms/Wishes';
import './style.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

const rooms = {
  hall: { title: '客栈大厅', icon: 'door' },
  ledger: { title: '账簿', icon: 'book' },
  ideas: { title: '宝匣', icon: 'spark' },
  stage: { title: '上舞台', icon: 'quill' },
  arena: { title: '擂台', icon: 'chest' },
  wish: { title: '许愿', icon: 'lantern' },
};
type Room = keyof typeof rooms;
type Location = 'home' | Room;
const illustrated = [
  { id: 'ledger', description: '幸福收入与能量支出' },
  { id: 'ideas', description: '收纸条，把灵感拼起来' },
  { id: 'stage', description: '把心里的愿景讲成故事' },
  { id: 'arena', description: '打卡、挑战与里程碑宝箱' },
  { id: 'wish', description: '许一个愿，留一小步' },
] as const;
const defaultCards: HallCard[] = ['joy', 'arena', 'dream'];

function currentLocation(): Location {
  const hash = window.location.hash.slice(1);
  return Object.hasOwn(rooms, hash) ? hash as Room : 'home';
}

function FrontDoor({ ready, save }: { ready: boolean; save: Save }) {
  const [text, setText] = useState('');
  const [flying, setFlying] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return <main className={'front-door' + (flying ? ' flying' : '')}>
    <img className="courtyard" src={asset('festival-courtyard.png')} alt="" />
    <div className="courtyard-shade" />
    <h1>拾灯客栈</h1>
    <form className="lantern-form" onSubmit={async event => {
      event.preventDefault();
      if (!ready || flying || !text.trim()) return;
      setFlying(true);
      const joy = newEntry('joy', text.trim());
      if (await save(data => withEntry(data, joy))) {
        timer.current = window.setTimeout(() => { location.hash = 'hall'; }, 570);
      } else setFlying(false);
    }}>
      <img className="sky-lantern" src={asset('sky-lantern.png')} alt="孔明灯" />
      <div className="lantern-writing">
        <label htmlFor="joy">记录今日的幸福，放飞灯笼可以打开客栈大门</label>
        <textarea id="joy" value={text} rows={3} maxLength={1000} onChange={event => setText(event.target.value)}
          placeholder="今天有哪一刻，你想留在这一盏灯里？" disabled={flying} />
        <div className="lantern-buttons"><button className="button" disabled={!ready || flying || !text.trim()}>
          <Icon name="lantern" />{flying ? '灯已升起' : '放飞灯笼'}</button>
          <a className="quiet" href="#hall" aria-disabled={flying} onClick={event => { if (flying) event.preventDefault(); }}>今夜先坐坐</a>
        </div>
      </div>
    </form>
  </main>;
}

function Hall({ state, save, selectHost }: { state: State; save: Save; selectHost: (host: Host) => void }) {
  const [editing, setEditing] = useState(false);
  const cards = state.cards ?? defaultCards;
  const energy = account(state).balance;
  const { rejected } = rejectionStats(state);
  const previews: Record<HallCard, { text: string; room: Room }> = {
    joy: { text: energy + ' 点幸福能量', room: 'ledger' },
    idea: { text: state.entries.find(entry => entry.kind === 'idea')?.text ?? '还没有纸条', room: 'ideas' },
    arena: { text: '1000 次拒绝 · ' + rejected + ' / 1000' +
      (state.challenges?.length ? ' · ' + state.challenges.length + ' 项自定义挑战' : ''), room: 'arena' },
    dream: { text: state.entries.find(entry => entry.kind === 'dream')?.text ?? '有一个愿景想讲给自己听吗？', room: 'stage' },
    wish: { text: state.wishes[0]?.next || state.wishes[0]?.title || '给想做的事留个名字。', room: 'wish' },
  };

  return <>
    <header className="hall-banner">
      <img className="hall-scene" src={asset('festival-hall.png')} alt="" />
      <div><p><Icon name="lantern" /> 拾灯客栈</p><h1>客栈大厅</h1><span>坐一会儿，或者挑一件想做的事。</span></div>
      <button className="hostess-portrait" aria-label="和老板娘说话" onClick={() => selectHost('hostess')}>
        <img src={asset('hostess-qipao.png')} alt="" />
        <span>老板娘</span>
      </button>
    </header>
    <div className="section-title room-title"><h2>去哪儿坐坐</h2></div>
    <div className="room-grid">{illustrated.map(room => <a className="room-tile" href={'#' + room.id} key={room.id}>
      <img src={asset('room-' + room.id + '.png')} alt="" />
      <div><strong>{rooms[room.id].title}</strong><small>{room.description}</small></div>
    </a>)}</div>
    <section className="hall-section">
      <div className="section-title"><h2>找个人说话</h2></div>
      <div className="host-grid">{(Object.keys(hosts) as Host[]).map(host => <button className="host" key={host} onClick={() => selectHost(host)}>
        <Icon name={host === 'hostess' ? 'lantern' : host === 'storyteller' ? 'book' : 'spark'} />
        <span><strong>{hosts[host].name}</strong><small>{hosts[host].intro}</small></span>
      </button>)}</div>
    </section>
    <section className="hall-section">
      <div className="section-title"><h2>我的大厅卡片</h2><button className="quiet" onClick={() => setEditing(true)}>布置大厅</button></div>
      <div className="host-grid">{cards.map(card => <a className="host" href={'#' + previews[card].room} key={card}>
        <Icon name={rooms[previews[card].room].icon} /><span><strong>{hallCards[card]}</strong><small>{previews[card].text}</small></span>
      </a>)}</div>
    </section>
    {editing && <Dialog title="布置大厅" close={() => setEditing(false)}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault();
        const next = new FormData(event.currentTarget).getAll('card') as HallCard[];
        if (await save(data => ({ ...data, cards: next }), '大厅布置已保存')) setEditing(false);
      }}>
        {(Object.keys(hallCards) as HallCard[]).map(card => <label className="check-label" key={card}>
          <input type="checkbox" name="card" value={card} defaultChecked={cards.includes(card)} />{hallCards[card]}</label>)}
        <button className="button">保存布置</button>
      </form>
    </Dialog>}
  </>;
}

function App() {
  const [page, setPage] = useState<Location>(currentLocation);
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(() => localStorage.getItem('inn-side') !== 'hidden');
  const [toast, setToast] = useState('');
  const [fileDialog, setFileDialog] = useState(false);
  const [storageDialog, setStorageDialog] = useState(false);
  const [directory, setDirectory] = useState<InnDirectoryHandle | null>(null);
  const [storageStatus, setStorageStatus] = useState<'off' | 'synced' | 'needs-permission' | 'failed'>('off');
  const [directoryBackup, setDirectoryBackup] = useState<State | null>(null);
  const [restore, setRestore] = useState<State | null>(null);
  const [host, setHost] = useState<Host | null>(null);
  const [chats, setChats] = useState<Partial<Record<Host, Message[]>>>({});
  const [sound, setSound] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const toastTimer = useRef<number>(0);
  const pending = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);

  function notify(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4000);
  }
  useEffect(() => {
    const sync = () => readState().then(data => { setState(data); setReady(true); })
      .catch(() => notify('打开本地存档失败，请检查浏览器的存储权限。'));
    void sync();
    void readDirectory().then(handle => {
      setDirectory(handle);
      if (handle) void handle.queryPermission({ mode: 'readwrite' }).then(permission => {
        setStorageStatus(permission === 'granted' ? 'synced' : 'needs-permission');
      }).catch(() => setStorageStatus('needs-permission'));
    }).catch(() => notify('读取存储设置失败，请稍后重试。'));
    const onHash = () => { setPage(currentLocation()); setHost(null); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('shideng-inn-state');
      channel.current.onmessage = sync;
    }
    return () => { window.removeEventListener('hashchange', onHash); channel.current?.close(); };
  }, []);

  const save: Save = async (change, message) => {
    if (!ready || pending.current) return false;
    pending.current = true;
    try {
      const next = await changeState(change);
      setState(next);
      if (directory) {
        try {
          await writeArchive(directory, next);
          setStorageStatus('synced');
        } catch {
          setStorageStatus('failed');
          notify('浏览器存档已保存，D 盘同步未完成。打开存储设置并重新授权可重试。');
        }
      }
      channel.current?.postMessage('changed');
      if (message && storageStatus !== 'failed') notify(message);
      return true;
    } catch {
      notify('保存失败了，可以留在这里再试一次。');
      return false;
    } finally {
      pending.current = false;
    }
  };

  async function toggleMusic() {
    if (!audio.current) return;
    if (sound) {
      audio.current.pause();
      setSound(false);
      return;
    }
    try { audio.current.volume = 0.34; await audio.current.play(); setSound(true); }
    catch { notify('这会儿播放不了音乐。'); }
  }

  async function selectDataFolder() {
    const browserWindow = window as DirectoryPickerWindow;
    if (!browserWindow.showDirectoryPicker) {
      notify('请选择最新版 Edge 或 Chrome，使用文件夹授权。');
      return;
    }
    try {
      const selected = await browserWindow.showDirectoryPicker({ id: 'shideng-inn-disk', mode: 'readwrite' });
      await askDirectoryPermission(selected);
      const existing = await readArchive(selected).catch(error => {
        if ((error as { name?: string }).name === 'NotFoundError') return null;
        throw error;
      });
      if (existing !== null) {
        if (!isBackup(existing)) {
          notify('选中的文件夹含无效存档，现有文件未覆盖。');
          return;
        }
        await saveDirectory(selected);
        setDirectory(selected);
        setDirectoryBackup(existing);
        setStorageStatus('synced');
        return;
      }
      await writeArchive(selected, state);
      await saveDirectory(selected);
      setDirectory(selected);
      setStorageStatus('synced');
      notify('已同步到「' + selected.name + '」。');
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      if ((error as Error).message === 'directory_permission_required') {
        setStorageStatus('needs-permission');
        notify('请允许客栈读写选中的文件夹。');
        return;
      }
      setStorageStatus('failed');
      notify('无法写入该文件夹。');
    }
  }

  async function reconnectDataFolder() {
    if (!directory) return;
    try {
      await askDirectoryPermission(directory);
      await writeArchive(directory, state);
      await saveDirectory(directory);
      setStorageStatus('synced');
      notify('「' + directory.name + '」里的文件已更新。');
    } catch {
      setStorageStatus('needs-permission');
      notify('重新授权失败。请重新选择 D 盘文件夹。');
    }
  }

  async function restoreFromDirectory() {
    if (!directory) return;
    try {
      const data = await readArchive(directory);
      if (!isBackup(data)) throw new Error();
      setDirectoryBackup(data);
    } catch {
      notify('没有找到有效的 D 盘完整存档。');
    }
  }

  const data = { state, save };
  return <>
    {page === 'home' ? <FrontDoor ready={ready} save={save} /> : <div className={'inn-layout' + (expanded ? '' : ' collapsed')}>
      {expanded && <aside className="sidebar">
        <a className="brand" href="#home"><Icon name="lantern" /><span>拾灯客栈<small>返回客栈门前</small></span></a>
        <nav aria-label="客栈房间">{(Object.keys(rooms) as Room[]).map(room => <a key={room} href={'#' + room} aria-current={page === room ? 'page' : undefined}>
          <Icon name={rooms[room].icon} />{rooms[room].title}
        </a>)}</nav>
      </aside>}
      <div className="inn-main">
        <header className="topbar">
          <div className="actions"><button className="quiet sidebar-toggle" aria-expanded={expanded} onClick={() => {
            setExpanded(!expanded); localStorage.setItem('inn-side', expanded ? 'hidden' : 'shown');
          }}>{expanded ? '收起导航' : '展开导航'}</button>
          {page !== 'hall' && <a className="quiet" href="#hall">回大厅</a>}</div>
          <div className="actions"><button className="quiet" onClick={() => void toggleMusic()} aria-pressed={sound}>{sound ? '关闭音乐' : '开启音乐'}</button>
            <button className="quiet" onClick={() => setStorageDialog(true)}>存储设置</button>
            <button className="quiet" onClick={() => { setRestore(null); setFileDialog(true); }}>存档</button></div>
        </header>
        <main className="inside">
          {page === 'hall' && <Hall {...data} selectHost={setHost} />}
          {page === 'ledger' && <Ledger {...data} />}
          {page === 'ideas' && <Ideas {...data} />}
          {page === 'stage' && <Stage {...data} />}
          {page === 'arena' && <Arena {...data} />}
          {page === 'wish' && <Wishes {...data} />}
          <footer>拾灯客栈 <a href="#home">去门前放一盏灯</a></footer>
        </main>
      </div>
    </div>}
    <audio ref={audio} src={import.meta.env.BASE_URL + 'music/lamp-theme.wav'} preload="none" loop />
    <div className={'toast' + (toast ? ' visible' : '')} role="status">{toast}</div>
    {host && <Chat host={host} close={() => setHost(null)} conversation={chats[host] ?? []}
      setConversation={messages => setChats(current => ({ ...current, [host]: messages }))} />}
    {storageDialog && <Dialog title="客栈存储位置" close={() => { setStorageDialog(false); setDirectoryBackup(null); }}>
      <p>当前浏览器保留快速存档。你也可以选择 D 盘文件夹，让客栈定期分类写入完整存档与各房间副本。</p>
      <section className="directory-card" aria-live="polite">
        <strong>{directory ? '选中目录 · ' + directory.name : '还没有绑定外部文件夹'}</strong>
        <span>{directory ? (storageStatus === 'synced' ? '已同步' : storageStatus === 'failed' ?
          '上次写入未完成' : '需要重新授权') : '选择按钮会打开系统文件夹窗口，请在其中选择 D 盘目标文件夹。'}</span>
      </section>
      <div className="actions">
        <button className="button" onClick={() => void selectDataFolder()}>选择 D 盘文件夹</button>
        {directory && storageStatus !== 'synced' && <button className="quiet" onClick={() => void reconnectDataFolder()}>重新授权并同步</button>}
        {directory && <button className="quiet" onClick={() => void restoreFromDirectory()}>从 D 盘恢复</button>}
        {directory && <button className="quiet" onClick={() => {
          void saveDirectory(null).then(() => { setDirectory(null); setStorageStatus('off'); setDirectoryBackup(null); notify('自动同步已断开，D 盘文件保留。'); });
        }}>断开自动同步</button>}
      </div>
      {directoryBackup && <section className="directory-card">
        <strong>存档含 {directoryBackup.entries.length} 条记录、{directoryBackup.wishes.length} 个愿望</strong>
        <span>确认后以 D 盘完整存档替换当前浏览器存档。</span>
        <button className="button" onClick={async () => {
          if (await save(() => directoryBackup, '已从 D 盘恢复存档')) setDirectoryBackup(null);
        }}>确认从 D 盘恢复</button>
      </section>}
      <p className="muted">分类文件夹名「{archiveRoot}」，完整存档名「{stateFile}」。断开同步不会删除文件。</p>
    </Dialog>}
    {fileDialog && <Dialog title={restore ? '恢复客栈存档' : '客栈存档'} close={() => setFileDialog(false)}>
      {restore ? <>
        <p>这份存档包含 {restore.entries.length} 条记录。恢复会覆盖此浏览器的现有存档。</p>
        <div className="actions"><button className="quiet" onClick={() => setRestore(null)}>返回</button>
          <button className="button" onClick={async () => {
            if (await save(() => restore, '存档已恢复')) { setFileDialog(false); setRestore(null); }
          }}>确认覆盖</button></div>
      </> : <>
        <p>愿望、纸条、账簿和挑战保存在当前浏览器{directory ? '和 D 盘分类文件夹' : ''}。也可以导出 JSON。</p>
        <div className="actions"><button className="quiet" disabled={!ready} onClick={() => file.current?.click()}>导入存档</button>
          <button className="button" disabled={!ready} onClick={() => downloadFile('拾灯客栈-' + localDay(new Date()) + '.json',
            JSON.stringify(state, null, 2), 'application/json')}>导出存档</button></div>
        <input type="file" accept=".json,application/json" hidden ref={file} onChange={async event => {
          const input = event.currentTarget;
          const selected = input.files?.[0];
          if (!selected) return;
          try {
            const data: unknown = JSON.parse(await selected.text());
            if (!isBackup(data)) throw new Error();
            setRestore(data);
          } catch {
            notify('这份文件不是有效的客栈存档。');
          } finally { input.value = ''; }
        }} />
      </>}
    </Dialog>}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
