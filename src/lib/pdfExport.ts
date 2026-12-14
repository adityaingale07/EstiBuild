import type {
  AreaUnit,
  CurrencyCode,
  LabourCategory,
  MaterialItem,
  SavedEstimate,
} from '../types/buildcost';
import {
  calculateLabourSubtotal,
  calculateMaterialsSubtotal,
  formatArea,
} from './calculations';

function formatPdfMoney(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);

  if (currency === 'INR') return `INR ${formatted}`;
  if (currency === 'EUR') return `EUR ${formatted}`;
  if (currency === 'GBP') return `GBP ${formatted}`;
  return `$${formatted}`;
}

export async function exportEstimateReportPdf(params: {
  estimate: SavedEstimate;
  materials: MaterialItem[];
  labour: LabourCategory[];
  materialsSourceLabel: string;
  labourSourceLabel: string;
  currency: CurrencyCode;
  areaUnit: AreaUnit;
}): Promise<void> {
  const {
    estimate,
    materials,
    labour,
    materialsSourceLabel,
    labourSourceLabel,
    currency,
    areaUnit,
  } = params;

  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;

  const getFinalY = () =>
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 180;

  const ensureSpace = (needed: number, currentY: number) => {
    if (currentY + needed > pageHeight - 50) {
      doc.addPage();
      return 48;
    }
    return currentY;
  };

  // Header band
  doc.setFillColor(38, 56, 47);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(247, 247, 243);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('ESTIBUILD', margin, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 210, 202);
  doc.text('PLAN. ESTIMATE. BUILD.  |  CONSTRUCTION COST ESTIMATE REPORT', margin, 56);
  doc.setTextColor(247, 247, 243);
  doc.text(`Ref: ${estimate.code}`, pageWidth - margin, 38, { align: 'right' });
  doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin, 54, {
    align: 'right',
  });

  // Project Summary Card
  doc.setFillColor(247, 247, 243);
  doc.setDrawColor(223, 223, 214);
  doc.roundedRect(margin, 102, pageWidth - margin * 2, 86, 4, 4, 'FD');

  doc.setTextColor(36, 41, 35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(estimate.name || 'Untitled Estimate', margin + 16, 124);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 96, 88);
  doc.text(
    `Type: ${estimate.category}   |   Quality: ${estimate.quality}   |   Structure: ${estimate.structuralSpec}`,
    margin + 16,
    144
  );
  doc.text(
    `Location: ${estimate.location || 'Not specified'}   |   Floors: ${estimate.floors}   |   Plot: ${formatArea(estimate.plotAreaSqFt, areaUnit)}   |   Built-up: ${formatArea(estimate.builtUpAreaSqFt, areaUnit)}`,
    margin + 16,
    160
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(38, 56, 47);
  doc.text(
    `Total Estimated Cost: ${formatPdfMoney(estimate.totalEstimatedCost, currency)}   (Method: ${estimate.calculationMethod === 'area_rate' ? 'Cost per area' : 'Itemized'})`,
    margin + 16,
    177
  );

  // Section 1: Cost Breakdown
  let y = 212;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(38, 56, 47);
  doc.text('1. Cost Breakdown Summary', margin, y);

  const computedBaseArea =
    estimate.calculationMethod === 'itemized'
      ? Math.max(
          0,
          estimate.baseCost -
            estimate.breakdown.materials -
            estimate.breakdown.labour -
            estimate.breakdown.finishesAndMep -
            estimate.breakdown.siteAndStructure
        )
      : estimate.baseCost;

  const costRows: string[][] =
    estimate.calculationMethod === 'itemized'
      ? [
          ...(computedBaseArea > 0
            ? [
                [
                  `Base Construction (${formatArea(estimate.builtUpAreaSqFt, areaUnit)} x entered rate)`,
                  formatPdfMoney(computedBaseArea, currency),
                ],
              ]
            : []),
          ['Materials', formatPdfMoney(estimate.breakdown.materials, currency)],
          ['Labour', formatPdfMoney(estimate.breakdown.labour, currency)],
          ['Finishes & MEP', formatPdfMoney(estimate.breakdown.finishesAndMep, currency)],
          ['Site & Structure', formatPdfMoney(estimate.breakdown.siteAndStructure, currency)],
        ]
      : [
          [
            `Base Construction (${formatArea(estimate.builtUpAreaSqFt, areaUnit)} x entered area rate)`,
            formatPdfMoney(estimate.baseCost, currency),
          ],
        ];

  costRows.push(
    ['Base Construction Subtotal', formatPdfMoney(estimate.baseCost, currency)],
    [`Taxes (${estimate.taxPercent}%)`, formatPdfMoney(estimate.taxAmount, currency)],
    [
      `Contingency (${estimate.contingencyPercent}%)`,
      formatPdfMoney(estimate.contingencyAmount, currency),
    ],
    ['Grand Total Estimate', formatPdfMoney(estimate.totalEstimatedCost, currency)]
  );

  autoTable(doc, {
    startY: y + 8,
    head: [['Component', 'Amount']],
    body: costRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [36, 41, 35],
      lineColor: [223, 223, 214],
      lineWidth: 0.6,
      cellPadding: 6,
    },
    headStyles: { fillColor: [38, 56, 47], textColor: [247, 247, 243], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'right', cellWidth: 140, fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  // Section 2: Material Breakdown
  const computedMaterials = calculateMaterialsSubtotal(materials);
  const materialsTotal = computedMaterials.reduce((s, m) => s + m.totalCost, 0);
  y = ensureSpace(130, getFinalY() + 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(38, 56, 47);
  doc.text(`2. Material Breakdown (${materialsSourceLabel})`, margin, y);

  autoTable(doc, {
    startY: y + 8,
    head: [['Material', 'Quantity', 'Unit', 'Unit Rate', 'Estimated Cost']],
    body: [
      ...computedMaterials.map((m) => [
        m.name,
        new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(m.quantity),
        m.unit,
        formatPdfMoney(m.rate, currency),
        formatPdfMoney(m.totalCost, currency),
      ]),
      ['Material Subtotal', '', '', '', formatPdfMoney(materialsTotal, currency)],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      textColor: [36, 41, 35],
      lineColor: [223, 223, 214],
      lineWidth: 0.6,
      cellPadding: 5.5,
    },
    headStyles: { fillColor: [83, 103, 90], textColor: [247, 247, 243], fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right', cellWidth: 65 },
      2: { halign: 'center', cellWidth: 50 },
      3: { halign: 'right', cellWidth: 85 },
      4: { halign: 'right', cellWidth: 95, fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  // Section 3: Labour Breakdown
  const computedLabour = calculateLabourSubtotal(labour);
  const labourTotal = computedLabour.reduce((s, l) => s + l.totalCost, 0);
  y = ensureSpace(130, getFinalY() + 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(38, 56, 47);
  doc.text(`3. Labour Breakdown (${labourSourceLabel})`, margin, y);

  autoTable(doc, {
    startY: y + 8,
    head: [['Trade', 'Workers', 'Working Days', 'Daily Wage', 'Estimated Cost']],
    body: [
      ...computedLabour.map((l) => [
        l.role,
        String(l.workers),
        new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(l.estimatedDays),
        formatPdfMoney(l.dailyRate, currency),
        formatPdfMoney(l.totalCost, currency),
      ]),
      ['Labour Subtotal', '', '', '', formatPdfMoney(labourTotal, currency)],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      textColor: [36, 41, 35],
      lineColor: [223, 223, 214],
      lineWidth: 0.6,
      cellPadding: 5.5,
    },
    headStyles: { fillColor: [161, 124, 82], textColor: [247, 247, 243], fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right', cellWidth: 58 },
      2: { halign: 'right', cellWidth: 74 },
      3: { halign: 'right', cellWidth: 88 },
      4: { halign: 'right', cellWidth: 96, fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  // Section 4: Optional BOQ Items
  if (estimate.boqItems.length > 0) {
    const boqSubtotal = estimate.boqItems.reduce((s, i) => s + i.quantity * i.rate, 0);
    y = ensureSpace(120, getFinalY() + 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(38, 56, 47);
    doc.text('4. Additional BOQ Line Items', margin, y);

    autoTable(doc, {
      startY: y + 8,
      head: [['Code', 'Description', 'Qty', 'Unit', 'Rate', 'Amount']],
      body: [
        ...estimate.boqItems.map((item) => [
          item.code,
          item.description || '—',
          new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(item.quantity),
          item.unit,
          formatPdfMoney(item.rate, currency),
          formatPdfMoney(item.quantity * item.rate, currency),
        ]),
        ['', 'BOQ Line Items Subtotal', '', '', '', formatPdfMoney(boqSubtotal, currency)],
      ],
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        textColor: [36, 41, 35],
        lineColor: [223, 223, 214],
        lineWidth: 0.6,
        cellPadding: 5,
      },
      headStyles: { fillColor: [38, 56, 47], textColor: [247, 247, 243], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 46 },
        2: { halign: 'right', cellWidth: 50 },
        3: { halign: 'center', cellWidth: 44 },
        4: { halign: 'right', cellWidth: 74 },
        5: { halign: 'right', cellWidth: 86, fontStyle: 'bold' },
      },
      margin: { left: margin, right: margin },
    });
  }

  // Assumptions & Disclaimer
  y = ensureSpace(70, getFinalY() + 22);
  doc.setFillColor(247, 247, 243);
  doc.setDrawColor(201, 201, 188);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 54, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(36, 41, 35);
  doc.text('Assumptions & Basis of Estimate', margin + 12, y + 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 96, 88);
  doc.text(
    'All figures are computed strictly from user-entered areas, unit rates, quantities, taxes, and contingencies.',
    margin + 12,
    y + 31
  );
  doc.text(
    'No hidden market rates are applied. Verify quantities against structural drawings and local supplier quotes.',
    margin + 12,
    y + 43
  );

  const safeSlug = (estimate.name || 'estimate')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`EstiBuild-Estimate-${safeSlug || 'report'}.pdf`);
}
