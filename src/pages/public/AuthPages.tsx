import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, Shield, Smartphone, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import type { Apartment, PublicRoute, Society, UserRole } from '../../types/parceltime.ts';

interface AuthPageProps {
  mode: 'login' | 'register' | 'staff-login';
  onNavigate: (route: PublicRoute) => void;
}

export function AuthPages({ mode, onNavigate }: AuthPageProps) {
  const { user, loginWithGoogle, loginDemoRole, apiFetch, refreshProfile, authError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);

  const [regForm, setRegForm] = useState({
    fullName: '',
    phone: '',
    societyId: '',
    apartmentId: '',
    role: 'resident' as UserRole,
  });

  useEffect(() => {
    fetch('/api/public/societies')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.societies)) {
          setSocieties(data.societies);
          setApartments(data.apartments || []);
          const firstSoc = data.societies[0];
          const firstApt = (data.apartments || []).find((a: Apartment) => a.societyId === firstSoc?.id);
          setRegForm((prev) => ({
            ...prev,
            societyId: firstSoc ? String(firstSoc.id) : '',
            apartmentId: firstApt ? String(firstApt.id) : '',
          }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setRegForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName,
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  const handleGoogleAuth = async () => {
    setLocalError(null);
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setLocalError(null);
    setBusy(true);
    try {
      await loginDemoRole(role);
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Unable to start demo workspace.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setBusy(true);
    try {
      if (!user) {
        await loginWithGoogle();
      }
      await apiFetch('/api/auth/complete-profile', {
        method: 'POST',
        body: JSON.stringify({
          fullName: regForm.fullName,
          phone: regForm.phone,
          societyId: Number(regForm.societyId),
          apartmentId: Number(regForm.apartmentId),
          role: regForm.role,
        }),
      });
      await refreshProfile();
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const filteredApartments = apartments.filter(
    (a) => String(a.societyId) === regForm.societyId
  );

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-4rem)] py-14">
      <div className="max-w-[980px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left column: Authentication / Registration */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#2563EB] mb-1">
              {mode === 'staff-login'
                ? 'Concierge Staff Terminal'
                : mode === 'register'
                ? 'Resident & Society Onboarding'
                : 'Workspace Sign In'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#101828]">
              {mode === 'staff-login'
                ? 'Delivery Executive Sign In'
                : mode === 'register'
                ? 'Register your apartment with ParcelTime'
                : 'Sign in to ParcelTime'}
            </h1>
            <p className="text-sm text-[#344054] mt-1.5">
              {mode === 'staff-login'
                ? 'Access your assigned tower route, QR dispatch scanner, and OTP handover verification.'
                : 'Authenticate with your verified Google account to access your society workspace.'}
            </p>
          </div>

          {(localError || authError) && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-[#B42318]">
              {localError || authError}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleAuth}
            className="w-full py-2.5 px-4 border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#101828] rounded-md flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>{busy ? 'Authenticating...' : 'Continue with Google'}</span>
          </button>

          {mode === 'register' && (
            <form onSubmit={handleCompleteRegistration} className="pt-6 border-t border-slate-200 space-y-4">
              <h2 className="font-display text-sm font-semibold text-[#101828]">
                Apartment & Role Profile Setup
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    placeholder="Kavya Krishnan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="+91 98450 11223"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Residential Society</label>
                  <select
                    value={regForm.societyId}
                    onChange={(e) => {
                      const nextSocId = e.target.value;
                      const nextApt = apartments.find((a) => String(a.societyId) === nextSocId);
                      setRegForm({
                        ...regForm,
                        societyId: nextSocId,
                        apartmentId: nextApt ? String(nextApt.id) : '',
                      });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {societies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Account Role</label>
                  <select
                    value={regForm.role}
                    onChange={(e) => setRegForm({ ...regForm, role: e.target.value as UserRole })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="resident">Apartment Resident</option>
                    <option value="admin">Society Administrator</option>
                    <option value="staff">Delivery Staff</option>
                  </select>
                </div>
              </div>

              {regForm.role === 'resident' && (
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Tower & Flat Number</label>
                  <select
                    value={regForm.apartmentId}
                    onChange={(e) => setRegForm({ ...regForm, apartmentId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {filteredApartments.map((apt) => (
                      <option key={apt.id} value={apt.id}>
                        {apt.tower} · Flat {apt.flatNumber}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving Profile...' : 'Continue with Google & Save Profile'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-[#344054]">
            {mode === 'register' ? (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                Already registered? Sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                New resident? Register apartment
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('staff-login')}
              className="font-medium text-[#344054] hover:text-[#101828] cursor-pointer"
            >
              Staff Terminal
            </button>
          </div>
        </div>

        {/* Right column: Interactive Demo Sandbox */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-7 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#344054]">Interactive Evaluation</p>
            <h2 className="font-display text-lg font-semibold text-[#101828] mt-1">
              Demo Sandbox Workspaces
            </h2>
            <p className="text-xs text-[#344054] mt-1 leading-relaxed">
              Launch pre-populated role accounts backed by live PostgreSQL records. Demo tokens remain strictly in memory for this session.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin('resident')}
              className="w-full p-4 text-left border border-slate-200 hover:border-[#2563EB] rounded-md transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Resident Portal</p>
                  <p className="text-xs text-[#344054] mt-0.5">
                    Aarav Mehta · Flat A-1204 · Prestige Lakeside
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#344054] shrink-0 mt-1" />
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin('admin')}
              className="w-full p-4 text-left border border-slate-200 hover:border-[#2563EB] rounded-md transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#101828] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Society Admin Console</p>
                  <p className="text-xs text-[#344054] mt-0.5">
                    Meera Deshmukh · Estate Operations Manager
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#344054] shrink-0 mt-1" />
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin('staff')}
              className="w-full p-4 text-left border border-slate-200 hover:border-[#2563EB] rounded-md transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#12B76A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Delivery Staff Terminal</p>
                  <p className="text-xs text-[#344054] mt-0.5">
                    Rajesh Kumar · PT-STF-101 · Towers A & B
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#344054] shrink-0 mt-1" />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-start gap-2.5 text-xs text-[#344054]">
            <Shield className="w-4 h-4 text-[#101828] shrink-0 mt-0.5" />
            <span>
              Tip: Schedule a parcel in the Resident Portal to receive a 6-digit OTP, then switch to the Delivery Staff Terminal to complete the OTP handover.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
