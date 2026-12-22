import { useEffect, useRef, type ReactNode } from 'react';
import { kinds, stamp, type Entry, type State } from './model';

export type Save = (change: (state: State) => State, message?: string) => Promise<boolean>;
export const asset = (path: string) => import.meta.env.BASE_URL + 'art/' + path;
export const formText = (form: HTMLFormElement, name: string) =>
  String(new FormData(form).get(name) ?? '').trim();

export function downloadFile(name: string, text: string, mime = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Icon({ name }: { name: string }) {
  return <img className="pixel-icon" src={asset(name + '.png')} alt="" />;
}

export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === ref.current) close(); }}>
    <section className="dialog-content">
      <div className="section-title"><h2 id="dialog-title">{title}</h2><button className="quiet" onClick={close}>关闭</button></div>
      {children}
    </section>
  </dialog>;
}

export function PageTitle({ icon, title, description, children }: {
  icon: string; title: string; description: string; children?: ReactNode;
}) {
  return <header className="page-title">
    <div className="title-icon"><Icon name={icon} /></div>
    <div><h1>{title}</h1><p>{description}</p></div>
    {children && <div className="page-actions">{children}</div>}
  </header>;
}

export function EntryRows({ entries, empty }: { entries: Entry[]; empty: string }) {
  return entries.length ? <ul className="entry-rows">{entries.map(entry => <li key={entry.id}>
    <div><span className="muted">{stamp(entry.created)}</span><p className="preserve">{entry.text || kinds[entry.kind]}</p></div>
    {entry.kind === 'joy' && <strong className="income">+1</strong>}
    {entry.kind === 'expense' && <strong className="expense">−{entry.amount}</strong>}
  </li>)}</ul> : <p className="empty">{empty}</p>;
}
