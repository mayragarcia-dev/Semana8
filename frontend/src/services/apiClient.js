import axios from 'axios'

// Mantén la dirección de la API en este único lugar.
export const API_BASE_URL = 'http://127.0.0.1:8000/api/'
const ACCESS_KEY = 'shopAccessToken'
const REFRESH_KEY = 'shopRefreshToken'

function stored(key) {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(key)
}

let accessToken = stored(ACCESS_KEY)
let refreshToken = stored(REFRESH_KEY)

export function setTokens(access, refresh) {
  accessToken = access
  refreshToken = refresh
  window.localStorage.setItem(ACCESS_KEY, access)
  window.localStorage.setItem(REFRESH_KEY, refresh)
}

export function hasAccessToken() {
  return Boolean(accessToken || stored(ACCESS_KEY))
}

export function clearTokens() {
  accessToken = null
  refreshToken = null
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(ACCESS_KEY)
    window.localStorage.removeItem(REFRESH_KEY)
  }
}

const api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 })

api.interceptors.request.use((config) => {
  accessToken = accessToken || stored(ACCESS_KEY)
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config
  const isTokenRoute = /(^|\/)token(?:\/refresh)?\/?$/.test(request?.url || '')
  refreshToken = refreshToken || stored(REFRESH_KEY)

  if (error.response?.status === 401 && refreshToken && request && !request._refreshAttempt && !isTokenRoute) {
    request._refreshAttempt = true
    try {
      const { data } = await axios.post(`${API_BASE_URL}token/refresh/`, { refresh: refreshToken })
      setTokens(data.access, data.refresh || refreshToken)
      request.headers.Authorization = `Bearer ${data.access}`
      return api(request)
    } catch (refreshError) {
      clearTokens()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('shop-session-expired'))
      return Promise.reject(refreshError)
    }
  }
  return Promise.reject(error)
})

export default api
