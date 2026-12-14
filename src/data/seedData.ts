import type { AppSettings, LabourCategory, MaterialItem } from '../types/buildcost';

export const DEFAULT_MATERIALS: MaterialItem[] = [
  {
    key: 'cement',
    name: 'Cement',
    specification: 'OPC / PPC structural cement bags (50 kg)',
    unit: 'bags',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'sand',
    name: 'Sand',
    specification: 'River or M-sand for masonry and plaster',
    unit: 'cu.ft',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'aggregate',
    name: 'Aggregate',
    specification: 'Crushed stone aggregate (10 mm / 20 mm)',
    unit: 'cu.ft',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'steel',
    name: 'Steel',
    specification: 'TMT reinforcement steel bars',
    unit: 'kg',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'bricks',
    name: 'Bricks',
    specification: 'Clay bricks, fly-ash bricks, or AAC blocks',
    unit: 'nos',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'paint',
    name: 'Paint',
    specification: 'Interior / exterior primer and emulsion paint',
    unit: 'litres',
    quantity: 0,
    rate: 0,
  },
  {
    key: 'tiles',
    name: 'Tiles',
    specification: 'Flooring and wall finish tiles',
    unit: 'sq.ft',
    quantity: 0,
    rate: 0,
  },
];

export const DEFAULT_LABOUR_CATEGORIES: LabourCategory[] = [
  {
    key: 'mason',
    role: 'Mason',
    description: 'Brickwork, blockwork, plastering, and concrete finishing',
    workers: 1,
    estimatedDays: 0,
    dailyRate: 0,
  },
  {
    key: 'helper',
    role: 'Helper',
    description: 'Material handling, curing, mixing, and general site support',
    workers: 1,
    estimatedDays: 0,
    dailyRate: 0,
  },
  {
    key: 'electrician',
    role: 'Electrician',
    description: 'Conduit routing, wiring, DB panels, and fixtures',
    workers: 1,
    estimatedDays: 0,
    dailyRate: 0,
  },
  {
    key: 'plumber',
    role: 'Plumber',
    description: 'Water supply lines, drainage, and sanitary installation',
    workers: 1,
    estimatedDays: 0,
    dailyRate: 0,
  },
  {
    key: 'painter',
    role: 'Painter',
    description: 'Putty, primer, and interior/exterior surface coatings',
    workers: 1,
    estimatedDays: 0,
    dailyRate: 0,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'INR',
  areaUnit: 'sq.ft',
  themePreference: 'system',
  defaultTaxPercent: 0,
  defaultContingencyPercent: 0,
};
