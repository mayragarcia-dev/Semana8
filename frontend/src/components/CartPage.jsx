import { useState } from 'react'
import { createOrder } from '../services/orderService.js'

const money = (cents) => `S/ ${(cents / 100).toFixed(2)}`

export default function CartPage({ cart, user, onCreated }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const total = cart.lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0)

  async function submitOrder() {
    setError('')
    setSubmitting(true)
    try {
      const order = await createOrder(cart.lines.map(({ id, quantity }) => ({ product: id, quantity })))
      cart.clear()
      onCreated(order)
    } catch (requestError) {
      const data = requestError.response?.data
      setError(typeof data?.detail === 'string' ? data.detail
        : requestError.response?.status === 400
          ? 'Revisa las cantidades y la disponibilidad de los productos en el catálogo.'
          : 'No se pudo confirmar el pedido. Consulta Mis pedidos antes de volver a intentarlo.')
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="catalog-page shop-page">
    <h1>Carrito</h1>
    {!cart.lines.length ? <p>Tu carrito está vacío. <a href="#/catalog">Ir al catálogo</a></p>
      : <section className="shop-panel">
        <ul className="shop-lines">
          {cart.lines.map((line) => <li key={line.id}>
            <div>
              <a href={`#/catalog/${line.id}`}>{line.name}</a>
              <p>{money(line.unitCents)} por unidad</p>
            </div>
            <label>Cantidad de {line.name}
              <input type="number" min="1" step="1" value={line.quantity} disabled={submitting}
                onChange={(event) => cart.changeQuantity(line.id, event.target.valueAsNumber)} />
            </label>
            <strong>{money(line.unitCents * line.quantity)}</strong>
            <button disabled={submitting} onClick={() => cart.remove(line.id)}>Quitar</button>
          </li>)}
        </ul>
        <h2>Total provisional · {money(total)}</h2>
        <p>El servidor confirmará el precio y las existencias al crear el pedido.</p>
        {error && <p className="catalog-error" role="alert">{error}</p>}
        {user
          ? <button disabled={submitting} onClick={submitOrder}>{submitting ? 'Confirmando…' : 'Confirmar pedido'}</button>
          : <a href="#/login?next=cart">Inicia sesión para confirmar</a>}
      </section>}
  </main>
}
