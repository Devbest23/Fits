import { formatPrice } from './format'
import type { OrderLine, Product } from '../types'

export function whatsappUrl(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function buildOrderMessage(
  lines: OrderLine[],
  details?: { name?: string; cityState?: string; note?: string },
) {
  const body = lines
    .map((line) => {
      const variant =
        line.product.type === 'wholesale'
          ? `Paquete de ${line.product.packQuantity ?? 1} uds`
          : `Talla ${line.size}`
      return `• ${line.quantity}x ${line.product.name} — ${variant} — ${formatPrice(line.lineTotal)}`
    })
    .join('\n')

  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0)

  const customerDetails = [
    details?.name ? `Nombre: ${details.name}` : null,
    details?.cityState ? `Ciudad/estado: ${details.cityState}` : null,
    details?.note ? `Nota: ${details.note}` : null,
  ]
    .filter(Boolean)
    .join('\n')
  const contact = customerDetails ? `\n\n${customerDetails}` : ''

  return `Hola FITS. Quiero confirmar este pedido:\n\n${body}\n\nTotal estimado: ${formatPrice(total)}${contact}\n\nEl stock y el costo del envío se confirman por WhatsApp.`
}

export function buildProductInquiry(product: Product) {
  const variant =
    product.type === 'wholesale'
      ? `el paquete de ${product.packQuantity ?? 1} unidades`
      : 'este producto'
  return `Hola FITS. Quiero consultar por ${variant}: ${product.name}.`
}
