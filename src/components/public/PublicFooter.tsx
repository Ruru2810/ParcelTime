import { BrandMark } from '../ui/BrandMark.tsx';
import type { PublicRoute } from '../../types/parceltime.ts';

export function PublicFooter({ onNavigate }: { onNavigate: (route: PublicRoute) => void }) {
  return (
    <footer className="bg-[#101828] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1200px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-3">
          <BrandMark dark />
          <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
            Your Parcel. Your Time. Secure apartment receiving infrastructure and scheduled doorstep handovers across urban India.
          </p>
        </div>

        <div>
          <h4 className="font-display text-xs font-semibold text-white mb-4">Platform</h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('how-it-works')} className="hover:text-white transition-colors cursor-pointer">
                How It Works
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('features')} className="hover:text-white transition-colors cursor-pointer">
                Capabilities
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('societies')} className="hover:text-white transition-colors cursor-pointer">
                For Residential Societies
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('security')} className="hover:text-white transition-colors cursor-pointer">
                Security & Trust
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-xs font-semibold text-white mb-4">Portals</h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('login')} className="hover:text-white transition-colors cursor-pointer">
                Resident Login
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('register')} className="hover:text-white transition-colors cursor-pointer">
                Register Residence
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('staff-login')} className="hover:text-white transition-colors cursor-pointer">
                Delivery Staff Console
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors cursor-pointer">
                Partner With Us
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-xs font-semibold text-white mb-4">Headquarters</h4>
          <p className="text-sm text-slate-400 leading-relaxed">
            Indiranagar 100 Feet Road, HAL 2nd Stage, Bengaluru, Karnataka 560038
          </p>
          <p className="text-sm text-slate-400 mt-3 font-mono tabular-nums">
            partners@parceltime.in
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-[1200px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <span>ParcelTime Technologies Pvt. Ltd. · Bengaluru · Mumbai · Hyderabad · NCR</span>
          <span>Chain-of-Custody Parcel Logistics</span>
        </div>
      </div>
    </footer>
  );
}
