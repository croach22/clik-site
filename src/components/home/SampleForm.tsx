import { useState } from 'react';

// Two-step lead form for the free account report. Step one takes only an email and
// posts it straight away, so a visitor who stops there is still captured.
// Step two asks where they post and how much, and posts again with the same email.
// Both go to the site's Formspark inbox; `source` and `step` tell them apart.
const FORMSPARK_ID = 'GLCzgE2Hc';
const CHANNELS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'tiktok', label: 'TikTok' },
] as const;
const TRIAL = ['Yes', 'No', 'Not sure'];
const MIN_POSTS = 4;
const MAX_POSTS = 100;

interface Props {
  source: string;
  cta: string;
  tone?: 'light' | 'blue';
}

const post = (body: Record<string, string>) =>
  fetch(`https://submit-form.com/${FORMSPARK_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    // The next step still shows; a dropped request is not the visitor's problem.
  });

export default function SampleForm({ source, cta, tone = 'light' }: Props) {
  const [step, setStep] = useState<'email' | 'show' | 'done'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [channels, setChannels] = useState<Record<string, string>>({});
  const [posts, setPosts] = useState(12);
  const [trial, setTrial] = useState('');
  const blue = tone === 'blue';
  const w = typeof window !== 'undefined' ? (window as any) : undefined;

  const sendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email.');
    setError('');
    setBusy(true);
    await post({ email, source, step: 'email' });
    w?.fbq?.('track', 'Lead', { content_name: source });
    w?.posthog?.capture('sample_form_email', { source });
    setBusy(false);
    setStep('show');
  };

  const sendShow = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = CHANNELS.filter((c) => (channels[c.key] || '').trim());
    if (!filled.length) return setError('Add at least one handle or link so we know which account to study.');
    setError('');
    setBusy(true);
    const perMonth = posts >= MAX_POSTS ? `${MAX_POSTS}+` : String(posts);
    await post({
      email,
      ...Object.fromEntries(CHANNELS.map((c) => [c.key, (channels[c.key] || '').trim()])),
      shorts_per_month: perMonth,
      trial_reels: trial,
      source,
      step: 'show',
    });
    w?.posthog?.capture('sample_form_show', { source, shorts_per_month: perMonth, trial_reels: trial });
    setBusy(false);
    setStep('done');
  };

  const mute = blue ? 'text-white/80' : 'text-[#5c6270]';
  const field = `h-12 w-full rounded-xl border px-4 text-[15px] outline-none transition-colors ${
    blue
      ? 'border-white/30 bg-white/15 text-white placeholder-white/60 focus:border-white'
      : 'border-black/15 bg-white text-[#0b0d12] placeholder-black/35 focus:border-[#5481e8]'
  }`;
  const chip = (on: boolean) =>
    `rounded-full border px-3.5 py-2 text-[14px] font-semibold transition-colors ${
      blue
        ? on ? 'border-white bg-white text-[#0b0d12]' : 'border-white/35 text-white hover:border-white'
        : on ? 'border-[#5481e8] bg-[#5481e8] text-white' : 'border-black/15 bg-white text-[#0b0d12] hover:border-black/40'
    }`;
  const err = error && <p className={`mt-2 text-[13px] ${blue ? 'text-white' : 'text-[#c2362f]'}`}>{error}</p>;

  if (step === 'done') {
    return (
      <p className={`rounded-xl px-4 py-3.5 text-[15px] font-medium ${blue ? 'bg-white/15 text-white' : 'bg-[#5481e8]/10 text-[#0b0d12]'}`}>
        Got it. We'll study your account and email you the report.
      </p>
    );
  }

  if (step === 'email') {
    return (
      <form onSubmit={sendEmail} noValidate>
        <div className={`flex items-center gap-2 rounded-2xl border p-1.5 ${blue ? 'border-white/30 bg-white/15' : 'border-black/15 bg-white'}`}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            aria-label="Email"
            className={`h-11 min-w-0 flex-1 bg-transparent px-3 text-[16px] outline-none ${blue ? 'text-white placeholder-white/60' : 'text-[#0b0d12] placeholder-black/35'}`}
          />
          <button type="submit" disabled={busy} className={`btn shrink-0 disabled:opacity-60 ${blue ? 'btn-white' : 'btn-blue'}`} style={{ height: 44 }}>
            {busy ? 'Sending…' : cta}
          </button>
        </div>
        {err}
      </form>
    );
  }

  return (
    <form onSubmit={sendShow} noValidate className={`rounded-2xl border p-5 ${blue ? 'border-white/30 bg-white/10' : 'border-black/10 bg-white'}`}>
      <p className="text-[17px] font-semibold">Thanks. Where do you post your clips?</p>
      <p className={`mt-1 text-[14px] ${mute}`}>Step 2 of 2. A handle or a link is fine. Fill in the ones you use.</p>

      <div className="mt-4 space-y-2">
        {CHANNELS.map((c) => (
          <div key={c.key} className="flex items-center gap-3">
            <label htmlFor={`${source}-${c.key}`} className="w-[84px] shrink-0 text-[14px] font-semibold">{c.label}</label>
            <input
              id={`${source}-${c.key}`}
              type="text"
              value={channels[c.key] || ''}
              onChange={(e) => setChannels({ ...channels, [c.key]: e.target.value })}
              placeholder="@handle or link"
              autoCapitalize="none"
              className={field}
            />
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <label htmlFor={`${source}-posts`} className="text-[14px] font-semibold">How many shorts do you post a month?</label>
        <span className="text-[17px] font-semibold tabular-nums">{posts >= MAX_POSTS ? `${MAX_POSTS}+` : posts}</span>
      </div>
      <input
        id={`${source}-posts`}
        type="range"
        min={MIN_POSTS}
        max={MAX_POSTS}
        value={posts}
        onChange={(e) => setPosts(Number(e.target.value))}
        className="mt-3 w-full"
        style={{ accentColor: blue ? '#ffffff' : '#5481e8' }}
      />
      <div className={`mt-1 flex justify-between text-[12px] ${mute}`}><span>{MIN_POSTS}</span><span>{MAX_POSTS}+</span></div>

      <p className="mt-5 text-[14px] font-semibold">Do you already use trial reels?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {TRIAL.map((t) => (
          <button type="button" key={t} aria-pressed={trial === t} onClick={() => setTrial(t)} className={chip(trial === t)}>{t}</button>
        ))}
      </div>

      <button type="submit" disabled={busy} className={`btn mt-6 w-full disabled:opacity-60 ${blue ? 'btn-white' : 'btn-blue'}`}>
        {busy ? 'Sending…' : 'Send me the report'}
      </button>
      {err}
    </form>
  );
}
