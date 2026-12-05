# API de catálogo, pedidos y cliente React

Proyecto académico que integra una API REST de catálogo (categorías y productos) con Django REST Framework y una interfaz React con Vite. También conserva los recursos de exámenes, preguntas y opciones del laboratorio base.

## Requisitos

- Python 3.10 o posterior
- Node.js y npm

## Iniciar la API

Desde la raíz del repositorio, crea un entorno virtual, instala las dependencias y aplica las migraciones:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:DJANGO_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(48))"
$env:DJANGO_DEBUG = '1'
$env:DJANGO_ALLOWED_HOSTS = 'localhost,127.0.0.1'
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:5180'
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

La API REST Framework queda disponible en `http://127.0.0.1:8000/api/`. Desde el navegador puedes comprobar la raíz y seguir sus enlaces a los recursos.

Al aplicar las migraciones se crean tres categorías y ocho productos de ejemplo. Las imágenes locales están en `media/products/`.

Las dependencias del backend incluyen SimpleJWT. Los modelos de pedidos son `Order` y `OrderItem`.

## Iniciar el cliente React

En otra terminal, desde la raíz del repositorio:

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Vite muestra la dirección local al iniciar; en este proyecto es `http://localhost:5180/`. La configuración de Django permite solicitudes CORS desde ese origen. Ajusta `VITE_API_BASE_URL` en `frontend/.env.local` si tu API usa otra dirección. Las variables de Vite son públicas.

La pantalla React lista los productos y muestra la categoría anidada, el precio, las existencias y la imagen. Mientras carga, muestra un esqueleto; si la solicitud falla, ofrece un botón para reintentar. Las operaciones de catálogo se centralizan en `frontend/src/services/`.

## Recursos de la API

| Recurso | URL local | Métodos principales |
|---|---|---|
| Raíz | `http://127.0.0.1:8000/api/` | GET |
| Categorías | `http://127.0.0.1:8000/api/categories/` | GET, POST |
| Categoría individual | `http://127.0.0.1:8000/api/categories/{id}/` | GET, PUT, PATCH, DELETE |
| Productos | `http://127.0.0.1:8000/api/products/` | GET, POST |
| Producto individual | `http://127.0.0.1:8000/api/products/{id}/` | GET, PUT, PATCH, DELETE |
| Pedidos del usuario autenticado | `http://127.0.0.1:8000/api/orders/` | GET, POST |
| Obtener access y refresh JWT | `http://127.0.0.1:8000/api/token/` | POST |
| Refrescar access JWT | `http://127.0.0.1:8000/api/token/refresh/` | POST |
| Exámenes | `http://127.0.0.1:8000/api/exams/` | GET, POST |
| Examen individual | `http://127.0.0.1:8000/api/exams/{id}/` | GET, PUT, PATCH, DELETE |
| Preguntas | `http://127.0.0.1:8000/api/questions/` | GET, POST |
| Pregunta individual | `http://127.0.0.1:8000/api/questions/{id}/` | GET, PUT, PATCH, DELETE |
| Opciones | `http://127.0.0.1:8000/api/options/` | GET, POST |
| Opción individual | `http://127.0.0.1:8000/api/options/{id}/` | GET, PUT, PATCH, DELETE |

Las listas usan paginación por número de página, con 10 registros por página. El recurso de preguntas admite `?exam=<id>` para filtrar por examen, `?search=<texto>` para buscar en el enunciado y `?page=<número>` para cambiar de página.

Cada producto devuelve `category` como un objeto con `id`, `name` y `description`, y recibe `category_id` al crearlo o modificarlo. El campo `image` se envía como archivo multipart.

### Modelo del catálogo

- `Category`: `name` y `description`.
- `Product`: `name`, `description`, `price`, `stock`, `image` y relación obligatoria `category`.

El administrador de Django incluye listados, búsqueda y filtros por categoría para estos modelos.

### Pedidos y autenticación

`Order` registra usuario, fecha y estado. `OrderItem` conserva producto, cantidad y precio unitario del momento en que se crea el pedido. En el administrador, las líneas se editan dentro del formulario del pedido.

El ingreso recibe `{"username": "…", "password": "…"}` en `/api/token/` y devuelve `access`, `refresh` y la identidad bajo `user`. El access token dura 15 minutos; el refresh dura un día. Las credenciales incorrectas producen HTTP 401. Los pedidos requieren `Authorization: Bearer <access>` y cada usuario ve sus propios pedidos.

Para preparar las cuentas de prueba, inicia Django y entra a `/admin/` con una cuenta administradora. Si aún no existe, créala interactivamente con `python manage.py createsuperuser`; luego crea allí los dos usuarios con las credenciales acordadas en clase. No hay contraseñas de prueba fijas en el repositorio. Luego inicia React e ingresa desde el formulario.

Para registrar evidencias del cliente REST, envía un `POST` JSON a `/api/token/`. La respuesta de éxito tiene HTTP 200 y esta forma (los JWT se generan por ingreso):

```json
{
  "refresh": "<refresh JWT>",
  "access": "<access JWT>",
  "user": { "id": 1, "username": "<usuario creado en admin>", "first_name": "", "last_name": "", "email": "", "is_staff": false }
}
```

Con una contraseña incorrecta la respuesta observada es HTTP 401:

```json
{ "detail": "No active account found with the given credentials" }
```

Las pruebas de desarrollo se hicieron con una cuenta temporal dentro de una transacción revertida; no quedó ningún usuario o token de prueba permanente en la base. Las dos cuentas del equipo deben crearse desde el administrador con las credenciales acordadas en clase.

Con el access de éxito, envía `Authorization: Bearer <access>` al consultar o crear `/api/orders/`. El listado sin token devuelve HTTP 401; con access válido devuelve HTTP 200. `/api/token/refresh/` recibe `{"refresh": "<refresh JWT>"}` y devuelve un access nuevo. El cliente guarda los JWT en memoria y los limpia al salir. Al recargar la página es necesario ingresar de nuevo.

Los permisos son por recurso: categorías y productos se pueden consultar sin identificarse; crear, modificar o eliminar cualquiera de ellos requiere un usuario con `is_staff=True`; todos los métodos disponibles de pedidos requieren JWT.

## Ejemplos de solicitudes

Crear un examen:

```json
{
  "title": "Examen de prueba",
  "description": "Semana 8"
}
```

Crear una pregunta con sus opciones (debe haber exactamente una opción correcta):

```json
{
  "exam": 1,
  "text": "¿Cuánto es 2 + 2?",
  "options": [
    { "text": "4", "is_correct": true },
    { "text": "5", "is_correct": false }
  ]
}
```

Las preguntas incluyen sus opciones como una lista anidada. El campo `exam` contiene el identificador del examen asociado. Las opciones también pueden administrarse por separado en `/api/options/`, enviando el identificador de su pregunta en `question`.

## Configuración de desarrollo

- CORS permite `http://localhost:5180` mediante `django-cors-headers`.
- La API exige JWT por defecto. El catálogo admite lectura pública y restringe la escritura al personal. Los endpoints de emisión y refresco tienen su propia validación.
- La base de datos de desarrollo es SQLite (`db.sqlite3`).

## Evidencias del laboratorio 12

Consulta [el entregable y la guía de capturas](docs/ENTREGABLE_LAB12.md).

## Entregable del laboratorio 14

Consulta la [implementación y evidencias de la tienda](docs/ENTREGABLE_LAB14.md).

## Entregable del laboratorio 15

Consulta el [informe de auditoría y pruebas](docs/ENTREGABLE_LAB15.md).
