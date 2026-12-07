import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  KeyRound,
  Lock,
  Package,
  QrCode,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { PublicRoute, UserRole } from '../../types/parceltime.ts';
import { StatusIndicator } from '../../components/ui/StatusIndicator.tsx';

interface LandingPageProps {
  onNavigate: (route: PublicRoute) => void;
  onDemoLogin: (role: UserRole) => Promise<void>;
}

interface PreviewParcel {
  code: string;
  courier: string;
  item: string;
  bay: string;
  status: string;
  slot?: string;
  otp?: string;
}

const INITIAL_PREVIEW_PARCELS: PreviewParcel[] = [
  {
    code: 'PT-BLR-8491',
    courier: 'Blue Dart',
    item: 'Electronics Box',
    bay: 'Rack A-14',
    status: 'stored',
  },
  {
    code: 'PT-BLR-8492',
    courier: 'Amazon Logistics',
    item: 'Household Package',
    bay: 'Rack A-16',
    status: 'scheduled',
    slot: '6 PM–8 PM',
    otp: '482910',
  },
  {
    code: 'PT-BLR-8488',
    courier: 'Delhivery',
    item: 'Apparel Parcel',
    bay: 'Bay B-02',
    status: 'out_for_delivery',
    slot: '4 PM–6 PM',
    otp: '739204',
  },
  {
    code: 'PT-BLR-8461',
    courier: 'Ekart Logistics',
    item: 'Books & Stationery',
    bay: 'Rack C-04',
    status: 'delivered',
  },
];

