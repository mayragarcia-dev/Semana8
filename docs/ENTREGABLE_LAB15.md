# Laboratorio 15 · Auditoría de seguridad de la tienda

## Resultados de la auditoría

| Comprobación | Hallazgo y corrección | Evidencia |
| --- | --- | --- |
| JWT: emisión y duración | SimpleJWT entrega access de 15 minutos, refresh de un día e identidad. El acceso protegido usa la cabecera Bearer. | Django comprueba emisión, rechazo de credenciales, acceso vencido, renovación y refresh vencido. |
| Manejo del token y cierre de sesión | El cliente anterior persistía los JWT en almacenamiento web. Axios ahora los guarda en memoria, elimina las claves antiguas al abrir la aplicación, comparte una sola renovación entre solicitudes simultáneas y repite cada petición como máximo una vez. Si no puede renovar, borra la sesión y abre ingreso, incluso desde el carrito. | Se comprobaron el refresco y la redirección en Edge. Recargar la página requiere iniciar sesión de nuevo. El carrito mantiene su persistencia. |
| Catálogo público y permisos de personal | El catálogo y las categorías se pueden leer sin sesión. Crear, modificar o eliminar exige personal. | Las pruebas registran lectura anónima 200, escritura de un cliente autenticado 403 y alta de una categoría por personal 201. |
| Pedidos protegidos y aislamiento | La consulta se filtra por el usuario autenticado antes de buscar el ID. Ser personal tampoco da acceso al pedido de otro desde esta API. | El cliente HTTP obtuvo 401 sin token, 200 con el token del dueño y 404 al consultar el mismo ID con otro token. |
| Total calculado en el servidor | Se enviaron un total manipulado y un precio unitario de S/ 0.01. La API confirmó el importe del catálogo y guardó ese precio de compra en la línea. El total se calcula a partir de las líneas persistidas. | POST 201 con total S/ 179.90. GET posterior 200 con precio unitario y total de S/ 179.90. El test automatizado repite el caso con un producto de S/ 19.90. |
| Configuración entre equipos | Django lee la clave secreta, los hosts permitidos y los orígenes CORS del entorno. Vite admite solo la URL pública de la API mediante `VITE_API_BASE_URL`. Los archivos locales de entorno se excluyen de Git. | Valores y arranque en el [README](../README.md). Se verificó compilación y comunicación entre navegador y API en puertos separados. |

## Evidencia de caducidad

Prueba en Edge con tiempos acortados solo en una base temporal. Un acceso vencido obtuvo 401. Dos solicitudes concurrentes compartieron un refresco que respondió 200 y ambas se completaron con 200 al reintentarse. Tras vencer también el refresh, el servidor devolvió 401 y el navegador abrió `#/login?next=cart`. Los JWT y la identidad quedaron fuera de `localStorage` y `sessionStorage`.

![Formulario de ingreso tras caducar la sesión desde el carrito](evidencias/lab15-sesion-caducada.png)

## Pendientes

- En un despliegue público, configurar HTTPS, mantener `DJANGO_DEBUG` desactivado y generar una clave distinta por entorno. Si alguna instalación usó la antigua clave de desarrollo publicada, debe rotarla.
- El botón Salir descarta los JWT del navegador. La revocación en el servidor de un refresh ya emitido queda como mejora de producción.
- El informe cubre las comprobaciones indicadas en el PDF. Si en clase se proporcionó una lista adicional, queda contrastarla con este informe.
