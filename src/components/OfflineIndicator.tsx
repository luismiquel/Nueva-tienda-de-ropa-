import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 border border-amber-300 bg-[#24091D] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-300" />
      <span>Modo sin conexión · Mostrando tu tienda guardada</span>
    </div>
  );
}
