import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  DEFAULT_LABOUR_CATEGORIES,
  DEFAULT_MATERIALS,
  DEFAULT_SETTINGS,
} from '../data/seedData';
import type {
  AppSettings,
  BOQLineItem,
  ConstructionQuality,
  EstimatorDraft,
  LabourCategory,
  LabourKey,
  MaterialItem,
  MaterialKey,
  PageRoute,
  SavedEstimate,
} from '../types/buildcost';
import { useTheme } from './ThemeContext';

const STORAGE_KEY = 'estibuild_local_workspace_v1';
const LEGACY_STORAGE_KEY = 'buildcost_local_workspace_v1';

interface LocalWorkspaceState {
  estimates: SavedEstimate[];
  materials: MaterialItem[];
  labourCategories: LabourCategory[];
  settings: AppSettings;
  estimatorDraft: EstimatorDraft | null;
}

const ROUTE_TO_PATH: Record<PageRoute, string> = {
  dashboard: '/',
  estimator: '/estimator',
  materials: '/materials',
  labour: '/labour',
  projects: '/projects',
  reports: '/reports',
  settings: '/settings',
};

function pathToRoute(pathname: string): PageRoute {
  if (pathname.startsWith('/estimator')) return 'estimator';
  if (pathname.startsWith('/materials')) return 'materials';
  if (pathname.startsWith('/labour')) return 'labour';
  if (pathname.startsWith('/projects') || pathname.startsWith('/estimates')) return 'projects';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'dashboard';
}

function generateNextProjectCode(estimates: SavedEstimate[]): string {
  let maxNum = 0;
  for (const est of estimates) {
    const match = /^BC-(\d+)$/.exec(est.code ?? '');
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `BC-${String(maxNum + 1).padStart(3, '0')}`;
}

function mergeMaterials(raw: unknown): MaterialItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_MATERIALS.map((m) => ({ ...m }));
  }
  const result: MaterialItem[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const key = typeof obj.key === 'string' && obj.key.trim() ? obj.key : `mat-${result.length + 1}`;
      const def = DEFAULT_MATERIALS.find((d) => d.key === key);
      result.push({
        key,
        name: typeof obj.name === 'string' ? obj.name : (def?.name ?? 'Custom Material'),
        specification:
          typeof obj.specification === 'string' ? obj.specification : (def?.specification ?? ''),
        unit: typeof obj.unit === 'string' ? obj.unit : (def?.unit ?? 'units'),
        quantity: Number.isFinite(Number(obj.quantity)) ? Math.max(0, Number(obj.quantity)) : 0,
        rate: Number.isFinite(Number(obj.rate)) ? Math.max(0, Number(obj.rate)) : 0,
      });
    }
  }
  return result.length > 0 ? result : DEFAULT_MATERIALS.map((m) => ({ ...m }));
}

function mergeLabour(raw: unknown): LabourCategory[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_LABOUR_CATEGORIES.map((l) => ({ ...l }));
  }
  const result: LabourCategory[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const key = typeof obj.key === 'string' && obj.key.trim() ? obj.key : `lab-${result.length + 1}`;
      const def = DEFAULT_LABOUR_CATEGORIES.find((d) => d.key === key);
      const rawWorkers = obj.workers !== undefined ? Number(obj.workers) : 1;
      result.push({
        key,
        role: typeof obj.role === 'string' ? obj.role : (def?.role ?? 'Custom Trade'),
        description:
          typeof obj.description === 'string' ? obj.description : (def?.description ?? ''),
        workers: Number.isFinite(rawWorkers) ? Math.max(0, rawWorkers) : 1,
        estimatedDays: Number.isFinite(Number(obj.estimatedDays))
          ? Math.max(0, Number(obj.estimatedDays))
          : 0,
        dailyRate: Number.isFinite(Number(obj.dailyRate))
          ? Math.max(0, Number(obj.dailyRate))
          : 0,
      });
    }
  }
  return result.length > 0 ? result : DEFAULT_LABOUR_CATEGORIES.map((l) => ({ ...l }));
}

