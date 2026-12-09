import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Edit2,
  MoreHorizontal,
  RefreshCw,
  ShoppingCart,
  Check,
  Plus,
  FileSpreadsheet,
  Barcode,
  X,
  Package,
  Trash2,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { BatchItem } from '../../types';
import { formatDisplayId, deleteInventoryBatch, updateProductAndBatch } from '../../lib/supabase';
import { AddProductModal } from './AddProductModal';
import { EditBatchModal } from './EditBatchModal';
import { BulkUpdateModal } from '../inventory/BulkUpdateModal';
import { BarcodeDisplay } from '../common/BarcodeDisplay';

interface InventoryTableProps {
  items: BatchItem[];
  isLoading?: boolean;
  userId?: string;
  onRefresh?: () => void;
  onAddToCart?: (batch: BatchItem) => void;
  onBatchCreated?: (newBatch: any) => void;
  onBatchUpdated?: (updatedBatch: BatchItem) => void;
  onBatchDeleted?: (batchId: string) => void;
  onBulkImport?: (newBatches: BatchItem[]) => void;
  onBulkUpdateExisting?: (updatedInventory: BatchItem[]) => void;
}

export const InventoryTable: React.FC<InventoryTableProps> = ({
  items,
  isLoading = false,
  userId,
  onRefresh,
  onAddToCart,
  onBatchCreated,
  onBatchUpdated,
  onBatchDeleted,
  onBulkImport,
  onBulkUpdateExisting
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Running' | 'Active'>('All');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [addedBatchId, setAddedBatchId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [viewingBarcodeItem, setViewingBarcodeItem] = useState<BatchItem | null>(null);

  // Edit & Delete State
  const [editingBatch, setEditingBatch] = useState<BatchItem | null>(null);
  const [deletingBatch, setDeletingBatch] = useState<BatchItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isForeignKeyBlocked, setIsForeignKeyBlocked] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // Row 3-dots floating dropdown menu state (fixed coords prevent table overflow clipping)
  const [openMenuState, setOpenMenuState] = useState<{
    batch: BatchItem;
    top: number;
    right: number;
  } | null>(null);

  const batchControlRef = useRef<HTMLDivElement>(null);
  const rowMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (batchControlRef.current && !batchControlRef.current.contains(target)) {
        setIsDropdownOpen(false);
      }
      if (target?.closest('[data-row-menu-trigger="true"]')) {
        return;
      }
      if (rowMenuRef.current && !rowMenuRef.current.contains(target)) {
        setOpenMenuState(null);
      }
    };
    const handleScrollOrResize = () => {
      setOpenMenuState(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3000);
  };

  const filteredItems = items.filter(item => {
    if (statusFilter === 'All') return true;
    return item.status === statusFilter;
  });

  const handleQuickAdd = (batch: BatchItem) => {
    if (onAddToCart) {
      onAddToCart(batch);
      setAddedBatchId(batch.id);
      setTimeout(() => setAddedBatchId(null), 1200);
    }
  };

  const handleOpenRowMenu = (e: React.MouseEvent<HTMLButtonElement>, batch: BatchItem) => {
    e.stopPropagation();
    if (openMenuState?.batch.id === batch.id) {
      setOpenMenuState(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 88;
    const top =
      rect.bottom + 6 + menuHeight > window.innerHeight
        ? Math.max(12, rect.top - menuHeight - 6)
        : rect.bottom + 6;
    setOpenMenuState({
      batch,
      top,
      right: Math.max(12, window.innerWidth - rect.right)
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingBatch) return;
    setIsDeleting(true);
    setDeleteError(null);
    setIsForeignKeyBlocked(false);

    try {
      const res = await deleteInventoryBatch(deletingBatch.id, userId);
      if (!res.success) {
        setDeleteError(res.error || 'Failed to delete batch from Supabase.');
        setIsForeignKeyBlocked(Boolean(res.isForeignKeyError));
        return;
      }

      if (onBatchDeleted) onBatchDeleted(deletingBatch.id);
      showToast(`Batch "${deletingBatch.batchNo}" deleted.`);
      setDeletingBatch(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete batch.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMarkConsumed = async () => {
    if (!deletingBatch) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await updateProductAndBatch({
        batchId: deletingBatch.id,
        productId: deletingBatch.productId,
        name: deletingBatch.productName || deletingBatch.itemAndGrade,
        grade: deletingBatch.grade || '',
        batch_no: deletingBatch.batchNo,
        storage_location: deletingBatch.storageLocation,
        quantity_bags: 0,
        purchase_rate: deletingBatch.purchaseRate || 0,
        sale_price:
          deletingBatch.salePrice ??
          (deletingBatch.priceList.startsWith('PK')
            ? parseFloat(deletingBatch.priceList.replace(/[^0-9.]/g, '')) || 0
            : 0),
        expiry_date: deletingBatch.expiryDate || undefined,
        user_id: userId
      });

      if (!res.success) {
        setDeleteError(res.error || 'Failed to update batch status.');
        return;
      }

      if (onBatchUpdated) {
        onBatchUpdated({
          ...deletingBatch,
          quantityBags: 0,
          status: 'Consumed'
        });
      }
      showToast(`Batch "${deletingBatch.batchNo}" marked as Consumed (0 bags).`);
      setDeletingBatch(null);
      setIsForeignKeyBlocked(false);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to mark batch as consumed.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
        <div>
          <h3 className="text-base font-bold text-slateText-dark tracking-tight">
            Fertilizer Batch & Stock Inventory
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">FEFO tracked batches across multiple godowns with EAN-13 barcodes</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh from Supabase"
              className="p-1.5 rounded-lg border border-gray-200 text-slate-600 hover:text-forest-700 hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-forest-700' : ''}`} />
            </button>
          )}

          {/* Batch Control Dropdown */}
          <div className="relative" ref={batchControlRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-slate-700 hover:bg-gray-50 transition-colors"
            >
              <span>{statusFilter === 'All' ? 'Batch Control' : `${statusFilter} Batches`}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-1 w-36 bg-white border border-gray-100 rounded-xl shadow-lg py-1 z-20 text-xs">
                {(['All', 'Running', 'Active'] as const).map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setStatusFilter(f);
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-gray-50 ${
                      statusFilter === f ? 'font-bold text-forest-800 bg-forest-50/50' : 'text-slate-600'
                    }`}
                  >
                    {f === 'All' ? 'All Batches' : `${f} Only`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add Product Button (Saves to Supabase) */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold transition-all shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>

          {/* Bulk Item Update Button — Now persists to Supabase */}
          <button
            type="button"
            onClick={() => setIsBulkModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-forest-700 border border-emerald-200/60 text-xs font-semibold hover:bg-emerald-100 transition-colors shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-forest-700" />
            <span>Bulk Item Update</span>
          </button>
        </div>
      </div>

      {actionToast && (
        <div className="mx-5 mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto flex-1">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-xs gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-forest-600" />
            <span>Loading live inventory from Supabase...</span>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-gray-50/50">
                <th className="py-3 px-3 w-12 text-center">ID</th>
                <th className="py-3 px-4">Item & Grade</th>
                <th className="py-3 px-3">Batch No</th>
                <th className="py-3 px-3">Quantity (Bags)</th>
                <th className="py-3 px-3">Storage Location</th>
                <th className="py-3 px-3">Price List</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-slate-700 font-medium">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400 text-xs">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Package className="w-8 h-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">
                        {statusFilter !== 'All' ? `No batches matching status "${statusFilter}".` : 'No inventory batches registered yet.'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {statusFilter !== 'All' ? 'Try changing your status filter.' : 'Click "Add Product" to register your initial fertilizer stock.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((row, index) => {
                  const isRunning = row.status === 'Running' || row.status === 'Low Stock';
                  const isConsumedOrExpired = row.status === 'Consumed' || row.status === 'Expired';
                  const isAdded = addedBatchId === row.id;
                  const cleanDisplayId = formatDisplayId(row.id, index);

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3 px-3 text-center text-slate-400 font-mono text-[11px]">
                        {cleanDisplayId}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {row.itemAndGrade}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-mono font-semibold">
                        {row.batchNo}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-semibold ${row.quantityBags <= 15 ? 'text-amber-600' : 'text-slate-900'}`}>
                          {row.quantityBags}
                        </span>
                        <span className="text-slate-400 text-[11px] ml-1">bags</span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        {row.storageLocation}
                      </td>
                      <td className="py-3 px-3">
                        <span className={row.priceList.startsWith('PK') ? 'font-semibold text-slate-800' : 'text-slate-500'}>
                          {row.priceList}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isConsumedOrExpired ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            {row.status}
                          </span>
                        ) : isRunning ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/80 text-amber-800 border border-amber-200/50">
                            {row.status}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100/70 text-emerald-800 border border-emerald-200/50">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Add to POS cart */}
                          {onAddToCart && (
                            <button
                              type="button"
                              onClick={() => handleQuickAdd(row)}
                              title="Add to POS Cart"
                              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                                isAdded
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-emerald-50 text-forest-700 hover:bg-forest-700 hover:text-white border border-emerald-200/50'
                              }`}
                            >
                              {isAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          {/* View & Print Barcode Label */}
                          <button
                            type="button"
                            onClick={() => setViewingBarcodeItem(row)}
                            title="View / Print Scannable Barcode Label"
                            className="p-1 rounded-md hover:bg-gray-100 text-slate-400 hover:text-forest-800 transition-colors"
                          >
                            <Barcode className="w-4 h-4" />
                          </button>

                          {/* Edit Batch Pencil Button */}
                          <button
                            type="button"
                            onClick={() => setEditingBatch(row)}
                            title="Edit Batch & Product"
                            className="p-1 rounded hover:bg-emerald-50 text-slate-400 hover:text-forest-800 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Row Three Dots Menu Button */}
                          <button
                            type="button"
                            data-row-menu-trigger="true"
                            onClick={(e) => handleOpenRowMenu(e, row)}
                            title="More Options"
                            className={`p-1 rounded transition-colors ${
                              openMenuState?.batch.id === row.id
                                ? 'bg-gray-200 text-slate-900'
                                : 'hover:bg-gray-200 text-slate-400 hover:text-slate-800'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Table Footer */}
      <div className="p-3 border-t border-gray-100 bg-gray-50/40 flex items-center justify-between text-xs text-slate-500 px-4">
        <span>Showing {filteredItems.length} batches</span>
        <span className="text-[11px] text-slate-400">
          Total: {filteredItems.reduce((acc, curr) => acc + curr.quantityBags, 0)} bags in stock
        </span>
      </div>

      {/* Floating 3-Dots Row Action Menu (Portal ensures zero clipping by table overflow) */}
      {openMenuState &&
        createPortal(
          <div
            ref={rowMenuRef}
            style={{ top: openMenuState.top, right: openMenuState.right }}
            className="fixed w-40 bg-white border border-gray-200 rounded-xl shadow-2xl py-1.5 z-[9999] text-xs animate-in fade-in zoom-in-95"
          >
            <button
              type="button"
              onClick={() => {
                const b = openMenuState.batch;
                setOpenMenuState(null);
                setEditingBatch(b);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-gray-50 text-slate-700 font-semibold flex items-center gap-2 transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 text-forest-700" />
              <span>Edit Batch</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const b = openMenuState.batch;
                setOpenMenuState(null);
                setDeleteError(null);
                setIsForeignKeyBlocked(false);
                setDeletingBatch(b);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Delete Batch</span>
            </button>
          </div>,
          document.body
        )}

      {/* Add Product Modal */}
      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        userId={userId}
        onSuccess={(newBatch) => {
          if (onBatchCreated) onBatchCreated(newBatch);
          showToast(`Product batch "${newBatch?.batch_no || ''}" added to inventory.`);
        }}
      />

      {/* Edit Batch / Product Modal */}
      <EditBatchModal
        isOpen={Boolean(editingBatch)}
        batch={editingBatch}
        userId={userId}
        onClose={() => setEditingBatch(null)}
        onSuccess={(updatedBatch) => {
          if (onBatchUpdated) onBatchUpdated(updatedBatch);
          showToast(`Batch "${updatedBatch.batchNo}" updated in Supabase.`);
        }}
      />

      {/* Bulk Item Update Modal */}
      <BulkUpdateModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        inventory={items}
        userId={userId}
        onBulkImport={(newBatches) => {
          if (onBulkImport) onBulkImport(newBatches);
          showToast(`Imported ${newBatches.length} batch(es) to Supabase.`);
        }}
        onBulkUpdateExisting={(updatedInventory) => {
          if (onBulkUpdateExisting) onBulkUpdateExisting(updatedInventory);
          showToast('Bulk batch updates saved to Supabase.');
        }}
      />

      {/* Delete Batch Confirmation Modal */}
      {deletingBatch && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeletingBatch(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-base font-bold text-slate-900">Delete Inventory Batch?</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Are you sure you want to delete <strong className="text-slate-800">{deletingBatch.itemAndGrade}</strong> (Batch <span className="font-mono font-bold">{deletingBatch.batchNo}</span>, {deletingBatch.quantityBags} bags)? This action cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                {deleteError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 mt-5 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeletingBatch(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>

              {isForeignKeyBlocked ? (
                <button
                  type="button"
                  onClick={handleMarkConsumed}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {isDeleting ? 'Updating...' : 'Mark Consumed (0 Bags)'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete Batch'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Barcode Viewer / Printable Sticker Dialog */}
      {viewingBarcodeItem && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingBarcodeItem(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95 text-center flex flex-col items-center">
            <div className="w-full flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Scannable Barcode Label
              </span>
              <button
                type="button"
                onClick={() => setViewingBarcodeItem(null)}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4">
              <BarcodeDisplay
                barcode={viewingBarcodeItem.barcode || `8964${viewingBarcodeItem.batchNo.padEnd(9, '0').slice(0, 8)}`}
                productName={viewingBarcodeItem.itemAndGrade}
                batchNo={viewingBarcodeItem.batchNo}
                price={viewingBarcodeItem.priceList}
                width={260}
                height={60}
                showPrintAction={true}
              />
            </div>

            <button
              type="button"
              onClick={() => setViewingBarcodeItem(null)}
              className="w-full py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold text-xs transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
