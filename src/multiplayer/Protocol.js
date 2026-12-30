// Multiplayer protocol skeleton — the architecture is multiplayer-ready
// (player synchronization, server-authoritative simulation) but the initial
// build is offline-only. No fake multiplayer: nothing here opens sockets.

export const ProtocolVersion = 1;

export const MessageType = {
  HANDSHAKE: 'handshake',
  JOIN_WORLD: 'join_world',
  PLAYER_STATE: 'player_state',
  BUILDING_PLACED: 'building_placed',
  INVENTORY_SYNC: 'inventory_sync',
  CHAT: 'chat',
  ERROR: 'error',
};

export class MultiplayerClient {
  constructor() {
    this.connected = false;
    this._send = null;
    this._receive = null;
    this.peers = new Map();
  }

  connect(url) {
    // Only real transports. In this offline build, no sockets are opened.
    this.connected = false;
    return null;
  }

  joinWorld(seed, playerName) {
    // Server would broadcast to all peers, authoring chunk + NPC + building state.
    return null;
  }

  sendPlayerState(state) { /* not used offline */ }

  disconnect() { this.connected = false; this.peers.clear(); }
}
