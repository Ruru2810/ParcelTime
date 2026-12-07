import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  Building2,
  CalendarClock,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  QrCode,
  Settings,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { BrandMark } from '../../components/ui/BrandMark.tsx';
import { StatusIndicator } from '../../components/ui/StatusIndicator.tsx';
import type { EnrichedParcel, ParcelActivityLog, UserRole } from '../../types/parceltime.ts';

type AdminTab =
  | 'dashboard'
  | 'parcels'
  | 'residents'
  | 'apartments'
  | 'scheduling'
  | 'staff'
  | 'storage'
  | 'analytics'
  | 'reports'
  | 'settings';

const ADMIN_NAV: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'parcels', label: 'Parcel Management', icon: Package },
  { id: 'residents', label: 'Residents', icon: Users },
  { id: 'apartments', label: 'Apartment Management', icon: Building2 },
  { id: 'scheduling', label: 'Delivery Scheduling', icon: CalendarClock },
  { id: 'staff', label: 'Delivery Staff', icon: Truck },
  { id: 'storage', label: 'Storage Management', icon: Archive },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AdminResidentRow {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  apartmentId: number;
  tower: string;
  flatNumber: string;
  parcelCount: number;
}

interface AdminApartmentRow {
  id: number;
  tower: string;
  floor: number;
  flatNumber: string;
  intercomExt: string | null;
}

interface AdminAssignmentRow {
  id: number;
  parcelId: number;
  parcelCode: string;
  courierName: string;
  storageLocation: string;
  parcelStatus: string;
  tower: string;
  flatNumber: string;
  residentName: string;
  staffId: number | null;
  staffName: string;
  slotDate: string;
  slotLabel: string;
  assignmentStatus: string;
  failureReason: string | null;
}

interface AdminStaffRow {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  assignedTowers: string;
  shiftWindow: string;
  status: 'available' | 'on_route' | 'off_duty';
  activeCount: number;
  completedCount: number;
}

interface SlotScheduleRow {
  id: number;
  slotDate: string;
  slotLabel: string;
  maxCapacity: number;
  bookedCount: number;
  isBlocked: boolean;
}

