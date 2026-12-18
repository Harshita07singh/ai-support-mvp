const list = (x) => (x?.length ? x.join(', ') : 'None');

export default function Analysis({ a }) {
  if (!a?.categories) return <section><h2>AI analysis</h2><p className="text-slate-500">Appears after the first message.</p></section>;
  const rows = {
    Categories: list(a.categories), Sentiment: a.sentiment,
    'Extracted information': list(Object.entries(a.entities).map(([k, v]) => `${k}: ${v}`)),
    'Missing information': list(a.missing), Escalated: a.escalated ? 'Yes, to a human agent' : 'No',
  };
  return (
    <section className="space-y-3 overflow-y-auto lg:max-h-[75vh]">
      <h2>AI analysis</h2>
      {Object.entries(rows).map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}
      <h2>Policy evaluation and recommendation</h2>
      {a.issues.map((i) => (
        <p key={i.category} className="border-l-4 border-teal-700 pl-3">
          <b>{i.category}</b>: {i.status} {i.options && `(${i.options.join(' or ')})`} {i.policies && `[${list(i.policies)}]`} {i.reason}
        </p>
      ))}
      <h2>Retrieved policies</h2>
      {a.policies.map((p) => <p key={p.code}><b>{p.code}</b> {p.text}</p>)}
    </section>
  );
}
