// ════════════════════════════════════════════════════════════
//  network.js  –  Socket.io client + state sync
// ════════════════════════════════════════════════════════════
'use strict';

class NetworkManager {
    constructor() {
        this.socket = null;
        this.connected = false;
        this.lobbyCode = null;
        this.playerId = null;
        this.isHost = false;
        this.players = {};  // id → player data

        // Callbacks set by game/main
        this.onLobbyCreated = null;
        this.onLobbyJoined = null;
        this.onPlayerJoined = null;
        this.onPlayerLeft = null;
        this.onRaceStart = null;
        this.onPlayerMoved = null;
        this.onRankingsUpdate = null;
        this.onPlayerFinished = null;
        this.onRaceFinished = null;
        this.onItemSpawned = null;
        this.onPlayerHit = null;
        this.onChat = null;
        this.onError = null;
        this.onPlayerReady = null;
        this.onNewHost = null;

        this._positionTimer = 0;
        this._sendInterval = 1000 / MK.POSITION_SEND_RATE;
    }

    connect() {
        const serverUrl = window.location.origin;
        this.socket = io(serverUrl, { transports: ['websocket', 'polling'] });

        this.socket.on('connect', () => {
            this.connected = true;
            this.playerId = this.socket.id;
            console.log('[Net] Connected:', this.playerId);
        });

        this.socket.on('disconnect', () => {
            this.connected = false;
            console.log('[Net] Disconnected');
        });

        this.socket.on('lobby_created', (data) => {
            this.lobbyCode = data.code;
            this.isHost = true;
            this.players = {};
            data.players.forEach(p => { this.players[p.id] = p; });
            if (this.onLobbyCreated) this.onLobbyCreated(data);
        });

        this.socket.on('lobby_joined', (data) => {
            this.lobbyCode = data.code;
            this.isHost = (data.host === data.playerId);
            data.players.forEach(p => { this.players[p.id] = p; });
            if (this.onLobbyJoined) this.onLobbyJoined(data);
        });

        this.socket.on('player_joined', (data) => {
            data.players.forEach(p => { this.players[p.id] = p; });
            if (this.onPlayerJoined) this.onPlayerJoined(data);
        });

        this.socket.on('player_left', (data) => {
            delete this.players[data.playerId];
            data.players.forEach(p => { this.players[p.id] = p; });
            if (this.onPlayerLeft) this.onPlayerLeft(data);
        });

        this.socket.on('new_host', ({ hostId }) => {
            this.isHost = (hostId === this.playerId);
            if (this.onNewHost) this.onNewHost(hostId);
        });

        this.socket.on('player_ready_update', (data) => {
            data.players.forEach(p => { this.players[p.id] = p; });
            if (this.onPlayerReady) this.onPlayerReady(data);
        });

        this.socket.on('race_start', (data) => {
            if (this.onRaceStart) this.onRaceStart(data);
        });

        this.socket.on('player_moved', (data) => {
            if (this.onPlayerMoved) this.onPlayerMoved(data);
        });

        this.socket.on('rankings_update', (data) => {
            if (this.onRankingsUpdate) this.onRankingsUpdate(data);
        });

        this.socket.on('player_finished', (data) => {
            if (this.onPlayerFinished) this.onPlayerFinished(data);
        });

        this.socket.on('race_finished', (data) => {
            if (this.onRaceFinished) this.onRaceFinished(data);
        });

        this.socket.on('item_spawned', (data) => {
            if (this.onItemSpawned) this.onItemSpawned(data);
        });

        this.socket.on('player_hit', (data) => {
            if (this.onPlayerHit) this.onPlayerHit(data);
        });

        this.socket.on('chat', (data) => {
            if (this.onChat) this.onChat(data);
        });

        this.socket.on('error', (data) => {
            console.error('[Net] Error:', data.message);
            if (this.onError) this.onError(data);
        });
    }

    createLobby(playerName, character, kart) {
        if (!this.socket) this.connect();
        this.socket.emit('create_lobby', { playerName, character, kart });
    }

    joinLobby(code, playerName, character, kart) {
        if (!this.socket) this.connect();
        this.socket.emit('join_lobby', { code, playerName, character, kart });
    }

    sendReady(circuit) {
        this.socket.emit('player_ready', { code: this.lobbyCode, circuit });
    }

    sendPosition(kart) {
        if (!this.socket || !this.lobbyCode) return;
        const now = Date.now();
        if (now - this._positionTimer < this._sendInterval) return;
        this._positionTimer = now;
        this.socket.emit('position_update', {
            code: this.lobbyCode,
            position: { x: kart.physics.pos.x, y: kart.physics.pos.y, z: kart.physics.pos.z },
            rotation: kart.physics.heading,
            speed: kart.physics.speed,
            lap: kart.lap,
            checkpoint: kart.checkpointIdx,
            item: kart.item,
            drifting: kart.physics.drifting,
        });
    }

    sendItemUsed(itemType, data) {
        this.socket.emit('item_used', { code: this.lobbyCode, itemType, data });
    }

    sendItemHit(victimId, itemType) {
        this.socket.emit('item_hit', { code: this.lobbyCode, victimId, itemType });
    }

    sendFinished(finishTime) {
        this.socket.emit('player_finished', { code: this.lobbyCode, finishTime });
    }

    sendChat(message) {
        this.socket.emit('chat', { code: this.lobbyCode, message });
    }

    leave() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.lobbyCode = null;
        this.connected = false;
        this.players = {};
    }
}

// Singleton
const NET = new NetworkManager();
