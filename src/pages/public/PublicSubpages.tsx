import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  Package,
  QrCode,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import type { PublicRoute } from '../../types/parceltime.ts';

export function HowItWorksPage({ onNavigate }: { onNavigate: (r: PublicRoute) => void }) {
  const steps = [
    {
      num: '01',
      title: 'Courier drops at society receiving facility',
      body: 'Instead of navigating multiple towers and service elevators, external delivery executives from Amazon, Flipkart, Blue Dart, Delhivery, or Zepto hand off parcels at the society receiving room. The receiving clerk scans the airway bill, assigns a shelf or vault bay (e.g., Rack A-14), and prints a ParcelTime QR custody tag.',
      icon: Package,
    },
    {
      num: '02',
      title: 'Instant arrival alert & resident slot booking',
      body: 'The resident immediately receives an arrival alert showing the courier name, tracking number, and bay location. Inside the ParcelTime Resident Portal, they choose a convenient 2-hour doorstep delivery window between 10 AM and 10 PM—with live slot capacity driven by active building staff.',
      icon: Clock,
    },
    {
      num: '03',
      title: 'Concierge dispatch & QR scan-out',
      body: 'Before each 2-hour window begins, the estate console batches scheduled parcels by tower and floor. The assigned concierge scans each parcel QR code on their mobile terminal to transition the status to Out for Delivery.',
      icon: QrCode,
    },
    {
      num: '04',
      title: '6-digit OTP verification at the doorstep',
      body: 'At Flat A-1204, the concierge asks for the resident’s unique 6-digit handover OTP generated specifically for that slot. Only upon server-side OTP verification is the parcel marked Delivered with an immutable timestamp.',
      icon: KeyRound,
    },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-16">
      <div className="max-w-[1040px] mx-auto px-6 space-y-12">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] mb-2">Workflow Architecture</p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#101828]">
            How ParcelTime transforms apartment parcel handovers
          </h1>
          <p className="text-base text-[#344054] mt-4 leading-relaxed">
            A structured four-stage custody workflow engineered for high-density Indian residential communities.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.num} className="p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-2 flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-[#2563EB]">{step.num}</span>
                  <Icon className="w-5 h-5 text-[#101828]" />
                </div>
                <div className="md:col-span-10">
                  <h2 className="font-display text-lg font-semibold text-[#101828]">{step.title}</h2>
                  <p className="text-sm text-[#344054] mt-2 leading-relaxed">{step.body}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Try Interactive Demo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-5 py-2.5 text-sm font-medium text-[#101828] bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            Schedule Society Walkthrough
          </button>
        </div>
      </div>
    </div>
  );
}

export function FeaturesPage({ onNavigate }: { onNavigate: (r: PublicRoute) => void }) {
  const modules = [
    {
      audience: 'Resident Portal',
      title: 'Self-Service Delivery Scheduling',
      points: [
        'Live 2-hour delivery slots from 10 AM to 10 PM with staff capacity tracking.',
        'One-click reschedule or cancellation back to vault storage.',
        'Dedicated 6-digit OTP generation per scheduled handover.',
        'Complete parcel history with courier tracking & receiving timestamps.',
      ],
      icon: Smartphone,
    },
    {
      audience: 'Estate Administration',
      title: 'Receiving Room & Dispatch Console',
      points: [
        'Fast parcel intake with auto-generated PT-codes and printable QR labels.',
        'Rack & cold-safe bay occupancy monitoring across towers.',
        'Staff shift management, slot capacity overrides, and failed-attempt recovery.',
        'Real-time courier volume and SLA completion reporting.',
      ],
      icon: Building2,
    },
    {
      audience: 'Delivery Personnel',
      title: 'Mobile Concierge Execution App',
      points: [
        'Tower-ordered dispatch queue with intercom extensions and flat numbers.',
        'QR scan-out verification before leaving the receiving room.',
        'Server-verified 6-digit OTP entry at the apartment doorstep.',
        'Structured exception logging for locked doors or unavailable residents.',
      ],
      icon: Users,
    },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-16">
      <div className="max-w-[1140px] mx-auto px-6 space-y-12">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] mb-2">Platform Capabilities</p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#101828]">
            Three purpose-built applications on one relational ledger
          </h1>
          <p className="text-base text-[#344054] mt-4 leading-relaxed">
            Every parcel status update propagates instantaneously across resident, administration, and staff interfaces.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.title} className="bg-white border border-slate-200 rounded-lg p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-medium text-[#2563EB]">{mod.audience}</span>
                    <Icon className="w-5 h-5 text-[#101828]" />
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#101828]">{mod.title}</h2>
                  <ul className="mt-5 space-y-3 text-sm text-[#344054]">
                    {mod.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#101828]">
              Explore every module with pre-loaded Bengaluru society data
            </h3>
            <p className="text-sm text-[#344054] mt-1">
              Test Resident scheduling, Admin QR registration, and Staff OTP handover in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md whitespace-nowrap cursor-pointer"
          >
            Open Live Workspaces
          </button>
        </div>
      </div>
    </div>
  );
}

