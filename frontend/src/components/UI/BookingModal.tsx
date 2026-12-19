import { useState } from 'react';
import { createPortal } from 'react-dom';
import { booking, project } from '../../data/project';
import { plotsById } from '../../data/plots';
import { Icon } from './Icon';

type Stage = 'form' | 'sending' | 'done' | 'error';

export function BookingModal({ plotNumber, onClose }: { plotNumber: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [stage, setStage] = useState<Stage>('form');
  const [err, setErr] = useState('');
  const [touched, setTouched] = useState(false);

  const p = plotsById.get(plotNumber);
  const phoneDigits = phone.replace(/\D/g, '');
  const errors = {
    name: name.trim().length < 2 ? 'Enter your name' : '',
    phone: phoneDigits.length < 10 ? 'Enter a valid phone number' : '',
    email: email && !/^\S+@\S+\.\S+$/.test(email) ? 'Enter a valid email' : '',
  };
  const invalid = !!(errors.name || errors.phone || errors.email);

  const lines = () => [
    `Plot booking request - ${project.name}`,
    `Plot: ${plotNumber}`,
    p?.areaSqYards != null ? `Area: ${Math.round(p.areaSqYards)} Sq. Yds` : '',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    email ? `Email: ${email.trim()}` : '',
    note.trim() ? `Note: ${note.trim()}` : '',
  ].filter(Boolean);

  const submit = async () => {
    setTouched(true);
    if (invalid) return;
    setStage('sending');
    try {
      if (booking.webhookUrl) {
        const r = await fetch(booking.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids CORS preflight (works with Apps Script / most endpoints)
          body: JSON.stringify({ project: project.name, plot: plotNumber, name: name.trim(), phone: phone.trim(), email: email.trim(), note: note.trim(), submittedAt: new Date().toISOString() }),
        });
        if (!r.ok) throw new Error('Server returned ' + r.status);
      } else if (booking.whatsapp) {
        window.open(`https://wa.me/${booking.whatsapp}?text=${encodeURIComponent(lines().join('\n'))}`, '_blank', 'noopener');
      } else if (booking.email) {
        window.location.href = `mailto:${booking.email}?subject=${encodeURIComponent(`Booking request - Plot ${plotNumber}`)}&body=${encodeURIComponent(lines().join('\n'))}`;
      } else {
        throw new Error('Booking is not set up yet. Add webhookUrl, whatsapp or email in src/data/project.ts');
      }
      setStage('done');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong');
      setStage('error');
    }
  };

  return createPortal(
    <div className="bk-back" role="dialog" aria-modal="true" aria-label={`Book plot ${plotNumber}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bk">
        <button className="bk-x" aria-label="Close" onClick={onClose}><Icon name="close" size={18} /></button>
        {stage === 'done' ? (
          <div className="bk-done">
            <div className="bk-tick">✓</div>
            <h3>Request sent</h3>
            <p>Thank you, {name.trim().split(' ')[0]}. Our team will contact you about plot {plotNumber} shortly.</p>
            <button className="btn gold" onClick={onClose}>DONE</button>
          </div>
        ) : (
          <>
            <small>BOOK PLOT</small>
            <h3>{plotNumber}{p?.areaSqYards != null && <span> · {Math.round(p.areaSqYards)} Sq. Yds</span>}</h3>
            <label>Full name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your name" />
              {touched && errors.name && <em>{errors.name}</em>}
            </label>
            <label>Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" />
              {touched && errors.phone && <em>{errors.phone}</em>}
            </label>
            <label>Email <span>(optional)</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" />
              {touched && errors.email && <em>{errors.email}</em>}
            </label>
            <label>Message <span>(optional)</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Preferred visit time, questions..." />
            </label>
            {stage === 'error' && <p className="bk-err">{err}</p>}
            <button className="btn gold bk-go" disabled={stage === 'sending'} onClick={submit}>{stage === 'sending' ? 'SENDING…' : 'SUBMIT BOOKING'}</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
