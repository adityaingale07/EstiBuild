import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Moon, Settings, Sun, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import type { AreaUnit, CurrencyCode } from '../../types/buildcost';
import { BrandMark } from '../common/BrandMark';

const NAV_LINKS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/estimator', label: 'Estimator' },
  { to: '/materials', label: 'Materials' },
  { to: '/labour', label: 'Labour' },
  { to: '/projects', label: 'My Projects' },
  { to: '/reports', label: 'Reports' },
];

export function AppLayout() {
  const { settings, updateSettings } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div
      className="min-h-screen flex flex-col theme-transition"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="no-print sticky top-0 z-40 w-full border-b theme-transition"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span style={{ color: 'var(--color-primary)' }}>
              <BrandMark className="h-8 w-8" />
            </span>
            <div className="flex flex-col leading-none">
              <span
                className="text-[15px] font-semibold tracking-[0.06em] uppercase"
                style={{ color: 'var(--text-primary)' }}
              >
                EstiBuild
              </span>
              <span
                className="hidden sm:block text-[10px] tracking-[0.1em] mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Plan. Estimate. Build.
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="relative px-3 py-2 text-[13.5px] font-medium rounded-md transition-colors whitespace-nowrap"
                style={({ isActive }) => ({
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                })}
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <span
                        className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full"
                        style={{ backgroundColor: 'var(--color-accent)' }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Currency"
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
              className="hidden sm:block h-9 rounded-lg border px-2 text-xs font-mono-num font-medium focus:outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  areaUnit: (settings.areaUnit === 'sq.ft' ? 'sq.m' : 'sq.ft') as AreaUnit,
                })
              }
              aria-label="Toggle area unit between square feet and square metres"
              title="Toggle area unit"
              className="hidden sm:inline-flex h-9 items-center justify-center rounded-lg border px-2.5 text-xs font-mono-num font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {settings.areaUnit}
            </button>

            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Settings className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--color-accent)',
              }}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle mobile navigation"
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="lg:hidden border-t px-4 py-3 space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                })}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              })}
            >
              <Settings className="h-4 w-4" />
              Settings
            </NavLink>
            <div
              className="sm:hidden pt-2 mt-2 border-t flex items-center gap-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <select
                aria-label="Currency"
                value={settings.currency}
                onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
                className="flex-1 h-9 rounded-lg border px-2 text-xs font-mono-num"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    areaUnit: (settings.areaUnit === 'sq.ft' ? 'sq.m' : 'sq.ft') as AreaUnit,
                  })
                }
                className="h-9 rounded-lg border px-3 text-xs font-mono-num font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Unit: {settings.areaUnit}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer
        className="no-print border-t mt-10"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
          <p style={{ color: 'var(--text-secondary)' }}>
            ESTIBUILD · Plan. Estimate. Build. · Estimates are saved locally in this browser using
            your entered rates and quantities.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/projects" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              My Projects
            </Link>
            <Link to="/settings" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Settings
            </Link>
            <Link to="/reports" className="hover:underline" style={{ color: 'var(--color-accent)' }}>
              Reports
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
