import { useMemo, useState } from 'react';
import {
  Copy,
  FileDown,
  FileSpreadsheet,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatArea, formatCurrency } from '../lib/calculations';
import { exportEstimateReportPdf } from '../lib/pdfExport';
import type { BuildingCategory, ConstructionQuality, SavedEstimate } from '../types/buildcost';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/ToastProvider';

type ViewMode = 'grid' | 'list';

export function SavedEstimatesPage() {
  const {
    estimates,
    settings,
    setSelectedEstimateId,
    setEstimatorDraft,
    duplicateEstimate,
    deleteEstimate,
    navigate,
  } = useApp();
  const { pushToast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BuildingCategory>('all');
  const [qualityFilter, setQualityFilter] = useState<'all' | ConstructionQuality>('all');
  const [pendingDelete, setPendingDelete] = useState<SavedEstimate | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...estimates]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((est) => {
        const matchesCat = categoryFilter === 'all' || est.category === categoryFilter;
        const matchesQual = qualityFilter === 'all' || est.quality === qualityFilter;
        const matchesQuery =
          !q ||
          est.name.toLowerCase().includes(q) ||
          est.location.toLowerCase().includes(q) ||
          est.code.toLowerCase().includes(q) ||
          est.category.toLowerCase().includes(q);
        return matchesCat && matchesQual && matchesQuery;
      });
  }, [estimates, searchQuery, categoryFilter, qualityFilter]);

  const handleCreateNew = () => {
    setSelectedEstimateId(null);
    setEstimatorDraft(null);
    navigate('estimator');
  };

  const handleOpenProject = (project: SavedEstimate) => {
    setSelectedEstimateId(project.id);
    navigate('reports');
  };

  const handleEditProject = (project: SavedEstimate) => {
    setSelectedEstimateId(project.id);
    setEstimatorDraft(null);
    navigate('estimator');
  };

  const handleDuplicateProject = (project: SavedEstimate) => {
    const copy = duplicateEstimate(project.id);
    if (copy) {
      pushToast('Project duplicated', `Created "${copy.name}" (${copy.code}).`, 'success');
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const deletedName = pendingDelete.name;
    deleteEstimate(pendingDelete.id);
    setPendingDelete(null);
    pushToast('Project deleted', `"${deletedName}" was removed from local storage.`, 'info');
  };

  const handleDownloadPdf = async (project: SavedEstimate) => {
    setDownloadingId(project.id);
    try {
      await exportEstimateReportPdf({
        estimate: project,
        materials: project.materialsSnapshot,
        labour: project.labourSnapshot,
        materialsSourceLabel: 'Saved project snapshot',
        labourSourceLabel: 'Saved project snapshot',
        currency: settings.currency,
        areaUnit: settings.areaUnit,
      });
      pushToast('PDF downloaded', `Estimate report saved for "${project.name}".`, 'success');
    } catch (err) {
      pushToast(
        'PDF export failed',
        err instanceof Error ? err.message : 'Unable to export PDF report.',
        'error'
      );
    } finally {
      setDownloadingId(null);
    }
  };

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
            Local Project Library
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">My Projects</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Open, edit, duplicate, download PDF estimates, or delete saved construction projects
            stored locally in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: 'var(--text-on-primary)',
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters & View Switch */}
      <div
        className="rounded-2xl border p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by project name, code, or location..."
              className="w-full rounded-lg border pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <select
            aria-label="Filter by construction type"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | BuildingCategory)}
            className="rounded-lg border px-3 py-2 text-xs sm:text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">All Types</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
            <option value="Mixed-Use">Mixed-Use</option>
            <option value="Institutional">Institutional</option>
            <option value="Industrial">Industrial</option>
          </select>

          <select
            aria-label="Filter by quality tier"
            value={qualityFilter}
            onChange={(e) => setQualityFilter(e.target.value as 'all' | ConstructionQuality)}
            className="rounded-lg border px-3 py-2 text-xs sm:text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">All Quality Tiers</option>
            <option value="Basic">Basic</option>
            <option value="Standard">Standard</option>
            <option value="Premium">Premium</option>
          </select>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-3">
          <span className="font-mono-num text-xs" style={{ color: 'var(--text-secondary)' }}>
            {filteredProjects.length} of {estimates.length} shown
          </span>

          <div
            className="inline-flex items-center rounded-lg border p-1"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className="rounded-md p-1.5 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'grid' ? 'var(--bg-surface)' : 'transparent',
                color: viewMode === 'grid' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className="rounded-md p-1.5 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'list' ? 'var(--bg-surface)' : 'transparent',
                color: viewMode === 'list' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div
          className="rounded-2xl border p-12 text-center space-y-3"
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
          <p className="text-base font-semibold">
            {estimates.length === 0 ? 'No saved projects yet' : 'No matching projects'}
          </p>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
            {estimates.length === 0
              ? 'Open the estimator to calculate costs and save your first project locally on this device.'
              : 'Try adjusting your search query or filters to find a project.'}
          </p>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--text-on-primary)',
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Project
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="rounded-2xl border p-5 flex flex-col justify-between gap-4 theme-transition"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider">
                      <span style={{ color: 'var(--color-accent)' }}>{project.category}</span>
                      <span style={{ color: 'var(--text-muted)' }}>·</span>
                      <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                        {project.code}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold truncate">{project.name}</h2>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {project.location}
                    </p>
                  </div>
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--color-secondary)',
                    }}
                  >
                    {project.quality}
                  </span>
                </div>

                <div
                  className="grid grid-cols-2 gap-2.5 rounded-xl border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div>
                    <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                      Built-up Area
                    </span>
                    <span className="font-mono-num font-semibold">
                      {formatArea(project.builtUpAreaSqFt, settings.areaUnit)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                      Floors
                    </span>
                    <span className="font-mono-num font-semibold">{project.floors}</span>
                  </div>
                  <div
                    className="col-span-2 pt-2 border-t flex items-center justify-between"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Estimated Total Cost
                    </span>
                    <span
                      className="font-mono-num text-sm font-semibold"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {formatCurrency(project.totalEstimatedCost, settings.currency)}
                    </span>
                  </div>
                </div>

                <p className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Last updated:{' '}
                  {new Date(project.updatedAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenProject(project)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--text-on-primary)',
                    }}
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditProject(project)}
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
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Duplicate project"
                    aria-label={`Duplicate ${project.name}`}
                    onClick={() => handleDuplicateProject(project)}
                    className="rounded-lg border p-1.5 cursor-pointer"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Download PDF estimate"
                    aria-label={`Download PDF for ${project.name}`}
                    disabled={downloadingId === project.id}
                    onClick={() => void handleDownloadPdf(project)}
                    className="rounded-lg border p-1.5 cursor-pointer disabled:opacity-50"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--color-accent)',
                    }}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete project"
                    aria-label={`Delete ${project.name}`}
                    onClick={() => setPendingDelete(project)}
                    className="rounded-lg border p-1.5 cursor-pointer"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--status-danger-text)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="py-3 px-4 font-semibold">Project</th>
                  <th className="py-3 px-4 font-semibold">Construction Type</th>
                  <th className="py-3 px-4 font-semibold">Built-up / Floors</th>
                  <th className="py-3 px-4 font-semibold text-right">Estimated Total</th>
                  <th className="py-3 px-4 font-semibold">Last Updated</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                {filteredProjects.map((project) => (
                  <tr key={project.id}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-sm">{project.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {project.code} · {project.location}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p>{project.category}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {project.quality} Quality
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num">
                      <p>{formatArea(project.builtUpAreaSqFt, settings.areaUnit)}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {project.floors} {project.floors === 1 ? 'floor' : 'floors'}
                      </p>
                    </td>
                    <td
                      className="py-3.5 px-4 text-right font-mono-num font-semibold"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {formatCurrency(project.totalEstimatedCost, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {new Date(project.updatedAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Open project"
                          onClick={() => handleOpenProject(project)}
                          className="rounded-md border p-1.5 cursor-pointer"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Edit project"
                          onClick={() => handleEditProject(project)}
                          className="rounded-md border p-1.5 cursor-pointer"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Duplicate project"
                          onClick={() => handleDuplicateProject(project)}
                          className="rounded-md border p-1.5 cursor-pointer"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Download PDF"
                          disabled={downloadingId === project.id}
                          onClick={() => void handleDownloadPdf(project)}
                          className="rounded-md border p-1.5 cursor-pointer disabled:opacity-50"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--color-accent)',
                          }}
                        >
                          <FileDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete project"
                          onClick={() => setPendingDelete(project)}
                          className="rounded-md border p-1.5 cursor-pointer"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--status-danger-text)',
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete saved project?"
        description={
          pendingDelete
            ? `Permanently delete "${pendingDelete.name}" (${pendingDelete.code}) from this browser? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Project"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
