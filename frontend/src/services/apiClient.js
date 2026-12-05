import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/'
const api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 })

let session = null

export function setTokens(access, refresh) {
  session = { access, refresh, refreshing: null }
}

export function clearTokens() {
  session = null
}

function expireSession(current) {
  if (session !== current) return
  clearTokens()
  window.dispatchEvent(new Event('shop-session-expired'))
}

api.interceptors.request.use((request) => {
  const isTokenRoute = request.url === 'token/' || request.url === 'token/refresh/'
  if (session && !isTokenRoute) {
    request.headers.Authorization = `Bearer ${session.access}`
    request.shopSession = session
  }
  return request
})

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config
  const current = request?.shopSession
  if (error.response?.status !== 401 || !current || current !== session) throw error
  if (request.shopRetried) {
    expireSession(current)
    throw error
  }
  request.shopRetried = true

  if (request.headers.Authorization === `Bearer ${current.access}`) {
    current.refreshing ??= api.post('token/refresh/', { refresh: current.refresh })
      .then(({ data }) => {
        current.access = data.access
        current.refresh = data.refresh || current.refresh
      })
      .finally(() => { current.refreshing = null })

    try {
      await current.refreshing
    } catch (refreshError) {
      expireSession(current)
      throw refreshError
    }
  }

  if (session !== current) throw error
  return api(request)
})

export default api
