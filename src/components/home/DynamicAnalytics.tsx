import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Calculator, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { calculateMaterialsSubtotal, formatCurrency } from '../../lib/calculations';

type AnalyticsMode = 'comparison' | 'labour_vs_material' | 'material_split';

export function DynamicAnalytics() {
  const { estimates, materials, settings, navigate } = useApp();
  const { chartTokens } = useTheme();

  const estimatesWithCost = useMemo(
    () => estimates.filter((e) => e.totalEstimatedCost > 0),
    [estimates]
  );

  const hasBreakdownData = estimatesWithCost.some(
    (e) => e.breakdown.materials > 0 || e.breakdown.labour > 0
  );

  const materialItemsWithCost = useMemo(
    () => calculateMaterialsSubtotal(materials).filter((m) => m.totalCost > 0),
    [materials]
  );

  const availableModes = useMemo(() => {
    const modes: { id: AnalyticsMode; label: string }[] = [];
    if (estimatesWithCost.length >= 2) {
      modes.push({ id: 'comparison', label: 'Estimate Comparison' });
    }
    if (estimatesWithCost.length >= 1 && hasBreakdownData) {
      modes.push({ id: 'labour_vs_material', label: 'Materials vs. Labour' });
    }
    if (materialItemsWithCost.length >= 2) {
      modes.push({ id: 'material_split', label: 'Material Distribution' });
    }
    return modes;
  }, [estimatesWithCost.length, hasBreakdownData, materialItemsWithCost.length]);

  const [selectedMode, setSelectedMode] = useState<AnalyticsMode>('comparison');
  const activeMode = availableModes.some((m) => m.id === selectedMode)
    ? selectedMode
    : availableModes[0]?.id;

  const piePalette = [
    chartTokens.primary,
    chartTokens.accent,
    chartTokens.secondary,
    chartTokens.muted,
    chartTokens.axisText,
  ];

  if (availableModes.length === 0 || !activeMode) {
    return (
      <section
        aria-label="Analytics Empty State"
        className="rounded-2xl border p-6 sm:p-8 text-center theme-transition"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--color-accent)',
          }}
        >
          <BarChart3 className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          No Charts Yet
        </h2>
        <p
          className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          Charts appear automatically once you save estimates or enter costs in the Material and
          Labour calculators. No sample data is shown.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('estimator')}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--text-on-primary)',
            }}
          >
            <Calculator className="h-3.5 w-3.5" />
            Open Estimator
          </button>
          <button
            type="button"
            onClick={() => navigate('materials')}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Layers className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
            Material Calculator
          </button>
        </div>
      </section>
    );
  }

  const comparisonData = estimatesWithCost.slice(0, 6).map((e) => ({
    name: e.name.length > 16 ? `${e.name.slice(0, 15)}…` : e.name,
    Total: e.totalEstimatedCost,
  }));

  const breakdownData = estimatesWithCost
    .filter((e) => e.breakdown.materials > 0 || e.breakdown.labour > 0)
    .slice(0, 6)
    .map((e) => ({
      name: e.name.length > 16 ? `${e.name.slice(0, 15)}…` : e.name,
      Materials: e.breakdown.materials,
      Labour: e.breakdown.labour,
      Other: e.breakdown.finishesAndMep + e.breakdown.siteAndStructure,
    }));

  const materialSplitData = materialItemsWithCost.map((m) => ({
    name: m.name,
    value: m.totalCost,
  }));

  const totalEst = estimates.reduce((s, e) => s + e.totalEstimatedCost, 0);
  const totalSqFt = estimates.reduce((s, e) => s + e.builtUpAreaSqFt, 0);

  return (
    <section
      aria-label="Cost Analytics"
      className="rounded-2xl border p-4 sm:p-6 space-y-5 theme-transition"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-accent)' }}
          >
            Your Data Analytics
          </span>
          <h2 className="mt-0.5 text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            {availableModes.find((m) => m.id === activeMode)?.label}
          </h2>
        </div>

        {availableModes.length > 1 && (
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-1 self-start md:self-auto"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {availableModes.map((mode) => {
              const active = activeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSelectedMode(mode.id)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 h-72 w-full min-w-0">
          {activeMode === 'comparison' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}M`
                      : v >= 1_000
                        ? `${Math.round(v / 1_000)}k`
                        : String(v)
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
                  name="Estimated Total"
                  dataKey="Total"
                  fill={chartTokens.primary}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          )}

          {activeMode === 'labour_vs_material' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData} margin={{ top: 10, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartTokens.axisText, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}M`
                      : v >= 1_000
                        ? `${Math.round(v / 1_000)}k`
                        : String(v)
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
                <Legend wrapperStyle={{ fontSize: '12px', color: chartTokens.axisText }} />
                <Bar dataKey="Materials" stackId="a" fill={chartTokens.primary} maxBarSize={42} />
                <Bar dataKey="Labour" stackId="a" fill={chartTokens.accent} maxBarSize={42} />
                <Bar
                  dataKey="Other"
                  stackId="a"
                  fill={chartTokens.secondary}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          )}

          {activeMode === 'material_split' && (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={materialSplitData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={96}
                  paddingAngle={3}
                >
                  {materialSplitData.map((entry, idx) => (
                    <Cell key={entry.name} fill={piePalette[idx % piePalette.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartTokens.tooltipBg,
                    borderColor: chartTokens.tooltipBorder,
                    borderRadius: '10px',
                    color: chartTokens.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: chartTokens.axisText }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div
          className="lg:col-span-4 rounded-xl border p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <p
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Portfolio Summary
          </p>
          <div className="space-y-2.5 text-xs">
            <div
              className="flex items-center justify-between pb-2 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Saved Estimates</span>
              <span className="font-mono-num font-semibold">{estimates.length}</span>
            </div>
            <div
              className="flex items-center justify-between pb-2 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Total Estimated Value</span>
              <span
                className="font-mono-num font-semibold"
                style={{ color: 'var(--color-accent)' }}
              >
                {formatCurrency(totalEst, settings.currency, true)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Avg. Cost / sq.ft</span>
              <span className="font-mono-num font-semibold">
                {totalSqFt > 0
                  ? `${formatCurrency(totalEst / totalSqFt, settings.currency)} / sq.ft`
                  : formatCurrency(0, settings.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
