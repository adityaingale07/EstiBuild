import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  FileDown,
  Import,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_LABOUR_CATEGORIES, DEFAULT_MATERIALS } from '../data/seedData';
import {
  calculateCombinedWizardEstimate,
  calculateLabourSubtotal,
  calculateMaterialsSubtotal,
  convertAreaFromSqFt,
  convertAreaToSqFt,
  formatArea,
  formatCurrency,
  getCurrencySymbol,
} from '../lib/calculations';
import { exportEstimateReportPdf } from '../lib/pdfExport';
import type {
  AreaUnit,
  BuildingCategory,
  ConstructionQuality,
  EstimatorDraft,
  LabourCategory,
  MaterialItem,
  SavedEstimate,
  StructuralSpecification,
} from '../types/buildcost';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/ToastProvider';

const CATEGORIES: BuildingCategory[] = [
  'Residential',
  'Commercial',
  'Mixed-Use',
  'Institutional',
  'Industrial',
];

const QUALITIES: { id: ConstructionQuality; note: string }[] = [
  { id: 'Basic', note: 'Functional, economical finishes' },
  { id: 'Standard', note: 'Balanced everyday quality' },
  { id: 'Premium', note: 'Upgraded fixtures & finishes' },
];

const STRUCTURES: StructuralSpecification[] = [
  'RCC Frame',
  'Load-Bearing Masonry',
  'Composite Steel-RCC',
  'Pre-Engineered Steel',
];

const STEPS: { num: 1 | 2 | 3 | 4 | 5; title: string; subtitle: string }[] = [
  { num: 1, title: 'Project Details', subtitle: 'Name, site & area' },
  { num: 2, title: 'Construction Estimator', subtitle: 'Quality & rate' },
  { num: 3, title: 'Material Details', subtitle: 'Add / edit materials' },
  { num: 4, title: 'Labour Details', subtitle: 'Workers, wages & days' },
  { num: 5, title: 'Review & Estimate', subtitle: 'Verify & calculate' },
];

function makeBlankDraft(
  defaultTax: number,
  defaultContingency: number,
  seedMaterials: MaterialItem[] = DEFAULT_MATERIALS,
  seedLabour: LabourCategory[] = DEFAULT_LABOUR_CATEGORIES
): EstimatorDraft {
  return {
    editingId: 'new',
    currentStep: 1,
    name: '',
    location: '',
    category: 'Residential',
    quality: 'Standard',
    structuralSpec: 'RCC Frame',
    plotAreaDisplay: 0,
    builtUpAreaDisplay: 0,
    floors: 1,
    ratePerArea: 0,
    finishesAndMepCost: 0,
    siteAndStructureCost: 0,
    taxPercent: defaultTax,
    contingencyPercent: defaultContingency,
    notes: '',
    materials: seedMaterials.map((m) => ({ ...m })),
    labour: seedLabour.map((l) => ({ ...l, workers: l.workers ?? 1 })),
    calculatedResult: null,
    dirty: false,
  };
}

function makeDraftFromProject(est: SavedEstimate, areaUnit: AreaUnit): EstimatorDraft {
  const disp = convertAreaFromSqFt(est.builtUpAreaSqFt, areaUnit);
  const rawBaseRate =
    est.calculationMethod === 'area_rate' && est.costPerSqFt > 0
      ? est.costPerSqFt
      : est.builtUpAreaSqFt > 0
        ? Math.max(
            0,
            est.baseCost -
              est.breakdown.materials -
              est.breakdown.labour -
              est.breakdown.finishesAndMep -
              est.breakdown.siteAndStructure
          ) / est.builtUpAreaSqFt
        : 0;
  const ratePerArea =
    areaUnit === 'sq.m' && disp > 0
      ? Math.round(((rawBaseRate * est.builtUpAreaSqFt) / disp) * 100) / 100
      : Math.round(rawBaseRate * 100) / 100;

  return {
    editingId: est.id,
    currentStep: 1,
    name: est.name,
    location: est.location,
    category: est.category,
    quality: est.quality,
    structuralSpec: est.structuralSpec,
    plotAreaDisplay: convertAreaFromSqFt(est.plotAreaSqFt, areaUnit),
    builtUpAreaDisplay: disp,
    floors: est.floors,
    ratePerArea,
    finishesAndMepCost: est.breakdown.finishesAndMep,
    siteAndStructureCost: est.breakdown.siteAndStructure,
    taxPercent: est.taxPercent,
    contingencyPercent: est.contingencyPercent,
    notes: est.notes,
    materials: (est.materialsSnapshot.length > 0 ? est.materialsSnapshot : DEFAULT_MATERIALS).map(
      (m) => ({ ...m })
    ),
    labour: (est.labourSnapshot.length > 0 ? est.labourSnapshot : DEFAULT_LABOUR_CATEGORIES).map(
      (l) => ({ ...l, workers: l.workers ?? 1 })
    ),
    calculatedResult: null,
    dirty: false,
  };
}

