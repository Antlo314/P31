import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Loader2, CheckCircle2, Mail, CalendarClock, PenSquare, ClipboardCheck, ExternalLink } from 'lucide-react';
import { DashHead } from '../apps/DashShell';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const NOVA = 'marketing@p31market.com';
const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : '');

// /studio/nova — AI batches. The social media strategist asks the autopilot for a batch of AI-drafted
// posts in Melanie's template looks; the batch is emailed to marketing@ for Nova's approval, and nothing
// is scheduled until it is approved (content-autopilot, storefront_v69). Batches waiting for approval
// are listed here and open the review page while signed in, no email link needed (storefront_v70).
const ForNova = () => {
  const { user } = useAuth();
  const isNova = (user?.email || '').toLowerCase() === NOVA;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(null); // null while loading

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('autopilot_batches')
      .select('id, first_day, last_day, created_at, expires_at')
      .eq('status', 'awaiting').gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false }).limit(10);
    setWaiting(err ? [] : data || []);
  }, []);
  useEffect(() => { Promise.resolve().then(load); }, [load]);

  const draft = async () => {
    setBusy(true); setError(''); setMsg('');
    const { data, error: err } = await supabase.functions.invoke('content-autopilot', { body: { action: 'draft' } });
    let m = err?.message || data?.error;
    if (err) { try { m = (await err.context.json()).error || m; } catch { /* keep */ } }
    setBusy(false);
    if (m) {
      setError(/Only the Studio team/.test(m) ? 'Your login can’t send batches yet. Ask the P31 team to finish setting up the strategist dashboard.' : m);
      return;
    }
    if (data?.batch && data?.posts) {
      setMsg(`${data.posts} posts drafted for ${day(data.first)} to ${day(data.last)}. ${isNova ? 'It’s waiting for your approval below, and the review email went' : 'Nova has the review email'} to ${NOVA}. Nothing is scheduled until it’s approved.`);
    } else {
      setMsg(/already waiting/i.test(data?.skipped || '') ? 'A batch is already waiting for approval. Once it’s approved or declined, you can send the next one.' : (data?.skipped || 'Nothing to draft right now: the calendar is already full.'));
    }
    load();
  };

  return (
    <>
      <DashHead eyebrow="Content Studio" title="AI" accent="batches" lead={`AI-drafted posts in P31’s template looks, approved at ${NOVA} before anything is scheduled.`} />
      <section className="ds-section">
        <h2><ClipboardCheck size={18} style={{ verticalAlign: '-3px' }} /> Waiting for approval</h2>
        {waiting === null ? <p className="ds-muted">Loading…</p> : waiting.length ? (
          <div className="ds-list">
            {waiting.map((b) => (
              <div key={b.id} className="ds-row">
                <ClipboardCheck size={18} />
                <div><strong>Posts for {day(b.first_day)} to {day(b.last_day)}</strong><small>Drafted {new Date(b.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · open until {new Date(b.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></div>
                <Link className="k-btn k-btn--gold k-btn--sm" to={`/approve/${b.id}`}>Review and approve <ExternalLink size={13} /></Link>
              </div>
            ))}
          </div>
        ) : <p className="ds-muted">Nothing is waiting. New batches show up here and in the email to {NOVA}.</p>}
        <p className="ds-muted" style={{ marginTop: 10 }}>On the review page you can change a caption or remove a post, then approve to schedule them all, or decline the batch.</p>
      </section>
      <section className="ds-section">
        <h2><Mail size={18} style={{ verticalAlign: '-3px' }} /> Ask for a new batch</h2>
        <p className="ds-muted">This drafts the next stretch of posts the posting schedule asks for (Marketplace and Collective), with captions and good times, and emails a review link to {NOVA}. If it isn’t approved within a week, the batch expires.</p>
        <button type="button" className="k-btn k-btn--gold" onClick={draft} disabled={busy}>
          {busy ? <Loader2 size={16} className="fc-spin" /> : <Send size={16} />} {busy ? 'Drafting…' : 'Draft a batch'}
        </button>
        {msg && <p className="ds-muted" role="status" style={{ marginTop: 12 }}><CheckCircle2 size={16} style={{ verticalAlign: '-3px' }} /> {msg}</p>}
        {error && <p className="k-error" role="alert">{error}</p>}
      </section>
      <section className="ds-section">
        <h2>Your own content</h2>
        <div className="ds-grid ds-grid--2">
          <Link to="/studio/compose" className="ds-row"><PenSquare size={18} /><div><strong>Create post</strong><small>Upload approved, edited content, get AI help with captions and hashtags, and schedule or post it to Instagram or TikTok.</small></div></Link>
          <Link to="/studio/calendar" className="ds-row"><CalendarClock size={18} /><div><strong>Calendar</strong><small>Everything scheduled, recently posted, and any post that failed, with Try again.</small></div></Link>
        </div>
      </section>
    </>
  );
};

export default ForNova;
