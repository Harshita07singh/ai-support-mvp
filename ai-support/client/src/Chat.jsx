import { useEffect, useState } from 'react';
import { api } from './api';
import Analysis from './Analysis';

const load = () => JSON.parse(localStorage.getItem('support') || '{"ids":[]}');

export default function Chat() {
  const [saved, setSaved] = useState(load);
  const [id, setId] = useState(saved.ids[0]);
  const [data, setData] = useState({ messages: [] });
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return setData({ messages: [] });
    api(`/conversations/${id}`, { key: saved.key }).then(setData).catch((e) => setError(e.message));
  }, [id]);

  async function send(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      let cid = id, key = saved.key;
      if (!cid) {
        const made = await api('/conversations', { method: 'POST', key, body: {} });
        cid = made.conversation._id; key = made.customerKey;
        const next = { key, ids: [cid, ...saved.ids] };
        localStorage.setItem('support', JSON.stringify(next)); setSaved(next);
      }
      await api(`/conversations/${cid}/messages`, { method: 'POST', key, body: { content: text } });
      setData(await api(`/conversations/${cid}`, { key }));
      setId(cid); setText('');
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <section className="flex flex-col gap-3 h-[75vh]">
        <div className="flex gap-2">
          <select className="flex-1" value={id || ''} onChange={(e) => setId(e.target.value || undefined)} aria-label="Conversation history">
            <option value="">New conversation</option>
            {saved.ids.map((x, n) => <option key={x} value={x}>Conversation {saved.ids.length - n}</option>)}
          </select>
          <button onClick={() => setId(undefined)}>Start new</button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-2" aria-live="polite">
          {!data.messages.length && <p className="text-slate-500">Tell us what went wrong with your order.</p>}
          {data.messages.map((m) => (
            <p key={m._id} className={`whitespace-pre-line rounded-lg p-3 max-w-[85%] ${m.role === 'customer' ? 'ml-auto bg-teal-800 text-white' : 'bg-slate-100'}`}>{m.content}</p>
          ))}
        </div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <form onSubmit={send} className="flex gap-2">
          <input className="flex-1 min-w-0" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} aria-label="Message" placeholder="Type your message" />
          <button disabled={busy || !text.trim()}>{busy ? 'Sending' : 'Send'}</button>
        </form>
      </section>
      <Analysis a={data.conversation?.analysis} />
    </div>
  );
}
