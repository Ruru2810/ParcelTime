import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  LogOut,
  Phone,
  QrCode,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { BrandMark } from '../../components/ui/BrandMark.tsx';
import { StatusIndicator } from '../../components/ui/StatusIndicator.tsx';
import type { StaffAssignmentItem, StaffProfile, UserRole } from '../../types/parceltime.ts';

type StaffTab = 'deliveries' | 'scanner' | 'completed';

export function StaffApp({ onGoPublic }: { onGoPublic: () => void }) {
  const { user, society, apiFetch, logout, loginDemoRole } = useAuth();
  const [activeTab, setActiveTab] = useState<StaffTab>('deliveries');
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [deliveries, setDeliveries] = useState<StaffAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // QR scanner input
  const [qrInput, setQrInput] = useState('');
  const [scanning, setScanning] = useState(false);

  // Active delivery action modal
  const [otpTarget, setOtpTarget] = useState<StaffAssignmentItem | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpSubmitting, setOtpSubmitting] = useState(false);

  const [failureTarget, setFailureTarget] = useState<StaffAssignmentItem | null>(null);
  const [failureReason, setFailureReason] = useState('Resident unavailable / Door locked');
  const [failureSubmitting, setFailureSubmitting] = useState(false);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ staff: StaffProfile; deliveries: StaffAssignmentItem[] }>(
        '/api/staff/assignments'
      );
      setStaff(data.staff);
      setDeliveries(data.deliveries);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned deliveries.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const handleScanQr = async (codeToScan: string) => {
    if (!codeToScan.trim()) return;
    setScanning(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ parcelCode: string }>('/api/staff/scan-qr', {
        method: 'POST',
        body: JSON.stringify({ parcelCode: codeToScan.trim() }),
      });
      setNotice(`Parcel ${res.parcelCode} verified and marked Out for Delivery.`);
      setQrInput('');
      setActiveTab('deliveries');
      await loadAssignments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'QR scan verification failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleCompleteDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpTarget || !otpCode.trim()) return;
    setOtpSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch('/api/staff/complete-delivery', {
        method: 'POST',
        body: JSON.stringify({
          assignmentId: otpTarget.assignmentId,
          otpCode: otpCode.trim(),
        }),
      });
      setNotice(`Handover completed for ${otpTarget.parcelCode} (Flat ${otpTarget.flatNumber}).`);
      setOtpTarget(null);
      setOtpCode('');
      await loadAssignments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleReportFailure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!failureTarget || !failureReason.trim()) return;
    setFailureSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch('/api/staff/report-failure', {
        method: 'POST',
        body: JSON.stringify({
          assignmentId: failureTarget.assignmentId,
          reason: failureReason.trim(),
        }),
      });
      setNotice(`Exception logged for ${failureTarget.parcelCode}. Resident notified to reschedule.`);
      setFailureTarget(null);
      await loadAssignments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to log exception.');
    } finally {
      setFailureSubmitting(false);
    }
  };

  const activeQueue = deliveries.filter((d) =>
    ['assigned', 'in_transit'].includes(d.assignmentStatus)
  );
  const completedQueue = deliveries.filter((d) =>
    ['completed', 'failed'].includes(d.assignmentStatus)
  );

  const switchDemoPersona = async (role: UserRole) => {
    await loginDemoRole(role);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#101828] pb-20 lg:pb-12">
      {/* Sticky Top Header (Mobile <= 56px) */}
      <header className="sticky top-0 z-30 bg-[#101828] text-white border-b border-slate-800">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onGoPublic} className="cursor-pointer">
              <BrandMark dark />
            </button>
            <span className="hidden sm:inline font-mono text-xs text-slate-300">
              {staff?.employeeCode || 'Concierge'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {user?.isDemoSession && (
              <div className="hidden sm:flex items-center gap-1.5 mr-2">
                <button
                  type="button"
                  onClick={() => switchDemoPersona('resident')}
                  className="px-2.5 py-1 text-[11px] border border-slate-700 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Resident
                </button>
                <button
                  type="button"
                  onClick={() => switchDemoPersona('admin')}
                  className="px-2.5 py-1 text-[11px] border border-slate-700 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Admin
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] px-3 text-xs font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Staff Shift Banner */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#344054]">
              {society?.name} · {staff?.assignedTowers || 'Assigned Route'}
            </p>
            <h1 className="font-display text-xl font-semibold text-[#101828] mt-0.5">
              {user?.fullName} ({staff?.employeeCode})
            </h1>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <div>
              <p className="text-[#344054]">Active Stops</p>
              <p className="font-mono text-lg font-semibold text-[#2563EB] tabular-nums">
                {activeQueue.length}
              </p>
            </div>
            <div>
              <p className="text-[#344054]">Shift Window</p>
              <p className="font-mono text-sm font-medium text-[#101828] tabular-nums mt-0.5">
                {staff?.shiftWindow || '10 AM–10 PM'}
              </p>
            </div>
          </div>
        </div>

        {/* Desktop Tab Selector */}
        <div className="hidden sm:inline-flex items-center p-1 bg-slate-200/70 rounded-md">
          {(
            [
              { id: 'deliveries', label: `Active Route (${activeQueue.length})` },
              { id: 'scanner', label: 'QR Dispatch Scan' },
              { id: 'completed', label: `Completed / Exceptions (${completedQueue.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === t.id ? 'bg-white text-[#101828] shadow-xs' : 'text-[#344054]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-[#B42318] flex justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
        {notice && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-[#027A48] flex justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
          </div>
        ) : (
          <>
            {/* ACTIVE DELIVERIES */}
            {activeTab === 'deliveries' && (
              <div className="space-y-4">
                {activeQueue.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-[#344054]">
                    All assigned deliveries for your current batch are complete.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeQueue.map((item) => (
                      <div
                        key={item.assignmentId}
                        className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-[#101828]">
                              {item.tower} · Flat {item.flatNumber}
                            </span>
                            <StatusIndicator status={item.parcelStatus} />
                          </div>

                          <div className="text-xs text-[#344054] space-y-1">
                            <p className="font-medium text-[#101828]">
                              {item.residentName}
                              {item.intercomExt ? ` · Intercom ${item.intercomExt}` : ''}
                            </p>
                            <p className="font-mono">
                              {item.parcelCode} · {item.courierName} · Bay {item.storageLocation}
                            </p>
                            <p className="font-mono text-[#2563EB]">
                              Slot: {item.slotDate} · {item.slotLabel}
                            </p>
                          </div>

                          {item.residentPhone && (
                            <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#344054]">
                              <Phone className="w-3.5 h-3.5" />
                              <span>{item.residentPhone}</span>
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
                          {item.assignmentStatus === 'assigned' ? (
                            <button
                              type="button"
                              onClick={() => handleScanQr(item.parcelCode)}
                              className="col-span-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <QrCode className="w-4 h-4" />
                              <span>Scan Out from {item.storageLocation}</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setOtpTarget(item);
                                  setOtpCode('');
                                }}
                                className="min-h-[44px] px-3 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <KeyRound className="w-4 h-4" />
                                <span>Verify OTP</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setFailureTarget(item)}
                                className="min-h-[44px] px-3 py-2 text-xs font-medium text-[#B42318] border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <AlertTriangle className="w-4 h-4" />
                                <span>Report Issue</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* QR SCANNER INTERFACE */}
            {activeTab === 'scanner' && (
              <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-lg space-y-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#101828]">
                    QR Custody Scanner
                  </h2>
                  <p className="text-xs text-[#344054] mt-1">
                    Scan or enter the Parcel ID from the receiving bay label to mark it Out for Delivery.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleScanQr(qrInput);
                  }}
                  className="space-y-3"
                >
                  <label className="block text-xs font-medium text-[#344054]">
                    Parcel Code or Scanned QR Payload
                  </label>
                  <input
                    type="text"
                    required
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="e.g. PT-BLR-8492"
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    disabled={scanning}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#101828] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {scanning ? 'Verifying...' : 'Confirm Scan & Dispatch'}
                  </button>
                </form>

                {activeQueue.filter((q) => q.assignmentStatus === 'assigned').length > 0 && (
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <p className="text-xs font-medium text-[#344054]">Quick Tap Assigned Parcels</p>
                    <div className="flex flex-wrap gap-2">
                      {activeQueue
                        .filter((q) => q.assignmentStatus === 'assigned')
                        .map((q) => (
                          <button
                            key={q.parcelId}
                            type="button"
                            onClick={() => handleScanQr(q.parcelCode)}
                            className="px-3 py-2 text-xs font-mono border border-slate-300 rounded hover:border-[#2563EB] cursor-pointer"
                          >
                            {q.parcelCode}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* COMPLETED / EXCEPTIONS */}
            {activeTab === 'completed' && (
              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {completedQueue.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#344054]">No completed handovers yet.</p>
                ) : (
                  completedQueue.map((item) => (
                    <div key={item.assignmentId} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#101828]">
                          {item.parcelCode} · {item.tower} Flat {item.flatNumber}
                        </p>
                        <p className="text-xs text-[#344054] mt-0.5">
                          {item.residentName} · {item.slotDate} {item.slotLabel}
                        </p>
                        {item.failureReason && (
                          <p className="text-xs text-[#B42318] mt-1">{item.failureReason}</p>
                        )}
                      </div>
                      <StatusIndicator status={item.assignmentStatus} />
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* OTP Verification Modal */}
      {otpTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCompleteDelivery}
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-lg p-6 space-y-4 border border-slate-200"
          >
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Complete Doorstep Handover
            </h3>
            <p className="text-xs text-[#344054]">
              Enter the 6-digit OTP shared by <span className="font-semibold">{otpTarget.residentName}</span> (Flat{' '}
              <span className="font-mono font-semibold">{otpTarget.flatNumber}</span>) for parcel{' '}
              <span className="font-mono font-semibold">{otpTarget.parcelCode}</span>.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full min-h-[48px] px-4 py-2 text-lg font-mono tracking-widest border border-slate-300 rounded-md text-center"
            />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setOtpTarget(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium text-[#344054] border border-slate-300 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={otpSubmitting}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-[#12B76A] hover:bg-[#027A48] rounded-md cursor-pointer disabled:opacity-60"
              >
                {otpSubmitting ? 'Verifying...' : 'Verify & Complete'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Failed Delivery Modal */}
      {failureTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleReportFailure}
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-lg p-6 space-y-4 border border-slate-200"
          >
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Report Failed Delivery Attempt
            </h3>
            <p className="text-xs text-[#344054]">
              Parcel <span className="font-mono font-semibold">{failureTarget.parcelCode}</span> will be returned to{' '}
              <span className="font-mono">{failureTarget.storageLocation}</span> and the resident will be prompted to reschedule.
            </p>
            <select
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Resident unavailable / Door locked">Resident unavailable / Door locked</option>
              <option value="Resident requested evening reschedule">Resident requested evening reschedule</option>
              <option value="Incorrect intercom / unreachable">Incorrect intercom / unreachable</option>
              <option value="Package seal inspection requested">Package seal inspection requested</option>
            </select>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFailureTarget(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium text-[#344054] border border-slate-300 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={failureSubmitting}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-[#F04438] rounded-md cursor-pointer disabled:opacity-60"
              >
                {failureSubmitting ? 'Logging...' : 'Log Exception'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 grid grid-cols-3 h-16">
        <button
          type="button"
          onClick={() => setActiveTab('deliveries')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            activeTab === 'deliveries' ? 'text-[#2563EB]' : 'text-[#344054]'
          }`}
        >
          <Truck className="w-5 h-5" />
          <span>Route</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('scanner')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            activeTab === 'scanner' ? 'text-[#2563EB]' : 'text-[#344054]'
          }`}
        >
          <QrCode className="w-5 h-5" />
          <span>QR Scan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('completed')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            activeTab === 'completed' ? 'text-[#2563EB]' : 'text-[#344054]'
          }`}
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>History</span>
        </button>
      </nav>
    </div>
  );
}
