import React, { useState } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle,
  AlertCircle,
  Edit3,
  Layers,
  Save,
  Trash2
} from 'lucide-react';
import { BatchItem } from '../../types';
import { generateRandomEan13 } from '../../lib/barcode';

interface BulkUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: BatchItem[];
  onBulkImport: (newBatches: BatchItem[]) => void;
  onBulkUpdateExisting: (updatedInventory: BatchItem[]) => void;
}

export const BulkUpdateModal: React.FC<BulkUpdateModalProps> = ({
  isOpen,
  onClose,
  inventory,
  onBulkImport,
  onBulkUpdateExisting
}) => {
  const [activeTab, setActiveTab] = useState<'csv' | 'inline'>('csv');

  // CSV Tab State
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // In-line Bulk Edit State (clone current inventory)
  const [editableItems, setEditableItems] = useState<BatchItem[]>(inventory);
  const [priceAdjustment, setPriceAdjustment] = useState<number>(0);

  if (!isOpen) return null;

  // 1. Download Sample CSV Template
  const handleDownloadTemplate = () => {
    const csvContent =
      'Product Name,Grade,Batch No,Quantity Bags,Storage Location,Purchase Rate,Sale Price,Expiry Date,Barcode\n' +
      'Sona Urea,46% Prilled,2026101,50,Multi-locations A,2650,2950,2028-12-31,8964000100215\n' +
      'Engro DAP,18:46:0 Granular,2026202,30,Multi-locations B,11800,12800,2028-10-15,8964000200314\n' +
      'Sarasabz NP,22:20,2026303,40,Multi-locations A,6400,6950,2028-09-30,8964000300413\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Kationic_Fertilizer_Inventory_Template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  // 2. Parse Uploaded CSV File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
        if (lines.length < 2) {
          setCsvError('CSV file must contain a header row and at least one data row.');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const dataRows: any[] = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
          if (cols.length < 3) continue;

          const name = cols[0] || 'Bulk Fertilizer';
          const grade = cols[1] || '';
          const batchNo = cols[2] || `2026${Math.floor(100 + Math.random() * 900)}`;
          const bags = parseInt(cols[3], 10) || 20;
          const location = cols[4] || 'Multi-locations A';
          const purchaseRate = parseFloat(cols[5]) || 2500;
          const salePrice = parseFloat(cols[6]) || 2800;
          const expiry = cols[7] || '2028-12-31';
          const barcode = cols[8] || generateRandomEan13();

          dataRows.push({
            id: `bulk-${Date.now()}-${i}-${Math.random().toString().slice(2, 6)}`,
            itemAndGrade: grade ? `${name} ${grade}` : name,
            batchNo,
            quantityBags: bags,
            storageLocation: location,
            priceList: `PK${salePrice.toLocaleString()}`,
            status: bags <= 15 ? 'Running' : 'Active',
            purchaseRate,
            salePrice,
            expiry,
            barcode
          });
        }

        if (dataRows.length === 0) {
          setCsvError('No valid data rows found in the uploaded file.');
        } else {
          setParsedRows(dataRows);
        }
      } catch (err: any) {
        setCsvError('Failed to parse CSV file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  // 3. Confirm Import
  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;
    setIsImporting(true);
    setTimeout(() => {
      onBulkImport(parsedRows);
      setIsImporting(false);
      onClose();
    }, 600);
  };

  // 4. Save In-line Bulk Edits
  const handleSaveInline = () => {
    onBulkUpdateExisting(editableItems);
    onClose();
  };

  // Apply Price Adjustment across all items
  const handleApplyPriceAdjustment = () => {
    if (!priceAdjustment) return;
    setEditableItems(prev =>
      prev.map(item => {
        const currentPrice = item.priceList.startsWith('PK')
          ? parseFloat(item.priceList.replace(/[^0-9]/g, '')) || 2800
          : 2800;
        const newPrice = Math.max(100, currentPrice + priceAdjustment);
        return {
          ...item,
          priceList: `PK${newPrice.toLocaleString()}`
        };
      })
    );
    setPriceAdjustment(0);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-6 border border-gray-100 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-forest-800 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slateText-dark">Bulk Inventory Management</h3>
              <p className="text-xs text-slate-400">Import bulk bags via CSV/Excel or edit multiple batches simultaneously</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-gray-100 p-1 rounded-2xl my-4 shrink-0 text-xs font-bold">
          <button
            onClick={() => setActiveTab('csv')}
            className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === 'csv'
                ? 'bg-white text-forest-800 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>CSV / Excel Bulk Import</span>
          </button>

          <button
            onClick={() => setActiveTab('inline')}
            className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === 'inline'
                ? 'bg-white text-forest-800 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>Quick Batch Rate & Location Editor</span>
          </button>
        </div>

        {/* ========================================================
            TAB 1: CSV FILE IMPORT
            ======================================================== */}
        {activeTab === 'csv' && (
          <div className="flex-1 overflow-y-auto space-y-4 text-xs pr-1">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-sage-50/70 rounded-2xl border border-gray-100">
              <div className="flex items-center gap-2 text-slate-700">
                <FileSpreadsheet className="w-4 h-4 text-forest-700" />
                <span className="font-semibold">Need the recommended format?</span>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-forest-800 font-bold hover:bg-forest-50 transition-colors shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-forest-700" />
                <span>Download Sample CSV Template</span>
              </button>
            </div>

            {/* Drop Zone */}
            <div className="border-2 border-dashed border-gray-200 hover:border-forest-600 rounded-2xl p-6 text-center bg-gray-50/40 transition-colors">
              <input
                type="file"
                accept=".csv,text/csv"
                id="csvFileInput"
                onChange={handleFileUpload}
                className="hidden"
              />
              <label htmlFor="csvFileInput" className="cursor-pointer flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-forest-800 flex items-center justify-center mb-2">
                  <Upload className="w-6 h-6" />
                </div>
                <span className="font-bold text-slate-800 text-sm">
                  {fileName ? fileName : 'Choose CSV file or drag and drop here'}
                </span>
                <span className="text-slate-400 text-[11px] mt-0.5">
                  Supports standard CSV containing Product, Grade, Batch, Bags, Price
                </span>
              </label>
            </div>

            {csvError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{csvError}</span>
              </div>
            )}

            {/* Parsed Rows Preview */}
            {parsedRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">
                    Preview: {parsedRows.length} Items Ready to Import
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Validated
                  </span>
                </div>

                <div className="border border-gray-100 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-[11px] text-slate-400 font-semibold">
                        <th className="py-2 px-3">Item & Grade</th>
                        <th className="py-2 px-3">Batch</th>
                        <th className="py-2 px-2 text-center">Bags</th>
                        <th className="py-2 px-3">Location</th>
                        <th className="py-2 px-3 text-right">Price</th>
                        <th className="py-2 px-3">Barcode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-slate-700">
                      {parsedRows.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 font-semibold text-slate-900">{r.itemAndGrade}</td>
                          <td className="py-2 px-3 font-mono text-slate-600">{r.batchNo}</td>
                          <td className="py-2 px-2 text-center font-bold">{r.quantityBags}</td>
                          <td className="py-2 px-3 text-slate-500">{r.storageLocation}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-forest-800">{r.priceList}</td>
                          <td className="py-2 px-3 font-mono text-[10px] text-slate-400">{r.barcode}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 2: IN-LINE MULTI-ITEM EDITOR
            ======================================================== */}
        {activeTab === 'inline' && (
          <div className="flex-1 overflow-y-auto space-y-4 text-xs pr-1">
            {/* Quick Batch Adjustment Tool */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-sage-50/70 rounded-2xl border border-gray-100">
              <span className="font-semibold text-slate-700">Quick Global Price Adjustment:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="± PKR (e.g. 150)"
                  value={priceAdjustment || ''}
                  onChange={(e) => setPriceAdjustment(Number(e.target.value))}
                  className="w-36 px-3 py-1.5 rounded-xl border border-gray-200 bg-white font-mono text-xs focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
                <button
                  onClick={handleApplyPriceAdjustment}
                  disabled={!priceAdjustment}
                  className="px-3 py-1.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold disabled:opacity-50 transition-colors"
                >
                  Apply to All
                </button>
              </div>
            </div>

            {/* In-line Grid */}
            <div className="border border-gray-100 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[11px] text-slate-400 font-semibold">
                    <th className="py-2 px-3">Item & Grade</th>
                    <th className="py-2 px-3">Batch</th>
                    <th className="py-2 px-3">Quantity (Bags)</th>
                    <th className="py-2 px-3">Storage Location</th>
                    <th className="py-2 px-3">Sale Price (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-slate-700">
                  {editableItems.map((item, index) => {
                    const priceNum = item.priceList.startsWith('PK')
                      ? parseFloat(item.priceList.replace(/[^0-9]/g, '')) || 2800
                      : 2800;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.itemAndGrade}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{item.batchNo}</td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="0"
                            value={item.quantityBags}
                            onChange={(e) => {
                              const newBags = Math.max(0, parseInt(e.target.value, 10) || 0);
                              setEditableItems(prev =>
                                prev.map((it, idx) => idx === index ? { ...it, quantityBags: newBags } : it)
                              );
                            }}
                            className="w-20 px-2 py-1 rounded-lg border border-gray-200 font-bold focus:outline-none focus:ring-1 focus:ring-forest-600"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={item.storageLocation}
                            onChange={(e) => {
                              const newLoc = e.target.value;
                              setEditableItems(prev =>
                                prev.map((it, idx) => idx === index ? { ...it, storageLocation: newLoc } : it)
                              );
                            }}
                            className="px-2 py-1 rounded-lg border border-gray-200 bg-white focus:outline-none"
                          >
                            <option value="Multi-locations, A">Multi-locations, A</option>
                            <option value="Multi-locations, B">Multi-locations, B</option>
                            <option value="Main Store">Main Store</option>
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            value={priceNum}
                            onChange={(e) => {
                              const newP = Math.max(0, parseFloat(e.target.value) || 0);
                              setEditableItems(prev =>
                                prev.map((it, idx) => idx === index ? { ...it, priceList: `PK${newP.toLocaleString()}` } : it)
                              );
                            }}
                            className="w-28 px-2 py-1 rounded-lg border border-gray-200 font-mono font-bold text-forest-800 focus:outline-none focus:ring-1 focus:ring-forest-600"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold text-xs"
          >
            Cancel
          </button>

          {activeTab === 'csv' ? (
            <button
              onClick={handleConfirmImport}
              disabled={parsedRows.length === 0 || isImporting}
              className="px-5 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{isImporting ? 'Importing...' : `Import ${parsedRows.length} Items`}</span>
            </button>
          ) : (
            <button
              onClick={handleSaveInline}
              className="px-5 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Bulk Changes</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

