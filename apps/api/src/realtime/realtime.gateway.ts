import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WsException,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { Logger, UseGuards } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'

interface AuthenticatedSocket extends Socket {
  userId?: string
  role?: string
  driverProfileId?: string
}

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  transports: ['websocket', 'polling'], // polling fallback for poor connections
  pingTimeout: 60000,
  pingInterval: 25000,
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private server: Server

  private readonly logger = new Logger(RealtimeGateway.name)
  private readonly connectedDrivers = new Map<string, string>() // driverProfileId → socketId

  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket gateway initialized')
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '')

      if (!token) {
        client.disconnect(true)
        return
      }

      const payload = this.jwtService.verify(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      })

      client.userId = payload.sub
      client.role = payload.role

      // Join personal room
      client.join(`user:${payload.sub}`)

      this.logger.log(`Client connected: ${client.id} (user: ${payload.sub}, role: ${payload.role})`)
    } catch {
      client.disconnect(true)
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.logger.log(`Client disconnected: ${client.id} (user: ${client.userId})`)
      // Remove from driver map if applicable
      for (const [driverProfileId, socketId] of this.connectedDrivers) {
        if (socketId === client.id) {
          this.connectedDrivers.delete(driverProfileId)
          break
        }
      }
    }
  }

  @SubscribeMessage('driver:register')
  handleDriverRegister(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { driverProfileId: string },
  ) {
    if (client.role !== 'DRIVER') throw new WsException('Unauthorized')
    client.driverProfileId = data.driverProfileId
    client.join(`driver:${data.driverProfileId}`)
    this.connectedDrivers.set(data.driverProfileId, client.id)
    return { registered: true }
  }

  @SubscribeMessage('delivery:watch')
  handleWatchDelivery(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { deliveryId: string },
  ) {
    client.join(`delivery:${data.deliveryId}`)
    return { watching: data.deliveryId }
  }

  @SubscribeMessage('delivery:unwatch')
  handleUnwatchDelivery(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { deliveryId: string },
  ) {
    client.leave(`delivery:${data.deliveryId}`)
    return { unwatched: data.deliveryId }
  }

  @SubscribeMessage('admin:monitor')
  handleAdminMonitor(@ConnectedSocket() client: AuthenticatedSocket) {
    if (!['ADMIN', 'SUPER_ADMIN', 'SUPPORT_STAFF'].includes(client.role || '')) {
      throw new WsException('Insufficient permissions')
    }
    client.join('admin:monitoring')
    return { monitoring: true }
  }

  // ─────────────────────────────────────────────
  // Server-to-client emit helpers
  // ─────────────────────────────────────────────

  emitToDelivery(deliveryId: string, event: string, data: unknown) {
    this.server.to(`delivery:${deliveryId}`).emit(event, {
      ...((data as Record<string, unknown>) || {}),
      timestamp: new Date().toISOString(),
    })
  }

  emitToDriver(driverProfileId: string, event: string, data: unknown) {
    this.server.to(`driver:${driverProfileId}`).emit(event, data)
  }

  emitToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data)
  }

  emitToAdmins(event: string, data: unknown) {
    this.server.to('admin:monitoring').emit(event, data)
  }

  broadcastDriverLocation(driverProfileId: string, location: unknown) {
    this.server.to('admin:monitoring').emit('admin:driver_location', {
      driverProfileId,
      location,
      timestamp: new Date().toISOString(),
    })
  }

  getConnectedDriversCount(): number {
    return this.connectedDrivers.size
  }
}
