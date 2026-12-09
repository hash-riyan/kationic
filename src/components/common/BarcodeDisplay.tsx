import React, { useRef } from 'react';
import { generateBarcodeSvgElements } from '../../lib/barcode';
import { Printer, Copy, Check } from 'lucide-react';

interface BarcodeDisplayProps {
  barcode: string;
  productName?: string;
  batchNo?: string;
  price?: number | string;
  width?: number;
  height?: number;
  showDetails?: boolean;
  showPrintAction?: boolean;
  className?: string;
}

export const BarcodeDisplay: React.FC<BarcodeDisplayProps> = ({
  barcode,
  productName,
  batchNo,
  price,
  width = 220,
  height = 54,
  showDetails = true,
  showPrintAction = false,
  className = ''
}) => {
  const [copied, setCopied] = React.useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { rects, barcodeText } = generateBarcodeSvgElements(barcode, width, height);

  const formattedDisplay = `${barcodeText.slice(0, 1)} ${barcodeText.slice(1, 7)} ${barcodeText.slice(7, 13)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(barcodeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=450,height=400');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Barcode - ${barcodeText}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; margin: 20px; }
            .label-box { border: 2px dashed #333; border-radius: 8px; padding: 16px; display: inline-block; }
            .name { font-weight: bold; font-size: 16px; margin-bottom: 4px; }
            .batch { font-size: 12px; color: #555; margin-bottom: 8px; }
            .price { font-size: 16px; font-weight: 800; color: #14533C; margin-top: 6px; }
            .digits { font-family: monospace; font-size: 14px; letter-spacing: 2px; margin-top: 4px; }
            svg { margin: 0 auto; display: block; }
          </style>
        </head>
        <body>
          <div class="label-box">
            ${productName ? `<div class="name">${productName}</div>` : ''}
            ${batchNo ? `<div class="batch">Batch: ${batchNo}</div>` : ''}
            <svg width="${width}" height="${height + 10}" viewBox="0 0 ${width} ${height + 10}">
              ${rects.map(r => `<rect x="${r.x}" y="0" width="${r.width}" height="${r.height}" fill="#000" />`).join('')}
            </svg>
            <div class="digits">${formattedDisplay}</div>
            ${price ? `<div class="price">Rs. ${typeof price === 'number' ? price.toLocaleString() : price}</div>` : ''}
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div
      ref={containerRef}
      className={`inline-flex flex-col items-center bg-white p-3 rounded-xl border border-gray-200/90 shadow-2xs ${className}`}
    >
      {showDetails && productName && (
        <span className="text-xs font-bold text-slate-800 tracking-tight text-center max-w-[220px] truncate mb-1">
          {productName}
        </span>
      )}

      {/* Scannable Vector SVG Barcode */}
      <div className="bg-white p-1 rounded">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
        >
          {rects.map((r, i) => (
            <rect
              key={i}
              x={r.x}
              y={0}
              width={r.width}
              height={r.height}
              fill="#0F172A"
            />
          ))}
        </svg>
      </div>

      {/* Human Readable EAN-13 Digits */}
      <div className="flex items-center justify-between w-full mt-1.5 px-2">
        <span className="font-mono text-xs font-bold text-slate-700 tracking-wider">
          {formattedDisplay}
        </span>

        <button
          onClick={handleCopy}
          title="Copy Barcode"
          className="text-slate-400 hover:text-forest-700 p-0.5 rounded transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showDetails && (batchNo || price) && (
        <div className="flex items-center justify-between w-full mt-1 pt-1 border-t border-gray-100 text-[10px] text-slate-500">
          {batchNo && <span>Batch: <strong className="text-slate-700 font-mono">{batchNo}</strong></span>}
          {price && (
            <span className="text-forest-800 font-bold ml-auto">
              Rs. {typeof price === 'number' ? price.toLocaleString() : price}
            </span>
          )}
        </div>
      )}

      {showPrintAction && (
        <button
          onClick={handlePrint}
          className="mt-2 w-full py-1 px-2 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-800 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors border border-forest-200/50"
        >
          <Printer className="w-3.5 h-3.5 text-forest-700" />
          <span>Print Sticker Label</span>
        </button>
      )}
    </div>
  );
};

