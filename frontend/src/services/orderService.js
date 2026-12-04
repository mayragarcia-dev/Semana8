import api from './apiClient.js'

export async function listOrders() {
  const { data } = await api.get('orders/')
  return data
}

export async function createOrder(items) {
  const { data } = await api.post('orders/', { items })
  return data
}
