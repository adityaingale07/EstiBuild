import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BarChart3, HardHat, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  calculateLabourSubtotal,
  formatCurrency,
  getCurrencySymbol,
} from '../lib/calculations';

export function LabourRatesPage() {
  const { labourCategories, updateLabourItem, resetLabour, settings, navigate } = useApp();
  const { chartTokens } = useTheme();

  const summary = useMemo(
    () => calculateLabourSubtotal(labourCategories),
    [labourCategories]
  );

  const totalLabourCost = summary.reduce((s, item) => s + item.totalCost, 0);
  const totalWorkingDays = summary.reduce(
    (s, item) => s + item.workers * item.estimatedDays,
    0
  );

  const chartData = summary
    .filter((item) => item.totalCost > 0)
    .map((item) => ({
      role: item.role,
      Total: item.totalCost,
    }));

  return (
    <div className="space-y-6">
      <div
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-accent)' }}
          >
            Trade Workforce &amp; Wages
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">Labour Calculator</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Enter daily wages and working days for Mason, Helper, Electrician, Plumber, and Painter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetLabour}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Values
          </button>
          <button
            type="button"
            onClick={() => navigate('estimator')}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--text-on-primary)',
            }}
          >
            Use in Estimator
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.map((trade) => (
          <div
            key={trade.key}
            className="rounded-2xl border p-4 sm:p-5 space-y-4 theme-transition"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">{trade.role}</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {trade.description}
                </p>
              </div>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--color-accent)',
                }}
              >
                <HardHat className="h-4 w-4" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Workers
                </label>
                <input
                  aria-label={`Number of workers for ${trade.role}`}
                  type="number"
                  min={0}
                  step="1"
                  value={trade.workers}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateLabourItem(trade.key, { workers: Number.isNaN(val) ? 0 : val });
                  }}
                  className="w-full rounded-lg border px-2 py-2 font-mono-num text-sm font-semibold focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Wage ({getCurrencySymbol(settings.currency)})
                </label>
                <input
                  aria-label={`Daily wage for ${trade.role}`}
                  type="number"
                  min={0}
                  step="any"
                  value={trade.dailyRate || ''}
                  placeholder="0"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateLabourItem(trade.key, { dailyRate: Number.isNaN(val) ? 0 : val });
                  }}
                  className="w-full rounded-lg border px-2 py-2 font-mono-num text-sm font-semibold focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Days
                </label>
                <input
                  aria-label={`Working days for ${trade.role}`}
                  type="number"
                  min={0}
                  step="any"
                  value={trade.estimatedDays || ''}
                  placeholder="0"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateLabourItem(trade.key, { estimatedDays: Number.isNaN(val) ? 0 : val });
                  }}
                  className="w-full rounded-lg border px-2 py-2 font-mono-num text-sm font-semibold focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div
              className="rounded-xl border px-3 py-2.5 flex items-center justify-between text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Trade Subtotal</span>
              <span className="font-mono-num font-semibold" style={{ color: 'var(--color-accent)' }}>
                {formatCurrency(trade.totalCost, settings.currency)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className="lg:col-span-4 rounded-2xl border p-5 space-y-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2
            className="text-base font-semibold pb-2 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            Labour Cost Summary
          </h2>
          <div className="flex items-center justify-between text-xs py-1">
            <span style={{ color: 'var(--text-secondary)' }}>Total Worker-Days</span>
            <span className="font-mono-num font-semibold">
              {new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(totalWorkingDays)}{' '}
              days
            </span>
          </div>
          <div
            className="flex items-center justify-between text-xs pt-2 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Total Labour Cost</span>
            <span
              className="font-mono-num text-lg font-semibold"
              style={{ color: 'var(--color-accent)' }}
            >
              {formatCurrency(totalLabourCost, settings.currency)}
            </span>
          </div>
          <p className="text-[11px] pt-2 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Assumptions: Trade Cost = Workers × Daily Wage × Working Days. All values default to 0
            cost and save locally on this device.
          </p>
        </div>

        <div
          className="lg:col-span-8 rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            className="flex items-center justify-between pb-3 mb-3 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-semibold">Labour Cost by Trade</h2>
          </div>
          {chartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                  <XAxis
                    dataKey="role"
                    tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                    axisLine={{ stroke: chartTokens.grid }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: chartTokens.grid }}
                    contentStyle={{
                      backgroundColor: chartTokens.tooltipBg,
                      borderColor: chartTokens.tooltipBorder,
                      borderRadius: '10px',
                      color: chartTokens.tooltipText,
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="Total"
                    fill={chartTokens.accent}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div
              className="rounded-xl border p-8 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <BarChart3 className="mx-auto h-5 w-5" style={{ color: 'var(--text-muted)' }} />
              <p className="text-xs font-medium">No labour costs entered yet</p>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Enter daily wages and working days above to visualize distribution.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
