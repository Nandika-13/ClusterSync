import { Server as SocketIOServer } from 'socket.io'
import http from 'http'

class SocketService {
  private io: SocketIOServer | null = null

  init(server: http.Server) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || '*',
        methods: ['GET', 'POST']
      }
    })

    this.io.on('connection', (socket) => {
      console.log(`Socket client connected: ${socket.id}`)

      // Send connection status and initial client counts
      socket.emit('connection_status', {
        status: 'connected',
        activeClients: this.io ? this.io.engine.clientsCount : 0
      })

      // Alert other clients on user connection count increase
      this.io?.emit('connection_status', {
        status: 'connected',
        activeClients: this.io ? this.io.engine.clientsCount : 0
      })

      socket.on('disconnect', () => {
        console.log(`Socket client disconnected: ${socket.id}`)
        this.io?.emit('connection_status', {
          status: 'connected',
          activeClients: this.io ? this.io.engine.clientsCount : 0
        })
      })
    })

    return this.io
  }

  getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error('Socket.io has not been initialized yet')
    }
    return this.io
  }

  emit(event: string, data: any) {
    if (this.io) {
      this.io.emit(event, data)
    }
  }
}

export const socketService = new SocketService()
