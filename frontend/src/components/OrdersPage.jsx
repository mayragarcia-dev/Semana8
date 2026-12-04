import { useEffect, useState } from 'react'
import { listOrders } from '../services/orderService.js'

const statusLabels = {
  pending: 'Pendiente', paid: 'Pagado', shipped: 'Enviado', delivered: 'Entregado', cancelled: 'Cancelado',
}

export default function OrdersPage({ created }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    listOrders().then((results) => {
      if (active) setOrders(results)
    }).catch(() => {
      if (active) setError(true)
    })
    return () => { active = false }
  }, [])

  return <main className="catalog-page shop-page">
    <h1>Mis pedidos</h1>
    {created && <p role="status">Pedido #{created.id} creado · {statusLabels[created.status]} · Total confirmado S/ {created.total}</p>}
    {error ? <p className="catalog-error" role="alert">No se pudieron cargar tus pedidos.</p>
      : !orders ? <p role="status">Cargando pedidos…</p>
        : !orders.length ? <p>Aún no tienes pedidos.</p>
          : orders.map((order) => <article className="shop-panel" key={order.id}>
            <h2>Pedido #{order.id}</h2>
            <p>{statusLabels[order.status]} · {new Date(order.created_at).toLocaleString('es-PE')}</p>
            <ul>{order.items.map((line) => <li key={line.id}>
              {line.quantity} × {line.product_name} · S/ {line.unit_price} por unidad
            </li>)}</ul>
            <strong>Total confirmado S/ {order.total}</strong>
          </article>)}
  </main>
}
