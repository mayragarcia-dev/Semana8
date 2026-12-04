import api from './apiClient.js'
import { loadAllPages } from './loadAllPages.js'

export function listOrders() {
  return loadAllPages(async (params) => {
    const { data } = await api.get('orders/', { params })
    return data
  })
}

export async function createOrder(items) {
  const { data } = await api.post('orders/', { items })
  return data
}
