import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { BrandMark } from '../../components/ui/BrandMark.tsx';
import { StatusIndicator } from '../../components/ui/StatusIndicator.tsx';
import type {
  AppNotification,
  DeliverySlotAvailability,
  EnrichedParcel,
  ParcelActivityLog,
  UserRole,
} from '../../types/parceltime.ts';

type ResidentTab =
  | 'overview'
  | 'parcels'
  | 'schedule'
  | 'history'
  | 'notifications'
  | 'profile'
  | 'settings';

const SIDEBAR_ITEMS: Array<{ id: ResidentTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'parcels', label: 'My Parcels', icon: Package },
  { id: 'schedule', label: 'Schedule Delivery', icon: CalendarClock },
  { id: 'history', label: 'Delivery History', icon: History },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function ResidentApp({ onGoPublic }: { onGoPublic: () => void }) {
  const {
    user,
    society,
    apartment,
    residentProfile,
    unreadNotificationsCount,
    apiFetch,
    logout,
    loginDemoRole,
    refreshProfile,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ResidentTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [stats, setStats] = useState({
    totalParcels: 0,
    awaitingDelivery: 0,
    scheduledDeliveries: 0,
    deliveredCount: 0,
  });
  const [parcels, setParcels] = useState<EnrichedParcel[]>([]);
  const [recentActivity, setRecentActivity] = useState<ParcelActivityLog[]>([]);
  const [notificationsList, setNotificationsList] = useState<AppNotification[]>([]);

  // Scheduling state
  const [selectedParcelId, setSelectedParcelId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<DeliverySlotAvailability[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [schedulingBusy, setSchedulingBusy] = useState(false);

  // OTP Verification state
  const [otpVerifyParcelId, setOtpVerifyParcelId] = useState<number | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  // Profile/Settings form
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [prefSlotInput, setPrefSlotInput] = useState(residentProfile?.preferredSlot || '6 PM–8 PM');
  const [pushEnabled, setPushEnabled] = useState(residentProfile?.notificationsEnabled ?? true);
  const [smsEnabled, setSmsEnabled] = useState(residentProfile?.smsAlertsEnabled ?? true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Filter for My Parcels
  const [parcelFilter, setParcelFilter] = useState<'all' | 'awaiting' | 'scheduled' | 'delivered'>('all');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, notifData] = await Promise.all([
        apiFetch<{
          stats: typeof stats;
          parcels: EnrichedParcel[];
          recentActivity: ParcelActivityLog[];
        }>('/api/resident/dashboard'),
        apiFetch<{ notifications: AppNotification[] }>('/api/resident/notifications'),
      ]);
      setStats(dash.stats);
      setParcels(dash.parcels);
      setRecentActivity(dash.recentActivity);
      setNotificationsList(notifData.notifications);

      const firstSchedulable = dash.parcels.find((p) => p.status !== 'delivered');
      setSelectedParcelId((prev) => prev ?? (firstSchedulable ? firstSchedulable.id : null));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load resident dashboard.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadSlots = useCallback(
    async (dateStr: string) => {
      setSlotsLoading(true);
      try {
        const data = await apiFetch<{ slots: DeliverySlotAvailability[] }>(
          `/api/resident/slots?date=${encodeURIComponent(dateStr)}`
        );
        setSlots(data.slots);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load slot availability.');
      } finally {
        setSlotsLoading(false);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (activeTab === 'schedule') {
      loadSlots(selectedDate);
    }
  }, [activeTab, selectedDate, loadSlots]);

  useEffect(() => {
    setPhoneInput(user?.phone || '');
    setPrefSlotInput(residentProfile?.preferredSlot || '6 PM–8 PM');
    setPushEnabled(residentProfile?.notificationsEnabled ?? true);
    setSmsEnabled(residentProfile?.smsAlertsEnabled ?? true);
  }, [user, residentProfile]);

  const handleConfirmSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParcelId || !selectedSlot) {
      setError('Select both a parcel and an available delivery time slot.');
      return;
    }
    setSchedulingBusy(true);
    setError(null);
    setBannerMsg(null);
    try {
      const res = await apiFetch<{ otpCode: string }>('/api/resident/schedule', {
        method: 'POST',
        body: JSON.stringify({
          parcelId: selectedParcelId,
          slotDate: selectedDate,
          slotLabel: selectedSlot,
        }),
      });
      setBannerMsg(
        `Delivery confirmed for ${selectedDate} (${selectedSlot}). Your handover OTP is ${res.otpCode}.`
      );
      setSelectedSlot('');
      await Promise.all([loadDashboard(), loadSlots(selectedDate), refreshProfile()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule parcel.');
    } finally {
      setSchedulingBusy(false);
    }
  };

  const handleCancelSchedule = async (parcelId: number) => {
    setError(null);
    setBannerMsg(null);
    try {
      await apiFetch('/api/resident/cancel-schedule', {
        method: 'POST',
        body: JSON.stringify({ parcelId }),
      });
      setBannerMsg('Scheduled delivery cancelled. Parcel safely retained in receiving storage.');
      await Promise.all([loadDashboard(), refreshProfile()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel delivery.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpVerifyParcelId || !otpInput.trim()) return;
    setOtpBusy(true);
    setError(null);
    setBannerMsg(null);
    try {
      await apiFetch('/api/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ parcelId: otpVerifyParcelId, otpCode: otpInput.trim() }),
      });
      setBannerMsg('Handover OTP verified. Parcel marked as delivered.');
      setOtpVerifyParcelId(null);
      setOtpInput('');
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiFetch('/api/resident/notifications/read', { method: 'POST' });
      await Promise.all([loadDashboard(), refreshProfile()]);
    } catch {
      // Ignore silent read error
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    setBannerMsg(null);
    try {
      await apiFetch('/api/resident/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          phone: phoneInput,
          preferredSlot: prefSlotInput,
          notificationsEnabled: pushEnabled,
          smsAlertsEnabled: smsEnabled,
        }),
      });
      await refreshProfile();
      setBannerMsg('Profile and delivery notification settings saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const openScheduleForParcel = (parcelId: number) => {
    setSelectedParcelId(parcelId);
    setActiveTab('schedule');
  };

  const filteredParcels = parcels.filter((p) => {
    if (parcelFilter === 'awaiting') return ['received', 'stored', 'failed', 'rescheduled'].includes(p.status);
    if (parcelFilter === 'scheduled') return ['scheduled', 'out_for_delivery'].includes(p.status);
    if (parcelFilter === 'delivered') return p.status === 'delivered';
    return true;
  });

  const upcomingDeliveries = parcels.filter((p) => ['scheduled', 'out_for_delivery'].includes(p.status));
  const awaitingParcels = parcels.filter((p) => ['received', 'stored', 'failed', 'rescheduled'].includes(p.status));
  const deliveredParcels = parcels.filter((p) => p.status === 'delivered');

  const switchDemoPersona = async (role: UserRole) => {
    await loginDemoRole(role);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#101828] flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <button type="button" onClick={onGoPublic} className="cursor-pointer">
            <BrandMark />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-slate-200 bg-[#F8FAFC]">
          <p className="text-xs font-semibold text-[#101828] truncate">{user?.fullName}</p>
          <p className="text-xs text-[#344054] mt-0.5 truncate">
            {apartment ? `${apartment.tower} · Flat ${apartment.flatNumber}` : 'Resident Account'}
          </p>
          <p className="text-[11px] text-[#344054] truncate">{society?.name}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-3 py-2.5 rounded-md text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#101828] text-white'
                    : 'text-[#344054] hover:bg-slate-100 hover:text-[#101828]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadNotificationsCount > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-slate-200' : 'text-[#2563EB] font-semibold'
                    }`}
                  >
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          {user?.isDemoSession && (
            <div className="pb-2 border-b border-slate-200 space-y-1.5">
              <p className="text-[11px] font-medium text-[#344054]">Switch Demo Portal</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => switchDemoPersona('admin')}
                  className="px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded hover:border-slate-300 text-[#101828] cursor-pointer"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => switchDemoPersona('staff')}
                  className="px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded hover:border-slate-300 text-[#101828] cursor-pointer"
                >
                  Staff App
                </button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="w-full px-3 py-2 text-xs font-medium text-[#344054] hover:text-[#101828] hover:bg-slate-100 rounded-md flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-4">
        <button type="button" onClick={onGoPublic} className="cursor-pointer">
          <BrandMark />
        </button>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-medium text-[#344054]">
            {apartment ? apartment.flatNumber : 'Resident'}
          </span>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#344054]"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-[252px] pb-20 lg:pb-12">
        {/* Desktop Top Context Bar */}
        <div className="hidden lg:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-xs text-[#344054]">
            <span className="font-medium text-[#101828]">Resident Portal</span>
            <span aria-hidden="true">/</span>
            <span>{SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}</span>
            {user?.isDemoSession && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#2563EB]">Demo Sandbox</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md whitespace-nowrap cursor-pointer"
            >
              Schedule Delivery
            </button>
          </div>
        </div>

        <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-6 lg:py-8 space-y-6">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-center justify-between gap-4 text-xs text-[#B42318]">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="font-semibold underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {bannerMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md flex items-center justify-between gap-4 text-xs text-[#027A48]">
              <span>{bannerMsg}</span>
              <button type="button" onClick={() => setBannerMsg(null)} className="font-semibold underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4">
              <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
              <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl font-semibold text-[#101828]">
                        Welcome back, {user?.fullName.split(' ')[0]}
                      </h1>
                      <p className="text-sm text-[#344054] mt-0.5">
                        {society?.name} · {society?.receivingRoomLocation}
                      </p>
                    </div>
                    {awaitingParcels.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openScheduleForParcel(awaitingParcels[0].id)}
                        className="px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md self-start sm:self-auto cursor-pointer"
                      >
                        Quick Schedule ({awaitingParcels[0].parcelCode})
                      </button>
                    )}
                  </div>

                  {/* KPI Row */}
                  <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Total Parcels Received</p>
                      <p className="font-mono text-2xl font-semibold text-[#101828] tabular-nums mt-1.5">
                        {stats.totalParcels}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Awaiting Delivery</p>
                      <p className="font-mono text-2xl font-semibold text-[#2563EB] tabular-nums mt-1.5">
                        {stats.awaitingDelivery}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Scheduled Deliveries</p>
                      <p className="font-mono text-2xl font-semibold text-[#F79009] tabular-nums mt-1.5">
                        {stats.scheduledDeliveries}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Successfully Delivered</p>
                      <p className="font-mono text-2xl font-semibold text-[#12B76A] tabular-nums mt-1.5">
                        {stats.deliveredCount}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Upcoming Deliveries */}
                    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="font-display text-sm font-semibold text-[#101828]">
                          Upcoming Doorstep Deliveries
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('parcels')}
                          className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                        >
                          View All Parcels
                        </button>
                      </div>
                      {upcomingDeliveries.length === 0 ? (
                        <div className="p-8 text-center">
                          <p className="text-sm text-[#344054]">No deliveries currently scheduled.</p>
                          <button
                            type="button"
                            onClick={() => setActiveTab('schedule')}
                            className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
                          >
                            Schedule a Parcel
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {upcomingDeliveries.map((p) => (
                            <div key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2.5 text-xs">
                                  <span className="font-mono font-semibold text-[#101828]">{p.parcelCode}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#344054]">{p.courierName}</span>
                                  <span aria-hidden="true">·</span>
                                  <StatusIndicator status={p.status} />
                                </div>
                                <p className="text-xs text-[#344054]">
                                  Window: <span className="font-medium text-[#101828]">{p.assignment?.slotDate} · {p.assignment?.slotLabel}</span>
                                  {p.staff ? ` · Concierge: ${p.staff.fullName}` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                {p.otp && !p.otp.isVerified && (
                                  <div className="px-3 py-1.5 bg-[#F8FAFC] border border-slate-200 rounded text-right">
                                    <p className="text-[10px] text-[#344054]">Handover OTP</p>
                                    <p className="font-mono text-sm font-bold text-[#101828] tabular-nums">
                                      {p.otp.otpCode}
                                    </p>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOtpVerifyParcelId(p.id);
                                    setActiveTab('parcels');
                                  }}
                                  className="px-3 py-2 text-xs font-medium text-[#101828] border border-slate-300 hover:border-slate-400 rounded-md cursor-pointer"
                                >
                                  Verify Handover
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Recent Activity */}
                    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200">
                        <h2 className="font-display text-sm font-semibold text-[#101828]">Recent Activity</h2>
                      </div>
                      {recentActivity.length === 0 ? (
                        <p className="p-6 text-xs text-[#344054]">No parcel events logged yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {recentActivity.slice(0, 6).map((log) => (
                            <div key={log.id} className="p-4 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-[#101828]">{log.action}</span>
                                <span className="font-mono text-[11px] text-[#344054] tabular-nums">
                                  {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-xs text-[#344054]">{log.details}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MY PARCELS TAB */}
              {activeTab === 'parcels' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-xl font-semibold text-[#101828]">My Parcels</h1>
                      <p className="text-xs text-[#344054] mt-0.5">
                        Parcels logged exclusively for Flat {apartment?.flatNumber}
                      </p>
                    </div>

                    <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-md self-start">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'awaiting', label: 'Awaiting' },
                          { id: 'scheduled', label: 'Scheduled' },
                          { id: 'delivered', label: 'Delivered' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setParcelFilter(tab.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                            parcelFilter === tab.id
                              ? 'bg-white text-[#101828] shadow-xs'
                              : 'text-[#344054] hover:text-[#101828]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {otpVerifyParcelId && (
                    <form
                      onSubmit={handleVerifyOtp}
                      className="bg-white border border-[#2563EB] rounded-lg p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h3 className="font-display text-sm font-semibold text-[#101828] flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-[#2563EB]" />
                          <span>Verify Doorstep Handover OTP</span>
                        </h3>
                        <p className="text-xs text-[#344054]">
                          Enter the 6-digit OTP issued for Parcel{' '}
                          <span className="font-mono font-semibold">
                            {parcels.find((x) => x.id === otpVerifyParcelId)?.parcelCode}
                          </span>{' '}
                          to confirm physical receipt.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          placeholder="6-digit OTP"
                          className="w-36 px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                        />
                        <button
                          type="submit"
                          disabled={otpBusy}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer disabled:opacity-60"
                        >
                          {otpBusy ? 'Verifying...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpVerifyParcelId(null);
                            setOtpInput('');
                          }}
                          className="px-3 py-2 text-xs text-[#344054] hover:text-[#101828] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    {filteredParcels.length === 0 ? (
                      <div className="p-10 text-center text-sm text-[#344054]">
                        No parcels match this filter.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {filteredParcels.map((p) => (
                          <div
                            key={p.id}
                            className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8FAFC]/60"
                          >
                            <div className="flex items-start gap-4">
                              <div className="w-10 h-10 rounded-md bg-[#F8FAFC] border border-slate-200 flex items-center justify-center shrink-0">
                                <Package className="w-5 h-5 text-[#101828]" />
                              </div>
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-mono font-semibold text-[#101828]">{p.parcelCode}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#101828]">{p.courierName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-[#344054]">{p.trackingNumber}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#344054]">
                                  <span>{p.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>Storage: {p.storageLocation}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    Arrived {new Date(p.arrivedAt).toLocaleDateString()}
                                  </span>
                                </div>
                                {p.assignment && p.status !== 'delivered' && (
                                  <p className="text-xs text-[#2563EB] font-medium">
                                    Slot: {p.assignment.slotDate} · {p.assignment.slotLabel}
                                    {p.otp && !p.otp.isVerified ? ` · OTP: ${p.otp.otpCode}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <StatusIndicator status={p.status} />

                              {['received', 'stored', 'failed', 'rescheduled'].includes(p.status) && (
                                <button
                                  type="button"
                                  onClick={() => openScheduleForParcel(p.id)}
                                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md cursor-pointer"
                                >
                                  Schedule Delivery
                                </button>
                              )}

                              {['scheduled', 'out_for_delivery'].includes(p.status) && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openScheduleForParcel(p.id)}
                                    className="px-3 py-2 text-xs font-medium text-[#101828] border border-slate-300 rounded-md cursor-pointer"
                                  >
                                    Reschedule
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCancelSchedule(p.id)}
                                    className="px-3 py-2 text-xs font-medium text-[#B42318] border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setOtpVerifyParcelId(p.id)}
                                    className="px-3 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-md cursor-pointer"
                                  >
                                    Verify OTP
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SCHEDULE DELIVERY TAB */}
              {activeTab === 'schedule' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-semibold text-[#101828]">
                      Schedule Doorstep Delivery
                    </h1>
                    <p className="text-xs text-[#344054] mt-0.5">
                      Choose a parcel in vault storage and pick a 2-hour window based on live building concierge capacity.
                    </p>
                  </div>

                  <form
                    onSubmit={handleConfirmSchedule}
                    className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1.5">
                          1. Select Parcel
                        </label>
                        <select
                          value={selectedParcelId ?? ''}
                          onChange={(e) => setSelectedParcelId(Number(e.target.value))}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          {parcels
                            .filter((p) => p.status !== 'delivered')
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.parcelCode} — {p.courierName} ({p.category}) [{p.status}]
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1.5">
                          2. Delivery Date
                        </label>
                        <input
                          type="date"
                          value={selectedDate}
                          min={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-md bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <label className="text-xs font-medium text-[#344054]">
                          3. Available 2-Hour Time Slots
                        </label>
                        <span className="text-xs text-[#344054]">
                          Live capacity synced with active society staff
                        </span>
                      </div>

                      {slotsLoading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div key={n} className="h-20 bg-slate-100 rounded-md animate-pulse" />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {slots.map((slot) => {
                            const disabled = slot.isBlocked || slot.remainingCapacity <= 0;
                            const active = selectedSlot === slot.slotLabel;
                            return (
                              <button
                                key={slot.slotLabel}
                                type="button"
                                disabled={disabled}
                                onClick={() => setSelectedSlot(slot.slotLabel)}
                                className={`p-4 text-left rounded-md border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                  active
                                    ? 'border-[#2563EB] bg-[#2563EB]/5 ring-1 ring-[#2563EB]'
                                    : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                              >
                                <p className="font-mono text-sm font-semibold text-[#101828] tabular-nums">
                                  {slot.slotLabel}
                                </p>
                                <div className="mt-1.5 flex items-center justify-between text-xs">
                                  <span className="text-[#344054] tabular-nums">
                                    {slot.remainingCapacity}/{slot.maxCapacity} open
                                  </span>
                                  <span
                                    className={
                                      disabled
                                        ? 'text-[#B42318]'
                                        : slot.remainingCapacity <= 3
                                        ? 'text-[#B54708]'
                                        : 'text-[#027A48]'
                                    }
                                  >
                                    {slot.availabilityStatus}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-xs text-[#344054]">
                        Confirming generates a fresh 6-digit OTP for doorstep verification.
                      </p>
                      <button
                        type="submit"
                        disabled={schedulingBusy || !selectedParcelId || !selectedSlot}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md disabled:opacity-50 cursor-pointer"
                      >
                        {schedulingBusy ? 'Confirming Delivery...' : 'Confirm Delivery Slot'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* DELIVERY HISTORY TAB */}
              {activeTab === 'history' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-display text-xl font-semibold text-[#101828]">Delivery History</h1>
                    <p className="text-xs text-[#344054] mt-0.5">
                      Verified doorstep handovers completed for Flat {apartment?.flatNumber}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    {deliveredParcels.length === 0 ? (
                      <p className="p-8 text-center text-sm text-[#344054]">No completed deliveries yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-[#344054]">
                            <tr>
                              <th className="py-3 px-5 font-medium">Parcel ID</th>
                              <th className="py-3 px-5 font-medium">Courier</th>
                              <th className="py-3 px-5 font-medium">Tracking #</th>
                              <th className="py-3 px-5 font-medium">Delivered On</th>
                              <th className="py-3 px-5 font-medium">Verification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {deliveredParcels.map((p) => (
                              <tr key={p.id}>
                                <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#101828]">
                                  {p.parcelCode}
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#344054]">{p.courierName}</td>
                                <td className="py-3.5 px-5 font-mono text-xs text-[#344054]">{p.trackingNumber}</td>
                                <td className="py-3.5 px-5 text-xs text-[#344054] tabular-nums">
                                  {p.deliveredAt ? new Date(p.deliveredAt).toLocaleString() : '—'}
                                </td>
                                <td className="py-3.5 px-5">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#027A48]">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>OTP Verified</span>
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* NOTIFICATIONS TAB */}
              {activeTab === 'notifications' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-xl font-semibold text-[#101828]">Notifications</h1>
                      <p className="text-xs text-[#344054] mt-0.5">
                        Real-time arrival & slot alerts (push/SMS gateways run in simulated mode for MVP preview)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="px-3.5 py-2 text-xs font-medium text-[#101828] bg-white border border-slate-300 rounded-md cursor-pointer"
                    >
                      Mark All Read
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                    {notificationsList.length === 0 ? (
                      <p className="p-8 text-center text-sm text-[#344054]">No notifications yet.</p>
                    ) : (
                      notificationsList.map((n) => (
                        <div key={n.id} className={`p-5 space-y-1 ${!n.isRead ? 'bg-[#2563EB]/[0.03]' : ''}`}>
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-[#101828]">{n.title}</p>
                            <span className="font-mono text-[11px] text-[#344054] tabular-nums">
                              {n.channel === 'fcm_simulated'
                                ? 'Simulated FCM Push'
                                : n.channel === 'sms_simulated'
                                ? 'Simulated SMS'
                                : 'In-App'}{' '}
                              · {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-[#344054]">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* PROFILE TAB */}
              {activeTab === 'profile' && (
                <div className="bg-white border border-slate-200 rounded-lg p-7 space-y-6 max-w-2xl">
                  <div>
                    <h1 className="font-display text-xl font-semibold text-[#101828]">Resident Profile</h1>
                    <p className="text-xs text-[#344054] mt-0.5">Verified apartment unit & contact identity</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-sm">
                    <div>
                      <p className="text-xs text-[#344054]">Resident Name</p>
                      <p className="font-medium text-[#101828] mt-1">{user?.fullName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Email</p>
                      <p className="font-medium text-[#101828] mt-1">{user?.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Society</p>
                      <p className="font-medium text-[#101828] mt-1">{society?.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Tower & Flat</p>
                      <p className="font-mono font-semibold text-[#101828] mt-1">
                        {apartment ? `${apartment.tower} · Flat ${apartment.flatNumber}` : 'Unassigned'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Receiving Vault</p>
                      <p className="font-medium text-[#101828] mt-1">{society?.receivingRoomLocation}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Mobile Number</p>
                      <p className="font-mono text-[#101828] mt-1">{user?.phone || 'Not set'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && (
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white border border-slate-200 rounded-lg p-7 space-y-5 max-w-2xl"
                >
                  <div>
                    <h1 className="font-display text-xl font-semibold text-[#101828]">Delivery Settings</h1>
                    <p className="text-xs text-[#344054] mt-0.5">
                      Customize default delivery slot and simulated notification channels
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                    <div>
                      <label className="block text-xs font-medium text-[#344054] mb-1">Contact Mobile</label>
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#344054] mb-1">Preferred Slot</label>
                      <select
                        value={prefSlotInput}
                        onChange={(e) => setPrefSlotInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        {['10 AM–12 PM', '12 PM–2 PM', '2 PM–4 PM', '4 PM–6 PM', '6 PM–8 PM', '8 PM–10 PM'].map(
                          (slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-3 text-sm text-[#101828] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pushEnabled}
                        onChange={(e) => setPushEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#2563EB]"
                      />
                      <span>Enable push arrival alerts (Simulated FCM)</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-[#101828] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={smsEnabled}
                        onChange={(e) => setSmsEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#2563EB]"
                      />
                      <span>Enable SMS OTP reminders (Simulated SMS Gateway)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#101828] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {savingSettings ? 'Saving...' : 'Save Preferences'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% height, 44px+ touch targets) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 grid grid-cols-4 h-16">
        {(
          [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'parcels', label: 'Parcels', icon: Package },
            { id: 'schedule', label: 'Schedule', icon: CalendarClock },
            { id: 'notifications', label: 'Alerts', icon: Bell },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
                active ? 'text-[#2563EB]' : 'text-[#344054]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
