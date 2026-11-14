import jsPDF from 'jspdf';

export interface InvoicePrintData {
  invoiceNo: string;
  customerName: string;
  terminal: string;
  date: string;
  items: Array<{
    name: string;
    batchNo: string;
    bags: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  paidCash: number;
  creditAmount: number;
  paymentMode: 'Cash' | 'Credit' | 'Split';
}

export function generateInvoicePdf(data: InvoicePrintData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5', // Standard compact receipt format
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Load configured store info
  const shopName = localStorage.getItem('kationic_shop_name') || 'KATIONIC';
  const shopCity = localStorage.getItem('kationic_shop_city') || 'Main Market, Faisalabad';
  const shopPhone = localStorage.getItem('kationic_shop_phone') || '+92 300 1234567';
  const currency = localStorage.getItem('kationic_currency_symbol') || 'PKR';
  const receiptFooter = localStorage.getItem('kationic_receipt_footer') || 'Thank you for choosing Kationic. Verified Official Counter Invoice.';

  // 1. Forest Emerald Header Banner (#14533C)
  doc.setFillColor(20, 83, 60);
  doc.rect(0, 0, pageWidth, 26, 'F');

  // Brand Name & Tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(shopName.toUpperCase(), 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(209, 250, 229); // emerald-100
  doc.text('Fertilizer POS & Digital Khata SaaS', 14, 17);
  doc.text(`${shopCity} • Ph: ${shopPhone}`, 14, 22);

  // Invoice Number & Date on right
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`INVOICE: ${data.invoiceNo}`, pageWidth - 14, 11, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(209, 250, 229);
  doc.text(`Date: ${data.date}`, pageWidth - 14, 17, { align: 'right' });
  doc.text(`Terminal: ${data.terminal}`, pageWidth - 14, 22, { align: 'right' });

  // 2. Customer & Bill Meta
  doc.setTextColor(30, 41, 59); // slate-800
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To (Party):', 14, 34);
  doc.setFont('helvetica', 'normal');
  doc.text(data.customerName || 'Walk-in Customer (General Counter)', 44, 34);

  doc.setFont('helvetica', 'bold');
  doc.text('Payment Type:', pageWidth - 60, 34);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(data.paymentMode === 'Credit' ? 180 : 20, data.paymentMode === 'Credit' ? 83 : 83, data.paymentMode === 'Credit' ? 9 : 60);
  doc.text(data.paymentMode.toUpperCase(), pageWidth - 14, 34, { align: 'right' });

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(14, 38, pageWidth - 14, 38);

  // 3. Line Items Table Header
  doc.setFillColor(246, 248, 247); // soft sage #F6F8F7
  doc.rect(14, 40, pageWidth - 28, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.text('FERTILIZER ITEM & GRADE', 16, 45);
  doc.text('BATCH', 65, 45);
  doc.text('BAGS', 88, 45, { align: 'center' });
  doc.text('RATE (PKR)', 108, 45, { align: 'right' });
  doc.text('TOTAL (PKR)', pageWidth - 16, 45, { align: 'right' });

  // 4. Line Items Rows
  let y = 53;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  data.items.forEach((item) => {
    // Truncate name if too long for receipt width
    const cleanName = item.name.length > 26 ? item.name.slice(0, 24) + '...' : item.name;
    doc.text(cleanName, 16, y);
    doc.text(item.batchNo || '-', 65, y);
    doc.text(item.bags.toString(), 88, y, { align: 'center' });
    doc.text(item.unitPrice.toLocaleString(), 108, y, { align: 'right' });
    doc.text(item.lineTotal.toLocaleString(), pageWidth - 16, y, { align: 'right' });
    y += 7;
  });

  // Divider
  y = Math.max(y + 2, 85);
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, pageWidth - 14, y);
  y += 6;

  // 5. Financial Summary
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal Gross:', pageWidth - 65, y);
  doc.setTextColor(30, 41, 59);
  doc.text(`PKR ${data.subtotal.toLocaleString()}`, pageWidth - 16, y, { align: 'right' });
  y += 5;

  if (data.discount > 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('Discount Allowed:', pageWidth - 65, y);
    doc.setTextColor(217, 119, 6); // amber-600
    doc.text(`- PKR ${data.discount.toLocaleString()}`, pageWidth - 16, y, { align: 'right' });
    y += 5;
  }

  // Tax line (Default 0% as per user specification)
  doc.setTextColor(100, 116, 139);
  doc.text('GST / Sales Tax (0%):', pageWidth - 65, y);
  doc.setTextColor(30, 41, 59);
  doc.text('PKR 0', pageWidth - 16, y, { align: 'right' });
  y += 6;

  // Grand Total Pill
  doc.setFillColor(237, 249, 243); // emerald-50
  doc.rect(pageWidth - 70, y - 2, 56, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 83, 60); // Forest Emerald
  doc.text('NET TOTAL:', pageWidth - 65, y + 4);
  doc.text(`${currency} ${data.total.toLocaleString()}`, pageWidth - 16, y + 4, { align: 'right' });
  y += 14;

  // 6. Payment Allocation
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Payment Terms: ${data.paymentMode === 'Credit' ? 'Counter Credit Facility (Receivable)' : 'Cash Handover'}`, 14, y);

  if (data.creditAmount > 0) {
    doc.setTextColor(180, 83, 9);
    doc.text(`Added to Customer Credit: ${currency} ${data.creditAmount.toLocaleString()}`, 14, y + 5);
  }
  if (data.paidCash > 0) {
    doc.setTextColor(20, 83, 60);
    doc.text(`Received in Cash: ${currency} ${data.paidCash.toLocaleString()}`, 14, y + (data.creditAmount > 0 ? 10 : 5));
  }

  // 7. Security & Footer Note
  const footerY = pageHeight - 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, footerY - 4, pageWidth - 14, footerY - 4);

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(receiptFooter, pageWidth / 2, footerY, { align: 'center' });
  doc.text(`Security Auth: KAT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`, pageWidth / 2, footerY + 3.5, { align: 'center' });

  return doc;
}