const PREVIEW_SLOTS = [
  { label: '10 AM–12 PM', remaining: 1, capacity: 12 },
  { label: '12 PM–2 PM', remaining: 9, capacity: 12 },
  { label: '2 PM–4 PM', remaining: 9, capacity: 12 },
  { label: '4 PM–6 PM', remaining: 5, capacity: 12 },
  { label: '6 PM–8 PM', remaining: 3, capacity: 12 },
  { label: '8 PM–10 PM', remaining: 9, capacity: 12 },
];

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-8 text-center ${className || ''}`}
      >
        <Building2 className="w-8 h-8 text-[#344054] mb-2" />
        <p className="text-xs font-medium text-[#344054]">{alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({ onNavigate, onDemoLogin }: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<'resident' | 'admin' | 'staff'>('resident');
  const [previewParcels, setPreviewParcels] = useState<PreviewParcel[]>(INITIAL_PREVIEW_PARCELS);
  const [activePreviewCode, setActivePreviewCode] = useState('PT-BLR-8491');
  const [selectedPreviewSlot, setSelectedPreviewSlot] = useState('6 PM–8 PM');
  const [previewConfirmation, setPreviewConfirmation] = useState<string | null>(null);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);

  const launchDemo = async (role: UserRole) => {
    setDemoLoadingRole(role);
    try {
      await onDemoLogin(role);
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activePreviewParcel =
    previewParcels.find((p) => p.code === activePreviewCode) || previewParcels[0];

  const handlePreviewConfirmSlot = () => {
    const generatedOtp = String(100000 + ((activePreviewCode.charCodeAt(7) * 7919) % 899999));
    setPreviewParcels((prev) =>
      prev.map((p) =>
        p.code === activePreviewCode
          ? { ...p, status: 'scheduled', slot: selectedPreviewSlot, otp: generatedOtp }
          : p
      )
    );
    setPreviewConfirmation(
      `Preview confirmed: ${activePreviewCode} scheduled for Today · ${selectedPreviewSlot} (Handover OTP: ${generatedOtp}).`
    );
  };

  return (
    <div className="bg-[#F8FAFC] text-[#101828]">
      {/* 1. HERO SECTION */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#2563EB] tracking-tight mb-4">
              Residential Parcel Logistics Infrastructure · India
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[#101828] leading-[1.08] max-w-xl"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
            >
              Your deliveries. Your schedule.
            </h1>
            <p className="mt-5 text-[16px] lg:text-[17px] text-[#344054] leading-relaxed max-w-xl">
              Never miss another delivery. ParcelTime gives apartment residents complete control over when their parcels reach their doorstep.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-5 py-3 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="px-5 py-3 text-sm font-medium text-[#101828] bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore How It Works
              </button>
            </div>

            <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <p className="font-mono text-xl font-semibold text-[#101828] tabular-nums">6 Slots</p>
                <p className="text-xs text-[#344054] mt-1">Daily 2-hour windows (10 AM–10 PM)</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#101828] tabular-nums">6-Digit</p>
                <p className="text-xs text-[#344054] mt-1">OTP doorstep handover verification</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#101828] tabular-nums">100%</p>
                <p className="text-xs text-[#344054] mt-1">QR-tagged custody audit trail</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[340px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <ResilientImage
                src="/src/assets/images/hero_receiving_lounge_1796680011370.jpg"
                alt="ParcelTime residential apartment receiving room with brushed steel vaults and oak shelving"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. REALISTIC PRODUCT DASHBOARD PREVIEW */}
      <section className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-[#2563EB] mb-2">Product Preview</p>
            <h2
              className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828] max-w-2xl"
              style={{ textWrap: 'balance' }}
            >
              Built for apartment residents, estate receiving desks, and delivery concierges
            </h2>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-md self-start">
            {(
              [
                { id: 'resident', label: 'Resident Portal' },
                { id: 'admin', label: 'Admin Console' },
                { id: 'staff', label: 'Delivery Staff' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  previewTab === tab.id
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#344054] hover:text-[#101828]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
          {/* Application Chrome */}
          <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-[#344054]">
              <span className="font-semibold text-[#101828]">Prestige Lakeside Habitat · Whitefield, Bengaluru</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {previewTab === 'resident'
                  ? 'Flat A-1204 · Aarav Mehta'
                  : previewTab === 'admin'
                  ? 'Tower A Ground Concourse Vault'
                  : 'Route PT-STF-101 · Towers A & B'}
              </span>
            </div>
            <button
              type="button"
              disabled={demoLoadingRole !== null}
              onClick={() => launchDemo(previewTab)}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {demoLoadingRole === previewTab
                ? 'Opening Workspace...'
                : `Open Full ${previewTab === 'resident' ? 'Resident' : previewTab === 'admin' ? 'Admin' : 'Staff'} Workspace`}
            </button>
          </div>

          {previewTab === 'resident' && (
            <div className="p-6 lg:p-8 space-y-6">
              {/* Simulated KPI Summary Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 border border-slate-200 rounded-md divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-[#F8FAFC]">
                <div className="p-4">
                  <p className="text-[11px] text-[#344054]">Total Received</p>
                  <p className="font-mono text-xl font-semibold text-[#101828] tabular-nums mt-0.5">
                    {previewParcels.length}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#344054]">Awaiting Delivery</p>
                  <p className="font-mono text-xl font-semibold text-[#2563EB] tabular-nums mt-0.5">
                    {previewParcels.filter((p) => p.status === 'stored').length}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#344054]">Scheduled Today</p>
                  <p className="font-mono text-xl font-semibold text-[#F79009] tabular-nums mt-0.5">
                    {previewParcels.filter((p) => ['scheduled', 'out_for_delivery'].includes(p.status)).length}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#344054]">Delivered</p>
                  <p className="font-mono text-xl font-semibold text-[#12B76A] tabular-nums mt-0.5">
                    {previewParcels.filter((p) => p.status === 'delivered').length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-[#101828]">
                      Receiving Vault Ledger (Select a parcel to schedule)
                    </h3>
                  </div>

                  <div className="border border-slate-200 rounded-md overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Parcel ID</th>
                          <th className="py-2.5 px-4 font-medium">Courier</th>
                          <th className="py-2.5 px-4 font-medium">Bay</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {previewParcels.map((p) => {
                          const isSelected = p.code === activePreviewCode;
                          return (
                            <tr
                              key={p.code}
                              onClick={() => {
                                setActivePreviewCode(p.code);
                                setPreviewConfirmation(null);
                              }}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-[#2563EB]/[0.04]' : 'bg-white hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono font-semibold text-[#101828]">{p.code}</td>
                              <td className="py-3 px-4 text-[#344054]">
                                {p.courier} · {p.item}
                              </td>
                              <td className="py-3 px-4 font-mono text-[#344054]">{p.bay}</td>
                              <td className="py-3 px-4">
                                <StatusIndicator status={p.status} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#101828]">
                      Schedule Doorstep Window · <span className="font-mono">{activePreviewParcel.code}</span>
                    </h3>
                    <p className="text-xs text-[#344054] mt-1">
                      {activePreviewParcel.status === 'delivered'
                        ? 'This parcel has already been verified and handed over.'
                        : 'Live capacity synced with active building delivery staff.'}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {PREVIEW_SLOTS.map((slot) => {
                        const active = selectedPreviewSlot === slot.label;
                        return (
                          <button
                            key={slot.label}
                            type="button"
                            disabled={activePreviewParcel.status === 'delivered'}
                            onClick={() => setSelectedPreviewSlot(slot.label)}
                            className={`p-3 text-left rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                              active
                                ? 'border-[#2563EB] bg-[#2563EB]/5'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <p className="font-mono text-xs font-semibold text-[#101828] tabular-nums">
                              {slot.label}
                            </p>
                            <p className="text-[11px] text-[#344054] mt-0.5 tabular-nums">
                              {slot.remaining}/{slot.capacity} spots open
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {previewConfirmation && (
                      <p className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-[#027A48]">
                        {previewConfirmation}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] text-[#344054]">Handover Security</p>
                      <p className="font-mono text-xs font-semibold text-[#101828] tabular-nums">
                        {activePreviewParcel.otp ? `OTP ${activePreviewParcel.otp}` : '6-Digit OTP Issued'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={activePreviewParcel.status === 'delivered'}
                      onClick={handlePreviewConfirmSlot}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      Confirm Preview Slot
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {previewTab === 'admin' && (
            <div className="p-6 lg:p-8 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-xs text-[#344054]">Parcels in Vault</p>
                  <p className="font-mono text-2xl font-semibold text-[#101828] tabular-nums mt-1">148</p>
                </div>
                <div>
                  <p className="text-xs text-[#344054]">Scheduled Today</p>
                  <p className="font-mono text-2xl font-semibold text-[#2563EB] tabular-nums mt-1">64</p>
                </div>
                <div>
                  <p className="text-xs text-[#344054]">Completed Handovers</p>
                  <p className="font-mono text-2xl font-semibold text-[#12B76A] tabular-nums mt-1">412</p>
                </div>
                <div>
                  <p className="text-xs text-[#344054]">Delayed / Exceptions</p>
                  <p className="font-mono text-2xl font-semibold text-[#F04438] tabular-nums mt-1">2</p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Parcel ID</th>
                      <th className="py-2.5 px-4 font-medium">Tower / Flat</th>
                      <th className="py-2.5 px-4 font-medium">Courier</th>
                      <th className="py-2.5 px-4 font-medium">Vault Bay</th>
                      <th className="py-2.5 px-4 font-medium">Assigned Concierge</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-3 px-4 font-mono font-semibold">PT-BLR-8492</td>
                      <td className="py-3 px-4">Tower A · A-1204</td>
                      <td className="py-3 px-4 text-[#344054]">Amazon Logistics</td>
                      <td className="py-3 px-4 font-mono">Rack A-16</td>
                      <td className="py-3 px-4">Rajesh Kumar</td>
                      <td className="py-3 px-4"><StatusIndicator status="scheduled" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono font-semibold">PT-BLR-8493</td>
                      <td className="py-3 px-4">Tower A · A-0802</td>
                      <td className="py-3 px-4 text-[#344054]">Xpressbees</td>
                      <td className="py-3 px-4 font-mono">Rack A-08</td>
                      <td className="py-3 px-4">Rajesh Kumar</td>
                      <td className="py-3 px-4"><StatusIndicator status="scheduled" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono font-semibold">PT-BLR-8485</td>
                      <td className="py-3 px-4">Tower C · C-0901</td>
                      <td className="py-3 px-4 text-[#344054]">Delhivery</td>
                      <td className="py-3 px-4 font-mono">Heavy Bay H-02</td>
                      <td className="py-3 px-4">Suresh Babu</td>
                      <td className="py-3 px-4"><StatusIndicator status="failed" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {previewTab === 'staff' && (
            <div className="p-6 lg:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <h3 className="font-display text-base font-semibold text-[#101828]">
                  Mobile-First Concierge Delivery Terminal
                </h3>
                <p className="text-sm text-[#344054] leading-relaxed">
                  Society delivery staff follow tower-sequenced dispatch batches, scan parcel QR labels leaving the receiving room, and verify the resident&apos;s 6-digit OTP at the flat door before completing handover.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => launchDemo('staff')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Launch Live Staff Terminal
                  </button>
                </div>
              </div>
              <div className="border border-slate-200 rounded-md p-5 bg-[#F8FAFC] space-y-4">
                <div className="flex items-center justify-between text-xs text-[#344054]">
                  <span className="font-mono font-semibold text-[#101828]">Tower A · Flat A-1204</span>
                  <span className="font-mono">6 PM–8 PM</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Aarav Mehta · Intercom 1204</p>
                  <p className="font-mono text-xs text-[#344054] mt-0.5">
                    PT-BLR-8488 · Delhivery · Bay B-02
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <div className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded text-center text-[#101828]">
                    QR Scanned
                  </div>
                  <div className="px-3 py-2 text-xs font-semibold bg-[#12B76A] text-white rounded text-center">
                    Verify 6-Digit OTP
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. THE DELIVERY PROBLEM */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#2563EB] mb-2">The Delivery Problem</p>
            <h2
              className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828]"
              style={{ textWrap: 'balance' }}
            >
              Indian residential towers receive thousands of parcels weekly using gate workflows built for 2012.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="pt-4 border-t border-slate-200">
              <p className="font-mono text-xs text-[#344054] mb-2">01</p>
              <h3 className="font-display text-base font-semibold text-[#101828]">Unpredictable Arrival Windows</h3>
              <p className="text-sm text-[#344054] mt-2 leading-relaxed">
                Couriers arrive mid-workday without warning, forcing residents to interrupt calls or miss critical deliveries.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200">
              <p className="font-mono text-xs text-[#344054] mb-2">02</p>
              <h3 className="font-display text-base font-semibold text-[#101828]">Unsecured Gate Clutter</h3>
              <p className="text-sm text-[#344054] mt-2 leading-relaxed">
                Packages stacked outside security cabins lack rack indexing, leading to misplaced boxes and resident disputes.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200">
              <p className="font-mono text-xs text-[#344054] mb-2">03</p>
              <h3 className="font-display text-base font-semibold text-[#101828]">Tower & Lift Congestion</h3>
              <p className="text-sm text-[#344054] mt-2 leading-relaxed">
                Dozens of external delivery riders entering residential corridors daily increases security exposure and lift wait times.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200">
              <p className="font-mono text-xs text-[#344054] mb-2">04</p>
              <h3 className="font-display text-base font-semibold text-[#101828]">Zero Handover Proof</h3>
              <p className="text-sm text-[#344054] mt-2 leading-relaxed">
                Manual gate registers cannot prove when a package reached the flat door or who verified final receipt.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[320px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <ResilientImage
                src="/src/assets/images/society_concierge_handover_1796680011539.jpg"
                alt="ParcelTime logistics coordinator scanning an incoming parcel barcode in an apartment receiving room"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
            <div>
              <p className="text-xs font-medium text-[#2563EB] mb-2">How It Works</p>
              <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828]">
                Three controlled checkpoints from society gate to flat door
              </h2>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4 pb-6 border-b border-slate-200">
                <Package className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-semibold text-[#101828]">
                    01. Single-Point Gate Intake & QR Tagging
                  </h3>
                  <p className="text-sm text-[#344054] mt-1 leading-relaxed">
                    External couriers drop parcels once at your society&apos;s secured receiving facility. Staff assign a vault bay, attach a ParcelTime QR label, and notify the resident immediately.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-6 border-b border-slate-200">
                <Clock className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-semibold text-[#101828]">
                    02. Resident Selects a 2-Hour Doorstep Window
                  </h3>
                  <p className="text-sm text-[#344054] mt-1 leading-relaxed">
                    Choose any available slot between 10 AM and 10 PM—or consolidate multiple packages into a single evening drop. Slot availability updates dynamically with staff capacity.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <KeyRound className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-semibold text-[#101828]">
                    03. OTP-Verified Concierge Handover
                  </h3>
                  <p className="text-sm text-[#344054] mt-1 leading-relaxed">
                    Verified society staff scan the parcel out of storage and complete doorstep handover only after validating your unique 6-digit OTP.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURES & BENEFITS */}
      <section id="features" className="bg-white border-y border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20 space-y-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] mb-2">Features & Benefits</p>
            <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828]">
              Engineered for operational reliability at residential scale
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <CalendarClock className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">Dynamic Slot Scheduling</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Six 2-hour windows daily with live capacity governance tied to active society delivery personnel.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <QrCode className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">QR Bay & Rack Tracking</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Every parcel is mapped to a numbered rack, drawer, or cold-safe bay with scannable custody labels.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <KeyRound className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">Unique Handover OTP</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Time-bound 6-digit verification codes prevent wrong-flat drops and protect high-value shipments.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <Truck className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">Tower-Batched Dispatch</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Concierges receive tower-grouped stops with intercom extensions, cutting service elevator trips.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <FileCheck2 className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">Complete Audit Ledger</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Timestamped logs of intake clerk, bay movement, slot changes, failed attempts, and final sign-off.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <Lock className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-display text-base font-semibold text-[#101828]">Role-Scoped Isolation</h3>
              <p className="text-sm text-[#344054] mt-1.5 leading-relaxed">
                Strict permission separation across residents, society administrators, and delivery personnel.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
            <div className="border border-slate-200 rounded-lg p-7 bg-white">
              <p className="text-xs font-medium text-[#2563EB] mb-2">Benefits for Residents</p>
              <h3 className="font-display text-lg font-semibold text-[#101828]">
                Receive parcels on your terms without gate trips
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[#344054]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0 mt-0.5" />
                  <span>Book, reschedule, or cancel doorstep slots in seconds from desktop or mobile.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0 mt-0.5" />
                  <span>Keep packages vaulted securely when travelling or in back-to-back meetings.</span>
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded-lg p-7 bg-white">
              <p className="text-xs font-medium text-[#2563EB] mb-2">Benefits for Residential Societies</p>
              <h3 className="font-display text-lg font-semibold text-[#101828]">
                Calmer lobbies, safer towers, and fewer escalations
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[#344054]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0 mt-0.5" />
                  <span>Eliminate external delivery rider traffic inside residential wings and elevators.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0 mt-0.5" />
                  <span>Equip facility teams with real-time bay occupancy and SLA completion reporting.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FOR RESIDENTIAL SOCIETIES */}
      <section id="societies" className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-xs font-medium text-[#2563EB]">For Residential Societies</p>
            <h2
              className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828]"
              style={{ textWrap: 'balance' }}
            >
              Purpose-built for gated communities, RWAs, and estate managers
            </h2>
            <p className="text-sm text-[#344054] leading-relaxed">
              From 300-unit boutique complexes to 3,000-unit multi-tower townships, ParcelTime integrates into your existing receiving desk and concierge workforce in under seven days.
            </p>
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Metric</th>
                    <th className="py-2.5 px-4 font-medium">Traditional Gate</th>
                    <th className="py-2.5 px-4 font-medium">ParcelTime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-[#101828]">Tower Rider Access</td>
                    <td className="py-2.5 px-4 text-[#344054]">Unrestricted daily</td>
                    <td className="py-2.5 px-4 text-[#101828]">Zero external riders in towers</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-[#101828]">Parcel Indexing</td>
                    <td className="py-2.5 px-4 text-[#344054]">Paper logbook</td>
                    <td className="py-2.5 px-4 text-[#101828]">QR label + rack bay ID</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-[#101828]">Handover Proof</td>
                    <td className="py-2.5 px-4 text-[#344054]">Unverified</td>
                    <td className="py-2.5 px-4 text-[#101828]">6-digit OTP + audit timestamp</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('societies')}
                className="px-4 py-2 text-xs font-semibold text-[#101828] bg-white border border-slate-300 hover:border-slate-400 rounded-md cursor-pointer"
              >
                Explore Society Onboarding
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-lg overflow-hidden border border-slate-200 bg-white flex flex-col">
              <ResilientImage
                src="/src/assets/images/apartment_towers_india_1796680011227.jpg"
                alt="Contemporary high-rise residential apartment towers in urban India"
                className="w-full h-56 lg:h-full object-cover"
              />
              <div className="p-4 border-t border-slate-200">
                <p className="font-display text-sm font-semibold text-[#101828]">Multi-Tower Architecture</p>
                <p className="text-xs text-[#344054] mt-1">Centralized vault routing across every residential wing.</p>
              </div>
            </div>
            <div className="rounded-lg overflow-hidden border border-slate-200 bg-white flex flex-col">
              <ResilientImage
                src="/src/assets/images/resident_doorstep_delivery_1796680012056.jpg"
                alt="Sealed parcel placed neatly outside a modern apartment entrance door"
                className="w-full h-56 lg:h-full object-cover"
              />
              <div className="p-4 border-t border-slate-200">
                <p className="font-display text-sm font-semibold text-[#101828]">Controlled Doorstep Drops</p>
                <p className="text-xs text-[#344054] mt-1">Delivered inside your chosen window with OTP confirmation.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. SECURITY & TRUST */}
      <section id="security" className="bg-white border-t border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium text-[#2563EB]">Security & Trust</p>
            <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#101828]">
              Every parcel carries an auditable chain of custody
            </h2>
            <p className="text-sm text-[#344054] leading-relaxed max-w-xl">
              ParcelTime enforces strict data isolation by apartment unit and staff route. Residents only access packages addressed to their flat, staff see only active assigned deliveries, and every handover requires server-verified OTP confirmation.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <ShieldCheck className="w-5 h-5 text-[#101828] mb-2.5" />
              <h3 className="font-display text-sm font-semibold text-[#101828]">Zero Unverified Drops</h3>
              <p className="text-xs text-[#344054] mt-1">OTP required prior to delivery closure.</p>
            </div>
            <div className="p-5 border border-slate-200 rounded-md bg-[#F8FAFC]">
              <Lock className="w-5 h-5 text-[#101828] mb-2.5" />
              <h3 className="font-display text-sm font-semibold text-[#101828]">RBAC Access Policies</h3>
              <p className="text-xs text-[#344054] mt-1">Strict separation across Resident, Admin, and Staff.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CALL TO ACTION SECTION */}
      <section className="bg-[#101828] text-white">
        <div className="max-w-[1200px] mx-auto px-6 py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">
              Bring ParcelTime to your residential society
            </h2>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Launch predictable, OTP-verified parcel handovers for your residents and eliminate gate clutter across every tower.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-3 text-sm font-semibold text-[#101828] bg-white hover:bg-slate-100 rounded-md transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Partner With ParcelTime</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-5 py-3 text-sm font-medium text-white border border-slate-600 hover:border-slate-400 rounded-md transition-colors cursor-pointer"
            >
              Open Live Workspaces
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