export function EstimationPage() {
  const {
    estimates,
    selectedEstimateId,
    setSelectedEstimateId,
    materials: globalMaterials,
    labourCategories: globalLabour,
    settings,
    estimatorDraft,
    setEstimatorDraft,
    saveEstimate,
    resetCurrentEstimateState,
  } = useApp();
  const { pushToast } = useToast();

  const [form, setForm] = useState<EstimatorDraft>(() => {
    if (estimatorDraft) {
      if (
        estimatorDraft.editingId === 'new' ||
        estimates.some((e) => e.id === estimatorDraft.editingId)
      ) {
        return estimatorDraft;
      }
    }
    if (selectedEstimateId) {
      const target = estimates.find((e) => e.id === selectedEstimateId);
      if (target) return makeDraftFromProject(target, settings.areaUnit);
    }
    return makeBlankDraft(settings.defaultTaxPercent, settings.defaultContingencyPercent);
  });

  const [stepError, setStepError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Dialog states
  const [pendingSwitchId, setPendingSwitchId] = useState<string | null>(null);
  const [resetFormDialogOpen, setResetFormDialogOpen] = useState(false);
  const [resetEstimateDialogOpen, setResetEstimateDialogOpen] = useState(false);
  const [duplicateNameDialog, setDuplicateNameDialog] = useState<string | null>(null);

  // Persist wizard state & edits across tabs and reloads
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setEstimatorDraft(form);
  }, [form]);

  // React to external "Create New Project" / "Edit" triggers that clear estimatorDraft
  useEffect(() => {
    if (estimatorDraft) return;
    if (selectedEstimateId && selectedEstimateId !== form.editingId) {
      const target = estimates.find((e) => e.id === selectedEstimateId);
      if (target) {
        setForm(makeDraftFromProject(target, settings.areaUnit));
        setStepError(null);
        setSavedMessage(null);
      }
    } else if (!selectedEstimateId && form.editingId !== 'new' && !form.dirty) {
      setForm(makeBlankDraft(settings.defaultTaxPercent, settings.defaultContingencyPercent));
      setStepError(null);
      setSavedMessage(null);
    }
  }, [selectedEstimateId, estimatorDraft]);

  // Editing any input clears the stale calculated result so user re-clicks Calculate in Step 5
  const updateField = <K extends keyof EstimatorDraft>(key: K, value: EstimatorDraft[K]) => {
    setSavedMessage(null);
    setStepError(null);
    setForm((prev) => ({
      ...prev,
      [key]: value,
      calculatedResult: key === 'currentStep' ? prev.calculatedResult : null,
      dirty: key === 'currentStep' ? prev.dirty : true,
    }));
  };

  const applyProjectSwitch = (id: string) => {
    setStepError(null);
    setSavedMessage(null);
    setEstimatorDraft(null);
    if (id === 'new') {
      setSelectedEstimateId(null);
      setForm(makeBlankDraft(settings.defaultTaxPercent, settings.defaultContingencyPercent));
      return;
    }
    const est = estimates.find((e) => e.id === id);
    if (!est) return;
    setSelectedEstimateId(est.id);
    setForm(makeDraftFromProject(est, settings.areaUnit));
  };

  const requestProjectSwitch = (id: string) => {
    if (id === form.editingId) return;
    if (form.dirty) {
      setPendingSwitchId(id);
      return;
    }
    applyProjectSwitch(id);
  };

  // Validation helpers per step
  const validateStep1 = (): string | null => {
    if (!form.name.trim()) return 'Step 1: Project name is required.';
    if (!form.location.trim()) return 'Step 1: Construction location is required.';
    if (form.builtUpAreaDisplay <= 0)
      return `Step 1: Built-up area must be greater than 0 ${settings.areaUnit}.`;
    if (form.floors < 1) return 'Step 1: Number of floors must be at least 1.';
    return null;
  };

  const validateStep2 = (): string | null => {
    if (form.ratePerArea < 0) return 'Step 2: Rate per unit area cannot be negative.';
    if (form.taxPercent < 0 || form.contingencyPercent < 0)
      return 'Step 2: Tax and contingency percentages cannot be negative.';
    return null;
  };

  const validateStep3 = (): string | null => {
    for (const mat of form.materials) {
      if ((mat.quantity > 0 || mat.rate > 0) && !mat.name.trim()) {
        return 'Step 3: Every material entry with quantity or price needs a material name.';
      }
      if (mat.quantity < 0 || mat.rate < 0) {
        return `Step 3: Negative values are not allowed for "${mat.name || 'Material'}".`;
      }
    }
    return null;
  };

  const validateStep4 = (): string | null => {
    for (const lab of form.labour) {
      if ((lab.dailyRate > 0 || lab.estimatedDays > 0) && !lab.role.trim()) {
        return 'Step 4: Every labour entry with wages or days needs a trade/role name.';
      }
      if (lab.workers < 0 || lab.dailyRate < 0 || lab.estimatedDays < 0) {
        return `Step 4: Negative values are not allowed for "${lab.role || 'Labour'}".`;
      }
    }
    return null;
  };

  const validateAllSteps = (): { error: string; step: 1 | 2 | 3 | 4 } | null => {
    const e1 = validateStep1();
    if (e1) return { error: e1, step: 1 };
    const e2 = validateStep2();
    if (e2) return { error: e2, step: 2 };
    const e3 = validateStep3();
    if (e3) return { error: e3, step: 3 };
    const e4 = validateStep4();
    if (e4) return { error: e4, step: 4 };
    return null;
  };

  const goToStep = (target: 1 | 2 | 3 | 4 | 5) => {
    if (target > form.currentStep) {
      if (form.currentStep === 1) {
        const err = validateStep1();
        if (err) {
          setStepError(err);
          return;
        }
      }
      if (form.currentStep <= 2 && target > 2) {
        const err1 = validateStep1();
        if (err1) {
          setStepError(err1);
          setForm((p) => ({ ...p, currentStep: 1 }));
          return;
        }
        const err2 = validateStep2();
        if (err2) {
          setStepError(err2);
          return;
        }
      }
      if (form.currentStep <= 3 && target > 3) {
        const err3 = validateStep3();
        if (err3) {
          setStepError(err3);
          return;
        }
      }
      if (form.currentStep <= 4 && target > 4) {
        const err4 = validateStep4();
        if (err4) {
          setStepError(err4);
          return;
        }
      }
    }
    setStepError(null);
    setForm((prev) => ({ ...prev, currentStep: target }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Material CRUD (Step 3)
  const updateMaterialRow = (
    key: string,
    patch: Partial<Pick<MaterialItem, 'name' | 'unit' | 'quantity' | 'rate'>>
  ) => {
    setSavedMessage(null);
    setForm((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.key === key ? { ...m, ...patch } : m)),
      calculatedResult: null,
      dirty: true,
    }));
  };

  const addMaterialRow = () => {
    setForm((prev) => ({
      ...prev,
      materials: [
        ...prev.materials,
        {
          key: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: '',
          specification: 'Custom material entry',
          unit: 'units',
          quantity: 0,
          rate: 0,
        },
      ],
      calculatedResult: null,
      dirty: true,
    }));
  };

  const removeMaterialRow = (key: string) => {
    setForm((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.key !== key),
      calculatedResult: null,
      dirty: true,
    }));
  };

  const importGlobalMaterials = () => {
    setForm((prev) => ({
      ...prev,
      materials: globalMaterials.map((m) => ({ ...m })),
      calculatedResult: null,
      dirty: true,
    }));
    pushToast('Materials loaded', 'Copied values from the standalone Material Calculator.', 'info');
  };

  // Labour CRUD (Step 4)
  const updateLabourRow = (
    key: string,
    patch: Partial<Pick<LabourCategory, 'role' | 'workers' | 'dailyRate' | 'estimatedDays'>>
  ) => {
    setSavedMessage(null);
    setForm((prev) => ({
      ...prev,
      labour: prev.labour.map((l) => (l.key === key ? { ...l, ...patch } : l)),
      calculatedResult: null,
      dirty: true,
    }));
  };

  const addLabourRow = () => {
    setForm((prev) => ({
      ...prev,
      labour: [
        ...prev.labour,
        {
          key: `lab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          role: '',
          description: 'Custom trade entry',
          workers: 1,
          dailyRate: 0,
          estimatedDays: 0,
        },
      ],
      calculatedResult: null,
      dirty: true,
    }));
  };

  const removeLabourRow = (key: string) => {
    setForm((prev) => ({
      ...prev,
      labour: prev.labour.filter((l) => l.key !== key),
      calculatedResult: null,
      dirty: true,
    }));
  };

  const importGlobalLabour = () => {
    setForm((prev) => ({
      ...prev,
      labour: globalLabour.map((l) => ({ ...l, workers: l.workers ?? 1 })),
      calculatedResult: null,
      dirty: true,
    }));
    pushToast('Labour loaded', 'Copied values from the standalone Labour Calculator.', 'info');
  };

  // Area normalization for calculations
  const builtUpSqFt = convertAreaToSqFt(
    Math.max(0, form.builtUpAreaDisplay || 0),
    settings.areaUnit
  );
  const plotSqFt = convertAreaToSqFt(Math.max(0, form.plotAreaDisplay || 0), settings.areaUnit);
  const ratePerSqFt =
    builtUpSqFt > 0 && form.builtUpAreaDisplay > 0
      ? (form.ratePerArea * form.builtUpAreaDisplay) / builtUpSqFt
      : settings.areaUnit === 'sq.m'
        ? form.ratePerArea / 10.7639
        : form.ratePerArea;

  // Subtotals shown ONLY in Step 5 Review & Estimate
  const reviewMaterialRows = useMemo(
    () => calculateMaterialsSubtotal(form.materials),
    [form.materials]
  );
  const reviewLabourRows = useMemo(
    () => calculateLabourSubtotal(form.labour),
    [form.labour]
  );
  const reviewMaterialSubtotal = reviewMaterialRows.reduce((s, m) => s + m.totalCost, 0);
  const reviewLabourSubtotal = reviewLabourRows.reduce((s, l) => s + l.totalCost, 0);
  const reviewConstructionSubtotal =
    Math.round(
      (builtUpSqFt * Math.max(0, ratePerSqFt || 0) +
        Math.max(0, form.finishesAndMepCost || 0) +
        Math.max(0, form.siteAndStructureCost || 0)) *
        100
    ) / 100;

  // Triggered EXCLUSIVELY by the Step 5 "Calculate Total Estimate" button
  const handleCalculateTotalEstimate = () => {
    const invalid = validateAllSteps();
    if (invalid) {
      setStepError(invalid.error);
      setForm((prev) => ({ ...prev, currentStep: invalid.step }));
      pushToast('Validation required', invalid.error, 'error');
      return;
    }
    setStepError(null);
    const result = calculateCombinedWizardEstimate({
      builtUpAreaSqFt: builtUpSqFt,
      ratePerSqFt,
      finishesAndMepCost: form.finishesAndMepCost,
      siteAndStructureCost: form.siteAndStructureCost,
      materials: form.materials,
      labour: form.labour,
      taxPercent: form.taxPercent,
      contingencyPercent: form.contingencyPercent,
    });
    setForm((prev) => ({ ...prev, calculatedResult: result }));
    pushToast(
      'Estimate calculated',
      `Total estimated cost: ${formatCurrency(result.totalEstimatedCost, settings.currency)}`,
      'success'
    );
  };

  const buildSnapshotForSave = (
    existing: SavedEstimate | null,
    forceNewCopy: boolean
  ): Omit<SavedEstimate, 'id' | 'code' | 'createdAt' | 'updatedAt'> | null => {
    if (!form.calculatedResult) return null;
    const calc = form.calculatedResult;
    return {
      name: form.name.trim(),
      location: form.location.trim(),
      category: form.category,
      quality: form.quality,
      structuralSpec: form.structuralSpec,
      plotAreaSqFt: plotSqFt,
      builtUpAreaSqFt: builtUpSqFt,
      floors: Math.round(form.floors),
      calculationMethod: 'itemized',
      costPerSqFt: ratePerSqFt,
      baseCost: calc.preTaxSubtotal,
      taxPercent: Math.max(0, form.taxPercent),
      contingencyPercent: Math.max(0, form.contingencyPercent),
      taxAmount: calc.taxAmount,
      contingencyAmount: calc.contingencyAmount,
      totalEstimatedCost: calc.totalEstimatedCost,
      breakdown: {
        materials: calc.materialSubtotal,
        labour: calc.labourSubtotal,
        finishesAndMep: Math.max(0, form.finishesAndMepCost || 0),
        siteAndStructure: Math.max(0, form.siteAndStructureCost || 0),
      },
      materialsSnapshot: form.materials.map((m) => ({ ...m })),
      labourSnapshot: form.labour.map((l) => ({ ...l })),
      boqItems: forceNewCopy
        ? (estimates.find((e) => e.id === form.editingId)?.boqItems ?? []).map((b, i) => ({
            ...b,
            id: `boq-${Date.now()}-${i}`,
          }))
        : (existing?.boqItems ?? []),
      notes: form.notes.trim(),
    };
  };

  const executeSave = (forceNewCopy: boolean) => {
    const targetId = forceNewCopy ? null : form.editingId !== 'new' ? form.editingId : null;
    const existing = targetId ? estimates.find((e) => e.id === targetId) ?? null : null;
    const payload = buildSnapshotForSave(existing, forceNewCopy);
    if (!payload) return;

    const saved = saveEstimate(payload, targetId);
    setForm((prev) => ({
      ...prev,
      editingId: saved.id,
      dirty: false,
    }));
    setSavedMessage(
      forceNewCopy
        ? `Saved new copy "${saved.name}" (${saved.code}). Original project untouched.`
        : existing
          ? `Updated "${saved.name}" (${saved.code}).`
          : `Saved project "${saved.name}" (${saved.code}) locally.`
    );
    pushToast(
      forceNewCopy ? 'Saved as new copy' : existing ? 'Project updated' : 'Project saved',
      `"${saved.name}" (${saved.code}) stored in My Projects.`,
      'success'
    );
  };

  const handleSaveProjectClick = (forceNewCopy: boolean) => {
    const invalid = validateAllSteps();
    if (invalid) {
      setStepError(invalid.error);
      setForm((p) => ({ ...p, currentStep: invalid.step }));
      return;
    }
    if (!form.calculatedResult) {
      setStepError('Please click "Calculate Total Estimate" before saving the project.');
      return;
    }
    const targetId = forceNewCopy ? null : form.editingId !== 'new' ? form.editingId : null;
    const trimmed = form.name.trim().toLowerCase();
    const conflict = estimates.find(
      (e) => e.id !== targetId && e.name.trim().toLowerCase() === trimmed
    );
    if (conflict && !forceNewCopy) {
      setDuplicateNameDialog(conflict.name);
      return;
    }
    executeSave(forceNewCopy);
  };

  const handleDownloadPdf = async () => {
    if (!form.calculatedResult) return;
    const existing =
      form.editingId !== 'new' ? estimates.find((e) => e.id === form.editingId) ?? null : null;
    const payload = buildSnapshotForSave(existing, false);
    if (!payload) return;
    setDownloadingPdf(true);
    try {
      const pdfProject: SavedEstimate = {
        ...payload,
        id: existing?.id ?? 'preview',
        code: existing?.code ?? 'EST-PREVIEW',
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await exportEstimateReportPdf({
        estimate: pdfProject,
        materials: form.materials,
        labour: form.labour,
        materialsSourceLabel: 'Entered in Step 3',
        labourSourceLabel: 'Entered in Step 4',
        currency: settings.currency,
        areaUnit: settings.areaUnit,
      });
      pushToast('PDF downloaded', `Estimate report exported for "${form.name.trim()}".`, 'success');
    } catch (err) {
      pushToast(
        'PDF export failed',
        err instanceof Error ? err.message : 'Unable to generate PDF.',
        'error'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  // A. Reset Current Form
  const handleConfirmResetForm = () => {
    setResetFormDialogOpen(false);
    setStepError(null);
    setSavedMessage(null);
    setEstimatorDraft(null);
    if (form.editingId !== 'new') {
      const saved = estimates.find((e) => e.id === form.editingId);
      if (saved) {
        setForm(makeDraftFromProject(saved, settings.areaUnit));
        pushToast('Form reset', `Restored last saved state of "${saved.name}".`, 'info');
        return;
      }
    }
    setForm(makeBlankDraft(settings.defaultTaxPercent, settings.defaultContingencyPercent));
    pushToast('Form reset', 'Cleared unsaved form inputs. Saved projects are untouched.', 'info');
  };

  // B. Reset Current Estimate
  const handleConfirmResetEstimate = () => {
    setResetEstimateDialogOpen(false);
    setStepError(null);
    setSavedMessage(null);
    resetCurrentEstimateState();
    setSelectedEstimateId(null);
    setForm(makeBlankDraft(0, 0));
    pushToast(
      'Current estimate cleared',
      'Cleared current estimate and calculator values. Saved projects remain safe.',
      'info'
    );
  };

  const editingProject =
    form.editingId !== 'new' ? estimates.find((e) => e.id === form.editingId) ?? null : null;
  const calc = form.calculatedResult;
  const effectiveDisplayUnitRate =
    calc && form.builtUpAreaDisplay > 0
      ? Math.round((calc.totalEstimatedCost / form.builtUpAreaDisplay) * 100) / 100
      : 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-accent)' }}
          >
            Step-by-Step Workflow
          </span>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-semibold">
            Construction Cost Estimator
          </h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {editingProject ? (
              <>
                Editing <strong>{editingProject.name}</strong> ({editingProject.code})
                {form.dirty ? ' · Unsaved edits preserved locally' : ''}
              </>
            ) : (
              'Complete steps 1–4, review all entered data in step 5, then calculate the total estimate.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select saved project to edit"
            value={form.editingId}
            onChange={(e) => requestProjectSwitch(e.target.value)}
            className="rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium focus:outline-none max-w-[230px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="new">+ New Project</option>
            {estimates.map((est) => (
              <option key={est.id} value={est.id}>
                {est.code} · {est.name}
              </option>
            ))}
          </select>
          {form.editingId !== 'new' && (
            <button
              type="button"
              onClick={() => requestProjectSwitch('new')}
              title="Start new project"
              className="inline-flex items-center justify-center h-9 w-9 rounded-xl border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 5-Step Progress Indicator */}
      <nav
        aria-label="Estimation progress steps"
        className="rounded-2xl border p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {STEPS.map((s) => {
          const active = form.currentStep === s.num;
          const completed = form.currentStep > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => goToStep(s.num)}
              className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                borderColor: active ? 'var(--color-accent)' : 'var(--border-subtle)',
              }}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono-num text-xs font-semibold"
                style={{
                  backgroundColor:
                    active || completed ? 'var(--color-primary)' : 'var(--bg-subtle)',
                  borderColor:
                    active || completed ? 'var(--color-primary)' : 'var(--border-subtle)',
                  color:
                    active || completed ? 'var(--text-on-primary)' : 'var(--text-secondary)',
                }}
              >
                {completed ? <CheckCircle2 className="h-4 w-4" /> : s.num}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{s.title}</p>
                <p className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {s.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Main Step Card */}
      <section
        className="rounded-2xl border p-5 sm:p-7 space-y-6 theme-transition"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {stepError && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-2.5 flex items-center gap-2 text-xs"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger-text)',
            }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{stepError}</span>
          </div>
        )}

        {savedMessage && (
          <div
            className="rounded-xl border px-4 py-2.5 flex items-center gap-2 text-xs"
            style={{
              backgroundColor: 'var(--status-active-bg)',
              borderColor: 'var(--status-active-border)',
              color: 'var(--status-active-text)',
            }}
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        {/* STEP 1 — Project Details */}
        {form.currentStep === 1 && (
          <div className="space-y-5">
            <div className="pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="text-lg font-semibold">Step 1 — Project Details</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Enter core identification, location, dimensions, floor count, and building category.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Project Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g., Greenview Residence"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Location *
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="City / area"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Construction Type
                </label>
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value as BuildingCategory)}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Built-up Area ({settings.areaUnit}) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.builtUpAreaDisplay || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('builtUpAreaDisplay', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Number of Floors *
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={form.floors}
                  onChange={(e) => updateField('floors', Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Plot Area ({settings.areaUnit}, Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.plotAreaDisplay || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('plotAreaDisplay', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 — Construction Estimator */}
        {form.currentStep === 2 && (
          <div className="space-y-5">
            <div className="pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="text-lg font-semibold">Step 2 — Construction Estimator</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Select construction quality, structural system, base civil rate per{' '}
                {settings.areaUnit}, optional additional costs, taxes, and contingency. Final
                estimate is calculated only at Step 5.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Construction Quality
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {QUALITIES.map((q) => {
                    const active = form.quality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => updateField('quality', q.id)}
                        className="rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--color-primary)' : 'var(--bg-subtle)',
                          borderColor: active ? 'var(--color-primary)' : 'var(--border-subtle)',
                          color: active ? 'var(--text-on-primary)' : 'var(--text-primary)',
                        }}
                      >
                        <span className="text-xs font-semibold block">{q.id}</span>
                        <span className="text-[10.5px] opacity-80 block mt-0.5">{q.note}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Structural System
                </label>
                <select
                  value={form.structuralSpec}
                  onChange={(e) =>
                    updateField('structuralSpec', e.target.value as StructuralSpecification)
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {STRUCTURES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Rate per {settings.areaUnit} ({getCurrencySymbol(settings.currency)})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.ratePerArea || ''}
                  placeholder="0 (if itemized in Steps 3–4)"
                  onChange={(e) =>
                    updateField('ratePerArea', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Finishes &amp; MEP Extras ({getCurrencySymbol(settings.currency)}, Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.finishesAndMepCost || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('finishesAndMepCost', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Site &amp; Structure Extras ({getCurrencySymbol(settings.currency)}, Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.siteAndStructureCost || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('siteAndStructureCost', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Taxes (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  step="0.5"
                  value={form.taxPercent || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('taxPercent', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Contingency (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step="0.5"
                  value={form.contingencyPercent || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('contingencyPercent', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Construction Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Scope notes, specifications, or assumptions..."
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none resize-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5 flex items-start gap-2 text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--color-accent)' }} />
              <span>
                Final total equals <strong>Construction Cost + Material Cost + Labour Cost + Taxes + Contingency</strong>.
                Leave Rate per {settings.areaUnit} at 0 if all costs are entered under Materials &amp; Labour in Steps 3–4,
                or enter only the separate civil/base construction rate to avoid double-counting.
              </span>
            </div>
          </div>
        )}

        {/* STEP 3 — Material Details */}
        {form.currentStep === 3 && (
          <div className="space-y-5">
            <div
              className="pb-3 border-b flex flex-wrap items-end justify-between gap-3"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <h2 className="text-lg font-semibold">Step 3 — Material Details</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Enter quantities, units, and unit prices. Add custom rows or remove materials you
                  do not need. Subtotals appear at Step 5.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={importGlobalMaterials}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--color-accent)',
                  }}
                >
                  <Import className="h-3.5 w-3.5" />
                  Load Saved Material Rates
                </button>
                <button
                  type="button"
                  onClick={addMaterialRow}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--text-on-primary)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Material
                </button>
              </div>
            </div>

            {form.materials.length === 0 ? (
              <div
                className="rounded-xl border p-8 text-center text-xs space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p>No material rows added.</p>
                <button
                  type="button"
                  onClick={addMaterialRow}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Material Row
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px] text-xs">
                  <thead>
                    <tr
                      className="border-b text-[11px] uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <th className="py-2.5 px-3 font-semibold">Material</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-28">Quantity</th>
                      <th className="py-2.5 px-3 font-semibold w-28">Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-32">
                        Price ({getCurrencySymbol(settings.currency)})
                      </th>
                      <th className="py-2.5 px-2 w-12 text-center" />
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {form.materials.map((mat) => (
                      <tr key={mat.key}>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            aria-label="Material name"
                            value={mat.name}
                            placeholder="Material name"
                            onChange={(e) => updateMaterialRow(mat.key, { name: e.target.value })}
                            className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            aria-label={`Quantity for ${mat.name}`}
                            min={0}
                            step="any"
                            value={mat.quantity || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateMaterialRow(mat.key, {
                                quantity: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            aria-label={`Unit for ${mat.name}`}
                            value={mat.unit}
                            placeholder="bags, kg..."
                            onChange={(e) => updateMaterialRow(mat.key, { unit: e.target.value })}
                            className="w-full rounded-lg border px-2.5 py-1.5 font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            aria-label={`Unit price for ${mat.name}`}
                            min={0}
                            step="any"
                            value={mat.rate || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateMaterialRow(mat.key, {
                                rate: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            aria-label={`Remove ${mat.name || 'material'}`}
                            onClick={() => removeMaterialRow(mat.key)}
                            className="rounded-lg p-1.5 cursor-pointer"
                            style={{ color: 'var(--status-danger-text)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — Labour Details */}
        {form.currentStep === 4 && (
          <div className="space-y-5">
            <div
              className="pb-3 border-b flex flex-wrap items-end justify-between gap-3"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <h2 className="text-lg font-semibold">Step 4 — Labour Details</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Specify number of workers, daily wage, and working days for each trade. Add or
                  remove trades as needed. Subtotals appear at Step 5.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={importGlobalLabour}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--color-accent)',
                  }}
                >
                  <Import className="h-3.5 w-3.5" />
                  Load Saved Labour Rates
                </button>
                <button
                  type="button"
                  onClick={addLabourRow}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--text-on-primary)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Labour Entry
                </button>
              </div>
            </div>

            {form.labour.length === 0 ? (
              <div
                className="rounded-xl border p-8 text-center text-xs space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p>No labour entries added.</p>
                <button
                  type="button"
                  onClick={addLabourRow}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Labour Row
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                  <thead>
                    <tr
                      className="border-b text-[11px] uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <th className="py-2.5 px-3 font-semibold">Trade / Role</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-28">Workers</th>
                      <th className="py-2.5 px-3 font-semibold text-right w-32">
                        Daily Wage ({getCurrencySymbol(settings.currency)})
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right w-28">Working Days</th>
                      <th className="py-2.5 px-2 w-12 text-center" />
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {form.labour.map((lab) => (
                      <tr key={lab.key}>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            aria-label="Trade or role name"
                            value={lab.role}
                            placeholder="Trade name"
                            onChange={(e) => updateLabourRow(lab.key, { role: e.target.value })}
                            className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            aria-label={`Number of workers for ${lab.role}`}
                            min={0}
                            step="1"
                            value={lab.workers ?? 1}
                            onChange={(e) =>
                              updateLabourRow(lab.key, {
                                workers: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            aria-label={`Daily wage for ${lab.role}`}
                            min={0}
                            step="any"
                            value={lab.dailyRate || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateLabourRow(lab.key, {
                                dailyRate: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            aria-label={`Working days for ${lab.role}`}
                            min={0}
                            step="any"
                            value={lab.estimatedDays || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateLabourRow(lab.key, {
                                estimatedDays: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border px-2.5 py-1.5 text-right font-mono-num text-xs focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            aria-label={`Remove ${lab.role || 'labour entry'}`}
                            onClick={() => removeLabourRow(lab.key)}
                            className="rounded-lg p-1.5 cursor-pointer"
                            style={{ color: 'var(--status-danger-text)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* STEP 5 — Review & Estimate (ONLY place with "Calculate Total Estimate" button) */}
        {form.currentStep === 5 && (
          <div className="space-y-6">
            <div className="pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="text-lg font-semibold">Step 5 — Review &amp; Estimate</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Review your project, construction, material, and labour details below. Edit any
                section if needed, then click <strong>Calculate Total Estimate</strong>.
              </p>
            </div>

            {/* Section Summaries */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div
                className="rounded-xl border p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">1. Project Details</span>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex items-center gap-1 font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Name:</strong>{' '}
                    {form.name || '—'}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Location:</strong>{' '}
                    {form.location || '—'}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Type:</strong> {form.category}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Built-up Area:</strong>{' '}
                    <span className="font-mono-num">
                      {formatArea(builtUpSqFt, settings.areaUnit)}
                    </span>
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Floors:</strong>{' '}
                    <span className="font-mono-num">{form.floors}</span>
                  </p>
                </div>
              </div>

              <div
                className="rounded-xl border p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">2. Construction Inputs</span>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="inline-flex items-center gap-1 font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Quality:</strong>{' '}
                    {form.quality}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Structure:</strong>{' '}
                    {form.structuralSpec}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      Rate / {settings.areaUnit}:
                    </strong>{' '}
                    <span className="font-mono-num">
                      {formatCurrency(form.ratePerArea, settings.currency)}
                    </span>
                  </p>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Taxes / Contingency:</strong>{' '}
                    <span className="font-mono-num">
                      {form.taxPercent || 0}% / {form.contingencyPercent || 0}%
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Subtotals Preview (No Final Total Before Clicking Calculate!) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                className="rounded-xl border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Construction Cost Subtotal
                  </span>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="text-[11px] font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    Edit
                  </button>
                </div>
                <p className="font-mono-num text-xl font-semibold">
                  {formatCurrency(reviewConstructionSubtotal, settings.currency)}
                </p>
              </div>

              <div
                className="rounded-xl border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Material Cost Subtotal
                  </span>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="text-[11px] font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    Edit
                  </button>
                </div>
                <p className="font-mono-num text-xl font-semibold">
                  {formatCurrency(reviewMaterialSubtotal, settings.currency)}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {form.materials.length} material rows
                </p>
              </div>

              <div
                className="rounded-xl border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Labour Cost Subtotal
                  </span>
                  <button
                    type="button"
                    onClick={() => goToStep(4)}
                    className="text-[11px] font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    Edit
                  </button>
                </div>
                <p className="font-mono-num text-xl font-semibold">
                  {formatCurrency(reviewLabourSubtotal, settings.currency)}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {form.labour.length} labour entries
                </p>
              </div>
            </div>

            {/* FINAL Calculate Total Estimate CTA (ONLY HERE) */}
            {!calc && (
              <div
                className="rounded-2xl border p-6 text-center space-y-3"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--color-accent)',
                }}
              >
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Ready to combine Construction, Material, and Labour subtotals with Taxes &amp;
                  Contingency?
                </p>
                <button
                  type="button"
                  onClick={handleCalculateTotalEstimate}
                  className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--text-on-primary)',
                  }}
                >
                  <Calculator className="h-4 w-4" />
                  Calculate Total Estimate
                </button>
              </div>
            )}

            {/* Detailed Final Estimate Result (ONLY displayed after button click) */}
            {calc && (
              <div
                className="rounded-2xl border p-5 sm:p-6 space-y-5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <span
                      className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      Final Calculated Estimate
                    </span>
                    <p className="mt-1 font-mono-num text-3xl sm:text-4xl font-semibold">
                      {formatCurrency(calc.totalEstimatedCost, settings.currency)}
                    </p>
                    <p className="mt-1 text-xs font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                      Effective cost: {formatCurrency(effectiveDisplayUnitRate, settings.currency)} /{' '}
                      {settings.areaUnit}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCalculateTotalEstimate}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer self-start sm:self-auto"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Recalculate
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Base Construction (Area × Rate)
                    </span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.constructionAreaCost, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Finishes, MEP, Site &amp; Structure Extras
                    </span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.constructionExtrasCost, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>Material Cost Subtotal</span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.materialSubtotal, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>Labour Cost Subtotal</span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.labourSubtotal, settings.currency)}
                    </span>
                  </div>
                  <div
                    className="flex justify-between py-2 border-t font-semibold"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span>Pre-Tax Combined Subtotal</span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.preTaxSubtotal, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Taxes ({form.taxPercent || 0}%)
                    </span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.taxAmount, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Contingency ({form.contingencyPercent || 0}%)
                    </span>
                    <span className="font-mono-num">
                      {formatCurrency(calc.contingencyAmount, settings.currency)}
                    </span>
                  </div>
                  <div
                    className="flex justify-between pt-2.5 border-t text-sm font-semibold"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span>Total Estimated Cost</span>
                    <span className="font-mono-num" style={{ color: 'var(--color-accent)' }}>
                      {formatCurrency(calc.totalEstimatedCost, settings.currency)}
                    </span>
                  </div>
                </div>

                {/* Save Project & Download PDF (shown after calculation) */}
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSaveProjectClick(false)}
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--text-on-primary)',
                    }}
                  >
                    <Save className="h-4 w-4" />
                    {editingProject ? 'Save Changes' : 'Save Project'}
                  </button>

                  {editingProject && (
                    <button
                      type="button"
                      onClick={() => handleSaveProjectClick(true)}
                      className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <CopyPlus className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
                      Save as New Copy
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadPdf()}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--color-accent)',
                    }}
                  >
                    <FileDown className="h-4 w-4" />
                    {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard Navigation Footer (Previous / Next — NO Estimate Button on Steps 1-4!) */}
        <div
          className="pt-5 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setResetFormDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Current Form
            </button>
            <button
              type="button"
              onClick={() => setResetEstimateDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--status-draft-border)',
                color: 'var(--status-draft-text)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Current Estimate
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {form.currentStep > 1 && (
              <button
                type="button"
                onClick={() => goToStep((form.currentStep - 1) as 1 | 2 | 3 | 4 | 5)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
            )}

            {form.currentStep < 5 && (
              <button
                type="button"
                onClick={() => goToStep((form.currentStep + 1) as 1 | 2 | 3 | 4 | 5)}
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--text-on-primary)',
                }}
              >
                Next Step
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Dialogs */}
      <ConfirmDialog
        open={pendingSwitchId !== null}
        title="Discard unsaved changes?"
        description="You have unsaved edits in the current wizard form. Switching projects will discard those unsaved changes."
        confirmLabel="Discard & Switch"
        cancelLabel="Stay Here"
        variant="primary"
        onConfirm={() => {
          const target = pendingSwitchId ?? 'new';
          setPendingSwitchId(null);
          applyProjectSwitch(target);
        }}
        onCancel={() => setPendingSwitchId(null)}
      />

      <ConfirmDialog
        open={Boolean(duplicateNameDialog)}
        title="Project name already exists"
        description={`A saved project named "${duplicateNameDialog}" already exists. To prevent overwriting or duplicating unintentionally, confirm saving this as a separate copy or cancel to rename it.`}
        confirmLabel="Save as Separate Copy"
        cancelLabel="Cancel & Rename"
        variant="primary"
        onConfirm={() => {
          setDuplicateNameDialog(null);
          executeSave(true);
        }}
        onCancel={() => setDuplicateNameDialog(null)}
      />

      <ConfirmDialog
        open={resetFormDialogOpen}
        title="Reset current form?"
        description={
          editingProject
            ? `This clears only unsaved changes and restores "${editingProject.name}" to its last saved state.`
            : 'This clears only the unsaved inputs in the estimator form.'
        }
        bullets={[
          'Saved projects in My Projects will NOT be deleted',
          'Standalone Material and Labour calculators remain untouched',
        ]}
        confirmLabel="Reset Form"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={handleConfirmResetForm}
        onCancel={() => setResetFormDialogOpen(false)}
      />

      <ConfirmDialog
        open={resetEstimateDialogOpen}
        title="Reset current estimate & calculators?"
        description="This clears all current estimate inputs, calculations, and standalone Material/Labour calculator entries."
        bullets={[
          'All saved projects in My Projects will NOT be deleted',
          'Material and Labour calculators will reset to 0',
        ]}
        confirmLabel="Reset Current Estimate"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={handleConfirmResetEstimate}
        onCancel={() => setResetEstimateDialogOpen(false)}
      />
    </div>
  );
}