export function AdminApp({ onGoPublic }: { onGoPublic: () => void }) {
  const { user, society, apiFetch, logout, loginDemoRole } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [metrics, setMetrics] = useState({
    totalReceived: 0,
    awaitingCollection: 0,
    scheduledDeliveries: 0,
    deliveriesCompleted: 0,
    delayedParcels: 0,
    activeStaff: 0,
  });
  const [todaySlots, setTodaySlots] = useState<SlotScheduleRow[]>([]);
  const [recentLogs, setRecentLogs] = useState<ParcelActivityLog[]>([]);
  const [parcels, setParcels] = useState<EnrichedParcel[]>([]);
  const [residentsList, setResidentsList] = useState<AdminResidentRow[]>([]);
  const [apartmentsList, setApartmentsList] = useState<AdminApartmentRow[]>([]);
  const [assignments, setAssignments] = useState<AdminAssignmentRow[]>([]);
  const [schedules, setSchedules] = useState<SlotScheduleRow[]>([]);
  const [staffList, setStaffList] = useState<AdminStaffRow[]>([]);
  const [reports, setReports] = useState<{
    courierBreakdown: Array<{ courier: string; total: number }>;
    storageOccupancy: Array<{ bay: string; occupied: number }>;
    slotDemand: Array<{ slot: string; bookings: number }>;
  }>({ courierBreakdown: [], storageOccupancy: [], slotDemand: [] });

  // Parcel registration form
  const [parcelSearch, setParcelSearch] = useState('');
  const [parcelStatusFilter, setParcelStatusFilter] = useState('all');
  const [newParcel, setNewParcel] = useState({
    residentId: '',
    courierName: 'Blue Dart',
    trackingNumber: '',
    category: 'Electronics Box',
    storageLocation: 'Rack A-18',
    weightKg: '1.50',
    notes: '',
  });
  const [creatingParcel, setCreatingParcel] = useState(false);

  // QR modal
  const [qrModal, setQrModal] = useState<{ parcelCode: string; qrDataUrl: string } | null>(null);
  const [historyModalParcel, setHistoryModalParcel] = useState<EnrichedParcel | null>(null);

  // New Resident & New Apartment forms
  const [newResident, setNewResident] = useState({
    fullName: '',
    email: '',
    phone: '',
    apartmentId: '',
  });
  const [newApt, setNewApt] = useState({
    tower: 'Tower A',
    floor: '10',
    flatNumber: '',
    intercomExt: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overview, parcelData, resData, delivData, staffData, reportData] = await Promise.all([
        apiFetch<{ metrics: typeof metrics; todaySlots: SlotScheduleRow[]; recentLogs: ParcelActivityLog[] }>(
          '/api/admin/overview'
        ),
        apiFetch<{ parcels: EnrichedParcel[] }>('/api/admin/parcels'),
        apiFetch<{ residents: AdminResidentRow[]; apartments: AdminApartmentRow[] }>('/api/admin/residents'),
        apiFetch<{
          assignments: AdminAssignmentRow[];
          schedules: SlotScheduleRow[];
        }>('/api/admin/deliveries'),
        apiFetch<{ staff: AdminStaffRow[] }>('/api/admin/staff'),
        apiFetch<typeof reports>('/api/admin/reports'),
      ]);

      setMetrics(overview.metrics);
      setTodaySlots(overview.todaySlots);
      setRecentLogs(overview.recentLogs);
      setParcels(parcelData.parcels);
      setResidentsList(resData.residents);
      setApartmentsList(resData.apartments);
      setAssignments(delivData.assignments);
      setSchedules(delivData.schedules);
      setStaffList(staffData.staff);
      setReports(reportData);

      if (resData.residents.length && !newParcel.residentId) {
        setNewParcel((prev) => ({ ...prev, residentId: String(resData.residents[0].id) }));
      }
      if (resData.apartments.length && !newResident.apartmentId) {
        setNewResident((prev) => ({ ...prev, apartmentId: String(resData.apartments[0].id) }));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRegisterParcel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingParcel(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ parcel: EnrichedParcel }>('/api/admin/parcels', {
        method: 'POST',
        body: JSON.stringify({
          ...newParcel,
          residentId: Number(newParcel.residentId),
        }),
      });
      setNotice(`Registered incoming parcel ${res.parcel.parcelCode} at ${res.parcel.storageLocation}.`);
      setNewParcel((prev) => ({ ...prev, trackingNumber: '', notes: '' }));
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to register parcel.');
    } finally {
      setCreatingParcel(false);
    }
  };

  const handleUpdateParcelStatus = async (parcelId: number, status: string) => {
    try {
      await apiFetch(`/api/admin/parcels/${parcelId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice('Parcel status updated.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update parcel.');
    }
  };

  const handleOpenQr = async (parcelId: number) => {
    try {
      const data = await apiFetch<{ parcelCode: string; qrDataUrl: string }>(
        `/api/admin/parcels/${parcelId}/qr`
      );
      setQrModal(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate QR.');
    }
  };

  const handleAssignStaff = async (assignmentId: number, staffId: number) => {
    try {
      await apiFetch(`/api/admin/deliveries/${assignmentId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ staffId }),
      });
      setNotice('Delivery staff assigned.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to assign staff.');
    }
  };

  const handleToggleSlotBlock = async (schedule: SlotScheduleRow) => {
    try {
      await apiFetch('/api/admin/slots/manage', {
        method: 'POST',
        body: JSON.stringify({ scheduleId: schedule.id, isBlocked: !schedule.isBlocked }),
      });
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update slot.');
    }
  };

  const handleAddResident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/residents', {
        method: 'POST',
        body: JSON.stringify({
          ...newResident,
          apartmentId: Number(newResident.apartmentId),
        }),
      });
      setNotice('Resident account added to society directory.');
      setNewResident((prev) => ({ ...prev, fullName: '', email: '', phone: '' }));
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add resident.');
    }
  };

  const handleToggleResidentActive = async (userId: number, currentActive: boolean) => {
    try {
      await apiFetch(`/api/admin/residents/${userId}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to change resident status.');
    }
  };

  const handleAddApartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/apartments', {
        method: 'POST',
        body: JSON.stringify({
          ...newApt,
          floor: Number(newApt.floor),
        }),
      });
      setNotice(`Added apartment ${newApt.flatNumber} to ${newApt.tower}.`);
      setNewApt((prev) => ({ ...prev, flatNumber: '', intercomExt: '' }));
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add apartment.');
    }
  };

  const handleUpdateStaffStatus = async (staffId: number, status: string) => {
    try {
      await apiFetch(`/api/admin/staff/${staffId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update staff status.');
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = parcelStatusFilter === 'all' || p.status === parcelStatusFilter;
    const q = parcelSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.parcelCode.toLowerCase().includes(q) ||
      p.trackingNumber.toLowerCase().includes(q) ||
      (p.residentName || '').toLowerCase().includes(q) ||
      (p.flatNumber || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const switchDemoPersona = async (role: UserRole) => {
    await loginDemoRole(role);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#101828] flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 bg-[#101828] text-slate-300 z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <button type="button" onClick={onGoPublic} className="cursor-pointer">
            <BrandMark dark />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-slate-800">
          <p className="text-xs font-semibold text-white truncate">{society?.name || 'Society Operations'}</p>
          <p className="text-xs text-slate-400 mt-0.5 truncate">{user?.fullName} · Estate Admin</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          {user?.isDemoSession && (
            <div className="pb-2 border-b border-slate-800 space-y-1.5">
              <p className="text-[11px] text-slate-400">Switch Demo Portal</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => switchDemoPersona('resident')}
                  className="px-2 py-1.5 text-[11px] font-medium border border-slate-700 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Resident
                </button>
                <button
                  type="button"
                  onClick={() => switchDemoPersona('staff')}
                  className="px-2 py-1.5 text-[11px] font-medium border border-slate-700 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Staff App
                </button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="w-full px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#101828] text-white px-4 h-14 flex items-center justify-between">
        <button type="button" onClick={onGoPublic}>
          <BrandMark dark />
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {mobileNavOpen && (
        <div className="lg:hidden bg-[#101828] text-slate-200 border-b border-slate-800 px-4 py-3 space-y-1">
          {ADMIN_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className="w-full text-left py-2 px-3 text-xs font-medium rounded hover:bg-slate-800"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={logout}
            className="w-full text-left py-2 px-3 text-xs font-medium text-red-300"
          >
            Sign Out
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-[256px]">
        <div className="hidden lg:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#344054]">
            <span className="font-semibold text-[#101828]">Admin Console</span>
            <span aria-hidden="true">/</span>
            <span>{ADMIN_NAV.find((n) => n.id === activeTab)?.label}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('parcels')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Incoming Parcel</span>
          </button>
        </div>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 lg:py-8 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-[#B42318] flex justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}
          {notice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-[#027A48] flex justify-between">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8">
              <div className="h-6 w-56 bg-slate-200 rounded animate-pulse" />
            </div>
          ) : (
            <>
              {/* DASHBOARD TAB */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-semibold text-[#101828]">
                      Society Receiving Operations
                    </h1>
                    <p className="text-xs text-[#344054] mt-0.5">
                      {society?.name} · {society?.receivingRoomLocation}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Total Received</p>
                      <p className="font-mono text-2xl font-semibold text-[#101828] tabular-nums mt-1">
                        {metrics.totalReceived}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Awaiting Collection</p>
                      <p className="font-mono text-2xl font-semibold text-[#2563EB] tabular-nums mt-1">
                        {metrics.awaitingCollection}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Scheduled</p>
                      <p className="font-mono text-2xl font-semibold text-[#F79009] tabular-nums mt-1">
                        {metrics.scheduledDeliveries}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Completed</p>
                      <p className="font-mono text-2xl font-semibold text-[#12B76A] tabular-nums mt-1">
                        {metrics.deliveriesCompleted}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Delayed / Failed</p>
                      <p className="font-mono text-2xl font-semibold text-[#F04438] tabular-nums mt-1">
                        {metrics.delayedParcels}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#344054]">Active Staff</p>
                      <p className="font-mono text-2xl font-semibold text-[#101828] tabular-nums mt-1">
                        {metrics.activeStaff}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200">
                        <h2 className="font-display text-sm font-semibold text-[#101828]">
                          Today&apos;s Slot Capacity Utilization
                        </h2>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {todaySlots.map((slot) => (
                          <div key={slot.id} className="px-5 py-3 flex items-center justify-between text-xs">
                            <span className="font-mono font-medium text-[#101828]">{slot.slotLabel}</span>
                            <div className="flex items-center gap-4">
                              <span className="font-mono tabular-nums text-[#344054]">
                                {slot.bookedCount} / {slot.maxCapacity} booked
                              </span>
                              <span className={slot.isBlocked ? 'text-[#B42318]' : 'text-[#027A48]'}>
                                {slot.isBlocked ? 'Blocked' : 'Open'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200">
                        <h2 className="font-display text-sm font-semibold text-[#101828]">
                          Recent Custody & Handover Logs
                        </h2>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {recentLogs.slice(0, 6).map((log) => (
                          <div key={log.id} className="px-5 py-3 space-y-0.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#101828]">{log.action}</span>
                              <span className="font-mono text-[#344054] tabular-nums">
                                {log.actorName}
                              </span>
                            </div>
                            <p className="text-xs text-[#344054]">{log.details}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PARCEL MANAGEMENT TAB */}
              {activeTab === 'parcels' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleRegisterParcel}
                    className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-semibold text-[#101828]">
                      Register Incoming Parcel at Receiving Room
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Assign Resident</label>
                        <select
                          required
                          value={newParcel.residentId}
                          onChange={(e) => setNewParcel({ ...newParcel, residentId: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          {residentsList.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.flatNumber} — {r.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Courier Company</label>
                        <select
                          value={newParcel.courierName}
                          onChange={(e) => setNewParcel({ ...newParcel, courierName: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          <option value="Blue Dart">Blue Dart</option>
                          <option value="Amazon Logistics">Amazon Logistics</option>
                          <option value="Delhivery">Delhivery</option>
                          <option value="Ekart Logistics">Ekart Logistics</option>
                          <option value="DTDC">DTDC</option>
                          <option value="Xpressbees">Xpressbees</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Tracking / AWB Number</label>
                        <input
                          type="text"
                          required
                          value={newParcel.trackingNumber}
                          onChange={(e) => setNewParcel({ ...newParcel, trackingNumber: e.target.value })}
                          placeholder="BD889120412IN"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Package Category</label>
                        <input
                          type="text"
                          value={newParcel.category}
                          onChange={(e) => setNewParcel({ ...newParcel, category: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Storage Location / Bay</label>
                        <input
                          type="text"
                          required
                          value={newParcel.storageLocation}
                          onChange={(e) => setNewParcel({ ...newParcel, storageLocation: e.target.value })}
                          placeholder="Rack A-18"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#344054] mb-1">Intake Notes</label>
                        <input
                          type="text"
                          value={newParcel.notes}
                          onChange={(e) => setNewParcel({ ...newParcel, notes: e.target.value })}
                          placeholder="Box condition verified"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={creatingParcel}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md cursor-pointer disabled:opacity-60"
                      >
                        {creatingParcel ? 'Registering...' : 'Generate Parcel ID & Store'}
                      </button>
                    </div>
                  </form>

                  {/* Parcel Ledger */}
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <input
                        type="search"
                        value={parcelSearch}
                        onChange={(e) => setParcelSearch(e.target.value)}
                        placeholder="Search by Parcel ID, AWB, flat, or resident..."
                        className="px-3 py-2 text-xs border border-slate-300 rounded-md w-full sm:w-72"
                      />
                      <select
                        value={parcelStatusFilter}
                        onChange={(e) => setParcelStatusFilter(e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="all">All Statuses</option>
                        <option value="stored">Stored (Awaiting)</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="failed">Failed</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                          <tr>
                            <th className="py-3 px-4 font-medium">Parcel ID</th>
                            <th className="py-3 px-4 font-medium">Flat / Resident</th>
                            <th className="py-3 px-4 font-medium">Courier & Tracking</th>
                            <th className="py-3 px-4 font-medium">Storage</th>
                            <th className="py-3 px-4 font-medium">Status</th>
                            <th className="py-3 px-4 font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredParcels.map((p) => (
                            <tr key={p.id}>
                              <td className="py-3 px-4 font-mono font-semibold text-[#101828]">
                                {p.parcelCode}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-medium text-[#101828]">
                                  {p.flatNumber} · {p.residentName}
                                </p>
                                <p className="text-[11px] text-[#344054]">Logged by {p.receivedByStaffName}</p>
                              </td>
                              <td className="py-3 px-4">
                                <p className="text-[#101828]">{p.courierName}</p>
                                <p className="font-mono text-[11px] text-[#344054]">{p.trackingNumber}</p>
                              </td>
                              <td className="py-3 px-4 font-mono text-[#344054]">{p.storageLocation}</td>
                              <td className="py-3 px-4">
                                <StatusIndicator status={p.status} />
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenQr(p.id)}
                                    className="px-2.5 py-1.5 border border-slate-300 rounded hover:border-slate-400 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                    <span>QR</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setHistoryModalParcel(p)}
                                    className="px-2.5 py-1.5 border border-slate-300 rounded hover:border-slate-400 cursor-pointer"
                                  >
                                    Audit
                                  </button>
                                  {p.status === 'failed' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateParcelStatus(p.id, 'stored')}
                                      className="px-2.5 py-1.5 bg-[#101828] text-white rounded cursor-pointer"
                                    >
                                      Re-Store
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* RESIDENTS TAB */}
              {activeTab === 'residents' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddResident}
                    className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-semibold text-[#101828]">Add Resident Account</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={newResident.fullName}
                        onChange={(e) => setNewResident({ ...newResident, fullName: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email Address"
                        value={newResident.email}
                        onChange={(e) => setNewResident({ ...newResident, email: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="+91 98450 00000"
                        value={newResident.phone}
                        onChange={(e) => setNewResident({ ...newResident, phone: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <select
                        value={newResident.apartmentId}
                        onChange={(e) => setNewResident({ ...newResident, apartmentId: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        {apartmentsList.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.tower} · Flat {a.flatNumber}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
                    >
                      Create Resident Record
                    </button>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                        <tr>
                          <th className="py-3 px-4 font-medium">Resident</th>
                          <th className="py-3 px-4 font-medium">Apartment</th>
                          <th className="py-3 px-4 font-medium">Contact</th>
                          <th className="py-3 px-4 font-medium">Parcels</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {residentsList.map((r) => (
                          <tr key={r.id}>
                            <td className="py-3 px-4 font-medium text-[#101828]">{r.fullName}</td>
                            <td className="py-3 px-4 font-mono">
                              {r.tower} · {r.flatNumber}
                            </td>
                            <td className="py-3 px-4 text-[#344054]">
                              {r.email} · {r.phone}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums">{r.parcelCount}</td>
                            <td className="py-3 px-4">
                              <span className={r.isActive ? 'text-[#027A48]' : 'text-[#B42318]'}>
                                {r.isActive ? 'Active' : 'Deactivated'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleResidentActive(r.userId, r.isActive)}
                                className="px-2.5 py-1 border border-slate-300 rounded cursor-pointer"
                              >
                                {r.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* APARTMENT MANAGEMENT TAB */}
              {activeTab === 'apartments' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddApartment}
                    className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-semibold text-[#101828]">
                      Register Apartment Unit
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Tower (e.g. Tower D)"
                        value={newApt.tower}
                        onChange={(e) => setNewApt({ ...newApt, tower: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="number"
                        required
                        placeholder="Floor"
                        value={newApt.floor}
                        onChange={(e) => setNewApt({ ...newApt, floor: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Flat Number (e.g. D-1002)"
                        value={newApt.flatNumber}
                        onChange={(e) => setNewApt({ ...newApt, flatNumber: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        placeholder="Intercom Ext"
                        value={newApt.intercomExt}
                        onChange={(e) => setNewApt({ ...newApt, intercomExt: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
                    >
                      Add Apartment Unit
                    </button>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                        <tr>
                          <th className="py-3 px-4 font-medium">Tower</th>
                          <th className="py-3 px-4 font-medium">Floor</th>
                          <th className="py-3 px-4 font-medium">Flat Number</th>
                          <th className="py-3 px-4 font-medium">Intercom Ext</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {apartmentsList.map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 px-4 font-medium text-[#101828]">{a.tower}</td>
                            <td className="py-3 px-4 font-mono tabular-nums">{a.floor}</td>
                            <td className="py-3 px-4 font-mono font-semibold text-[#101828]">{a.flatNumber}</td>
                            <td className="py-3 px-4 font-mono text-[#344054]">{a.intercomExt || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* DELIVERY SCHEDULING TAB */}
              {activeTab === 'scheduling' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200">
                      <h2 className="font-display text-base font-semibold text-[#101828]">
                        Scheduled Dispatch Queue & Staff Assignment
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                          <tr>
                            <th className="py-3 px-4 font-medium">Parcel</th>
                            <th className="py-3 px-4 font-medium">Flat / Resident</th>
                            <th className="py-3 px-4 font-medium">Slot</th>
                            <th className="py-3 px-4 font-medium">Status</th>
                            <th className="py-3 px-4 font-medium">Assign Staff</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {assignments.map((a) => (
                            <tr key={a.id}>
                              <td className="py-3 px-4 font-mono font-semibold text-[#101828]">
                                {a.parcelCode}
                                <span className="block font-sans font-normal text-[#344054]">
                                  {a.storageLocation}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                {a.flatNumber} · {a.residentName}
                              </td>
                              <td className="py-3 px-4 font-mono">
                                {a.slotDate} · {a.slotLabel}
                              </td>
                              <td className="py-3 px-4">
                                <StatusIndicator status={a.assignmentStatus} />
                                {a.failureReason && (
                                  <p className="text-[11px] text-[#B42318] mt-0.5">{a.failureReason}</p>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                {a.assignmentStatus !== 'completed' ? (
                                  <select
                                    value={a.staffId ?? ''}
                                    onChange={(e) => handleAssignStaff(a.id, Number(e.target.value))}
                                    className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs"
                                  >
                                    <option value="" disabled>
                                      Select Staff
                                    </option>
                                    {staffList.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.fullName} ({s.employeeCode})
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="text-[#344054]">{a.staffName}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200">
                      <h2 className="font-display text-sm font-semibold text-[#101828]">
                        Slot Availability Controls
                      </h2>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {schedules.slice(0, 12).map((s) => (
                        <div key={s.id} className="px-5 py-3 flex items-center justify-between text-xs">
                          <span className="font-mono">
                            {s.slotDate} · {s.slotLabel}
                          </span>
                          <div className="flex items-center gap-4">
                            <span className="font-mono tabular-nums text-[#344054]">
                              {s.bookedCount}/{s.maxCapacity} booked
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleSlotBlock(s)}
                              className={`px-3 py-1 rounded border text-xs cursor-pointer ${
                                s.isBlocked
                                  ? 'border-emerald-300 text-[#027A48]'
                                  : 'border-red-200 text-[#B42318]'
                              }`}
                            >
                              {s.isBlocked ? 'Unblock Slot' : 'Block Slot'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* DELIVERY STAFF TAB */}
              {activeTab === 'staff' && (
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200">
                    <h2 className="font-display text-base font-semibold text-[#101828]">
                      Society Delivery Staff Roster
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[#344054]">
                        <tr>
                          <th className="py-3 px-4 font-medium">Employee</th>
                          <th className="py-3 px-4 font-medium">Assigned Towers</th>
                          <th className="py-3 px-4 font-medium">Shift</th>
                          <th className="py-3 px-4 font-medium">Active / Done</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {staffList.map((s) => (
                          <tr key={s.id}>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#101828]">{s.fullName}</p>
                              <p className="font-mono text-[11px] text-[#344054]">{s.employeeCode}</p>
                            </td>
                            <td className="py-3 px-4 text-[#344054]">{s.assignedTowers}</td>
                            <td className="py-3 px-4 font-mono text-[#344054]">{s.shiftWindow}</td>
                            <td className="py-3 px-4 font-mono tabular-nums">
                              {s.activeCount} active · {s.completedCount} completed
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={s.status}
                                onChange={(e) => handleUpdateStaffStatus(s.id, e.target.value)}
                                className="px-2.5 py-1 border border-slate-300 rounded bg-white text-xs"
                              >
                                <option value="available">Available</option>
                                <option value="on_route">On Route</option>
                                <option value="off_duty">Off Duty</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* STORAGE MANAGEMENT TAB */}
              {activeTab === 'storage' && (
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <h2 className="font-display text-base font-semibold text-[#101828]">
                    Receiving Vault & Rack Occupancy
                  </h2>
                  <p className="text-xs text-[#344054]">
                    Active storage bays derived from parcels awaiting doorstep handover at {society?.receivingRoomLocation}.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                    {reports.storageOccupancy.map((item) => (
                      <div key={item.bay} className="p-4 border border-slate-200 rounded-md bg-[#F8FAFC]">
                        <p className="font-mono text-sm font-semibold text-[#101828]">{item.bay}</p>
                        <p className="text-xs text-[#344054] mt-1 tabular-nums">
                          {item.occupied} active parcel{item.occupied === 1 ? '' : 's'} vaulted
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ANALYTICS & REPORTS TABS */}
              {(activeTab === 'analytics' || activeTab === 'reports') && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                    <h2 className="font-display text-base font-semibold text-[#101828]">
                      Courier Volume Breakdown
                    </h2>
                    <div className="divide-y divide-slate-200">
                      {reports.courierBreakdown.map((c) => (
                        <div key={c.courier} className="py-3 flex items-center justify-between text-sm">
                          <span className="text-[#101828]">{c.courier}</span>
                          <span className="font-mono font-semibold tabular-nums">{c.total} parcels</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                    <h2 className="font-display text-base font-semibold text-[#101828]">
                      Slot Demand Distribution
                    </h2>
                    <div className="divide-y divide-slate-200">
                      {reports.slotDemand.map((s) => (
                        <div key={s.slot} className="py-3 flex items-center justify-between text-sm">
                          <span className="font-mono text-xs text-[#101828]">{s.slot}</span>
                          <span className="font-mono font-semibold tabular-nums">{s.bookings} bookings</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="bg-white border border-slate-200 rounded-lg p-7 max-w-2xl space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#101828]">
                    Society Configuration
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2 border-t border-slate-200">
                    <div>
                      <p className="text-xs text-[#344054]">Society Name</p>
                      <p className="font-medium text-[#101828] mt-1">{society?.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Society Code</p>
                      <p className="font-mono text-[#101828] mt-1">{society?.code}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Receiving Facility</p>
                      <p className="font-medium text-[#101828] mt-1">{society?.receivingRoomLocation}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#344054]">Scale</p>
                      <p className="font-mono text-[#101828] mt-1 tabular-nums">
                        {society?.totalTowers} Towers · {society?.totalFlats} Flats
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* QR Code Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-xs w-full p-6 text-center space-y-4">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Parcel Custody Label
            </h3>
            <img
              src={qrModal.qrDataUrl}
              alt={`QR code for ${qrModal.parcelCode}`}
              className="w-48 h-48 mx-auto border border-slate-200 rounded"
            />
            <p className="font-mono text-sm font-bold text-[#101828]">{qrModal.parcelCode}</p>
            <button
              type="button"
              onClick={() => setQrModal(null)}
              className="w-full py-2 text-xs font-semibold text-white bg-[#101828] rounded-md cursor-pointer"
            >
              Close Label
            </button>
          </div>
        </div>
      )}

      {/* Handover History Modal */}
      {historyModalParcel && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#101828]">
                Custody History · {historyModalParcel.parcelCode}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalParcel(null)}
                className="text-xs text-[#344054] hover:text-[#101828] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="divide-y divide-slate-200 max-h-80 overflow-y-auto">
              {(historyModalParcel.history || []).map((h) => (
                <div key={h.id} className="py-3 space-y-0.5 text-xs">
                  <div className="flex justify-between font-semibold text-[#101828]">
                    <span>{h.action}</span>
                    <span className="font-mono text-[#344054]">{h.actorName}</span>
                  </div>
                  <p className="text-[#344054]">{h.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
