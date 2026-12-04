import { X } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SIZE_ROWS = [
  { size: 'XS', eu: '34', chest: '80 – 84', waist: '62 – 66', hip: '88 – 92' },
  { size: 'S', eu: '36', chest: '84 – 88', waist: '66 – 70', hip: '92 – 96' },
  { size: 'M', eu: '38', chest: '88 – 92', waist: '70 – 74', hip: '96 – 100' },
  { size: 'L', eu: '40', chest: '92 – 98', waist: '74 – 80', hip: '100 – 106' },
  { size: 'XL', eu: '42', chest: '98 – 104', waist: '80 – 86', hip: '106 – 112' },
];

export function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="w-full max-w-xl border border-[#E6E6E2] bg-white p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E6E2] pb-4">
          <div>
            <p className="text-xs text-[#686865]">Tallaje europeo · Medidas en cm</p>
            <h3
              id="size-guide-title"
              className="mt-1 font-editorial text-3xl font-medium text-[#111111]"
            >
              Guía de tallas
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de tallas"
            className="flex h-10 w-10 items-center justify-center text-[#686865] transition-colors hover:bg-[#F7F7F5] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6E6E2] bg-[#F7F7F5] text-[#686865]">
                <th className="px-3 py-3 font-medium">Talla</th>
                <th className="px-3 py-3 font-medium">EU</th>
                <th className="px-3 py-3 font-medium">Pecho (cm)</th>
                <th className="px-3 py-3 font-medium">Cintura (cm)</th>
                <th className="px-3 py-3 font-medium">Cadera (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E2] font-mono tabular-nums text-[#111111]">
              {SIZE_ROWS.map((row) => (
                <tr key={row.size}>
                  <td className="px-3 py-3 font-sans font-semibold">{row.size}</td>
                  <td className="px-3 py-3 text-[#686865]">{row.eu}</td>
                  <td className="px-3 py-3">{row.chest}</td>
                  <td className="px-3 py-3">{row.waist}</td>
                  <td className="px-3 py-3">{row.hip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 space-y-2 border-t border-[#E6E6E2] pt-5 text-xs leading-relaxed text-[#686865]">
          <p>
            <strong className="font-medium text-[#111111]">Consejo de calce:</strong> nuestras
            gabardinas y americanas presentan un corte sastre ligeramente relajado. Si prefieres un
            ajuste más ceñido al hombro, elige una talla menos.
          </p>
          <p>
            Cambios de talla gratuitos durante 30 días desde la recepción de tu pedido.
          </p>
        </div>
      </div>
    </div>
  );
}
