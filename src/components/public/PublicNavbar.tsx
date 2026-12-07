import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark.tsx';
import type { PublicRoute } from '../../types/parceltime.ts';

interface PublicNavbarProps {
  activeRoute: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
  isAuthenticated: boolean;
  onOpenWorkspace: () => void;
}

const NAV_ITEMS: Array<{ label: string; route: PublicRoute }> = [
  { label: 'How It Works', route: 'how-it-works' },
  { label: 'Features', route: 'features' },
  { label: 'For Societies', route: 'societies' },
  { label: 'Security', route: 'security' },
  { label: 'Sign In', route: 'login' },
];

export function PublicNavbar({
  activeRoute,
  onNavigate,
  isAuthenticated,
  onOpenWorkspace,
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: PublicRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleLink('landing')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
        >
          <BrandMark />
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#344054]">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] text-[#101828]'
                    : 'border-transparent hover:text-[#101828] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => (isAuthenticated ? onOpenWorkspace() : handleLink('register'))}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#1D2939] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAuthenticated ? 'Open Workspace' : 'Get Started'}
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#101828]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-6 py-4 space-y-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleLink(item.route)}
              className="w-full text-left py-2.5 text-sm font-medium text-[#344054] hover:text-[#101828] border-b border-slate-100 last:border-b-0"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleLink('contact')}
            className="w-full text-left py-2.5 text-sm font-medium text-[#344054] hover:text-[#101828] border-b border-slate-100"
          >
            Contact
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => (isAuthenticated ? onOpenWorkspace() : handleLink('register'))}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#101828] rounded-md"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
