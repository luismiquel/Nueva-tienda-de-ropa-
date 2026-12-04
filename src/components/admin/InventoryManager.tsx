import { Copy, Download, Film, Minus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCurrency, getTotalStock } from '../../data/initialStore';
import type {
  Garment,
  GarmentCategory,
  GarmentSize,
  OrderRecord,
  SeoConfig,
} from '../../types/store';

interface InventoryManagerProps {
  garments: Garment[];
  orders: OrderRecord[];
  currency: SeoConfig['currency'];
  onCreateGarment: () => void;
  onEditGarment: (garment: Garment) => void;
  onDuplicateGarment: (garmentId: string) => void;
  onToggleGarmentStatus: (garmentId: string) => void;
  onDeleteGarment: (garmentId: string) => void;
  onAdjustStock: (garmentId: string, size: GarmentSize, delta: number) => void;
  onOpenVideoStudioForGarment: (garment: Garment) => void;
}

const LOW_STOCK_THRESHOLD = 8;

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function InventoryManager({
  garments,
  orders,
  currency,
  onCreateGarment,
  onEditGarment,
  onDuplicateGarment,
  onToggleGarmentStatus,
  onDeleteGarment,
  onAdjustStock,
  onOpenVideoStudioForGarment,
}: InventoryManagerProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | GarmentCategory>('Todas');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low' | 'out'>('all');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const totalUnits = garments.reduce((sum, g) => sum + getTotalStock(g), 0);
    const inventoryValue = garments.reduce((sum, g) => sum + getTotalStock(g) * g.price, 0);
    const lowStockCount = garments.filter((g) => {
      const s = getTotalStock(g);
      return s > 0 && s <= LOW_STOCK_THRESHOLD;
    }).length;
    const outOfStockCount = garments.filter((g) => getTotalStock(g) === 0).length;
    const withVideoCount = garments.filter((g) => g.media.some((m) => m.type === 'video')).length;
    return {
      totalGarments: garments.length,
      totalUnits,
      inventoryValue,
      alertCount: lowStockCount + outOfStockCount,
      withVideoCount,
    };
  }, [garments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return garments.filter((g) => {
      const stock = getTotalStock(g);
      const matchesQuery =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.sku.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'Todas' || g.category === categoryFilter;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'in_stock' && stock > LOW_STOCK_THRESHOLD) ||
        (stockFilter === 'low' && stock > 0 && stock <= LOW_STOCK_THRESHOLD) ||
        (stockFilter === 'out' && stock === 0);
      return matchesQuery && matchesCategory && matchesStock;
    });
  }, [garments, search, categoryFilter, stockFilter]);

  const handleExportCsv = () => {
    const headers = [
      'SKU',
      'Nombre',
      'Categoría',
      'Precio',
      'Moneda',
      'Estado',
      'XS',
      'S',
      'M',
      'L',
      'XL',
      'Stock Total',
      'Fotos',
      'Videos',
    ];
    const rows = garments.map((g) => {
      const sizeMap = Object.fromEntries(g.sizes.map((s) => [s.size, s.stock]));
      return [
        g.sku,
        g.name,
        g.category,
        g.price,
        currency,
        g.status === 'published' ? 'Publicado' : 'Borrador',
        sizeMap.XS ?? 0,
        sizeMap.S ?? 0,
        sizeMap.M ?? 0,
        sizeMap.L ?? 0,
        sizeMap.XL ?? 0,
        getTotalStock(g),
        g.media.filter((m) => m.type === 'image').length,
        g.media.filter((m) => m.type === 'video').length,
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    const csv = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventario-tienda-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* KPI Strip — Clean 4-column structural grid with tabular figures */}
      <div className="grid grid-cols-2 border border-[#E6E6E2] bg-white lg:grid-cols-4">
        <div className="border-b border-r border-[#E6E6E2] p-5 lg:border-b-0">
          <p className="text-xs text-[#686865]">Prendas y unidades</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
            {metrics.totalGarments}{' '}
            <span className="text-xs font-normal text-[#686865]">
              ({metrics.totalUnits} ud.)
            </span>
          </p>
        </div>
        <div className="border-b border-[#E6E6E2] p-5 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#686865]">Valor en inventario</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
            {formatCurrency(metrics.inventoryValue, currency)}
          </p>
        </div>
        <div className="border-r border-[#E6E6E2] p-5">
          <p className="text-xs text-[#686865]">Stock bajo o agotado</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
            {metrics.alertCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#686865]">Prendas con video</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
            {metrics.withVideoCount}
          </p>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686865]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o SKU..."
              className="h-10 w-56 border border-[#E6E6E2] bg-white pl-9 pr-3 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'Todas' | GarmentCategory)}
            aria-label="Filtrar por categoría"
            className="h-10 border border-[#E6E6E2] bg-white px-3 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Vestidos">Vestidos</option>
            <option value="Abrigos y Chaquetas">Abrigos y Chaquetas</option>
            <option value="Conjuntos y Blusas">Conjuntos y Blusas</option>
            <option value="Punto y Faldas">Punto y Faldas</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(e.target.value as 'all' | 'in_stock' | 'low' | 'out')
            }
            aria-label="Filtrar por nivel de stock"
            className="h-10 border border-[#E6E6E2] bg-white px-3 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          >
            <option value="all">Todo el stock</option>
            <option value="in_stock">Stock saludable (&gt; 8 ud.)</option>
            <option value="low">Stock bajo (1–8 ud.)</option>
            <option value="out">Agotado (0 ud.)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center justify-center gap-2 border border-[#E6E6E2] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={onCreateGarment}
            className="inline-flex h-10 items-center justify-center gap-2 bg-[#111111] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva prenda</span>
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-x-auto border border-[#E6E6E2] bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E6E6E2] bg-[#F7F7F5] text-xs font-medium text-[#686865]">
              <th className="px-5 py-3.5">Prenda</th>
              <th className="px-4 py-3.5">Categoría</th>
              <th className="px-4 py-3.5">Precio</th>
              <th className="px-4 py-3.5">Stock total</th>
              <th className="px-4 py-3.5">Medios</th>
              <th className="px-4 py-3.5">Visibilidad</th>
              <th className="px-5 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E6E2] text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-xs text-[#686865]">
                  No hay prendas que coincidan con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              filtered.map((garment) => {
                const totalStock = getTotalStock(garment);
                const photoCount = garment.media.filter((m) => m.type === 'image').length;
                const videoCount = garment.media.filter((m) => m.type === 'video').length;
                const cover = garment.media[0];
                const isExpanded = expandedStockId === garment.id;

                return (
                  <tr key={garment.id} className="align-top transition-colors hover:bg-[#FAFAF8]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-11 shrink-0 overflow-hidden bg-[#F0F0EC]">
                          {cover?.type === 'video' ? (
                            <video
                              src={cover.url}
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : cover ? (
                            <img
                              src={cover.url}
                              alt={garment.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <p className="font-medium text-[#111111]">{garment.name}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-mono text-xs text-[#686865]">{garment.sku}</span>
                            <div className="flex items-center gap-1">
                              {garment.colors.map((c) => (
                                <span
                                  key={c.name}
                                  title={c.name}
                                  className="h-2.5 w-2.5 rounded-full border border-[#D4D4CE]"
                                  style={{ backgroundColor: c.hex }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E6E6E2] pt-3">
                          {garment.sizes.map((row) => (
                            <div
                              key={row.size}
                              className="inline-flex items-center gap-1.5 border border-[#E6E6E2] bg-white px-2 py-1 text-xs"
                            >
                              <span className="font-medium text-[#111111]">{row.size}</span>
                              <button
                                type="button"
                                onClick={() => onAdjustStock(garment.id, row.size, -1)}
                                aria-label={`Restar 1 a ${garment.name} talla ${row.size}`}
                                className="flex h-6 w-6 items-center justify-center hover:bg-[#F7F7F5]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-5 text-center font-mono tabular-nums">
                                {row.stock}
                              </span>
                              <button
                                type="button"
                                onClick={() => onAdjustStock(garment.id, row.size, 1)}
                                aria-label={`Sumar 1 a ${garment.name} talla ${row.size}`}
                                className="flex h-6 w-6 items-center justify-center hover:bg-[#F7F7F5]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-xs text-[#454542]">{garment.category}</td>

                    <td className="px-4 py-4 font-mono text-xs font-medium tabular-nums text-[#111111]">
                      {formatCurrency(garment.price, currency)}
                    </td>

                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => setExpandedStockId(isExpanded ? null : garment.id)}
                        className="text-left"
                      >
                        <span
                          className={`font-mono text-xs font-medium tabular-nums ${
                            totalStock === 0
                              ? 'text-red-700'
                              : totalStock <= LOW_STOCK_THRESHOLD
                                ? 'text-[#7C6A4C]'
                                : 'text-[#111111]'
                          }`}
                        >
                          {totalStock} ud.
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#686865] underline decoration-[#D4D4CE] underline-offset-2">
                          {isExpanded ? 'Ocultar tallas' : 'Ajustar tallas'}
                        </span>
                      </button>
                    </td>

                    <td className="px-4 py-4 text-xs text-[#686865]">
                      <span className="tabular-nums">
                        {photoCount} foto{photoCount === 1 ? '' : 's'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className={videoCount > 0 ? 'font-medium text-[#111111]' : ''}>
                        {videoCount} video{videoCount === 1 ? '' : 's'}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleGarmentStatus(garment.id)}
                        className="text-left underline decoration-[#D4D4CE] underline-offset-4 transition-colors hover:text-[#111111]"
                      >
                        <span
                          className={
                            garment.status === 'published'
                              ? 'font-medium text-[#111111]'
                              : 'text-[#686865]'
                          }
                        >
                          {garment.status === 'published' ? 'Publicado' : 'Borrador'}
                        </span>
                      </button>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditGarment(garment)}
                          title="Editar prenda y medios"
                          className="inline-flex h-9 items-center gap-1.5 border border-[#E6E6E2] bg-white px-3 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenVideoStudioForGarment(garment)}
                          title="Crear video de esta prenda"
                          className="inline-flex h-9 items-center gap-1.5 border border-[#E6E6E2] bg-white px-3 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap"
                        >
                          <Film className="h-3.5 w-3.5" />
                          <span>Video</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateGarment(garment.id)}
                          aria-label={`Duplicar ${garment.name}`}
                          title="Duplicar prenda"
                          className="flex h-9 w-9 items-center justify-center border border-transparent text-[#686865] transition-colors hover:border-[#E6E6E2] hover:text-[#111111]"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGarment(garment.id)}
                          aria-label={`Eliminar ${garment.name}`}
                          className="flex h-9 w-9 items-center justify-center border border-transparent text-[#686865] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Recent Orders Log */}
      {orders.length > 0 && (
        <section className="border border-[#E6E6E2] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E6E6E2] pb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111111]">Pedidos recientes</h3>
              <p className="mt-0.5 text-xs text-[#686865]">
                Cada pedido descuenta automáticamente las tallas vendidas del inventario.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#686865]">
              {orders.length} pedido{orders.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-4 divide-y divide-[#E6E6E2]">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <span className="font-mono font-medium text-[#111111]">{order.id}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#111111]">{order.customerName}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#686865]">{order.shippingCity}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[#686865]">
                    {order.items.reduce((acc, i) => acc + i.quantity, 0)} prendas
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[#111111]">
                    {formatCurrency(order.total, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
