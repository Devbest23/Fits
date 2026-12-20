import {
  Minus,
  PackageSearch,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ProductGrid } from '../components/product/ProductGrid'
import { Button, buttonVariants } from '../components/ui/Button'
import { Input } from '../components/ui/Field'
import { CATEGORIES, SIZE_OPTIONS } from '../data/seed'
import { cn } from '../lib/cn'
import { formatPrice } from '../lib/format'
import { resolveImage } from '../lib/images'
import { buildOrderMessage, whatsappUrl } from '../lib/order'
import { usePageTitle } from '../lib/usePageTitle'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'
import { useSite } from '../store/site'
import type { OrderLine } from '../types'

const sortOptions = [
  { value: 'destacados', label: 'Destacados' },
  { value: 'precio-asc', label: 'Menor precio' },
  { value: 'precio-desc', label: 'Mayor precio' },
  { value: 'nuevos', label: 'Más recientes' },
]

export function Shop() {
  usePageTitle('Tienda')
  const products = useCatalog((state) => state.products)
  const items = useCart((state) => state.items)
  const updateQuantity = useCart((state) => state.updateQuantity)
  const removeItem = useCart((state) => state.removeItem)
  const site = useSite()
  const [searchParams, setSearchParams] = useSearchParams()
  const [customerName, setCustomerName] = useState('')
  const [cityState, setCityState] = useState('')
  const [orderNote, setOrderNote] = useState('')
  const [cartPreviewOpen, setCartPreviewOpen] = useState(false)

  const category = searchParams.get('categoria') ?? 'Todos'
  const size = searchParams.get('talla') ?? ''
  const search = searchParams.get('q') ?? ''
  const offersOnly = searchParams.get('ofertas') === '1'
  const sort = searchParams.get('orden') ?? 'destacados'

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams)
    if (!value) next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  const publishedRetail = useMemo(
    () => products.filter((product) => product.status === 'published' && product.type === 'retail'),
    [products],
  )

  const filtered = useMemo(() => {
    let result = [...publishedRetail]

    if (category !== 'Todos') result = result.filter((product) => product.category === category)
    if (size) result = result.filter((product) => product.sizes.includes(size))
    if (offersOnly) result = result.filter((product) => Boolean(product.compareAtPrice))
    if (search.trim()) {
      const query = search.toLowerCase().trim()
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query),
      )
    }

    switch (sort) {
      case 'precio-asc':
        result.sort((a, b) => a.price - b.price)
        break
      case 'precio-desc':
        result.sort((a, b) => b.price - a.price)
        break
      case 'nuevos':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      default:
        result.sort((a, b) => Number(b.featured) - Number(a.featured))
    }

    return result
  }, [publishedRetail, category, size, offersOnly, search, sort])

  const lines = useMemo(
    () =>
      items.flatMap((item) => {
        const product = products.find((candidate) => candidate.id === item.productId)
        if (!product || product.status !== 'published') return []
        return [
          {
            product,
            size: item.size,
            quantity: item.quantity,
            lineTotal: product.price * item.quantity,
          },
        ]
      }),
    [items, products],
  )

  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const subtotal = lines.reduce((total, line) => total + line.lineTotal, 0)
  const orderDetails = {
    name: customerName.trim(),
    cityState: cityState.trim(),
    note: orderNote.trim(),
  }
  const canSendOrder = lines.length > 0 && Boolean(orderDetails.name)
  const orderHref = whatsappUrl(
    site.whatsapp,
    buildOrderMessage(lines, orderDetails),
  )

  const activeFilters = [
    category !== 'Todos' ? { key: 'categoria', label: category } : null,
    size ? { key: 'talla', label: `Talla ${size}` } : null,
    offersOnly ? { key: 'ofertas', label: 'Solo ofertas' } : null,
    search ? { key: 'q', label: `“${search}”` } : null,
  ].filter(Boolean) as { key: string; label: string }[]

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  return (
    <div className="pb-14 pt-8 md:pb-20 md:pt-12">
      <div className="container-fits">
        <div className="grid items-end gap-5 md:grid-cols-[1fr_minmax(280px,420px)]">
          <header>
            <p className="label-kicker">Colección FITS · Al detal</p>
            <h1 className="mt-2 max-w-2xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.045em] md:text-6xl">
              Elige tus esenciales.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-2 md:text-base">
              Ropa deportiva para moverte a tu ritmo. Encuentra tu próxima pieza y
              coordinamos el envío contigo por WhatsApp.
            </p>
          </header>

          <label className="relative block">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(event) => setParam('q', event.target.value || null)}
              placeholder="Buscar prenda, categoría o descripción"
              className="h-12 rounded-full bg-surface pl-11"
              aria-label="Buscar productos"
            />
          </label>
        </div>

        <nav className="mt-7 flex gap-2 overflow-x-auto pb-2" aria-label="Categorías de productos">
          {['Todos', ...CATEGORIES.filter((item) => item !== 'Packs')].map((item) => {
            const active = category === item
            return (
              <button
                key={item}
                type="button"
                onClick={() => setParam('categoria', item === 'Todos' ? null : item)}
                aria-pressed={active}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-surface text-foreground hover:border-primary hover:text-primary',
                )}
              >
                {item}
              </button>
            )
          })}
        </nav>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="shop-size" className="sr-only">
              Filtrar por talla
            </label>
            <select
              id="shop-size"
              value={size}
              onChange={(event) => setParam('talla', event.target.value || null)}
              className="h-10 rounded-full border border-border bg-surface px-4 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Todas las tallas</option>
              {SIZE_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  Talla {item}
                </option>
              ))}
            </select>

            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm text-foreground">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(event) => setParam('ofertas', event.target.checked ? '1' : null)}
                className="h-4 w-4 accent-[#183678]"
              />
              Ofertas
            </label>
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setParam(filter.key, null)}
                className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-2 text-xs font-medium text-primary"
              >
                {filter.label}
                <X className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">Quitar filtro</span>
              </button>
            ))}
            {activeFilters.length > 0 ? (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-2 text-xs font-semibold text-primary underline underline-offset-2"
              >
                Limpiar
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="shop-sort" className="sr-only">
              Ordenar productos
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(event) => setParam('orden', event.target.value)}
              className="h-10 rounded-full border border-border bg-surface px-4 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="whitespace-nowrap text-xs text-muted">
              {filtered.length} {filtered.length === 1 ? 'prenda' : 'prendas'}
            </span>
          </div>
        </div>

        <div className="mt-6">
          <section aria-labelledby="products-title">
            <h2 id="products-title" className="sr-only">
              Catálogo de prendas
            </h2>
            {filtered.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <PackageSearch className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">
                  No encontramos prendas con esos filtros.
                </h3>
                <p className="mt-2 max-w-sm text-sm text-muted">
                  Prueba con otra búsqueda o vuelve a ver toda la colección.
                </p>
                <Button className="mt-5" onClick={clearFilters}>
                  Ver toda la colección
                </Button>
              </div>
            ) : (
              <ProductGrid products={filtered} className="gap-3 sm:gap-4 xl:grid-cols-3" priorityFirst />
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-5">
              <div>
                <p className="font-semibold">¿Compras para tu tienda?</p>
                <p className="mt-1 text-sm text-muted">
                  Conoce los packs y precios especiales al mayor.
                </p>
              </div>
              <Link to="/mayor" className={buttonVariants({ variant: 'secondary' })}>
                Explorar al mayor
              </Link>
            </div>
          </section>

        </div>

        {itemCount > 0 ? (
          <div
            className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3"
            onMouseEnter={() => setCartPreviewOpen(true)}
            onMouseLeave={() => setCartPreviewOpen(false)}
            onFocus={() => setCartPreviewOpen(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setCartPreviewOpen(false)
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setCartPreviewOpen(false)
            }}
          >
            {cartPreviewOpen ? (
              <OrderPanel
                lines={lines}
                itemCount={itemCount}
                subtotal={subtotal}
                customerName={customerName}
                cityState={cityState}
                orderNote={orderNote}
                orderHref={orderHref}
                canSendOrder={canSendOrder}
                onCustomerNameChange={setCustomerName}
                onCityStateChange={setCityState}
                onOrderNoteChange={setOrderNote}
                onUpdateQuantity={updateQuantity}
                onRemoveItem={removeItem}
                onClose={() => setCartPreviewOpen(false)}
              />
            ) : null}
            <button
              type="button"
              onClick={() => setCartPreviewOpen(true)}
              className="flex h-14 items-center gap-3 rounded-full bg-primary px-5 text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-expanded={cartPreviewOpen}
              aria-label={`Tu bolsa FITS · ${itemCount} · ${formatPrice(subtotal)}`}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              <span className="font-semibold">Tu bolsa</span>
              <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-white/15 px-2 text-xs font-semibold">
                {itemCount}
              </span>
              <span className="border-l border-white/20 pl-3 font-mono text-sm font-semibold">
                {formatPrice(subtotal)}
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function OrderPanel({
  lines,
  itemCount,
  subtotal,
  customerName,
  cityState,
  orderNote,
  orderHref,
  canSendOrder,
  onCustomerNameChange,
  onCityStateChange,
  onOrderNoteChange,
  onUpdateQuantity,
  onRemoveItem,
  onClose,
}: {
  lines: OrderLine[]
  itemCount: number
  subtotal: number
  customerName: string
  cityState: string
  orderNote: string
  orderHref: string
  canSendOrder: boolean
  onCustomerNameChange: (value: string) => void
  onCityStateChange: (value: string) => void
  onOrderNoteChange: (value: string) => void
  onUpdateQuantity: (productId: string, size: string, quantity: number) => void
  onRemoveItem: (productId: string, size: string) => void
  onClose: () => void
}) {
  return (
    <div
      id="pedido"
      role="region"
      aria-labelledby="order-title"
      className="max-h-[min(70dvh,38rem)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border-subtle bg-surface p-4 shadow-[0_16px_50px_-36px_rgba(24,54,120,0.45)]"
    >
      <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-primary px-4 py-3 text-white">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary-soft">
            FITS · Tu bolsa
          </p>
          <h2 id="order-title" className="mt-1 font-display text-xl font-semibold tracking-[-0.03em]">
            Tu selección
          </h2>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white">
          {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label="Cerrar resumen del pedido"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {lines.length === 0 ? (
        <div className="flex items-start gap-3 rounded-lg border border-dashed border-border px-4 py-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">Todavía no has elegido una prenda</p>
            <p className="mt-1 text-sm text-muted">Agrega tus favoritos para preparar el pedido.</p>
            <a href="#products-title" className="mt-3 inline-flex text-sm font-semibold text-primary underline underline-offset-2">
              Explorar colección
            </a>
          </div>
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border-subtle">
            {lines.map((line) => (
              <li key={`${line.product.id}-${line.size}`} className="flex gap-3 py-4">
                <Link
                  to={`/producto/${line.product.slug}`}
                  className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted"
                >
                  <img
                    src={resolveImage(line.product.image)}
                    alt={line.product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/producto/${line.product.slug}`}
                        className="line-clamp-1 text-sm font-semibold hover:text-primary"
                      >
                        {line.product.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {line.product.type === 'wholesale'
                          ? `Pack de ${line.product.packQuantity ?? 1} unidades`
                          : `Talla ${line.size}`}
                      </p>
                    </div>
                    <span className="whitespace-nowrap text-sm font-semibold">
                      {formatPrice(line.lineTotal)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex h-8 items-center rounded-full border border-border">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(line.product.id, line.size, line.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center text-muted hover:text-primary"
                        aria-label={`Quitar una unidad de ${line.product.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(line.product.id, line.size, line.quantity + 1)}
                        disabled={line.quantity >= Math.min(line.product.stock, 99)}
                        className="flex h-8 w-8 items-center justify-center text-muted hover:text-primary disabled:opacity-40"
                        aria-label={`Añadir una unidad de ${line.product.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(line.product.id, line.size)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-error-bg hover:text-error"
                      aria-label={`Eliminar ${line.product.name} del pedido`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-4 rounded-lg bg-surface-muted p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="text-sm font-semibold">Datos para coordinar</p>
            </div>
            <div>
              <label htmlFor="order-name" className="text-xs font-semibold text-foreground">
                Nombre <span className="text-primary">(obligatorio)</span>
              </label>
              <Input
                id="order-name"
                required
                value={customerName}
                onChange={(event) => onCustomerNameChange(event.target.value)}
                placeholder="Ej. Ana Pérez"
                autoComplete="name"
                className="mt-2"
              />
            </div>
            <div>
              <label htmlFor="order-city-state" className="text-xs font-semibold text-foreground">
                Ciudad / estado <span className="font-normal text-muted">(opcional)</span>
              </label>
              <Input
                id="order-city-state"
                value={cityState}
                onChange={(event) => onCityStateChange(event.target.value)}
                placeholder="Ej. Maracaibo, Zulia"
                autoComplete="address-level2"
                className="mt-2"
              />
            </div>
            <div>
              <label htmlFor="order-note" className="text-xs font-semibold text-foreground">
                Nota <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id="order-note"
                value={orderNote}
                onChange={(event) => onOrderNoteChange(event.target.value)}
                placeholder="¿Algo más que debamos saber?"
                rows={3}
                className="mt-2 w-full resize-y rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-border-subtle pt-4 text-sm">
            <div className="flex items-center justify-between text-muted-2">
              <span>Prendas ({itemCount})</span>
              <span className="font-medium text-foreground">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-muted-2">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                Envío
              </span>
              <span className="text-xs">Se coordina por WhatsApp</span>
            </div>
            <div className="flex items-center justify-between border-t border-border-subtle pt-3">
              <span className="font-semibold">Total estimado</span>
              <span className="font-display text-2xl font-semibold">{formatPrice(subtotal)}</span>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-primary-soft p-3 text-xs leading-relaxed text-primary">
            El stock, el envío y el total final se confirman por WhatsApp antes de cerrar
            tu pedido.
          </div>
          {canSendOrder ? (
            <a
              href={orderHref}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: 'whatsapp', size: 'lg' }) + ' mt-4 w-full'}
            >
              Finalizar por WhatsApp
            </a>
          ) : (
            <Button className="mt-4 w-full" size="lg" disabled>
              Escribe tu nombre para continuar
            </Button>
          )}
        </>
      )}
    </div>
  )
}
