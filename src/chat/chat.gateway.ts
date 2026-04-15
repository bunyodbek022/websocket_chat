import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'

@WebSocketGateway({
  cors: { origin: '*' },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer()
  server: Server

  private users = new Map<string, string>()

  handleConnection(socket: Socket) {
    console.log(`✅ Ulandi: ${socket.id}`)
  }

  handleDisconnect(socket: Socket) {
    const ism = this.users.get(socket.id)
    if (!ism) return
    this.users.delete(socket.id)

    this.server.emit('user_chiqdi', {
      xabar: `${ism} chatdan chiqdi 👋`,
      onlinelar: this.users.size, // ✅ delete dan KEYIN
    })
  }

  @SubscribeMessage('join')
  handleJoin(
    @MessageBody() ism: string,
    @ConnectedSocket() socket: Socket,
  ) {
    this.users.set(socket.id, ism) // ✅ AVVAL saqlash

    socket.emit('joined', {
      xabar: `Xush kelibsiz, ${ism}! 🎉`,
      sizId: socket.id,
    })

    // Boshqalarga — yangilangan son bilan
    socket.broadcast.emit('user_kirdi', {
      xabar: `${ism} chatga kirdi 🟢`,
      onlinelar: this.users.size, // ✅ set dan KEYIN
    })

    // Online sonni hamma uchun yangilash
    this.server.emit('online_yangilandi', this.users.size)
  }

  @SubscribeMessage('xabar_yukor')
  handleMessage(
    @MessageBody() matn: string,
    @ConnectedSocket() socket: Socket,
  ) {
    const ism = this.users.get(socket.id) || 'Noma\'lum'

    this.server.emit('yangi_xabar', {
      ism,
      matn,
      vaqt: new Date().toLocaleTimeString(),
      socketId: socket.id,
    })
  }

  @SubscribeMessage('yozmoqda')
  handleTyping(@ConnectedSocket() socket: Socket) {
    const ism = this.users.get(socket.id)
    socket.broadcast.emit('kimdir_yozmoqda', {
      xabar: `${ism} yozmoqda...`,
    })
  }

  @SubscribeMessage('onlinelar')
  handleOnlineUsers(@ConnectedSocket() socket: Socket) {
    const list = Array.from(this.users.values())
    socket.emit('onlinelar_royxati', list)
  }
}