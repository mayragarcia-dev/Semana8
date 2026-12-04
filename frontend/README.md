# Cliente React del catálogo

Interfaz de React 19 y Vite para consultar el catálogo Django. Las instrucciones para iniciar ambos servidores están en el [README principal](../README.md).

## Desarrollo

```powershell
npm install
npm run dev
```

La API debe estar activa en `http://127.0.0.1:8000/`; Vite muestra la dirección local del frontend, `http://localhost:5180/`.

## Servicios

- `src/services/apiClient.js`: instancia de Axios; la URL base se configura aquí.
- `src/services/productService.js`: listar, consultar, crear, modificar y eliminar productos. Envía archivos de imagen como `FormData`.
- `src/services/categoryService.js`: listar, consultar, crear, modificar y eliminar categorías.

Los componentes consumen estos servicios y no importan Axios. El listado del catálogo muestra el objeto `category` anidado que devuelve la API.

`src/services/authService.js` gestiona ingreso y salida. El token se guarda en `localStorage`, se mantiene en el estado de `App` y `apiClient.js` lo adjunta en `Authorization: Token …`. `src/components/LoginPage.jsx` contiene el formulario controlado; la cabecera muestra el usuario autenticado y permite salir.
