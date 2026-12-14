import { useState } from 'react';
import {
  AlertTriangle,
  HardDrive,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { AreaUnit, CurrencyCode, ThemePreference } from '../types/buildcost';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/ToastProvider';

export function SettingsPage() {
  const {
    estimates,
    settings,
    updateSettings,
    resetAllApplicationData,
    navigate,
  } = useApp();
  const { themePreference, setThemePreference } = useTheme();
  const { pushToast } = useToast();

  const [resetAllOpen, setResetAllOpen] = useState(false);

  const handleConfirmResetAll = () => {
    resetAllApplicationData();
    setResetAllOpen(false);
    pushToast(
      'Application data reset',
      'All local projects, calculator inputs, drafts, and preferences were cleared.',
      'info'
    );
    navigate('dashboard');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <span
          className="text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-accent)' }}
        >
          Preferences &amp; Storage
        </span>
        <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">Settings</h1>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
          Configure default units, currency, theme, and local browser data management. All data
          stays exclusively on this device.
        </p>
      </div>

      {/* Units, Currency & Theme */}
      <section
        className="rounded-2xl border p-5 sm:p-6 space-y-5 theme-transition"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2
          className="text-base font-semibold pb-2.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          Display &amp; Estimation Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Currency
            </label>
            <select
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </div>

          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Measurement Unit
            </label>
            <select
              value={settings.areaUnit}
              onChange={(e) => updateSettings({ areaUnit: e.target.value as AreaUnit })}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="sq.ft">Square Feet (sq.ft)</option>
              <option value="sq.m">Square Metres (sq.m)</option>
            </select>
          </div>

          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Default Taxes (%)
            </label>
            <input
              type="number"
              min={0}
              max={40}
              step="0.5"
              value={settings.defaultTaxPercent || ''}
              placeholder="0"
              onChange={(e) =>
                updateSettings({ defaultTaxPercent: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border px-3 py-2 text-sm font-mono-num focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Default Contingency (%)
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step="0.5"
              value={settings.defaultContingencyPercent || ''}
              placeholder="0"
              onChange={(e) =>
                updateSettings({
                  defaultContingencyPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-lg border px-3 py-2 text-sm font-mono-num focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        <div>
          <label
            className="block text-xs font-medium mb-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Theme Preference
          </label>
          <div className="grid grid-cols-3 gap-2.5 max-w-md">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as { id: ThemePreference; label: string; icon: typeof Sun }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const active = themePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setThemePreference(opt.id);
                    updateSettings({ themePreference: opt.id });
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--color-primary)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--color-primary)' : 'var(--border-subtle)',
                    color: active ? 'var(--text-on-primary)' : 'var(--text-primary)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Local Storage Summary */}
      <section
        className="rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--color-accent)',
            }}
          >
            <HardDrive className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Local Browser Storage</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Currently storing{' '}
              <strong className="font-mono-num">{estimates.length}</strong> saved{' '}
              {estimates.length === 1 ? 'project' : 'projects'} in this browser. No account or cloud
              sync is used.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('projects')}
          className="rounded-xl border px-4 py-2 text-xs font-medium cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          Manage My Projects
        </button>
      </section>

      {/* Danger Zone: Reset All Application Data */}
      <section
        aria-label="Reset All Application Data"
        className="rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--status-danger-border)',
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger-text)',
            }}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold" style={{ color: 'var(--status-danger-text)' }}>
              Reset All Application Data
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              This permanently clears every saved project, unsaved estimator draft, Material
              Calculator entry, Labour Calculator entry, and preference stored in this browser.
              This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="flex justify-start sm:justify-end">
          <button
            type="button"
            onClick={() => setResetAllOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger-text)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Application Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={resetAllOpen}
        title="Permanently reset all EstiBuild data?"
        description="You are about to erase all locally stored EstiBuild data on this device. This cannot be undone."
        bullets={[
          `${estimates.length} saved ${estimates.length === 1 ? 'project' : 'projects'} will be permanently deleted`,
          'All Material & Labour Calculator inputs will reset to 0',
          'Any unsaved estimator draft will be discarded',
          'Currency, units, default percentages, and theme preferences will return to defaults',
        ]}
        requireAcknowledgeLabel="I understand this will permanently delete all saved projects and data stored in this browser."
        confirmLabel="Reset All Data"
        cancelLabel="Keep My Data"
        variant="danger"
        onConfirm={handleConfirmResetAll}
        onCancel={() => setResetAllOpen(false)}
      />
    </div>
  );
}
