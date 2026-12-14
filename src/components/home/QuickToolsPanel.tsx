import { ArrowUpRight, Calculator, FileSpreadsheet, HardHat, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PageRoute } from '../../types/buildcost';

const TOOLS: {
  route: PageRoute;
  title: string;
  description: string;
  icon: typeof Calculator;
}[] = [
  {
    route: 'estimator',
    title: 'Cost Estimator',
    description: 'Area rate or itemized project estimate',
    icon: Calculator,
  },
  {
    route: 'materials',
    title: 'Material Calculator',
    description: 'Cement, sand, aggregate, steel, bricks, paint & tiles',
    icon: Layers,
  },
  {
    route: 'labour',
    title: 'Labour Calculator',
    description: 'Mason, helper, electrician, plumber & painter',
    icon: HardHat,
  },
  {
    route: 'reports',
    title: 'Reports & PDF',
    description: 'Full breakdown, print & PDF export',
    icon: FileSpreadsheet,
  },
];

export function QuickToolsPanel() {
  const { navigate } = useApp();

  return (
    <aside
      aria-label="Quick Tools"
      className="rounded-2xl border p-4 sm:p-5 flex flex-col justify-between h-full theme-transition"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div>
        <div
          className="flex items-center justify-between pb-3 mb-3 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-accent)' }}
            >
              Workbench
            </span>
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Quick Tools
            </h2>
          </div>
          <span
            className="font-mono-num text-[11px] rounded-md px-2 py-0.5 border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            4 Tools
          </span>
        </div>

        <div className="space-y-2">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.route}
                type="button"
                onClick={() => navigate(tool.route)}
                className="group w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer hover:translate-x-0.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--color-primary)',
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {tool.title}
                    </p>
                    <p
                      className="text-[11px] truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {tool.description}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ color: 'var(--text-muted)' }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <p
        className="mt-4 pt-3 border-t text-[11px] leading-relaxed"
        style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
      >
        Saved directly in this browser via localStorage. No sign-in required.
      </p>
    </aside>
  );
}
