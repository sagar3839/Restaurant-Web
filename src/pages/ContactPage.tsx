import { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ContactPage() {
  const { settings, apiFetch, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Private Dining & Catering');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not send message.', 'error');
      } else {
        setSent(true);
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
        showToast('Message received by Spice Garden!');
      }
    } catch {
      showToast('Network error sending message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello Spice Garden! I would like to inquire about dining or an order.'
  )}`;
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;

  return (
    <div className="bg-[#FAF6EE] min-h-screen">
      <section className="bg-[#141311] text-[#FAF6EE] py-14 border-b border-[#C89B3C]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-2">
            Visit or Write to Us
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold mb-3">Contact Spice Garden</h1>
          <p className="text-sm sm:text-base text-[#FAF6EE]/75 max-w-2xl">
            Reach our hospitality desk for private celebrations, bespoke catering menus, or delivery assistance.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Info + Map Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-7 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#1C1A17]">Restaurant Details</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#9F7825] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C1A17]">Address</p>
                  <p className="text-[#665E53]">{settings.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#9F7825] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C1A17]">Telephone</p>
                  <p className="text-[#665E53] tabular-nums">{settings.phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#9F7825] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C1A17]">Email</p>
                  <p className="text-[#665E53]">{settings.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#9F7825] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C1A17]">Opening Hours</p>
                  <p className="text-[#665E53]">Mon–Fri: {settings.openingHoursWeekday}</p>
                  <p className="text-[#665E53]">Sat–Sun: {settings.openingHoursWeekend}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1C1A17]/10 flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Concierge
              </a>
              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#1C1A17]/20 hover:bg-[#EFE8D8] text-[#1C1A17] text-xs font-semibold transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Open in Google Maps
              </a>
            </div>
          </div>

          {/* Architectural Map Preview */}
          <div className="p-6 rounded-2xl bg-[#141311] text-[#FAF6EE] border border-[#C89B3C]/25 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#E2BA63]">Indiranagar Flagship</h3>
              <span className="font-mono text-xs text-[#FAF6EE]/60">12.9784° N, 77.6408° E</span>
            </div>
            <div className="relative h-44 rounded-xl bg-[#1F1D1A] border border-white/10 overflow-hidden flex items-center justify-center">
              <svg viewBox="0 0 400 180" className="w-full h-full opacity-35" aria-hidden="true">
                <path d="M0 55 H400 M0 120 H400 M85 0 V180 M210 0 V180 M315 0 V180" stroke="#C89B3C" strokeWidth="1.5" fill="none" />
                <path d="M40 20 L360 160" stroke="#FAF6EE" strokeWidth="0.8" strokeDasharray="4 4" fill="none" />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-[#C89B3C] text-[#141311] flex items-center justify-center shadow-lg">
                  <MapPin className="w-4 h-4" />
                </div>
                <span className="mt-1.5 px-3 py-1 rounded bg-[#141311]/90 border border-[#C89B3C]/40 text-xs font-semibold text-[#FAF6EE]">
                  Spice Garden · 100 Feet Rd
                </span>
              </div>
            </div>
            <p className="text-xs text-[#FAF6EE]/70">
              Valet parking available daily from 11:30 AM. 4 minutes walk from Indiranagar Metro Station.
            </p>
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="p-7 sm:p-8 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#1C1A17]">Send Us a Message</h2>
            {sent && (
              <div className="p-4 rounded-xl bg-emerald-950/5 border border-emerald-700/30 text-sm text-emerald-900">
                Thank you for reaching out! Our guest relations manager will respond within 2 hours.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rohan Kulkarni"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 bg-white text-sm focus:outline-none focus:border-[#C89B3C]"
                >
                  <option>Private Dining & Catering</option>
                  <option>Order Support</option>
                  <option>Group Reservation</option>
                  <option>Feedback & Partnerships</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Message</label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can assist you..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#141311] hover:bg-[#26231F] text-[#E2BA63] font-semibold text-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
