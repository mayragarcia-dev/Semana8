import { useEffect, useState } from 'react'
import { getProduct } from '../services/productService.js'

export default function ProductDetailPage({ id, cart }) {
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getProduct(id).then((result) => {
      if (active) setProduct(result)
    }).catch((requestError) => {
      if (active) setError(requestError.response?.status === 404
        ? 'El producto ya no está disponible.'
        : 'No se pudo cargar el producto.')
    })
    return () => { active = false }
  }, [id])

  const quantity = cart.lines.find((line) => line.id === product?.id)?.quantity ?? 0

  return <main className="catalog-page shop-page">
    <a href="#/catalog">Volver al catálogo</a>
    {error ? <p className="catalog-error" role="alert">{error}</p>
      : !product ? <p role="status">Cargando producto…</p>
        : <article className="shop-panel shop-detail">
          <img src={product.image} alt={product.name} />
          <div>
            <p>{product.category?.name}</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <p><strong>S/ {product.price}</strong> · {product.stock} disponibles</p>
            <button disabled={quantity >= product.stock} onClick={() => {
              cart.add(product)
              setNotice('Producto agregado al carrito.')
            }}>Agregar al carrito</button>
            {quantity > 0 && <p><a href="#/cart">Ver carrito ({quantity})</a></p>}
            <p role="status">{notice}</p>
          </div>
        </article>}
  </main>
}
