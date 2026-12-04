import type { User } from 'firebase/auth';
import { Check, LogIn, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCurrency } from '../data/initialStore';
import type { CartItem, OrderRecord, SeoConfig } from '../types/store';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  brandName: string;
  currency: SeoConfig['currency'];
  freeShippingThreshold: number;
  shippingCost: number;
  whatsappNumber?: string;
  authUser: User | null;
  onSignIn: () => Promise<User>;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onCompleteOrder: (order: OrderRecord) => void;
}

export function CartDrawer({
  isOpen,
  items,
  brandName,
  currency,
  freeShippingThreshold,
  shippingCost,
  whatsappNumber,
  authUser,
  onSignIn,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [formError, setFormError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!authUser) return;
    setCustomerName((prev) => prev || authUser.displayName || '');
    setCustomerEmail((prev) => prev || authUser.email || '');
  }, [authUser]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const threshold = Math.max(0, freeShippingThreshold);
  const shipping = subtotal === 0 || (threshold > 0 && subtotal >= threshold) ? 0 : Math.max(0, shippingCost);
  const total = subtotal + shipping;
  const remainingForFree = threshold > 0 ? Math.max(0, threshold - subtotal) : 0;

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleGoogleCheckoutSignIn = async () => {
    setSigningIn(true);
    setFormError(null);
    try {
      await onSignIn();
    } catch {
      setFormError('No se pudo iniciar sesión con Google. También puedes hacer tu pedido por WhatsApp.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim() || !shippingAddress.trim() || !shippingCity.trim()) {
      setFormError('Completa todos los campos obligatorios de envío.');
      return;
    }
    if (!authUser) {
      setFormError('Inicia sesión con Google para guardar tu pedido en la tienda, o envíalo directamente por WhatsApp.');
      return;
    }
    setFormError(null);
    const initials = brandName
      .split(/\s+/)
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'PD';
    const orderNumber = `${initials}-${Math.floor(1000 + Math.random() * 9000)}`;
    const order: OrderRecord = {
      id: orderNumber,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress: shippingAddress.trim(),
      shippingCity: shippingCity.trim(),
      paymentMethod,
      items: [...items],
      subtotal,
      shipping,
      total,
    };
    onCompleteOrder(order);
    setConfirmedOrder(order);
    setStep('confirmed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/55 backdrop-blur-xs"
      onClick={handleClose}
    >
      <aside
        aria-label="Bolsa de compra"
        className="flex h-full w-full max-w-md flex-col border-l border-[#E6E6E2] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E6E2] px-6 py-5">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#111111]">
              {step === 'bag' && 'Tu bolsa'}
              {step === 'checkout' && 'Finalizar pedido'}
              {step === 'confirmed' && 'Pedido confirmado'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar bolsa"
            className="flex h-10 w-10 items-center justify-center text-[#686865] transition-colors hover:bg-[#F7F7F5] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'bag' && (
          <>
            {items.length > 0 && (
              <div className="border-b border-[var(--brand-tint-border)] bg-[var(--brand-tint)] px-6 py-3 text-xs font-medium text-[#4C4248]">
                {remainingForFree === 0
                  ? 'Envío exprés gratuito aplicado a tu pedido.'
                  : `Añade ${formatCurrency(remainingForFree, currency)} más para disfrutar de envío exprés gratuito.`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-7 w-7 stroke-[1.5] text-[var(--brand-primary)]" />
                  <p className="mt-4 font-editorial text-2xl text-[#171216]">Tu bolsa está vacía</p>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#5C5158]">
                    Explora la colección y selecciona la talla deseada para añadir prendas a tu pedido.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 h-10 bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                  >
                    Seguir explorando
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E6E6E2]">
                  {items.map((item) => (
                    <li key={item.id} className="flex gap-4 py-5 first:pt-0">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-24 w-20 shrink-0 bg-[#F0F0EC] object-cover"
                      />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-medium text-[#111111]">{item.name}</h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label={`Eliminar ${item.name}`}
                              className="p-1 text-[#686865] transition-colors hover:text-[#111111]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-[#686865]">
                            Talla {item.size} · {item.color}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E6E6E2]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              aria-label="Reducir cantidad"
                              className="flex h-8 w-8 items-center justify-center text-[#111111] hover:bg-[#F7F7F5]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              aria-label="Aumentar cantidad"
                              className="flex h-8 w-8 items-center justify-center text-[#111111] hover:bg-[#F7F7F5]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-medium tabular-nums text-[#111111]">
                            {formatCurrency(item.price * item.quantity, currency)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#E6E6E2] bg-white px-6 py-5">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#686865]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatCurrency(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between text-[#686865]">
                    <span>Envío</span>
                    <span className="font-mono tabular-nums">
                      {shipping === 0 ? 'Gratuito' : formatCurrency(shipping, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E6E6E2] pt-3 font-medium text-[#111111]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">{formatCurrency(total, currency)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="mt-5 h-12 w-full bg-[var(--brand-primary)] text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
                >
                  Continuar al envío
                </button>
                {whatsappNumber && whatsappNumber.replace(/\D/g, '') && (
                  <a
                    href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hola ${brandName}, quiero hacer este pedido:\n${items
                        .map(
                          (item) =>
                            `• ${item.quantity}x ${item.name} (Talla ${item.size}, ${item.color}) — ${formatCurrency(item.price * item.quantity, currency)}`
                        )
                        .join('\n')}\nTotal estimado: ${formatCurrency(total, currency)}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 bg-[#15803D] text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Pedir directamente por WhatsApp</span>
                  </a>
                )}
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form onSubmit={(e) => void handleSubmitOrder(e)} className="flex flex-1 flex-col overflow-y-auto">
            <div className="flex-1 space-y-4 px-6 py-6">
              {!authUser && (
                <div className="border border-[var(--brand-tint-border)] bg-[var(--brand-tint)] p-4">
                  <p className="text-xs font-medium text-[#171216]">
                    Identifícate para registrar tu pedido en la nube
                  </p>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void handleGoogleCheckoutSignIn()}
                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{signingIn ? 'Conectando...' : 'Continuar con Google'}</span>
                  </button>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#111111]">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Elena Morales"
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Correo electrónico</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="elena@correo.es"
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Teléfono</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+34 600 000 000"
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">Dirección de entrega</label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Calle Velázquez 48, 3º Izq"
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">Ciudad y código postal</label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="28001 Madrid"
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="border-t border-[#E6E6E2] pt-4">
                <p className="text-xs font-medium text-[#111111]">Método de pago</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`h-10 border text-xs font-medium transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                        : 'border-[#E6E6E2] text-[#171216] hover:border-[var(--brand-primary)]'
                    }`}
                  >
                    Tarjeta bancaria
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`h-10 border text-xs font-medium transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                        : 'border-[#E6E6E2] text-[#171216] hover:border-[var(--brand-primary)]'
                    }`}
                  >
                    Contra reembolso
                  </button>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700" role="alert">
                  {formError}
                </p>
              )}
            </div>

            <div className="border-t border-[#E6E6E2] px-6 py-5">
              <div className="flex justify-between text-sm font-medium text-[#111111]">
                <span>Total a pagar</span>
                <span className="font-mono tabular-nums">{formatCurrency(total, currency)}</span>
              </div>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="h-11 border border-[#E6E6E2] px-4 text-xs font-medium text-[#111111] hover:border-[#111111]"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  className="h-11 flex-1 bg-[var(--brand-primary)] text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  Confirmar pedido
                </button>
              </div>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="flex flex-1 flex-col justify-between px-6 py-8">
            <div>
              <div className="flex h-11 w-11 items-center justify-center bg-[var(--brand-primary)] text-white">
                <Check className="h-5 w-5" />
              </div>
              <p className="mt-5 font-mono text-xs text-[#686865]">
                Pedido {confirmedOrder.id} · Preparando envío
              </p>
              <h3 className="mt-2 font-editorial text-3xl text-[#111111]">
                Gracias, {confirmedOrder.customerName}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#686865]">
                Hemos registrado tu pedido y actualizado automáticamente el inventario de la tienda.
                Recibirás el seguimiento en {confirmedOrder.customerEmail}.
              </p>

              <div className="mt-6 border-t border-[#E6E6E2] pt-5 text-xs">
                <p className="font-medium text-[#111111]">Resumen de entrega</p>
                <p className="mt-1 text-[#686865]">
                  {confirmedOrder.shippingAddress}, {confirmedOrder.shippingCity}
                </p>
                <p className="mt-1 text-[#686865]">
                  Pago: {confirmedOrder.paymentMethod === 'cod' ? 'Contra reembolso' : 'Tarjeta bancaria'}
                </p>
                <div className="mt-4 space-y-2 border-t border-[#E6E6E2] pt-4">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-[#111111]">
                      <span>
                        {item.quantity}× {item.name} ({item.size})
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(item.price * item.quantity, currency)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-[#E6E6E2] pt-3 font-medium text-[#111111]">
                    <span>Total abonado</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(confirmedOrder.total, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="h-12 w-full bg-[var(--brand-primary)] text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              Volver a la tienda
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
