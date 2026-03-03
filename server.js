const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 2000,
  pingTimeout: 5000
});

app.use(express.static(path.join(__dirname, 'public')));

// ─── Lobby Management ────────────────────────────────────────────────────────
const lobbies = {}; // { code: { players: Map<socketId, playerData>, state: 'waiting'|'racing'|'finished' } }
const MAX_PLAYERS = 8;

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getLobbyBySocket(socketId) {
  for (const [code, lobby] of Object.entries(lobbies)) {
    if (lobby.players.has(socketId)) return { code, lobby };
  }
  return null;
}

// ─── Socket.io Events ─────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // --- Create Lobby ---
  socket.on('create_lobby', ({ playerName, character, kart }) => {
    let code;
    do { code = generateCode(); } while (lobbies[code]);

    lobbies[code] = {
      players: new Map(),
      state: 'waiting',
      circuit: null,
      host: socket.id,
      raceStart: null,
      finishOrder: []
    };

    const playerData = {
      id: socket.id,
      name: playerName || 'Player',
      character: character || 'mario',
      kart: kart || 'standard',
      position: { x: 0, y: 0, z: 0 },
      rotation: 0,
      speed: 0,
      lap: 0,
      checkpoint: 0,
      item: null,
      finished: false,
      finishTime: null,
      rank: 0,
      ready: false
    };

    lobbies[code].players.set(socket.id, playerData);
    socket.join(code);
    socket.emit('lobby_created', { code, playerId: socket.id, players: getPlayersArray(code) });
    console.log(`[Lobby] Created ${code} by ${socket.id}`);
  });

  // --- Join Lobby ---
  socket.on('join_lobby', ({ code, playerName, character, kart }) => {
    if (!lobbies[code]) {
      socket.emit('error', { message: 'Lobby not found' });
      return;
    }
    if (lobbies[code].players.size >= MAX_PLAYERS) {
      socket.emit('error', { message: 'Lobby is full' });
      return;
    }
    if (lobbies[code].state !== 'waiting') {
      socket.emit('error', { message: 'Race already in progress' });
      return;
    }

    const playerData = {
      id: socket.id,
      name: playerName || 'Player',
      character: character || 'mario',
      kart: kart || 'standard',
      position: { x: 0, y: 0, z: 0 },
      rotation: 0,
      speed: 0,
      lap: 0,
      checkpoint: 0,
      item: null,
      finished: false,
      finishTime: null,
      rank: 0,
      ready: false
    };

    lobbies[code].players.set(socket.id, playerData);
    socket.join(code);
    socket.emit('lobby_joined', { code, playerId: socket.id, players: getPlayersArray(code), host: lobbies[code].host });
    io.to(code).emit('player_joined', { player: playerData, players: getPlayersArray(code) });
    console.log(`[Lobby] ${socket.id} joined ${code}`);
  });

  // --- Player Ready ---
  socket.on('player_ready', ({ code, circuit }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    const player = lobby.players.get(socket.id);
    if (!player) return;
    player.ready = true;
    if (socket.id === lobby.host && circuit) lobby.circuit = circuit;
    io.to(code).emit('player_ready_update', { playerId: socket.id, players: getPlayersArray(code) });

    // Auto-start if all ready and at least 1 player
    const allReady = [...lobby.players.values()].every(p => p.ready);
    if (allReady && lobby.players.size >= 1) {
      startRace(code);
    }
  });

  // --- Position Update ---
  socket.on('position_update', ({ code, position, rotation, speed, lap, checkpoint, item, drifting }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    const player = lobby.players.get(socket.id);
    if (!player) return;

    player.position = position;
    player.rotation = rotation;
    player.speed = speed;
    if (lap !== undefined) player.lap = lap;
    if (checkpoint !== undefined) player.checkpoint = checkpoint;
    if (item !== undefined) player.item = item;
    player.drifting = drifting;

    // Broadcast to others
    socket.to(code).emit('player_moved', {
      id: socket.id,
      position, rotation, speed, lap, checkpoint, item, drifting
    });

    // Update rankings
    updateRankings(code);
    io.to(code).emit('rankings_update', { rankings: getRankings(code) });
  });

  // --- Item Used ---
  socket.on('item_used', ({ code, itemType, targetId, data }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    io.to(code).emit('item_spawned', { fromId: socket.id, itemType, targetId, data });
  });

  // --- Item Hit ---
  socket.on('item_hit', ({ code, victimId, itemType }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    io.to(code).emit('player_hit', { victimId, itemType, attackerId: socket.id });
  });

  // --- Player Finished ---
  socket.on('player_finished', ({ code, finishTime }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    const player = lobby.players.get(socket.id);
    if (!player || player.finished) return;
    player.finished = true;
    player.finishTime = finishTime;
    lobby.finishOrder.push({ id: socket.id, name: player.name, time: finishTime });
    io.to(code).emit('player_finished', { playerId: socket.id, name: player.name, time: finishTime, finishOrder: lobby.finishOrder });

    // Check if all finished
    const allFinished = [...lobby.players.values()].every(p => p.finished);
    if (allFinished) {
      lobby.state = 'finished';
      io.to(code).emit('race_finished', { finishOrder: lobby.finishOrder });
    }
  });

  // --- Chat message ---
  socket.on('chat', ({ code, message }) => {
    const lobby = lobbies[code];
    if (!lobby) return;
    const player = lobby.players.get(socket.id);
    if (!player) return;
    io.to(code).emit('chat', { name: player.name, message });
  });

  // --- Disconnection ---
  socket.on('disconnect', () => {
    console.log(`[-] Disconnected: ${socket.id}`);
    const result = getLobbyBySocket(socket.id);
    if (!result) return;
    const { code, lobby } = result;
    lobby.players.delete(socket.id);

    if (lobby.players.size === 0) {
      delete lobbies[code];
      console.log(`[Lobby] ${code} deleted (empty)`);
      return;
    }

    // Transfer host
    if (lobby.host === socket.id) {
      lobby.host = lobby.players.keys().next().value;
      io.to(code).emit('new_host', { hostId: lobby.host });
    }

    io.to(code).emit('player_left', { playerId: socket.id, players: getPlayersArray(code) });
  });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getPlayersArray(code) {
  return [...lobbies[code].players.values()];
}

function startRace(code) {
  const lobby = lobbies[code];
  if (!lobby) return;
  lobby.state = 'racing';
  lobby.raceStart = Date.now();
  lobby.finishOrder = [];
  // Reset player progress
  lobby.players.forEach(p => {
    p.lap = 0; p.checkpoint = 0; p.finished = false; p.finishTime = null;
  });
  io.to(code).emit('race_start', { circuit: lobby.circuit, timestamp: lobby.raceStart, players: getPlayersArray(code) });
  console.log(`[Race] Started in lobby ${code}`);
}

function updateRankings(code) {
  const lobby = lobbies[code];
  if (!lobby) return;
  const sorted = [...lobby.players.values()].sort((a, b) => {
    if (b.lap !== a.lap) return b.lap - a.lap;
    if (b.checkpoint !== a.checkpoint) return b.checkpoint - a.checkpoint;
    return 0;
  });
  sorted.forEach((p, i) => { p.rank = i + 1; });
}

function getRankings(code) {
  const lobby = lobbies[code];
  if (!lobby) return [];
  return [...lobby.players.values()]
    .sort((a, b) => a.rank - b.rank)
    .map(p => ({ id: p.id, name: p.name, character: p.character, rank: p.rank, lap: p.lap }));
}

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏁 Mario Kart Web Server running on http://localhost:${PORT}\n`);
});
