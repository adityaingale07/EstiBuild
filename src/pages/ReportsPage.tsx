import { useEffect, useMemo, useState } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  Info,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateLabourSubtotal,
  calculateMaterialsSubtotal,
  formatArea,
  formatCurrency,
  getCurrencySymbol,
} from '../lib/calculations';
import { exportEstimateReportPdf } from '../lib/pdfExport';
import type { BOQLineItem } from '../types/buildcost';
import { useToast } from '../components/ui/ToastProvider';

export function ReportsPage() {
  const {
    estimates,
    selectedEstimateId,
    setSelectedEstimateId,
    materials,
    labourCategories,
    settings,
    updateEstimateBoq,
    attachCalculatorsToEstimate,
    navigate,
  } = useApp();
  const { pushToast } = useToast();

  const activeEstimate = useMemo(
    () => estimates.find((e) => e.id === selectedEstimateId) ?? estimates[0] ?? null,
    [estimates, selectedEstimateId]
  );

  const [boqItems, setBoqItems] = useState<BOQLineItem[]>(activeEstimate?.boqItems ?? []);
  const [useCurrentCalculators, setUseCurrentCalculators] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setBoqItems(activeEstimate?.boqItems ?? []);
  }, [activeEstimate?.id]);

  const effectiveMaterials =
    activeEstimate && !useCurrentCalculators
      ? activeEstimate.materialsSnapshot
      : materials;
  const effectiveLabour =
    activeEstimate && !useCurrentCalculators
      ? activeEstimate.labourSnapshot
      : labourCategories;

  const materialsSourceLabel =
    activeEstimate && !useCurrentCalculators
      ? 'Snapshot attached to estimate'
      : 'Current Material Calculator';
  const labourSourceLabel =
    activeEstimate && !useCurrentCalculators
      ? 'Snapshot attached to estimate'
      : 'Current Labour Calculator';

  const computedMaterials = useMemo(
    () => calculateMaterialsSubtotal(effectiveMaterials),
    [effectiveMaterials]
  );
  const computedLabour = useMemo(
    () => calculateLabourSubtotal(effectiveLabour),
    [effectiveLabour]
  );

  const materialsSubtotal = computedMaterials.reduce((s, m) => s + m.totalCost, 0);
  const labourSubtotal = computedLabour.reduce((s, l) => s + l.totalCost, 0);
  const boqSubtotal = boqItems.reduce((s, i) => s + i.quantity * i.rate, 0);

  if (!activeEstimate) {
    return (
      <div className="space-y-6">
        <div className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-accent)' }}
          >
            Printable Breakdown
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">Reports</h1>
        </div>

        <div
          className="rounded-2xl border p-10 text-center space-y-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <FileSpreadsheet className="mx-auto h-8 w-8" style={{ color: 'var(--color-accent)' }} />
          <h2 className="text-lg font-semibold">No Saved Estimate Selected</h2>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
            Save a project estimate first to generate a full printable and downloadable PDF report
            with cost, material, and labour breakdowns.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedEstimateId(null);
              navigate('estimator');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--text-on-primary)',
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Estimate
          </button>
        </div>

        {(materialsSubtotal > 0 || labourSubtotal > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className="rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Current Material Calculator Total
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold" style={{ color: 'var(--color-accent)' }}>
                {formatCurrency(materialsSubtotal, settings.currency)}
              </p>
            </div>
            <div
              className="rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Current Labour Calculator Total
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold" style={{ color: 'var(--color-accent)' }}>
                {formatCurrency(labourSubtotal, settings.currency)}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  const addBoqItem = () => {
    setBoqItems((prev) => [
      ...prev,
      {
        id: `boq-${Date.now()}-${prev.length + 1}`,
        code: `${String(prev.length + 1).padStart(2, '0')}.01`,
        description: '',
        quantity: 0,
        unit: settings.areaUnit,
        rate: 0,
      },
    ]);
  };

  const handleSaveBoq = () => {
    updateEstimateBoq(activeEstimate.id, boqItems);
    pushToast('BOQ saved', 'Additional line items saved to this estimate.', 'success');
  };

  const handleAttachCurrentCalculators = () => {
    attachCalculatorsToEstimate(activeEstimate.id);
    setUseCurrentCalculators(false);
    pushToast(
      'Snapshots updated',
      'Current Material & Labour calculator values attached to this estimate.',
      'success'
    );
  };

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await exportEstimateReportPdf({
        estimate: { ...activeEstimate, boqItems },
        materials: effectiveMaterials,
        labour: effectiveLabour,
        materialsSourceLabel,
        labourSourceLabel,
        currency: settings.currency,
        areaUnit: settings.areaUnit,
      });
      pushToast('PDF downloaded', `Report exported for "${activeEstimate.name}".`, 'success');
    } catch (err) {
      pushToast(
        'PDF export failed',
        err instanceof Error ? err.message : 'Unable to generate PDF report.',
        'error'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-accent)' }}
          >
            Cost Breakdown &amp; PDF
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">Estimate Report</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Review detailed construction, material, and labour breakdowns, then print or download as
            PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select saved estimate"
            value={activeEstimate.id}
            onChange={(e) => setSelectedEstimateId(e.target.value)}
            className="rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium focus:outline-none max-w-[240px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {estimates.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--text-on-primary)',
            }}
          >
            <FileDown className="h-3.5 w-3.5" />
            {exporting ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Report Sheet */}
      <div
        className="rounded-2xl border overflow-hidden space-y-0 theme-transition"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* Header Summary */}
        <div
          className="p-5 sm:p-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <p className="font-mono-num text-[11px]" style={{ color: 'var(--color-accent)' }}>
              {activeEstimate.code} · {activeEstimate.category} · {activeEstimate.quality} Quality
            </p>
            <h2 className="mt-1 text-xl font-semibold">{activeEstimate.name}</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {activeEstimate.location} · {activeEstimate.floors} Floors · Plot:{' '}
              {formatArea(activeEstimate.plotAreaSqFt, settings.areaUnit)} · Built-up:{' '}
              {formatArea(activeEstimate.builtUpAreaSqFt, settings.areaUnit)} ·{' '}
              {activeEstimate.structuralSpec}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-[11px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
              Grand Total Estimate
            </span>
            <span
              className="font-mono-num text-2xl font-semibold"
              style={{ color: 'var(--color-accent)' }}
            >
              {formatCurrency(activeEstimate.totalEstimatedCost, settings.currency)}
            </span>
          </div>
        </div>

        {/* Section 1: Detailed Cost Breakdown */}
        <div className="p-5 sm:p-6 border-b space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            1. Detailed Cost Breakdown
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div
              className="rounded-xl border p-4 space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="font-semibold">Construction Basis</p>
              {activeEstimate.calculationMethod === 'itemized' ? (
                <>
                  {(() => {
                    const areaCost = Math.max(
                      0,
                      activeEstimate.baseCost -
                        activeEstimate.breakdown.materials -
                        activeEstimate.breakdown.labour -
                        activeEstimate.breakdown.finishesAndMep -
                        activeEstimate.breakdown.siteAndStructure
                    );
                    return areaCost > 0 ? (
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          Base Construction (Area × Rate)
                        </span>
                        <span className="font-mono-num">
                          {formatCurrency(areaCost, settings.currency)}
                        </span>
                      </div>
                    ) : null;
                  })()}
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Materials</span>
                    <span className="font-mono-num">{formatCurrency(activeEstimate.breakdown.materials, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Labour</span>
                    <span className="font-mono-num">{formatCurrency(activeEstimate.breakdown.labour, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Finishes &amp; MEP</span>
                    <span className="font-mono-num">{formatCurrency(activeEstimate.breakdown.finishesAndMep, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Site &amp; Structure</span>
                    <span className="font-mono-num">{formatCurrency(activeEstimate.breakdown.siteAndStructure, settings.currency)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Area Rate ({formatArea(activeEstimate.builtUpAreaSqFt, settings.areaUnit)})
                  </span>
                  <span className="font-mono-num font-semibold">
                    {formatCurrency(activeEstimate.baseCost, settings.currency)}
                  </span>
                </div>
              )}
            </div>

            <div
              className="rounded-xl border p-4 space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Base Construction Subtotal</span>
                <span className="font-mono-num font-semibold">
                  {formatCurrency(activeEstimate.baseCost, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Taxes ({activeEstimate.taxPercent}%)
                </span>
                <span className="font-mono-num">
                  {formatCurrency(activeEstimate.taxAmount, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Contingency ({activeEstimate.contingencyPercent}%)
                </span>
                <span className="font-mono-num">
                  {formatCurrency(activeEstimate.contingencyAmount, settings.currency)}
                </span>
              </div>
              <div
                className="flex justify-between pt-2 border-t text-sm font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span>Grand Total</span>
                <span className="font-mono-num" style={{ color: 'var(--color-accent)' }}>
                  {formatCurrency(activeEstimate.totalEstimatedCost, settings.currency)}
                </span>
              </div>
            </div>
          </div>
          {activeEstimate.notes && (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <strong>Notes:</strong> {activeEstimate.notes}
            </p>
          )}
        </div>

        {/* Snapshot source control */}
        <div
          className="no-print px-5 sm:px-6 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            Showing Material &amp; Labour source: <strong>{materialsSourceLabel}</strong>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUseCurrentCalculators((v) => !v)}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {useCurrentCalculators ? 'Show Attached Snapshot' : 'Preview Live Calculators'}
            </button>
            <button
              type="button"
              onClick={handleAttachCurrentCalculators}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--color-accent)',
              }}
            >
              <RefreshCw className="h-3 w-3" />
              Save Current Calculators to Estimate
            </button>
          </div>
        </div>

        {/* Section 2: Material Breakdown */}
        <div className="p-5 sm:p-6 border-b space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              2. Material Breakdown
            </h3>
            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
              Subtotal: {formatCurrency(materialsSubtotal, settings.currency)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px] text-xs">
              <thead>
                <tr className="border-b" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}>
                  <th className="py-2 pr-3 font-semibold">Material</th>
                  <th className="py-2 px-3 font-semibold text-right">Quantity</th>
                  <th className="py-2 px-3 font-semibold">Unit</th>
                  <th className="py-2 px-3 font-semibold text-right">Unit Price</th>
                  <th className="py-2 pl-3 font-semibold text-right">Estimated Price</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {computedMaterials.map((m) => (
                  <tr key={m.key}>
                    <td className="py-2 pr-3 font-medium">{m.name}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{m.quantity}</td>
                    <td className="py-2 px-3 font-mono-num" style={{ color: 'var(--text-secondary)' }}>{m.unit}</td>
                    <td className="py-2 px-3 text-right font-mono-num">
                      {formatCurrency(m.rate, settings.currency)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono-num font-semibold">
                      {formatCurrency(m.totalCost, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Labour Breakdown */}
        <div className="p-5 sm:p-6 border-b space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              3. Labour Breakdown
            </h3>
            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
              Subtotal: {formatCurrency(labourSubtotal, settings.currency)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px] text-xs">
              <thead>
                <tr className="border-b" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}>
                  <th className="py-2 pr-3 font-semibold">Trade</th>
                  <th className="py-2 px-3 font-semibold text-right">Workers</th>
                  <th className="py-2 px-3 font-semibold text-right">Working Days</th>
                  <th className="py-2 px-3 font-semibold text-right">Daily Wage</th>
                  <th className="py-2 pl-3 font-semibold text-right">Estimated Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {computedLabour.map((l) => (
                  <tr key={l.key}>
                    <td className="py-2 pr-3 font-medium">{l.role}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{l.workers}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{l.estimatedDays}</td>
                    <td className="py-2 px-3 text-right font-mono-num">
                      {formatCurrency(l.dailyRate, settings.currency)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono-num font-semibold">
                      {formatCurrency(l.totalCost, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4: Optional BOQ Line Items */}
        <div className="p-5 sm:p-6 border-b space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              4. Additional BOQ Line Items (Optional)
            </h3>
            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={addBoqItem}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="h-3 w-3" />
                Add Item
              </button>
              <button
                type="button"
                onClick={handleSaveBoq}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--text-on-primary)',
                }}
              >
                <Save className="h-3 w-3" />
                Save Items
              </button>
            </div>
          </div>

          {boqItems.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              No custom BOQ line items added. Use &ldquo;Add Item&rdquo; to include extra work items
              in the printable report and PDF.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                <thead>
                  <tr className="border-b" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}>
                    <th className="py-2 pr-2 font-semibold w-20">Code</th>
                    <th className="py-2 px-2 font-semibold">Description</th>
                    <th className="py-2 px-2 font-semibold text-right w-24">Qty</th>
                    <th className="py-2 px-2 font-semibold w-20">Unit</th>
                    <th className="py-2 px-2 font-semibold text-right w-28">
                      Rate ({getCurrencySymbol(settings.currency)})
                    </th>
                    <th className="py-2 pl-2 font-semibold text-right w-32">Amount</th>
                    <th className="no-print py-2 pl-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {boqItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-2">
                        <input
                          type="text"
                          value={item.code}
                          onChange={(e) =>
                            setBoqItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id ? { ...row, code: e.target.value } : row
                              )
                            )
                          }
                          className="w-16 rounded border px-1.5 py-1 font-mono-num text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.description}
                          placeholder="Item description"
                          onChange={(e) =>
                            setBoqItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id ? { ...row, description: e.target.value } : row
                              )
                            )
                          }
                          className="w-full rounded border px-2 py-1 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      </td>
                      <td className="py-2 px-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={item.quantity || ''}
                          placeholder="0"
                          onChange={(e) =>
                            setBoqItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id
                                  ? { ...row, quantity: Math.max(0, Number(e.target.value) || 0) }
                                  : row
                              )
                            )
                          }
                          className="w-20 rounded border px-2 py-1 text-right font-mono-num text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) =>
                            setBoqItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id ? { ...row, unit: e.target.value } : row
                              )
                            )
                          }
                          className="w-16 rounded border px-1.5 py-1 font-mono-num text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      </td>
                      <td className="py-2 px-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={item.rate || ''}
                          placeholder="0"
                          onChange={(e) =>
                            setBoqItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id
                                  ? { ...row, rate: Math.max(0, Number(e.target.value) || 0) }
                                  : row
                              )
                            )
                          }
                          className="w-24 rounded border px-2 py-1 text-right font-mono-num text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      </td>
                      <td className="py-2 pl-2 text-right font-mono-num font-semibold">
                        {formatCurrency(item.quantity * item.rate, settings.currency)}
                      </td>
                      <td className="no-print py-2 pl-2 text-right">
                        <button
                          type="button"
                          aria-label="Remove BOQ item"
                          onClick={() =>
                            setBoqItems((prev) => prev.filter((row) => row.id !== item.id))
                          }
                          className="p-1 cursor-pointer"
                          style={{ color: 'var(--status-danger-text)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={5} className="py-2.5 pr-2 text-right font-semibold">
                      BOQ Line Items Subtotal
                    </td>
                    <td
                      className="py-2.5 pl-2 text-right font-mono-num font-semibold"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {formatCurrency(boqSubtotal, settings.currency)}
                    </td>
                    <td className="no-print" />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Assumptions & Disclaimer */}
        <div
          className="p-5 sm:p-6 flex items-start gap-2.5 text-[11px] leading-relaxed"
          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--color-accent)' }} />
          <span>
            <strong>Assumptions &amp; Basis of Estimate:</strong> Every amount in this report is
            computed strictly from your entered built-up area, unit rates, quantities, taxes, and
            contingency percentages saved in this browser. No hidden market rates or quality
            multipliers are applied. Confirm final quantities and local supplier quotations against
            approved architectural drawings prior to tendering or construction.
          </span>
        </div>
      </div>
    </div>
  );
}
