import React, { useState } from 'react';
import { X, Monitor, Laptop, CheckCircle2, ArrowRight, Download, ExternalLink } from 'lucide-react';

interface DesktopInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlatform?: 'windows' | 'mac' | 'other';
}

export const DesktopInstallModal: React.FC<DesktopInstallModalProps> = ({
  isOpen,
  onClose,
  defaultPlatform = 'windows'
}) => {
  const [selectedOs, setSelectedOs] = useState<'windows' | 'mac'>(
    defaultPlatform === 'mac' ? 'mac' : 'windows'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-gray-200 overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#113E2C] text-emerald-300 flex items-center justify-center shadow-xs">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Install Kationic Desktop App
              </h3>
              <p className="text-xs text-slate-500">
                Run as a dedicated window on your counter laptop or PC
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs text-slate-700">
          {/* OS Switcher */}
          <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setSelectedOs('windows')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                selectedOs === 'windows'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Monitor className="w-3.5 h-3.5 text-[#113E2C]" />
              <span>Windows 10 / 11 (PC & Laptop)</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedOs('mac')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                selectedOs === 'mac'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Laptop className="w-3.5 h-3.5 text-[#113E2C]" />
              <span>macOS (MacBook & Mac)</span>
            </button>
          </div>

          {/* Instructions List */}
          <div className="space-y-3.5 pt-1">
            {selectedOs === 'windows' ? (
              <>
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-gray-200/80">
                  <span className="w-6 h-6 rounded-full bg-[#113E2C] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      Locate the Install Icon in your Browser Bar
                    </span>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                      In <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>, look at the right side of the address bar at the top of your screen. Click the small <strong>Install icon [⊕]</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-gray-200/80">
                  <span className="w-6 h-6 rounded-full bg-[#113E2C] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      Alternative: Use the Browser Menu
                    </span>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                      Click the three vertical dots (<strong>⋮</strong> in Chrome or <strong>…</strong> in Edge) at the top-right corner $\rightarrow$ select <strong>"Install Kationic..."</strong> or <strong>"Apps $\rightarrow$ Install this site as an app"</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/60">
                  <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <span className="font-bold text-emerald-950 block text-xs">
                      Instant Desktop Window & Taskbar Shortcut
                    </span>
                    <p className="text-emerald-900 text-[11px] mt-0.5 leading-relaxed">
                      Click <strong>"Install"</strong> in the pop-up. Kationic will immediately launch as its own clean standalone desktop application and pin to your Windows Taskbar for 1-click morning access.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-gray-200/80">
                  <span className="w-6 h-6 rounded-full bg-[#113E2C] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      In Chrome or Edge on macOS
                    </span>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                      Click the <strong>Install icon [⊕]</strong> on the right side of the URL bar, or choose <strong>Menu (⋮) $\rightarrow$ Install Kationic</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-gray-200/80">
                  <span className="w-6 h-6 rounded-full bg-[#113E2C] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      In Safari (macOS Sonoma or later)
                    </span>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                      Click <strong>File</strong> in the top menu bar $\rightarrow$ select <strong>"Add to Dock..."</strong> $\rightarrow$ click <strong>Add</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/60">
                  <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <span className="font-bold text-emerald-950 block text-xs">
                      Standalone Mac Application
                    </span>
                    <p className="text-emerald-900 text-[11px] mt-0.5 leading-relaxed">
                      Kationic appears in your Mac Dock and Applications folder with full offline shell support and no browser toolbars.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Quick Specifications */}
          <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/60 flex items-center justify-between text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Direct Hardware Scanner & Printer Integration
            </span>
            <span className="font-mono text-slate-400">PWA v1.0.0</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#113E2C] hover:bg-[#0c3626] active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
