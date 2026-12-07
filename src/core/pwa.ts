import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Capacitor } from '@capacitor/core';
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
export function usePWA(canUpdate: () => Promise<boolean>) {
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(
    () => matchMedia('(display-mode: standalone)').matches,
  );
  const [error, setError] = useState(''),
    [controlledReady, setControlledReady] = useState(false),
    [reloadNeeded, setReloadNeeded] = useState(false);
  const safe = useRef(canUpdate);
  safe.current = canUpdate;
  const requested = useRef(false);
  const blocked =
    'Salva le modifiche e termina ogni sessione, anche nelle altre schede, prima di aggiornare.';
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError: () =>
      setError(
        'Preparazione offline non riuscita. Riprova al prossimo avvio con una connessione attiva.',
      ),
    onNeedReload: () => {
      setReloadNeeded(true);
      // A controller change in another tab must never reload this tab implicitly.
      if (requested.current)
        void safe
          .current()
          .then((ok) => {
            if (ok && requested.current) location.reload();
            else {
              requested.current = false;
              setError(blocked);
            }
          })
          .catch(() => {
            requested.current = false;
            setError('Impossibile verificare il salvataggio. Riprova più tardi.');
          });
    },
  });
  useEffect(() => {
    if ('serviceWorker' in navigator)
      void navigator.serviceWorker.ready.then((reg) => {
        if (reg.active?.state === 'activated') setControlledReady(true);
      });
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallPrompt);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstall(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  // In the iOS app the web assets ship inside the binary: always offline, already installed.
  const native = Capacitor.isNativePlatform();
  return {
    offlineReady: native || offlineReady || controlledReady,
    needRefresh: !native && (needRefresh || reloadNeeded),
    error: native ? '' : error,
    installed: native || installed,
    native,
    canInstall: !!install,
    install: async () => {
      if (install) {
        await install.prompt();
        await install.userChoice;
        setInstall(null);
      }
    },
    update: async () => {
      try {
        if (!(await safe.current())) {
          setError(blocked);
          return;
        }
        requested.current = true;
        setError('');
        if (reloadNeeded) location.reload();
        else await updateServiceWorker(true);
      } catch {
        requested.current = false;
        setError('Aggiornamento non riuscito. I dati sono conservati: riprova.');
      }
    },
  };
}
export type PWAState = ReturnType<typeof usePWA>;
