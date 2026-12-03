import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { NavLayout } from '../types/portfolio';

interface NavbarProps {
  brandName: string;
  navLayout: NavLayout;
  isAdminAuthenticated: boolean;
  onOpenAdmin: () => void;
}

const NAV_ITEMS = [
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ brandName, navLayout, isAdminAuthenticated, onOpenAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDock = navLayout === 'floating-dock';

  return (
    <header
      className={
        isDock
          ? 'sticky top-3 z-40 mx-auto max-w-6xl px-4'
          : 'sticky top-0 z-40 w-full border-b border-slate-200/70 dark:border-slate-800/70 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl'
      }
    >
      <div
        className={
          isDock
            ? 'glass-panel flex items-center justify-between gap-8 px-6 py-3'
            : 'mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5'
        }
      >
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#hero"
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            style={{ backgroundColor: 'var(--accent-color)' }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {isAdminAuthenticated ? 'Admin Studio' : 'Manage'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden mx-4 mt-2 glass-panel p-4 flex flex-col gap-2">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-500/10"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            style={{ backgroundColor: 'var(--accent-color)' }}
            className="mt-1 w-full px-4 py-2.5 text-sm font-semibold text-white rounded-lg"
          >
            {isAdminAuthenticated ? 'Admin Studio' : 'Admin Login'}
          </button>
        </div>
      )}
    </header>
  );
}