function normalizeDraft(raw: unknown): EstimatorDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const stepNum = Number(d.currentStep);
  const currentStep = (
    stepNum === 1 || stepNum === 2 || stepNum === 3 || stepNum === 4 || stepNum === 5
      ? stepNum
      : 1
  ) as 1 | 2 | 3 | 4 | 5;
  return {
    editingId: typeof d.editingId === 'string' ? d.editingId : 'new',
    currentStep,
    name: typeof d.name === 'string' ? d.name : '',
    location: typeof d.location === 'string' ? d.location : '',
    category: (d.category as EstimatorDraft['category']) || 'Residential',
    quality: normalizeQuality(d.quality),
    structuralSpec: (d.structuralSpec as EstimatorDraft['structuralSpec']) || 'RCC Frame',
    plotAreaDisplay: Math.max(0, Number(d.plotAreaDisplay) || 0),
    builtUpAreaDisplay: Math.max(0, Number(d.builtUpAreaDisplay) || 0),
    floors: Math.max(1, Number(d.floors) || 1),
    ratePerArea: Math.max(0, Number(d.ratePerArea) || 0),
    finishesAndMepCost: Math.max(0, Number(d.finishesAndMepCost) || 0),
    siteAndStructureCost: Math.max(0, Number(d.siteAndStructureCost) || 0),
    taxPercent: Math.max(0, Number(d.taxPercent) || 0),
    contingencyPercent: Math.max(0, Number(d.contingencyPercent) || 0),
    notes: typeof d.notes === 'string' ? d.notes : '',
    materials: mergeMaterials(d.materials),
    labour: mergeLabour(d.labour),
    calculatedResult:
      d.calculatedResult && typeof d.calculatedResult === 'object'
        ? (d.calculatedResult as EstimatorDraft['calculatedResult'])
        : null,
    dirty: Boolean(d.dirty),
  };
}

function normalizeQuality(raw: unknown): ConstructionQuality {
  if (raw === 'Basic' || raw === 'Standard' || raw === 'Premium') return raw;
  if (raw === 'Architectural Luxury') return 'Premium';
  return 'Standard';
}

function createEmptyWorkspace(): LocalWorkspaceState {
  return {
    estimates: [],
    materials: DEFAULT_MATERIALS.map((m) => ({ ...m })),
    labourCategories: DEFAULT_LABOUR_CATEGORIES.map((l) => ({ ...l })),
    settings: { ...DEFAULT_SETTINGS },
    estimatorDraft: null,
  };
}

function loadInitialState(): LocalWorkspaceState {
  const empty = createEmptyWorkspace();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
    const rawEstimates = Array.isArray(parsed.estimates) ? parsed.estimates : [];
    const estimates: SavedEstimate[] = rawEstimates
      .filter((e): e is SavedEstimate => Boolean(e && typeof e === 'object' && e.id))
      .map((e) => ({
        ...e,
        quality: normalizeQuality(e.quality),
        materialsSnapshot: mergeMaterials(e.materialsSnapshot),
        labourSnapshot: mergeLabour(e.labourSnapshot),
        boqItems: Array.isArray(e.boqItems) ? e.boqItems : [],
        notes: typeof e.notes === 'string' ? e.notes : '',
      }));

    return {
      estimates,
      materials: mergeMaterials(parsed.materials),
      labourCategories: mergeLabour(parsed.labourCategories),
      settings: {
        currency:
          parsed.settings?.currency === 'USD' ||
          parsed.settings?.currency === 'EUR' ||
          parsed.settings?.currency === 'GBP'
            ? parsed.settings.currency
            : 'INR',
        areaUnit: parsed.settings?.areaUnit === 'sq.m' ? 'sq.m' : 'sq.ft',
        themePreference:
          parsed.settings?.themePreference === 'light' ||
          parsed.settings?.themePreference === 'dark'
            ? parsed.settings.themePreference
            : 'system',
        defaultTaxPercent: Math.max(0, Number(parsed.settings?.defaultTaxPercent) || 0),
        defaultContingencyPercent: Math.max(
          0,
          Number(parsed.settings?.defaultContingencyPercent) || 0
        ),
      },
      estimatorDraft: normalizeDraft(parsed.estimatorDraft),
    };
  } catch {
    return empty;
  }
}

