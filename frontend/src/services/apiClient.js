import axios from 'axios'

// Mantén la dirección de la API en este único lugar.
export const API_BASE_URL = 'http://127.0.0.1:8000/api/'
const api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 })

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('authToken')
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

api.interceptors.response.use(undefined, (error) => {
  const token = window.localStorage.getItem('authToken')
  if (token && error.response?.status === 401 &&
    error.config?.url === 'orders/' && error.config.headers.Authorization === `Token ${token}`) {
    window.localStorage.removeItem('authToken')
    window.localStorage.removeItem('authUser')
    window.dispatchEvent(new Event('shop-session-expired'))
  }
  return Promise.reject(error)
})

export default api
