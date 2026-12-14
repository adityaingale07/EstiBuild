import type {
  AreaUnit,
  CostBreakdown,
  CurrencyCode,
  EstimationInput,
  LabourCategory,
  MaterialItem,
} from '../types/buildcost';

const SQFT_PER_SQM = 10.7639;

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; locale: string }> = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
};

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  compact = false
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const cfg = CURRENCY_CONFIG[currency];

  if (compact && Math.abs(safeAmount) >= 1_000_000) {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(safeAmount);
  }

  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_CONFIG[currency].symbol;
}

export function convertAreaFromSqFt(sqFt: number, unit: AreaUnit): number {
  if (!sqFt || sqFt <= 0) return 0;
  if (unit === 'sq.m') {
    return Math.round((sqFt / SQFT_PER_SQM) * 100) / 100;
  }
  return Math.round(sqFt * 100) / 100;
}

export function convertAreaToSqFt(value: number, unit: AreaUnit): number {
  if (!value || value <= 0) return 0;
  if (unit === 'sq.m') {
    return Math.round(value * SQFT_PER_SQM * 100) / 100;
  }
  return Math.round(value * 100) / 100;
}

export function formatArea(sqFt: number, unit: AreaUnit): string {
  const value = convertAreaFromSqFt(sqFt, unit);
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)} ${unit}`;
}

export function roundMoney(val: number): number {
  return Math.round((Number.isFinite(val) ? val : 0) * 100) / 100;
}

export interface EstimateSummary {
  effectiveCostPerSqFt: number;
  baseCost: number;
  taxAmount: number;
  contingencyAmount: number;
  totalEstimatedCost: number;
  breakdown: CostBreakdown;
}

/**
 * Pure deterministic estimate computation based strictly on user-entered inputs.
 * Zero hidden market rates or assumed multipliers are applied.
 */
export function calculateEstimate(input: EstimationInput): EstimateSummary {
  const builtUpSqFt = Math.max(0, input.builtUpAreaSqFt || 0);

  let baseCost = 0;
  let breakdown: CostBreakdown = {
    materials: 0,
    labour: 0,
    finishesAndMep: 0,
    siteAndStructure: 0,
  };

  if (input.calculationMethod === 'area_rate') {
    const rate = Math.max(0, input.costPerSqFt || 0);
    baseCost = roundMoney(builtUpSqFt * rate);
  } else {
    const materials = Math.max(0, input.materialsCost || 0);
    const labour = Math.max(0, input.labourCost || 0);
    const finishesAndMep = Math.max(0, input.finishesAndMepCost || 0);
    const siteAndStructure = Math.max(0, input.siteAndStructureCost || 0);
    breakdown = {
      materials,
      labour,
      finishesAndMep,
      siteAndStructure,
    };
    baseCost = roundMoney(materials + labour + finishesAndMep + siteAndStructure);
  }

  const taxPercent = Math.max(0, input.taxPercent || 0);
  const contingencyPercent = Math.max(0, input.contingencyPercent || 0);

  const taxAmount = roundMoney(baseCost * (taxPercent / 100));
  const contingencyAmount = roundMoney(baseCost * (contingencyPercent / 100));
  const totalEstimatedCost = roundMoney(baseCost + taxAmount + contingencyAmount);

  const effectiveCostPerSqFt =
    builtUpSqFt > 0 ? roundMoney(totalEstimatedCost / builtUpSqFt) : 0;

  return {
    effectiveCostPerSqFt,
    baseCost,
    taxAmount,
    contingencyAmount,
    totalEstimatedCost,
    breakdown,
  };
}

export function calculateMaterialsSubtotal(materials: MaterialItem[]) {
  return materials.map((item) => ({
    ...item,
    totalCost: roundMoney(Math.max(0, item.quantity) * Math.max(0, item.rate)),
  }));
}

export function calculateLabourSubtotal(labourCategories: LabourCategory[]) {
  return labourCategories.map((cat) => {
    const workers = Number.isFinite(cat.workers) ? Math.max(0, cat.workers) : 1;
    const days = Math.max(0, cat.estimatedDays || 0);
    const wage = Math.max(0, cat.dailyRate || 0);
    return {
      ...cat,
      workers,
      totalCost: roundMoney(workers * days * wage),
    };
  });
}

export function calculateCombinedWizardEstimate(params: {
  builtUpAreaSqFt: number;
  ratePerSqFt: number;
  finishesAndMepCost: number;
  siteAndStructureCost: number;
  materials: MaterialItem[];
  labour: LabourCategory[];
  taxPercent: number;
  contingencyPercent: number;
}) {
  const builtUpSqFt = Math.max(0, params.builtUpAreaSqFt || 0);
  const constructionAreaCost = roundMoney(builtUpSqFt * Math.max(0, params.ratePerSqFt || 0));
  const finishes = Math.max(0, params.finishesAndMepCost || 0);
  const site = Math.max(0, params.siteAndStructureCost || 0);
  const constructionExtrasCost = roundMoney(finishes + site);
  const constructionSubtotal = roundMoney(constructionAreaCost + constructionExtrasCost);

  const materialSubtotal = roundMoney(
    calculateMaterialsSubtotal(params.materials).reduce((s, m) => s + m.totalCost, 0)
  );
  const labourSubtotal = roundMoney(
    calculateLabourSubtotal(params.labour).reduce((s, l) => s + l.totalCost, 0)
  );

  const preTaxSubtotal = roundMoney(constructionSubtotal + materialSubtotal + labourSubtotal);
  const taxAmount = roundMoney(preTaxSubtotal * (Math.max(0, params.taxPercent || 0) / 100));
  const contingencyAmount = roundMoney(
    preTaxSubtotal * (Math.max(0, params.contingencyPercent || 0) / 100)
  );
  const totalEstimatedCost = roundMoney(preTaxSubtotal + taxAmount + contingencyAmount);
  const effectiveCostPerSqFt =
    builtUpSqFt > 0 ? roundMoney(totalEstimatedCost / builtUpSqFt) : 0;

  return {
    constructionAreaCost,
    constructionExtrasCost,
    constructionSubtotal,
    materialSubtotal,
    labourSubtotal,
    preTaxSubtotal,
    taxAmount,
    contingencyAmount,
    totalEstimatedCost,
    effectiveCostPerSqFt,
    calculatedAt: new Date().toISOString(),
  };
}