interface AppContextValue {
  activeRoute: PageRoute;
  navigate: (route: PageRoute) => void;
  selectedEstimateId: string | null;
  setSelectedEstimateId: (id: string | null) => void;
  estimates: SavedEstimate[];
  materials: MaterialItem[];
  labourCategories: LabourCategory[];
  settings: AppSettings;
  estimatorDraft: EstimatorDraft | null;
  setEstimatorDraft: (draft: EstimatorDraft | null) => void;
  saveEstimate: (
    payload: Omit<SavedEstimate, 'id' | 'code' | 'createdAt' | 'updatedAt'>,
    existingId?: string | null
  ) => SavedEstimate;
  duplicateEstimate: (id: string) => SavedEstimate | null;
  deleteEstimate: (id: string) => void;
  updateEstimateBoq: (id: string, boqItems: BOQLineItem[]) => void;
  attachCalculatorsToEstimate: (id: string) => void;
  updateMaterialItem: (
    key: MaterialKey,
    patch: Partial<Pick<MaterialItem, 'quantity' | 'rate'>>
  ) => void;
  resetMaterials: () => void;
  updateLabourItem: (
    key: LabourKey,
    patch: Partial<Pick<LabourCategory, 'workers' | 'estimatedDays' | 'dailyRate'>>
  ) => void;
  resetLabour: () => void;
  resetCurrentEstimateState: () => void;
  resetAllApplicationData: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { setThemePreference } = useTheme();
  const routerNavigate = useNavigate();
  const location = useLocation();

