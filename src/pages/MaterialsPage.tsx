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
import { ArrowRight, BarChart3, Layers, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  calculateMaterialsSubtotal,
  formatCurrency,
  getCurrencySymbol,
} from '../lib/calculations';

export function MaterialsPage() {
  const { materials, updateMaterialItem, resetMaterials, settings, navigate } = useApp();
  const { chartTokens } = useTheme();

  const computedMaterials = useMemo(
    () => calculateMaterialsSubtotal(materials),
    [materials]
  );

  const totalMaterialCost = computedMaterials.reduce((sum, m) => sum + m.totalCost, 0);

  const chartData = computedMaterials
    .filter((m) => m.totalCost > 0)
    .map((m) => ({
      name: m.name,
      Cost: m.totalCost,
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
            Material Takeoff
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">Material Calculator</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Enter quantities and local unit prices for Cement, Sand, Aggregate, Steel, Bricks,
            Paint, and Tiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetMaterials}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className="lg:col-span-8 rounded-2xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
              <h2 className="text-base font-semibold">Quantities &amp; Estimated Prices</h2>
            </div>
            <span
              className="font-mono-num text-sm font-semibold"
              style={{ color: 'var(--color-accent)' }}
            >
              Total: {formatCurrency(totalMaterialCost, settings.currency)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[620px]">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="py-3 px-4 font-semibold">Material</th>
                  <th className="py-3 px-4 font-semibold text-right">Quantity</th>
                  <th className="py-3 px-4 font-semibold">Unit</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Unit Price ({getCurrencySymbol(settings.currency)})
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">Estimated Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                {computedMaterials.map((mat) => (
                  <tr key={mat.key}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-sm">{mat.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {mat.specification}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <input
                        aria-label={`Quantity for ${mat.name}`}
                        type="number"
                        min={0}
                        step="any"
                        value={mat.quantity || ''}
                        placeholder="0"
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateMaterialItem(mat.key, { quantity: Number.isNaN(val) ? 0 : val });
                        }}
                        className="w-24 rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </td>
                    <td className="py-3.5 px-4 font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                      {mat.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <input
                        aria-label={`Unit price for ${mat.name}`}
                        type="number"
                        min={0}
                        step="any"
                        value={mat.rate || ''}
                        placeholder="0"
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateMaterialItem(mat.key, { rate: Number.isNaN(val) ? 0 : val });
                        }}
                        className="w-28 rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </td>
                    <td
                      className="py-3.5 px-4 text-right font-mono-num font-semibold"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {formatCurrency(mat.totalCost, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside
          className="lg:col-span-4 rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-accent)' }}
            >
              Cost Distribution
            </span>
            <h2 className="text-base font-semibold">Cost Share by Material</h2>
          </div>

          {chartData.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: chartTokens.axisText, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={78}
                    tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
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
                    dataKey="Cost"
                    fill={chartTokens.primary}
                    radius={[0, 4, 4, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div
              className="rounded-xl border p-6 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <BarChart3 className="mx-auto h-5 w-5" style={{ color: 'var(--text-muted)' }} />
              <p className="text-xs font-medium">No material costs entered yet</p>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Enter quantities and local supplier rates to chart costs. All defaults start at 0.
              </p>
            </div>
          )}

          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Assumptions: Estimated Cost = Quantity × Unit Price. Values persist automatically on
            this device.
          </p>
        </aside>
      </div>
    </div>
  );
}
