require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

/**
 * ChatSocketServer
 * --------------------------------------------------------------------------
 * Dong goi toan bo vong doi Socket.io cho luong chat real-time cua BKHouse.
 *
 * NGUYEN TAC BAT BIEN (Socket Contract voi Angular) - KHONG duoc doi:
 *   - Inbound : 'joinConversation'(conversationId), 'leaveConversation'(conversationId),
 *               'sendMessage'(data), 'newRep'(data), 'disconnect'
 *   - Outbound: 'newMessageSent' (phat toi room = data.chatId, payload = data),
 *               'newRepReceiver' (phat toi room = 'newRepId',  payload = data)
 *
 * Moi su kien duoc boc tach thanh mot method tuong minh + guard clause dau ham,
 * thay cho khoi io.on('connection') long cac socket.on lat nhat kieu cu.
 */
class ChatSocketServer {
  constructor(port) {
    this.port = port || process.env.PORT || 3000;
    this.app = express();
    this.httpServer = http.createServer(this.app);
    this.io = new Server(this.httpServer, {
      cors: { origin: '*' },
    });
  }

  /** Khoi dong: gan handler 'connection' va mo cong lang nghe. */
  start() {
    this.io.on('connection', (socket) => this.handleConnection(socket));
    this.httpServer.listen(this.port, () => {
      console.log(`listening on port ${this.port}`);
    });
    return this.app;
  }

  /** Dang ky toan bo event listener cho 1 client vua ket noi. */
  handleConnection(socket) {
    console.log(`user ${socket.id} connected`);

    socket.on('joinConversation', (conversationId) => this.onJoinConversation(socket, conversationId));
    socket.on('leaveConversation', (conversationId) => this.onLeaveConversation(socket, conversationId));
    socket.on('sendMessage', (data) => this.onSendMessage(socket, data));
    socket.on('newRep', (data) => this.onNewRep(socket, data));
    socket.on('disconnect', () => this.onDisconnect(socket));
  }

  // ===================== EVENT HANDLERS =====================

  async onJoinConversation(socket, conversationId) {
    try {
      // Guard clause: thieu id phong -> bo qua, khong join lung tung.
      if (!conversationId) return;

      socket.join(conversationId);
      console.log(`user ${socket.id} join ${conversationId}`);
    } catch (err) {
      console.error('onJoinConversation error:', err);
    }
  }

  async onLeaveConversation(socket, conversationId) {
    try {
      if (!conversationId) return;

      socket.leave(conversationId);
      console.log(`user ${socket.id} leave ${conversationId}`);
    } catch (err) {
      console.error('onLeaveConversation error:', err);
    }
  }

  async onSendMessage(socket, data) {
    try {
      // Guard clause: payload rong hoac thieu chatId -> khong phat di.
      if (!data || !data.chatId) return;

      // GIU NGUYEN contract: phat 'newMessageSent' toi room = data.chatId, payload = data.
      socket.to(data.chatId).emit('newMessageSent', data);
    } catch (err) {
      console.error('onSendMessage error:', err);
    }
  }

  async onNewRep(socket, data) {
    try {
      if (!data) return;

      // GIU NGUYEN contract: phat 'newRepReceiver' toi room co dinh 'newRepId'.
      socket.to('newRepId').emit('newRepReceiver', data);
    } catch (err) {
      console.error('onNewRep error:', err);
    }
  }

  onDisconnect(socket) {
    console.log('user disconnected');
  }
}

// Khoi tao & chay server (giu hanh vi cu: listen ngay khi load module).
const chatSocketServer = new ChatSocketServer(process.env.PORT || 3000);
const app = chatSocketServer.start();

module.exports = app;