  const [initial] = useState<LocalWorkspaceState>(loadInitialState);
  const [store, setStore] = useState<LocalWorkspaceState>(initial);
  const [selectedEstimateId, setSelectedEstimateId] = useState<string | null>(
    initial.estimates[0]?.id ?? null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

  const activeRoute = pathToRoute(location.pathname);

  const navigate = (route: PageRoute) => {
    routerNavigate(ROUTE_TO_PATH[route]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setEstimatorDraft = (draft: EstimatorDraft | null) => {
    setStore((prev) => ({ ...prev, estimatorDraft: draft }));
  };

  const saveEstimate = (
    payload: Omit<SavedEstimate, 'id' | 'code' | 'createdAt' | 'updatedAt'>,
    existingId?: string | null
  ): SavedEstimate => {
    const now = new Date().toISOString();
    const existing = existingId ? store.estimates.find((e) => e.id === existingId) : undefined;
    const result: SavedEstimate = existing
      ? {
          ...existing,
          ...payload,
          id: existing.id,
          code: existing.code,
          createdAt: existing.createdAt,
          updatedAt: now,
        }
      : {
          ...payload,
          id: `est-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          code: generateNextProjectCode(store.estimates),
          createdAt: now,
          updatedAt: now,
        };

    setStore((prev) => ({
      ...prev,
      estimates: existing
        ? prev.estimates.map((e) => (e.id === existing.id ? result : e))
        : [result, ...prev.estimates],
      estimatorDraft: null,
    }));

    setSelectedEstimateId(result.id);
    return result;
  };

  const duplicateEstimate = (id: string): SavedEstimate | null => {
    const source = store.estimates.find((e) => e.id === id);
    if (!source) return null;
    const now = new Date().toISOString();
    const copy: SavedEstimate = {
      ...source,
      id: `est-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: generateNextProjectCode(store.estimates),
      name: `${source.name} (Copy)`,
      materialsSnapshot: source.materialsSnapshot.map((m) => ({ ...m })),
      labourSnapshot: source.labourSnapshot.map((l) => ({ ...l })),
      boqItems: source.boqItems.map((b, idx) => ({
        ...b,
        id: `boq-${Date.now()}-${idx}`,
      })),
      createdAt: now,
      updatedAt: now,
    };

    setStore((prev) => ({
      ...prev,
      estimates: [copy, ...prev.estimates],
    }));
    setSelectedEstimateId(copy.id);
    return copy;
  };

  const deleteEstimate = (id: string) => {
    setStore((prev) => {
      const next = prev.estimates.filter((e) => e.id !== id);
      if (selectedEstimateId === id) {
        setSelectedEstimateId(next[0]?.id ?? null);
      }
      const nextDraft =
        prev.estimatorDraft && prev.estimatorDraft.editingId === id
          ? null
          : prev.estimatorDraft;
      return { ...prev, estimates: next, estimatorDraft: nextDraft };
    });
  };

  const updateEstimateBoq = (id: string, boqItems: BOQLineItem[]) => {
    setStore((prev) => ({
      ...prev,
      estimates: prev.estimates.map((e) =>
        e.id === id ? { ...e, boqItems, updatedAt: new Date().toISOString() } : e
      ),
    }));
  };

  const attachCalculatorsToEstimate = (id: string) => {
    setStore((prev) => ({
      ...prev,
      estimates: prev.estimates.map((e) =>
        e.id === id
          ? {
              ...e,
              materialsSnapshot: prev.materials.map((m) => ({ ...m })),
              labourSnapshot: prev.labourCategories.map((l) => ({ ...l })),
              updatedAt: new Date().toISOString(),
            }
          : e
      ),
    }));
  };

  const updateMaterialItem = (
    key: MaterialKey,
    patch: Partial<Pick<MaterialItem, 'quantity' | 'rate'>>
  ) => {
    setStore((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.key === key
          ? {
              ...m,
              ...(typeof patch.quantity === 'number'
                ? { quantity: Math.max(0, patch.quantity) }
                : {}),
              ...(typeof patch.rate === 'number' ? { rate: Math.max(0, patch.rate) } : {}),
            }
          : m
      ),
    }));
  };

  const resetMaterials = () => {
    setStore((prev) => ({
      ...prev,
      materials: DEFAULT_MATERIALS.map((m) => ({ ...m })),
    }));
  };

  const updateLabourItem = (
    key: LabourKey,
    patch: Partial<Pick<LabourCategory, 'workers' | 'estimatedDays' | 'dailyRate'>>
  ) => {
    setStore((prev) => ({
      ...prev,
      labourCategories: prev.labourCategories.map((l) =>
        l.key === key
          ? {
              ...l,
              ...(typeof patch.workers === 'number'
                ? { workers: Math.max(0, patch.workers) }
                : {}),
              ...(typeof patch.estimatedDays === 'number'
                ? { estimatedDays: Math.max(0, patch.estimatedDays) }
                : {}),
              ...(typeof patch.dailyRate === 'number'
                ? { dailyRate: Math.max(0, patch.dailyRate) }
                : {}),
            }
          : l
      ),
    }));
  };

  const resetLabour = () => {
    setStore((prev) => ({
      ...prev,
      labourCategories: DEFAULT_LABOUR_CATEGORIES.map((l) => ({ ...l })),
    }));
  };

  // Clears current estimate draft and active Material/Labour calculators WITHOUT deleting saved projects
  const resetCurrentEstimateState = () => {
    setStore((prev) => ({
      ...prev,
      materials: DEFAULT_MATERIALS.map((m) => ({ ...m })),
      labourCategories: DEFAULT_LABOUR_CATEGORIES.map((l) => ({ ...l })),
      estimatorDraft: null,
    }));
  };

  // Wipes all local EstiBuild application data after explicit user confirmation
  const resetAllApplicationData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem('estibuild_theme');
      localStorage.removeItem('estibuild_theme_pref');
      localStorage.removeItem('buildcost_theme');
      localStorage.removeItem('buildcost_theme_pref');
    } catch {
      // Ignore storage errors
    }
    setThemePreference('system');
    setSelectedEstimateId(null);
    setStore(createEmptyWorkspace());
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    if (patch.themePreference) {
      setThemePreference(patch.themePreference);
    }
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const value = useMemo<AppContextValue>(
    () => ({
      activeRoute,
      navigate,
      selectedEstimateId,
      setSelectedEstimateId,
      estimates: store.estimates,
      materials: store.materials,
      labourCategories: store.labourCategories,
      settings: store.settings,
      estimatorDraft: store.estimatorDraft,
      setEstimatorDraft,
      saveEstimate,
      duplicateEstimate,
      deleteEstimate,
      updateEstimateBoq,
      attachCalculatorsToEstimate,
      updateMaterialItem,
      resetMaterials,
      updateLabourItem,
      resetLabour,
      resetCurrentEstimateState,
      resetAllApplicationData,
      updateSettings,
    }),
    [activeRoute, selectedEstimateId, store]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
