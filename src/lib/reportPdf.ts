import jsPDF from 'jspdf';
import { BatchItem } from '../types';
import { CustomerItem } from '../data/mockData';

export interface ReportPdfData {
  reportDate: string;
  todaySalesAmount: number;
  todayCashCollected: number;
  todayCreditSales: number;
  totalMarketCredit: number;
  lowStockItems: BatchItem[];
  customers: CustomerItem[];
  shopName?: string;
  shopCity?: string;
  shopPhone?: string;
  currencySymbol?: string;
}

export function generateDailyLedgerPdf(data: ReportPdfData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const currency = data.currencySymbol || 'PKR';
  const shop = data.shopName || 'Kationic Fertilizer Agency';

  // 1. Forest Emerald Header Banner (#14533C)
  doc.setFillColor(20, 83, 60);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand & Report Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('KATIONIC ENTERPRISE', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(209, 250, 229);
  doc.text(`${shop} • ${data.shopCity || 'Main Warehouse'} • Ph: ${data.shopPhone || '+92 300 1234567'}`, 14, 18);
  doc.text('Daily Ledger & MIS Executive Audit Statement', 14, 23);

  // Date on right
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('OFFICIAL AUDIT REPORT', pageWidth - 14, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(209, 250, 229);
  doc.text(`Audit Date: ${data.reportDate}`, pageWidth - 14, 18, { align: 'right' });
  doc.text(`Generated: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, pageWidth - 14, 23, { align: 'right' });

  // 2. Executive Financial Summary Section
  let y = 38;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. EXECUTIVE FINANCIAL POSITION & CASH FLOW', 14, y);
  y += 5;

  // 4 Financial Summary Cards
  const cardWidth = (pageWidth - 28 - 9) / 4;
  const cardHeight = 18;

  const summaryCards = [
    { title: 'Cash In-Hand', amount: `${currency} ${data.todayCashCollected.toLocaleString()}`, color: [237, 249, 243] },
    { title: 'Credit Extended', amount: `${currency} ${data.todayCreditSales.toLocaleString()}`, color: [254, 243, 199] },
    { title: 'Total Turnover', amount: `${currency} ${data.todaySalesAmount.toLocaleString()}`, color: [241, 245, 249] },
    { title: 'Market Credit Cap', amount: `${currency} ${data.totalMarketCredit.toLocaleString()}`, color: [254, 226, 226] },
  ];

  summaryCards.forEach((c, idx) => {
    const x = 14 + idx * (cardWidth + 3);
    doc.setFillColor(c.color[0], c.color[1], c.color[2]);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(c.title.toUpperCase(), x + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(c.amount, x + 3, y + 12);
  });

  y += cardHeight + 10;

  // 3. Low Stock & Critical Replenishment Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('2. INVENTORY REPLENISHMENT & STOCKOUT AUDIT (<= 15 BAGS)', 14, y);
  y += 5;

  // Table Header
  doc.setFillColor(246, 248, 247);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.text('ITEM & GRADE', 16, y + 4.5);
  doc.text('BATCH NO', 85, y + 4.5);
  doc.text('LOCATION', 115, y + 4.5);
  doc.text('STOCK (BAGS)', 150, y + 4.5, { align: 'center' });
  doc.text('RATE (PKR)', pageWidth - 16, y + 4.5, { align: 'right' });
  y += 7;

  // Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);

  if (data.lowStockItems.length === 0) {
    doc.text('All fertilizer batches are within safe operating levels (> 15 bags).', 16, y + 5);
    y += 10;
  } else {
    data.lowStockItems.forEach((item) => {
      doc.text(item.itemAndGrade, 16, y + 4.5);
      doc.text(item.batchNo || '-', 85, y + 4.5);
      doc.text(item.storageLocation || 'Main Warehouse', 115, y + 4.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(item.quantityBags <= 5 ? 225 : 180, item.quantityBags <= 5 ? 29 : 83, item.quantityBags <= 5 ? 72 : 9);
      doc.text(`${item.quantityBags} bags`, 150, y + 4.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(item.priceList, pageWidth - 16, y + 4.5, { align: 'right' });

      doc.setDrawColor(241, 245, 249);
      doc.line(14, y + 6.5, pageWidth - 14, y + 6.5);
      y += 6.5;
    });
  }

  y += 6;

  // 4. Receivables Ledger Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('3. TOP OUTSTANDING CREDIT ACCOUNTS', 14, y);
  y += 5;

  doc.setFillColor(246, 248, 247);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.text('PARTY / FARMER NAME', 16, y + 4.5);
  doc.text('VILLAGE / TEHSIL', 85, y + 4.5);
  doc.text('CONTACT PHONE', 130, y + 4.5);
  doc.text('OUTSTANDING BALANCE', pageWidth - 16, y + 4.5, { align: 'right' });
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);

  const topDebtors = data.customers
    .filter(c => c.currentBalance > 0)
    .sort((a, b) => b.currentBalance - a.currentBalance)
    .slice(0, 6);

  topDebtors.forEach((cust) => {
    doc.text(cust.name, 16, y + 4.5);
    doc.text(cust.village || 'Local Area', 85, y + 4.5);
    doc.text(`+${cust.phone}`, 130, y + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text(`${currency} ${cust.currentBalance.toLocaleString()}`, pageWidth - 16, y + 4.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);

    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 6.5, pageWidth - 14, y + 6.5);
    y += 6.5;
  });

  // 5. Verification & Signature Footer
  const footerY = pageHeight - 22;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, footerY - 5, pageWidth - 14, footerY - 5);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Certified by Store Manager: ______________________', 14, footerY);
  doc.text('Accountant Signature: ______________________', pageWidth / 2, footerY);
  doc.text(`Kationic Security Verification: #KAT-${Date.now().toString().slice(-6)}`, pageWidth - 14, footerY, { align: 'right' });

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('System Generated Report. Strictly Confidential. © Kationic SaaS Platforms.', pageWidth / 2, footerY + 6, { align: 'center' });

  return doc;
}

