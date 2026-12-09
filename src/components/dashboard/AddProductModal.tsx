import React, { useState, useEffect } from 'react';
import { X, Plus, PackagePlus, AlertCircle, RefreshCw, CheckCircle } from 'lucide-react';
import { createProductAndBatch } from '../../lib/supabase';
import { generateRandomEan13 } from '../../lib/barcode';
import { BarcodeDisplay } from '../common/BarcodeDisplay';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newBatch: any) => void;
  userId?: string;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  userId
}) => {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [category] = useState('Nitrogenous');
  const [batchNo, setBatchNo] = useState('');
  const [storageLocation, setStorageLocation] = useState('Main Store');
  const [quantityBags, setQuantityBags] = useState<number | ''>('');
  const [purchaseRate, setPurchaseRate] = useState<number | ''>('');
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [expiryDate, setExpiryDate] = useState('');
  const [barcode, setBarcode] = useState(() => generateRandomEan13());

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdBatch, setCreatedBatch] = useState<any | null>(null);

  // Always reset all modal fields to clean empty/defaults every time + Add Product opens
  useEffect(() => {
    if (isOpen) {
      setName('');
      setGrade('');
      setBatchNo('');
      setStorageLocation('Main Store');
      setQuantityBags('');
      setPurchaseRate('');
      setSalePrice('');
      setExpiryDate('');
      setBarcode(generateRandomEan13());
      setCreatedBatch(null);
      setErrorMsg(null);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRegenerateBarcode = () => {
    setBarcode(generateRandomEan13());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !batchNo.trim()) {
      setErrorMsg('Please specify product name and batch number.');
      return;
    }
    if (quantityBags === '' || Number(quantityBags) <= 0) {
      setErrorMsg('Please enter a valid quantity in bags.');
      return;
    }
    if (purchaseRate === '' || salePrice === '') {
      setErrorMsg('Please enter both purchase rate and sale price.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await createProductAndBatch({
        name: name.trim(),
        grade: grade.trim(),
        category,
        barcode: barcode.trim() || generateRandomEan13(),
        batch_no: batchNo.trim(),
        storage_location: storageLocation,
        quantity_bags: Number(quantityBags),
        purchase_rate: Number(purchaseRate),
        sale_price: Number(salePrice),
        expiry_date: expiryDate,
        user_id: userId
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to save product to Supabase.');
      } else {
        const fullBatch = {
          ...res.data,
          name: grade.trim() ? `${name.trim()} ${grade.trim()}` : name.trim(),
          barcode: res.data?.products?.barcode || barcode
        };
        setCreatedBatch(fullBatch);
        onSuccess(fullBatch);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred while saving.');
    } finally {
      setLoading(false);
    }
  };

  const handleDone = () => {
    setCreatedBatch(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          createdBatch ? handleDone() : onClose();
        }
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slateText-dark">
                {createdBatch ? 'Batch Successfully Created!' : 'Add New Fertilizer Batch'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {createdBatch ? 'Scannable EAN-13 barcode generated' : 'Creates product catalog item & FEFO batch'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={createdBatch ? handleDone : onClose}
            className="p-1 rounded-lg hover:bg-gray-100 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="my-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* If created, display success and printable barcode */}
        {createdBatch ? (
          <div className="py-4 flex flex-col items-center space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-forest-800 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>

            <div>
              <h4 className="text-base font-black text-slate-900">{createdBatch.name || name}</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Batch: <strong className="font-mono text-slate-800">{batchNo}</strong> • {quantityBags} bags added
              </p>
            </div>

            {/* Scannable Barcode Display Card */}
            <BarcodeDisplay
              barcode={barcode}
              productName={createdBatch.name || name}
              batchNo={batchNo}
              price={Number(salePrice) || 0}
              width={260}
              height={60}
              showPrintAction={true}
            />

            <button
              type="button"
              onClick={handleDone}
              className="w-full py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs shadow-sm transition-colors"
            >
              Done & Return to Inventory
            </button>
          </div>
        ) : (
          /* Input Form */
          <form onSubmit={handleSubmit} className="space-y-3 mt-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sona Urea, Engro DAP"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade / Formulation</label>
                <input
                  type="text"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="e.g. 46% N, 18:46:0"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch No</label>
                <input
                  type="text"
                  required
                  value={batchNo}
                  onChange={(e) => setBatchNo(e.target.value)}
                  placeholder="e.g. 2026101"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity (Bags)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantityBags}
                  onChange={(e) => setQuantityBags(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 50"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Storage Location</label>
                <select
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 bg-white"
                >
                  <option value="Main Store">Main Store</option>
                  <option value="Multi-locations, A">Multi-locations A</option>
                  <option value="Multi-locations, B">Multi-locations B</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Purchase Rate (PKR/bag)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={purchaseRate}
                  onChange={(e) => setPurchaseRate(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 2500"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sale Price (PKR/bag)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 2800"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-semibold text-forest-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expiry Date (FEFO)</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Auto EAN-13 Barcode</label>
                  <button
                    type="button"
                    onClick={handleRegenerateBarcode}
                    title="Regenerate Barcode"
                    className="text-[10px] text-forest-700 hover:text-forest-900 font-bold flex items-center gap-0.5"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Regen</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono font-bold"
                />
              </div>
            </div>

            {/* Live Scannable Barcode Vector Preview */}
            <div className="p-3 bg-gray-50/70 rounded-2xl border border-gray-100 flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Live Scannable Barcode Preview (EAN-13)
              </span>
              <BarcodeDisplay
                barcode={barcode}
                productName={name ? (grade ? `${name} ${grade}` : name) : 'Fertilizer Product'}
                batchNo={batchNo || '000000'}
                price={Number(salePrice) || 0}
                width={220}
                height={46}
                showDetails={false}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{loading ? 'Saving...' : 'Add to Inventory'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
