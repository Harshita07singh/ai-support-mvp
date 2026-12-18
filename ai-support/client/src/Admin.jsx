import { useEffect, useState } from 'react';
import { api } from './api';
import Analysis from './Analysis';

const BLANK = { code: 'POL005', title: '', text: '', categories: ['return'], effect: 'deny', conditions: { productCondition: 'used' }, resolutions: [], overrides: [], active: true };

export default function Admin() {
  const [token, setToken] = useState('');
  const [d, setD] = useState();
  const [draft, setDraft] = useState('');
  const [editId, setEditId] = useState();
  const [view, setView] = useState();
  const [error, setError] = useState('');

  const call = (path, o) => api(path, { ...o, token });
  const run = (fn) => async (e) => { e?.preventDefault(); setError(''); try { await fn(e); } catch (x) { setError(x.message); } };
  const refresh = async () => {
    const [stats, policies, escalations, conversations] = await Promise.all(['/stats', '/policies', '/escalations', '/conversations'].map((p) => call(p)));
    setD({ stats, policies, escalations, conversations });
  };
  useEffect(() => { if (token) run(refresh)(); }, [token]);

  const login = run(async (e) => setToken((await api('/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })).token));
  const save = run(async () => {
    await call(editId ? `/policies/${editId}` : '/policies', { method: editId ? 'PUT' : 'POST', body: JSON.parse(draft) });
    setDraft(''); await refresh();
  });
  const alert = error && <p role="alert" className="text-red-700">{error}</p>;

  if (!token) return (
    <section className="max-w-sm mx-auto">
      <h2>Admin sign in</h2>
      <form onSubmit={login} className="grid gap-2">
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button>Sign in</button>
      </form>
      {alert}
    </section>
  );
  if (!d) return <p>Loading {alert}</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="md:col-span-2 flex flex-wrap gap-6 items-center">
        {['open', 'awaiting_info', 'resolved', 'escalated'].map((s) => <p key={s}><b className="text-2xl">{d.stats[s] || 0}</b> {s.replace('_', ' ')}</p>)}
        <button onClick={run(refresh)}>Refresh</button>{alert}
      </section>
      <section className="space-y-2">
        <h2>Policies</h2>
        {d.policies.map((p) => (
          <div key={p._id} className="flex gap-2 items-start">
            <p className="flex-1"><b>{p.code}</b> {p.text} {!p.active && '(inactive)'}</p>
            <button onClick={() => { const { _id, createdAt, updatedAt, __v, ...rest } = p; setEditId(_id); setDraft(JSON.stringify(rest, null, 2)); }}>Edit</button>
            <button onClick={run(async () => { await call(`/policies/${p._id}`, { method: 'DELETE' }); await refresh(); })}>Delete</button>
          </div>
        ))}
        <button onClick={() => { setEditId(undefined); setDraft(JSON.stringify(BLANK, null, 2)); }}>Add policy</button>
        {draft && <>
          <textarea className="w-full h-64 text-sm" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Policy JSON" />
          <button onClick={save}>Save policy</button>
        </>}
      </section>
      <section className="space-y-2">
        <h2>Escalated complaints</h2>
        {!d.escalations.length && <p>No escalations.</p>}
        {d.escalations.map((x) => (
          <div key={x._id} className="flex gap-2 items-center">
            <p className="flex-1"><b>{x.category}</b> {x.reason}</p>
            <select value={x.status} aria-label="Status" onChange={run(async (e) => { await call(`/escalations/${x._id}/status`, { method: 'PATCH', body: { status: e.target.value } }); await refresh(); })}>
              <option value="open">Open</option><option value="in_review">In review</option><option value="resolved">Resolved</option>
            </select>
          </div>
        ))}
      </section>
      <section className="space-y-2 md:col-span-2">
        <h2>Conversation review</h2>
        <div className="flex flex-wrap gap-2">
          {d.conversations.map((c) => <button key={c._id} onClick={run(async () => setView(await call(`/conversations/${c._id}`)))}>{new Date(c.createdAt).toLocaleString()} ({c.status})</button>)}
        </div>
        {view && <>
          {view.messages.map((m) => <p key={m._id} className="whitespace-pre-line"><b>{m.role}:</b> {m.content}</p>)}
          <Analysis a={view.conversation.analysis} />
        </>}
      </section>
    </div>
  );
}
