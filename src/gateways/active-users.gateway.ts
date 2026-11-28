import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ActiveUsersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private activeUsers = 0;

  handleConnection(client: Socket) {
    this.activeUsers++;
    this.broadcastActiveUsers();
  }

  handleDisconnect(client: Socket) {
    this.activeUsers--;
    this.broadcastActiveUsers();
  }

  private broadcastActiveUsers() {
    this.server.emit('liveUsersCount', this.activeUsers);
  }
}
