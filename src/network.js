const DEFAULT_URL = import.meta.env.VITE_GAME_SERVER_URL || '';

function socketUrl(value) {
  const url = new URL(value, window.location.href);
  if (url.protocol === 'https:') url.protocol = 'wss:';
  if (url.protocol === 'http:') url.protocol = 'ws:';
  if (url.protocol !== 'ws:' && url.protocol !== 'wss:') {
    throw new Error('The game server URL must use HTTP(S) or WS(S).');
  }
  url.pathname = '/play';
  url.search = '';
  url.hash = '';
  return url.toString();
}

export class SurvivalNetwork {
  constructor(options = {}) {
    this.url = options.url || DEFAULT_URL;
    this.name = options.name || 'Wanderer';
    this.room = options.room || 'valley';
    this.onStatus = options.onStatus || (() => {});
    this.onPlayers = options.onPlayers || (() => {});
    this.onPlayerJoined = options.onPlayerJoined || (() => {});
    this.onPlayerState = options.onPlayerState || (() => {});
    this.onPlayerLeft = options.onPlayerLeft || (() => {});
    this.socket = null;
    this.id = null;
    this.lastSent = 0;
    this.retryTimer = null;
    this.closedByUser = false;
    this.roomFull = false;
  }

  connect() {
    if (!this.url) {
      this.onStatus('unconfigured');
      return;
    }
    this.closedByUser = false;
    this.roomFull = false;
    this.onStatus('connecting');
    let address;
    try {
      address = socketUrl(this.url);
    } catch (error) {
      console.error('[Survival Gaem] Invalid multiplayer URL:', error);
      this.onStatus('offline');
      return;
    }

    try {
      this.socket = new WebSocket(address);
    } catch (error) {
      console.error('[Survival Gaem] Multiplayer connection failed:', error);
      this.onStatus('offline');
      this.scheduleReconnect();
      return;
    }

    this.socket.addEventListener('open', () => {
      this.socket?.send(JSON.stringify({ type: 'join', room: this.room, name: this.name }));
    });

    this.socket.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(event.data); }
      catch { return; }
      if (message.type === 'welcome') {
        this.id = message.id;
        this.onStatus('online');
        this.onPlayers(Array.isArray(message.players) ? message.players : []);
      } else if (message.type === 'player:joined') {
        this.onPlayerJoined(message.player);
      } else if (message.type === 'player:state') {
        this.onPlayerState(message.player);
      } else if (message.type === 'player:left') {
        this.onPlayerLeft(message.id);
      } else if (message.type === 'room:full') {
        this.roomFull = true;
        this.closedByUser = true;
        this.onStatus('full');
        this.socket?.close();
      } else if (message.type === 'error') {
        console.warn('[Survival Gaem] Multiplayer server:', message.message);
      }
    });

    this.socket.addEventListener('close', () => {
      this.id = null;
      this.onStatus(this.roomFull ? 'full' : 'offline');
      this.onPlayers([]);
      if (!this.roomFull) this.scheduleReconnect();
    });

    this.socket.addEventListener('error', () => this.onStatus('offline'));
  }

  sendState(state) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN || !this.id) return;
    const now = performance.now();
    if (now - this.lastSent < 100) return;
    this.lastSent = now;
    const packet = {
      type: 'state',
      x: Number(state.x) || 0,
      y: Number(state.y) || 0,
      z: Number(state.z) || 0,
      yaw: Number(state.yaw) || 0,
      moving: !!state.moving,
      running: !!state.running
    };
    try { this.socket.send(JSON.stringify(packet)); }
    catch (error) { console.warn('[Survival Gaem] Could not send player state:', error); }
  }

  scheduleReconnect() {
    if (this.closedByUser || !this.url || this.retryTimer) return;
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, 4000);
  }

  close() {
    this.closedByUser = true;
    if (this.retryTimer) window.clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.socket?.close();
    this.socket = null;
    this.id = null;
  }
}
