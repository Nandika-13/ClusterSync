"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.socketService = void 0;
const socket_io_1 = require("socket.io");
class SocketService {
    io = null;
    init(server) {
        this.io = new socket_io_1.Server(server, {
            cors: {
                origin: '*',
                methods: ['GET', 'POST']
            }
        });
        this.io.on('connection', (socket) => {
            console.log(`Socket client connected: ${socket.id}`);
            // Send connection status and initial client counts
            socket.emit('connection_status', {
                status: 'connected',
                activeClients: this.io ? this.io.engine.clientsCount : 0
            });
            // Alert other clients on user connection count increase
            this.io?.emit('connection_status', {
                status: 'connected',
                activeClients: this.io ? this.io.engine.clientsCount : 0
            });
            socket.on('disconnect', () => {
                console.log(`Socket client disconnected: ${socket.id}`);
                this.io?.emit('connection_status', {
                    status: 'connected',
                    activeClients: this.io ? this.io.engine.clientsCount : 0
                });
            });
        });
        return this.io;
    }
    getIO() {
        if (!this.io) {
            throw new Error('Socket.io has not been initialized yet');
        }
        return this.io;
    }
    emit(event, data) {
        if (this.io) {
            this.io.emit(event, data);
        }
    }
}
exports.socketService = new SocketService();
