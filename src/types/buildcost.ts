export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | 'light' | 'dark';

export type PageRoute =
  | 'dashboard'
  | 'estimator'
  | 'materials'
  | 'labour'
  | 'projects'
  | 'reports'
  | 'settings';

export type BuildingCategory =
  | 'Residential'
  | 'Commercial'
  | 'Mixed-Use'
  | 'Institutional'
  | 'Industrial';

export type ConstructionQuality = 'Basic' | 'Standard' | 'Premium';

export type StructuralSpecification =
  | 'RCC Frame'
  | 'Load-Bearing Masonry'
  | 'Composite Steel-RCC'
  | 'Pre-Engineered Steel';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type AreaUnit = 'sq.ft' | 'sq.m';

export type MaterialKey = string;

export interface MaterialItem {
  key: MaterialKey;
  name: string;
  specification: string;
  unit: string;
  quantity: number;
  rate: number;
}

export type LabourKey = string;

export interface LabourCategory {
  key: LabourKey;
  role: string;
  description: string;
  workers: number;
  estimatedDays: number;
  dailyRate: number;
}

export interface BOQLineItem {
  id: string;
  code: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
}

export interface CostBreakdown {
  materials: number;
  labour: number;
  finishesAndMep: number;
  siteAndStructure: number;
}

export interface SavedEstimate {
  id: string;
  code: string;
  name: string;
  location: string;
  category: BuildingCategory;
  quality: ConstructionQuality;
  structuralSpec: StructuralSpecification;
  plotAreaSqFt: number;
  builtUpAreaSqFt: number;
  floors: number;
  calculationMethod: 'area_rate' | 'itemized';
  costPerSqFt: number;
  baseCost: number;
  taxPercent: number;
  contingencyPercent: number;
  taxAmount: number;
  contingencyAmount: number;
  totalEstimatedCost: number;
  breakdown: CostBreakdown;
  materialsSnapshot: MaterialItem[];
  labourSnapshot: LabourCategory[];
  boqItems: BOQLineItem[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WizardEstimateResult {
  constructionAreaCost: number;
  constructionExtrasCost: number;
  constructionSubtotal: number;
  materialSubtotal: number;
  labourSubtotal: number;
  preTaxSubtotal: number;
  taxAmount: number;
  contingencyAmount: number;
  totalEstimatedCost: number;
  effectiveCostPerSqFt: number;
  calculatedAt: string;
}

export interface EstimatorDraft {
  editingId: string; // 'new' or saved project id
  currentStep: 1 | 2 | 3 | 4 | 5;
  name: string;
  location: string;
  category: BuildingCategory;
  quality: ConstructionQuality;
  structuralSpec: StructuralSpecification;
  plotAreaDisplay: number;
  builtUpAreaDisplay: number;
  floors: number;
  ratePerArea: number;
  finishesAndMepCost: number;
  siteAndStructureCost: number;
  taxPercent: number;
  contingencyPercent: number;
  notes: string;
  materials: MaterialItem[];
  labour: LabourCategory[];
  calculatedResult: WizardEstimateResult | null;
  dirty: boolean;
}

export interface AppSettings {
  currency: CurrencyCode;
  areaUnit: AreaUnit;
  themePreference: ThemePreference;
  defaultTaxPercent: number;
  defaultContingencyPercent: number;
}

export interface EstimationInput {
  builtUpAreaSqFt: number;
  calculationMethod: 'area_rate' | 'itemized';
  costPerSqFt: number;
  materialsCost: number;
  labourCost: number;
  finishesAndMepCost: number;
  siteAndStructureCost: number;
  taxPercent: number;
  contingencyPercent: number;
}
