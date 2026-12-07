import React, { useEffect, useState } from 'react';
import { Users, Check, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';

// /portal, signed in with no dashboard (storefront_v70): a teammate asks for access, and a
// site admin approves it in Systems → Team & dashboards. Also says when a login is paused.
const TeamAsk = () => {
  const [state, setState] = useState('loading'); // loading | paused | pending | ask | sent | off
  const [form, setForm] = useState({ role: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.from('team_access').select('paused_at').maybeSingle(),
      supabase.from('team_requests').select('status').maybeSingle(),
    ]).then(([a, r]) => {
      if (!alive) return;
      if (r.error && /relation|does not exist|schema cache/i.test(r.error.message)) return setState('off'); // v70 not run yet
      if (a.data?.paused_at) return setState('paused');
      if (r.data?.status === 'pending') return setState('pending');
      setState('ask');
    });
    return () => { alive = false; };
  }, []);

  const send = async (e) => {
    e.preventDefault();
    setError('');
    if (form.role.trim().length < 2) return setError('Tell us your role on the team, like Social Media Strategist.');
    setBusy(true);
    const { data, error: err } = await supabase.rpc('request_team_access', { p_role: form.role.trim(), p_note: form.note.trim() || null });
    setBusy(false);
    if (err) return setError(err.message);
    setState(data === 'already' ? 'already' : 'sent');
  };

  if (state === 'loading' || state === 'off') return null;
  if (state === 'paused') return <p><Lock size={14} /> Your team access is paused. Ask Melanie JC or another P31 admin to resume it.</p>;
  if (state === 'already') return <p><Check size={14} /> You’re already on the team. Sign out and back in to open your dashboards.</p>;
  if (state === 'pending' || state === 'sent') {
    return <p><Check size={14} /> {state === 'sent' ? 'Sent.' : 'Your request is in.'} A P31 admin will approve your team access; your dashboards appear here once she does.</p>;
  }
  return (
    <form onSubmit={send} style={{ display: 'grid', gap: 8, width: '100%' }}>
      <p><Users size={14} /> <strong>On the P31 team?</strong> Ask for access and a P31 admin will approve it.</p>
      <label className="lg__field"><span>Your role</span>
        <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Social Media Strategist / Content Creator" maxLength={80} />
      </label>
      <label className="lg__field"><span>Anything she should know (optional)</span>
        <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Who brought you on, what you’ll work on" maxLength={500} />
      </label>
      {error && <p className="k-error" role="alert">{error}</p>}
      <button className="k-btn k-btn--gold k-btn--block" disabled={busy}>{busy ? 'Sending…' : 'Ask for team access'}</button>
    </form>
  );
};

export default TeamAsk;
