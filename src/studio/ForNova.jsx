import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Loader2, CheckCircle2, Mail, CalendarClock, PenSquare } from 'lucide-react';
import { DashHead } from '../apps/DashShell';
import { supabase } from '../lib/supabase';

const NOVA = 'marketing@p31market.com';
const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : '');

// /studio/nova — the social media strategist asks the autopilot for a batch of AI-drafted posts in
// Melanie's template looks. The batch is emailed to marketing@ for Nova's approval; nothing is
// scheduled until Nova approves it (content-autopilot, storefront_v69).
const ForNova = () => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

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
      setMsg(`${data.posts} posts drafted for ${day(data.first)} to ${day(data.last)}. Nova has the review email at ${NOVA}. Nothing is scheduled until she approves.`);
    } else {
      setMsg(/already waiting/i.test(data?.skipped || '') ? 'A batch is already waiting for Nova’s approval. Once she approves or declines it, you can send the next one.' : (data?.skipped || 'Nothing to draft right now: the calendar is already full.'));
    }
  };

  return (
    <>
      <DashHead eyebrow="Content Studio" title="Batches for" accent="Nova" lead="AI-drafted posts in P31’s template looks, emailed to Nova for approval before anything is scheduled." />
      <section className="ds-section">
        <h2><Mail size={18} style={{ verticalAlign: '-3px' }} /> Send a batch for approval</h2>
        <p className="ds-muted">This drafts the next stretch of posts the posting schedule asks for (Marketplace and Collective), with captions and good times, and emails Nova a review link at {NOVA}. She can change a caption or remove a post on that page. When she approves, the posts are scheduled for her. If she doesn’t approve within a week, the batch expires.</p>
        <button type="button" className="k-btn k-btn--gold" onClick={draft} disabled={busy}>
          {busy ? <Loader2 size={16} className="fc-spin" /> : <Send size={16} />} {busy ? 'Drafting…' : 'Draft a batch and email Nova'}
        </button>
        {msg && <p className="ds-muted" role="status" style={{ marginTop: 12 }}><CheckCircle2 size={16} style={{ verticalAlign: '-3px' }} /> {msg}</p>}
        {error && <p className="k-error" role="alert">{error}</p>}
      </section>
      <section className="ds-section">
        <h2>Your own content</h2>
        <div className="ds-grid ds-grid--2">
          <Link to="/studio/compose" className="ds-row"><PenSquare size={18} /><div><strong>Create post</strong><small>Upload approved, edited content and schedule it to Instagram or TikTok.</small></div></Link>
          <Link to="/studio/calendar" className="ds-row"><CalendarClock size={18} /><div><strong>Calendar</strong><small>Everything scheduled and recently posted.</small></div></Link>
        </div>
      </section>
    </>
  );
};

export default ForNova;
