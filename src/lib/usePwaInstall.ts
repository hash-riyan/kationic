import { useState, useEffect } from 'react';

export interface PwaInstallState {
  isInstallable: boolean;
  isInstalled: boolean;
  platform: 'windows' | 'mac' | 'other';
  promptInstall: () => Promise<boolean>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [platform, setPlatform] = useState<'windows' | 'mac' | 'other'>('windows');

  useEffect(() => {
    // Detect OS platform for tailored instructions
    if (typeof window !== 'undefined') {
      const userAgent = window.navigator.userAgent.toLowerCase();
      if (userAgent.includes('mac')) {
        setPlatform('mac');
      } else if (userAgent.includes('win')) {
        setPlatform('windows');
      } else {
        setPlatform('other');
      }

      // Check if already running in standalone PWA mode
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true;
      if (isStandalone) {
        setIsInstalled(true);
      }

      // Check for prompt already captured before React mounted (early index.html capture)
      const earlyPrompt = (window as any).__kationicDeferredInstallPrompt;
      if (earlyPrompt) {
        setDeferredPrompt(earlyPrompt);
        // Clear it so we don't re-read a stale reference
        (window as any).__kationicDeferredInstallPrompt = null;
      }
    }

    // Capture beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return true;
      }
      return false;
    }
    // Return false to indicate fallback modal/instructions should be displayed
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    platform,
    promptInstall
  };
}
