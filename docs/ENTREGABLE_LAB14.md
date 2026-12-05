# Laboratorio 14 · Comercio electrónico

La tienda amplía el catálogo, la base de datos y el ingreso por token de Semana8. La API se inicia en `http://127.0.0.1:8000` y el cliente en `http://localhost:5180`. Los pasos de instalación, migración y creación de cuentas están en el [README](../README.md).

Esta evidencia describe la versión entregada en el Laboratorio 14. En el Laboratorio 15, SimpleJWT reemplaza el token de DRF descrito originalmente en la fila de ingreso.

## Piezas implementadas

| Pieza | Servidor Django y DRF | Cliente React |
| --- | --- | --- |
| Catálogo y detalle | SQLite, modelos `Category` y `Product`, migraciones, `GET /api/products/` y `GET /api/products/{id}/` | `#/catalog` filtra por categoría y `#/catalog/{id}` muestra precio, existencias y opción de agregar. |
| Ingreso e identidad | `POST /api/auth/login/` devuelve usuario y token. `POST /api/auth/logout/` revoca el token. | `#/login` guarda la identidad al ingresar. La cabecera la lee del estado compartido y muestra el usuario actual. Las peticiones autenticadas incluyen `Authorization: Token …`. |
| Carrito | El servidor verifica existencias y precios al recibir el pedido. | `#/cart` muestra las líneas, cantidades, subtotales y el total provisional. Permite agregar desde el detalle, editar cantidades y quitar líneas. La cabecera suma las unidades. |
| Crear pedido | `POST /api/orders/` exige `IsAuthenticated`, valida las líneas y guarda `Order` y `OrderItem` en la misma transacción que descuenta el stock. Devuelve el estado inicial `pending` y el total calculado. | Envía únicamente los ID de producto y las cantidades. Tras recibir HTTP 201, vacía el carrito y muestra el pedido y el total confirmado. |
| Mis pedidos | `GET /api/orders/` pagina y filtra por el usuario autenticado, incluido el personal. | `#/orders` exige ingreso, carga los pedidos del usuario y presenta sus líneas, estado y total. |

Las pantallas se renderizan con los componentes JSX de React. Los modelos y sus migraciones están en `catalog/` y `orders/`. Las rutas de la API se registran en `config/urls.py` y las del navegador se resuelven en `frontend/src/App.jsx`.

## Carrito e inventario

El carrito vive en `useCart`, montado en `App` por encima de las pantallas. El detalle, el carrito y la cabecera comparten la misma colección. Se guarda en `localStorage` con la clave `shopCart` para conservar la selección al navegar, ingresar o recargar. Las cantidades y los precios locales permiten calcular un total provisional sin consultar la API en cada edición.

Se descuenta stock **al crear el pedido** porque el estado Pendiente representa una reserva. Django usa el precio vigente de cada producto y lo guarda en la línea, de modo que los cambios posteriores del catálogo dejan intacto el importe del pedido. Si falla una línea, la transacción revierte todos los descuentos de esa solicitud. Un flujo futuro de cancelación o vencimiento necesitaría reponer las unidades una sola vez al cambiar el estado de la reserva.

Si dos solicitudes llegan a la vez, la decisión debe ocurrir en la base de datos. La actualización condicional exige `stock >= cantidad` y usa `F("stock") - cantidad` en la misma sentencia SQL. La transacción mantiene el descuento y el pedido unidos, y los productos se actualizan por ID para mantener un orden común. En SQLite las escrituras se serializan. Ante contención prolongada, una aplicación de producción necesita manejar el vencimiento de espera y controlar los reintentos con una clave de idempotencia para evitar pedidos duplicados. Con PostgreSQL, el mismo descuento condicional aprovecha el bloqueo por fila.

## Prueba de la última unidad

Se usó una base temporal, dos sesiones independientes de Edge y un producto **Unidad de prueba**, con stock inicial de **1** y precio **S/ 19.90**. Ambas sesiones lo agregaron y conservaron el carrito al recargar. Después se confirmaron los pedidos en secuencia.

| Intento | Respuesta observada de la API | Resultado observado en Edge |
| --- | --- | --- |
| Primera sesión | HTTP **201**, pedido `1`, estado `pending`, total `19.90`. | «Pedido #1 creado · Pendiente · Total confirmado S/ 19.90». El contador pasó a 0. |
| Segunda sesión | HTTP **409**, `{"detail":"Stock insuficiente para «Unidad de prueba»."}`. | Mostró el mensaje de stock insuficiente y mantuvo una unidad en el carrito. Al consultar Mis pedidos, mostró «Aún no tienes pedidos». |

![Confirmación del pedido con la última unidad](evidencias/lab14-pedido-confirmado.png)

![Carrito de la segunda sesión con el aviso de stock insuficiente](evidencias/lab14-stock-insuficiente.png)

La prueba automatizada `python manage.py test orders` comprueba también que una solicitud anónima recibe HTTP 401, que el personal obtiene solo sus pedidos en la API, que un precio enviado por el cliente se ignora y que un fallo en una línea revierte los descuentos anteriores. La base de prueba quedó con stock cero y un solo pedido en el escenario de la última unidad.