export function SocietiesPage({ onNavigate }: { onNavigate: (r: PublicRoute) => void }) {
  return (
    <div className="bg-[#F8FAFC] min-h-screen py-16">
      <div className="max-w-[1140px] mx-auto px-6 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-[#2563EB]">For Residential Societies & Facility Teams</p>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#101828]">
              Built for RWAs, gated townships, and property managers
            </h1>
            <p className="text-base text-[#344054] leading-relaxed">
              Whether managing 250 apartments in Indiranagar or 2,500 units in Whitefield or Gurugram, ParcelTime turns chaotic main-gate parcel piles into an auditable concierge service.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
              >
                Request Society Onboarding
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-5 py-2.5 text-sm font-medium text-[#101828] bg-white border border-slate-300 rounded-md cursor-pointer"
              >
                Preview Admin Console
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-lg overflow-hidden border border-slate-200 bg-white">
            <img
              src="/src/assets/images/apartment_towers_india_1796680011227.jpg"
              alt="Residential apartment towers in urban India"
              referrerPolicy="no-referrer"
              className="w-full h-72 object-cover"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Operational Comparison: Gate Drop vs. ParcelTime Society Infrastructure
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-[#344054]">
                <tr>
                  <th className="py-3 px-6 font-medium">Operational Area</th>
                  <th className="py-3 px-6 font-medium">Conventional Gate Workflow</th>
                  <th className="py-3 px-6 font-medium">With ParcelTime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#101828]">Courier Access</td>
                  <td className="py-3.5 px-6 text-[#344054]">Dozens of riders inside residential towers</td>
                  <td className="py-3.5 px-6 text-[#101828]">Single perimeter drop at receiving vault</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#101828]">Storage Organization</td>
                  <td className="py-3.5 px-6 text-[#344054]">Unindexed boxes stacked near security desk</td>
                  <td className="py-3.5 px-6 text-[#101828]">QR-tagged rack & cold-safe bay assignment</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#101828]">Delivery Timing</td>
                  <td className="py-3.5 px-6 text-[#344054]">Unscheduled calls while residents are away</td>
                  <td className="py-3.5 px-6 text-[#101828]">Resident-selected 2-hour doorstep slots</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#101828]">Handover Accountability</td>
                  <td className="py-3.5 px-6 text-[#344054]">Paper logbook signatures, frequent disputes</td>
                  <td className="py-3.5 px-6 text-[#101828]">6-digit OTP verification + timestamped audit log</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SecurityPage({ onNavigate }: { onNavigate: (r: PublicRoute) => void }) {
  const pillars = [
    {
      title: 'Role-Based Access Isolation',
      detail: 'Residents can query and schedule only parcels registered to their own apartment ID. Delivery staff access only their assigned dispatch batches and never receive raw OTP secrets from the API.',
      icon: Lock,
    },
    {
      title: '6-Digit Handover OTP Cryptography',
      detail: 'Every scheduled delivery generates a time-bound 6-digit OTP stored in PostgreSQL. Final delivery completion requires exact server-side validation before updating parcel status.',
      icon: KeyRound,
    },
    {
      title: 'Immutable Custody Audit Logs',
      detail: 'Every intake scan, storage bay move, slot reservation, dispatch scan, and OTP confirmation writes an actor-attributed entry to parcel_activity_logs.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-16">
      <div className="max-w-[1040px] mx-auto px-6 space-y-12">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] mb-2">Security & Trust</p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#101828]">
            Chain-of-custody protection built for high-value deliveries
          </h1>
          <p className="text-base text-[#344054] mt-4 leading-relaxed">
            From electronics and banking kits to daily essentials, ParcelTime guarantees full accountability at every physical handoff.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="bg-white border border-slate-200 rounded-lg p-7 space-y-3">
                <Icon className="w-5 h-5 text-[#2563EB]" />
                <h2 className="font-display text-lg font-semibold text-[#101828]">{p.title}</h2>
                <p className="text-sm text-[#344054] leading-relaxed">{p.detail}</p>
              </div>
            );
          })}
        </div>

        <div>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
          >
            Contact Security & Compliance Team
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    societyName: '',
    city: 'Bengaluru',
    totalUnits: '450',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          totalUnits: Number(form.totalUnits) || 250,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit inquiry.');
      }
      setSubmittedId(data.inquiryId);
      setForm({
        name: '',
        email: '',
        phone: '',
        societyName: '',
        city: 'Bengaluru',
        totalUnits: '450',
        message: '',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-16">
      <div className="max-w-[1040px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-medium text-[#2563EB]">Society Partnerships</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#101828]">
            Deploy ParcelTime at your apartment community
          </h1>
          <p className="text-sm text-[#344054] leading-relaxed">
            Share your society details and our implementation team will schedule an on-site receiving room assessment and live committee demo.
          </p>

          <div className="pt-6 border-t border-slate-200 space-y-4 text-sm text-[#344054]">
            <div>
              <p className="font-semibold text-[#101828]">Bengaluru Operations Hub</p>
              <p>Indiranagar 100 Feet Road, HAL 2nd Stage, Bengaluru 560038</p>
            </div>
            <div>
              <p className="font-semibold text-[#101828]">Direct Partnership Desk</p>
              <p className="font-mono text-xs mt-0.5">partners@parceltime.in · +91 80 4120 8890</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-8">
          {submittedId ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#12B76A] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#101828]">
                Partnership Inquiry Recorded
              </h2>
              <p className="text-sm text-[#344054] max-w-md mx-auto">
                Reference <span className="font-mono font-semibold">INQ-{submittedId}</span> has been saved to our onboarding ledger. Our city operations lead will reach out within one business day.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#101828] mb-2">
                Request Society Deployment
              </h2>
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-[#B42318]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Siddharth Verma"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Work / RWA Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="committee@society.org"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98450 00000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Apartment Society Name</label>
                  <input
                    type="text"
                    required
                    value={form.societyName}
                    onChange={(e) => setForm({ ...form, societyName: e.target.value })}
                    placeholder="Brigade Metropolis"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">City</label>
                  <select
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Gurugram / NCR">Gurugram / NCR</option>
                    <option value="Pune">Pune</option>
                    <option value="Chennai">Chennai</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Approximate Flats</label>
                  <input
                    type="number"
                    min={20}
                    max={10000}
                    required
                    value={form.totalUnits}
                    onChange={(e) => setForm({ ...form, totalUnits: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#344054] mb-1">Receiving Room & Requirements</label>
                <textarea
                  rows={3}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your tower count, current gate parcel volume, and preferred launch timeline."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting Inquiry...' : 'Submit Partnership Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
