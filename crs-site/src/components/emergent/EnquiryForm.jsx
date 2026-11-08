import { useState } from 'react';
import { Toaster, toast } from 'sonner';
import { Phone } from 'lucide-react';
import { cn } from '@/lib/utils';

const COURSE_OPTIONS = [
  'Counterbalance Forklift', 'Reach Truck', 'Instructor / Examiner Training', 'Telehandler',
  'MEWP Scissor & Cherry Picker', 'Quad Bike / ATV', 'Banksman / Tail Lift / Tow Tractor',
  'Overhead Crane / HIAB', 'Manual Handling', 'Health & Safety', 'First Aid',
  'Fire Warden / Fire Risk', 'Driver CPC', 'Driver Assessment', 'Trailer & Caravan Towing',
  'Tachograph Analysis', 'eLearning Online Course', 'Other / Not Sure',
];

const EXPERIENCE_OPTIONS = [
  'Complete Novice', 'Experienced (Uncertified)', 'Refresher / Re-Test',
  'Conversion from other truck', 'Booking for a team / business',
];

const ENDPOINT = '/api/enquiry';
const inputCls = 'w-full bg-ground-alt border border-line-input rounded-lg px-4 py-3 text-sm text-ink focus:outline-none focus:border-accent focus:bg-white transition-colors';
const labelCls = 'block font-mono-crs text-xs uppercase tracking-wider text-ink-muted mb-2 font-medium';

const empty = { name: '', company: '', email: '', phone: '', course: COURSE_OPTIONS[0], experience: EXPERIENCE_OPTIONS[0], message: '', website: '' };

export default function EnquiryForm({ phone = '01594 563 820', phoneHref = 'tel:+441594563820' }) {
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, page: window.location.pathname }),
      });
      if (!res.ok) throw new Error(String(res.status));
      toast.success('Enquiry sent — CRS Training will call you back shortly.');
      setForm(empty);
    } catch {
      toast.error(`Could not send your enquiry. Please call ${phone} instead.`);
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="enquiry" className="bg-ground-form text-ink py-24 md:py-32">
      <Toaster position="top-center" richColors />
      <div className="max-w-4xl mx-auto px-6">
        <div className="bg-white border border-line-accent rounded-2xl p-8 md:p-12 shadow-xl">
          <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <span className="font-mono-crs text-xs uppercase tracking-widest text-accent mb-2 block font-semibold">Rapid Enquiry</span>
              <h2 className="font-disp font-extrabold uppercase text-2xl md:text-3xl tracking-tight">Book Your Training Dates</h2>
              <p className="text-sm text-ink-subtle mt-2">Select your course and experience level — we will call you back to confirm scheduling.</p>
            </div>
            <a href={phoneHref} className="inline-flex items-center gap-2 shrink-0 text-sm font-bold text-accent hover:text-accent-hover transition-colors">
              <Phone className="w-4 h-4" /> {phone}
            </a>
          </div>

          <form className="space-y-6" onSubmit={submit} action={ENDPOINT} method="post">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="enquiry-name" className={labelCls}>Your Name *</label>
                <input id="enquiry-name" name="name" type="text" required value={form.name} onChange={set('name')} className={inputCls} placeholder="John Smith" />
              </div>
              <div>
                <label htmlFor="enquiry-company" className={labelCls}>Company / Organisation</label>
                <input id="enquiry-company" name="company" type="text" value={form.company} onChange={set('company')} className={inputCls} placeholder="Logistics Ltd (Optional)" />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="enquiry-email" className={labelCls}>Email Address *</label>
                <input id="enquiry-email" name="email" type="email" required value={form.email} onChange={set('email')} className={inputCls} placeholder="john@company.co.uk" />
              </div>
              <div>
                <label htmlFor="enquiry-phone" className={labelCls}>Phone Number *</label>
                <input id="enquiry-phone" name="phone" type="tel" required value={form.phone} onChange={set('phone')} className={inputCls} placeholder="07123 456789" />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="enquiry-course" className={labelCls}>Required Course *</label>
                <select id="enquiry-course" name="course" value={form.course} onChange={set('course')} className={inputCls}>
                  {COURSE_OPTIONS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="enquiry-experience" className={labelCls}>Candidate Experience *</label>
                <select id="enquiry-experience" name="experience" value={form.experience} onChange={set('experience')} className={inputCls}>
                  {EXPERIENCE_OPTIONS.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="enquiry-message" className={labelCls}>Anything Else We Should Know?</label>
              <textarea id="enquiry-message" name="message" rows={3} value={form.message} onChange={set('message')} className={inputCls} placeholder="Number of candidates, preferred dates, on-site or at our centre..." />
            </div>
            {/* Honeypot: hidden from people, filled by bots */}
            <div aria-hidden="true" className="absolute -left-[9999px]">
              <label>Website<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label>
            </div>
            <button type="submit" disabled={sending} className={cn('w-full bg-accent text-white font-disp font-extrabold uppercase tracking-widest py-4 rounded-lg hover:bg-accent-hover transition-colors text-sm shadow-lg shadow-accent/25', sending && 'opacity-60')}>
              {sending ? 'Sending...' : 'Submit Course Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
