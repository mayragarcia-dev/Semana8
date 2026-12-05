# Cliente React del catálogo

Interfaz de React 19 y Vite para consultar el catálogo Django. Las instrucciones para iniciar ambos servidores están en el [README principal](../README.md).

## Desarrollo

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

La API debe estar activa en `http://127.0.0.1:8000/`; Vite muestra la dirección local del frontend, `http://localhost:5180/`.

## Servicios

- `src/services/apiClient.js`: instancia de Axios; la URL base se configura en `.env.local` mediante `VITE_API_BASE_URL`.
- `src/services/productService.js`: listar, consultar, crear, modificar y eliminar productos. Envía archivos de imagen como `FormData`.
- `src/services/categoryService.js`: listar, consultar, crear, modificar y eliminar categorías.

Los componentes consumen estos servicios y no importan Axios. El listado del catálogo muestra el objeto `category` anidado que devuelve la API.

`src/services/authService.js` gestiona ingreso y salida. `src/services/apiClient.js` es el único módulo que guarda access y refresh en memoria; su interceptor adjunta `Authorization: Bearer …` y solicita un access nuevo al endpoint de refresh cuando vence el actual. `src/components/LoginPage.jsx` contiene el formulario controlado; `App` conserva la identidad y la cabecera muestra el usuario autenticado y permite salir.
