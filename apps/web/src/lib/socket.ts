import { io, type Socket } from 'socket.io-client'
import { getAccessToken } from './api'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket || !socket.connected) {
    socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001', {
      auth: { token: getAccessToken() },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => console.log('[WS] Connected:', socket?.id))
    socket.on('disconnect', (reason) => console.log('[WS] Disconnected:', reason))
    socket.on('connect_error', (err) => console.error('[WS] Error:', err.message))
  }
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}

export function watchDelivery(deliveryId: string) {
  getSocket().emit('delivery:watch', { deliveryId })
}

export function unwatchDelivery(deliveryId: string) {
  getSocket().emit('delivery:unwatch', { deliveryId })
}

export function registerDriver(driverProfileId: string) {
  getSocket().emit('driver:register', { driverProfileId })
}
