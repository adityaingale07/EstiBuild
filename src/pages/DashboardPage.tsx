import {
  ArrowRight,
  Calculator,
  Compass,
  FileDown,
  FileSpreadsheet,
  FolderOpen,
  HardHat,
  Layers,
  Pencil,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateLabourSubtotal,
  calculateMaterialsSubtotal,
  formatArea,
  formatCurrency,
} from '../lib/calculations';
import { exportEstimateReportPdf } from '../lib/pdfExport';
import type { SavedEstimate } from '../types/buildcost';
import { DynamicAnalytics } from '../components/home/DynamicAnalytics';
import { QuickToolsPanel } from '../components/home/QuickToolsPanel';
import { useToast } from '../components/ui/ToastProvider';

export function DashboardPage() {
  const {
    estimates,
    materials,
    labourCategories,
    settings,
    navigate,
    setSelectedEstimateId,
    setEstimatorDraft,
  } = useApp();
  const { pushToast } = useToast();

  const totalEstimatedValue = estimates.reduce((sum, e) => sum + e.totalEstimatedCost, 0);
  const materialCalcTotal = calculateMaterialsSubtotal(materials).reduce(
    (sum, m) => sum + m.totalCost,
    0
  );
  const labourCalcTotal = calculateLabourSubtotal(labourCategories).reduce(
    (sum, l) => sum + l.totalCost,
    0
  );

  const recentProjects = [...estimates]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const startNewProject = () => {
    setSelectedEstimateId(null);
    setEstimatorDraft(null);
    navigate('estimator');
  };

  const handleQuickPdf = async (proj: SavedEstimate) => {
    try {
      await exportEstimateReportPdf({
        estimate: proj,
        materials: proj.materialsSnapshot,
        labour: proj.labourSnapshot,
        materialsSourceLabel: 'Saved project snapshot',
        labourSourceLabel: 'Saved project snapshot',
        currency: settings.currency,
        areaUnit: settings.areaUnit,
      });
      pushToast('PDF downloaded', `Estimate report saved for "${proj.name}".`, 'success');
    } catch (err) {
      pushToast(
        'PDF export failed',
        err instanceof Error ? err.message : 'Unable to generate PDF.',
        'error'
      );
    }
  };

  const overviewStats = [
    {
      label: 'Total Saved Projects',
      value: String(estimates.length),
      subtext:
        estimates.length === 0 ? 'No saved projects yet' : 'Stored locally on this device',
      icon: FolderOpen,
    },
    {
      label: 'Total Estimated Value',
      value: formatCurrency(totalEstimatedValue, settings.currency, true),
      subtext: 'Sum of all saved projects',
      icon: Wallet,
    },
    {
      label: 'Material Calculator',
      value: formatCurrency(materialCalcTotal, settings.currency, true),
      subtext: 'Current material inputs',
      icon: Layers,
    },
    {
      label: 'Labour Calculator',
      value: formatCurrency(labourCalcTotal, settings.currency, true),
      subtext: 'Current labour inputs',
      icon: HardHat,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Row: Editorial Architectural Hero + Quick Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="EstiBuild Hero"
          className="lg:col-span-8 xl:col-span-9 relative rounded-2xl border overflow-hidden min-h-[290px] sm:min-h-[320px] flex items-center theme-transition"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <img
            src="/images/hero-architecture.jpg"
            alt="Architectural concrete and timber structure with drafting grid"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          <div aria-hidden="true" className="absolute inset-0 cad-grid-bg pointer-events-none" />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(98deg, var(--hero-scrim-start) 0%, var(--hero-scrim-mid) 48%, var(--hero-scrim-end) 100%)',
            }}
          />

          <div className="relative z-10 max-w-2xl px-6 py-8 sm:px-10 sm:py-10 space-y-4">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--color-accent)',
              }}
            >
              <Compass className="h-3.5 w-3.5" />
              EstiBuild Studio
            </span>

            <div>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[54px] leading-[1.03] tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Plan. Estimate. Build.
              </h1>
              <p
                className="mt-2.5 text-sm sm:text-base max-w-lg leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                A clean, lightweight construction cost estimation platform. Save projects, track
                materials and labour, and export PDF reports directly in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={startNewProject}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--text-on-primary)',
                }}
              >
                <Calculator className="h-4 w-4" />
                Create New Project
              </button>
              <button
                type="button"
                onClick={() => navigate('projects')}
                className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <FolderOpen className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
                View All Projects
              </button>
            </div>
          </div>
        </section>

        <div className="lg:col-span-4 xl:col-span-3">
          <QuickToolsPanel />
        </div>
      </div>

      {/* Overview KPI Strip */}
      <section aria-label="Overview Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {overviewStats.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-3 theme-transition"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {metric.label}
                </p>
                <p
                  className="mt-1.5 font-mono-num text-2xl font-semibold tracking-tight truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {metric.value}
                </p>
                <p className="mt-1 text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {metric.subtext}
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
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Recent Projects Section */}
      <section aria-label="Recent Projects" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-accent)' }}
            >
              Local Workspace
            </span>
            <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              Recent Projects
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('projects')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline"
            style={{ color: 'var(--color-accent)' }}
          >
            View All Projects ({estimates.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentProjects.length === 0 ? (
          <div
            className="rounded-2xl border p-10 text-center space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                No projects yet
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Create your first project in the estimator. All data saves privately on this device.
              </p>
            </div>
            <button
              type="button"
              onClick={startNewProject}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--text-on-primary)',
              }}
            >
              <Calculator className="h-3.5 w-3.5" />
              Create New Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentProjects.map((proj) => (
              <article
                key={proj.id}
                className="rounded-2xl border p-5 flex flex-col justify-between gap-4 theme-transition"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider">
                        <span style={{ color: 'var(--color-accent)' }}>{proj.category}</span>
                        <span style={{ color: 'var(--text-muted)' }}>·</span>
                        <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                          {proj.code}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold truncate">{proj.name}</h3>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {proj.location} · {proj.quality} Quality
                      </p>
                    </div>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-2 rounded-xl border p-3 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div>
                      <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                        Built-up
                      </span>
                      <span className="font-mono-num font-semibold truncate block">
                        {formatArea(proj.builtUpAreaSqFt, settings.areaUnit)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                        Floors
                      </span>
                      <span className="font-mono-num font-semibold">{proj.floors}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                        Total Cost
                      </span>
                      <span
                        className="font-mono-num font-semibold truncate block"
                        style={{ color: 'var(--color-accent)' }}
                      >
                        {formatCurrency(proj.totalEstimatedCost, settings.currency, true)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Updated {new Date(proj.updatedAt).toLocaleDateString('en-IN')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleQuickPdf(proj)}
                      title="Download PDF"
                      className="inline-flex items-center justify-center rounded-lg border p-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--color-accent)',
                      }}
                    >
                      <FileDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEstimateId(proj.id);
                        setEstimatorDraft(null);
                        navigate('estimator');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEstimateId(proj.id);
                        navigate('reports');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--color-primary)',
                        color: 'var(--text-on-primary)',
                      }}
                    >
                      <FileSpreadsheet className="h-3 w-3" />
                      Open
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <DynamicAnalytics />
    </div>
  );
}
