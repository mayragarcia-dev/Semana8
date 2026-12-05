import api, { clearTokens, setTokens } from './apiClient.js'

export async function login(credentials) {
  const { data } = await api.post('token/', credentials)
  setTokens(data.access, data.refresh)
  return data.user
}

export function logout() {
  clearTokens()
}
