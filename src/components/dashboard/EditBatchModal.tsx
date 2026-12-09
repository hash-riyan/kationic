import React, { useState, useEffect } from 'react';
import { X, Save, Edit2, AlertCircle, RefreshCw } from 'lucide-react';
import { BatchItem } from '../../types';
import { updateProductAndBatch } from '../../lib/supabase';
import { generateRandomEan13 } from '../../lib/barcode';

interface EditBatchModalProps {
  isOpen: boolean;
  batch: BatchItem | null;
  onClose: () => void;
  onSuccess: (updatedBatch: BatchItem) => void;
  userId?: string;
}

const DEFAULT_LOCATIONS = ['Main Store', 'Multi-locations, A', 'Multi-locations, B'];

export const EditBatchModal: React.FC<EditBatchModalProps> = ({
  isOpen,
  batch,
  onClose,
  onSuccess,
  userId
}) => {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [quantityBags, setQuantityBags] = useState<number>(0);
  const [storageLocation, setStorageLocation] = useState('Main Store');
  const [purchaseRate, setPurchaseRate] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number>(0);
  const [expiryDate, setExpiryDate] = useState('');
  const [barcode, setBarcode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && batch) {
      setName(batch.productName || batch.itemAndGrade || '');
      setGrade(batch.grade || '');
      setBatchNo(batch.batchNo || '');
      setQuantityBags(batch.quantityBags ?? 0);
      setStorageLocation(batch.storageLocation || 'Main Store');

      const parsedSale =
        batch.salePrice ??
        (batch.priceList?.startsWith('PK')
          ? parseFloat(batch.priceList.replace(/[^0-9.]/g, '')) || 0
          : 0);

      setSalePrice(parsedSale);
      setPurchaseRate(batch.purchaseRate ?? Math.round(parsedSale * 0.88));
      setExpiryDate(batch.expiryDate ? batch.expiryDate.split('T')[0] : '');
      setBarcode(batch.barcode || `8964${(batch.batchNo || '00000000').padEnd(9, '0').slice(0, 8)}`);
      setErrorMsg(null);
    }
  }, [isOpen, batch]);

  if (!isOpen || !batch) return null;

  const locationOptions = DEFAULT_LOCATIONS.includes(storageLocation)
    ? DEFAULT_LOCATIONS
    : [storageLocation, ...DEFAULT_LOCATIONS];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !batchNo.trim()) {
      setErrorMsg('Please specify product name and batch number.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await updateProductAndBatch({
        batchId: batch.id,
        productId: batch.productId,
        name: name.trim(),
        grade: grade.trim(),
        barcode: barcode.trim() || undefined,
        batch_no: batchNo.trim(),
        storage_location: storageLocation,
        quantity_bags: Math.max(0, Number(quantityBags)),
        purchase_rate: Math.max(0, Number(purchaseRate)),
        sale_price: Math.max(0, Number(salePrice)),
        expiry_date: expiryDate || undefined,
        user_id: userId
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to update batch in Supabase.');
        return;
      }

      const d = res.data;
      const updatedItem: BatchItem = {
        id: d?.id || batch.id,
        productId: d?.product_id || batch.productId,
        productName: d?.products?.name || name.trim(),
        grade: d?.products?.grade ?? grade.trim(),
        itemAndGrade: grade.trim() ? `${name.trim()} ${grade.trim()}` : name.trim(),
        batchNo: d?.batch_no || batchNo.trim(),
        quantityBags: d?.quantity_bags ?? Number(quantityBags),
        storageLocation: d?.storage_location || storageLocation,
        purchaseRate: d?.purchase_rate ?? Number(purchaseRate),
        salePrice: d?.sale_price ?? Number(salePrice),
        expiryDate: d?.expiry_date || expiryDate || '',
        barcode: d?.products?.barcode || barcode.trim() || batch.barcode,
        priceList: Number(salePrice) > 0 ? `PK${Number(salePrice).toLocaleString()}` : 'Price List',
        status:
          d?.status ||
          (Number(quantityBags) <= 0 ? 'Consumed' : Number(quantityBags) <= 15 ? 'Running' : 'Active')
      };

      onSuccess(updatedItem);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred while updating.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
              <Edit2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slateText-dark">Edit Fertilizer Batch & Product</h3>
              <p className="text-[11px] text-slate-400">Updates batch inventory & product catalog in Supabase</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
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

        <form onSubmit={handleSubmit} className="space-y-3 mt-4 text-xs">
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
                className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Quantity (Bags)</label>
              <input
                type="number"
                min="0"
                required
                value={quantityBags}
                onChange={(e) => setQuantityBags(Number(e.target.value))}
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
                {locationOptions.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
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
                onChange={(e) => setPurchaseRate(Number(e.target.value))}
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
                onChange={(e) => setSalePrice(Number(e.target.value))}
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
                <label className="font-semibold text-slate-700">EAN-13 Barcode</label>
                <button
                  type="button"
                  onClick={() => setBarcode(generateRandomEan13())}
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

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Updating...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
