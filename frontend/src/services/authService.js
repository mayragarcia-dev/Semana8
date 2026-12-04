import api from './apiClient.js'

export async function login(credentials) {
  const { data } = await api.post('auth/login/', credentials)
  return data
}

export async function logout() {
  await api.post('auth/logout/')
}
