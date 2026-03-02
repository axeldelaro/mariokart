// ════════════════════════════════════════════════════════════
//  main.js  –  Menu/UI controller & app bootstrap
// ════════════════════════════════════════════════════════════
'use strict';

/* ── State ─────────────────────────────────────────────────── */
const APP = {
    selectedChar: 'mario',
    selectedKart: 'standard',
    selectedCircuit: 'figure8',
    playerName: 'Player',
    mode: 'solo',   // 'solo' | 'multi'
    musicVol: 0.6,
    sfxVol: 0.8,
};

/* ── Screen helpers ─────────────────────────────────────────── */
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
}

/* ── Loading screen ─────────────────────────────────────────── */
function simulateLoading() {
    const bar = document.getElementById('loading-bar');
    const txt = document.getElementById('loading-text');
    const steps = [
        [15, 'Loading Three.js…'],
        [35, 'Building circuits…'],
        [55, 'Preparing karts…'],
        [75, 'Setting up physics…'],
        [90, 'Connecting engine…'],
        [100, 'Ready!'],
    ];
    let i = 0;
    const tick = () => {
        if (i >= steps.length) {
            setTimeout(() => showScreen('main-menu'), 400);
            return;
        }
        const [pct, msg] = steps[i++];
        bar.style.width = pct + '%';
        txt.textContent = msg;
        setTimeout(tick, 320 + Math.random() * 200);
    };
    setTimeout(tick, 300);
}

/* ── Character select screen ─────────────────────────────────── */
function buildCharSelect() {
    const grid = document.getElementById('char-grid');
    grid.innerHTML = '';
    Object.entries(CHARACTERS).forEach(([key, ch], idx) => {
        const card = document.createElement('div');
        card.className = 'char-card' + (key === APP.selectedChar ? ' selected' : '');
        card.style.animationDelay = (idx * 0.05) + 's';
        card.innerHTML = `<div class="c-avatar">${ch.emoji}</div><div class="c-label">${ch.name}</div>`;
        card.addEventListener('click', () => {
            document.querySelectorAll('.char-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            APP.selectedChar = key;
            updateStatsPanel();
            updatePreviewCanvas();
        });
        grid.appendChild(card);
    });

    const kartGrid = document.getElementById('kart-grid');
    kartGrid.innerHTML = '';
    const char = CHARACTERS[APP.selectedChar];
    const availKarts = char.karts || Object.keys(KARTS);
    availKarts.forEach((kKey, idx) => {
        const k = KARTS[kKey];
        if (!k) return;
        const card = document.createElement('div');
        card.className = 'kart-card' + (kKey === APP.selectedKart ? ' selected' : '');
        card.innerHTML = `<div class="k-icon">${k.icon}</div><div class="k-name">${k.name}</div>`;
        card.addEventListener('click', () => {
            document.querySelectorAll('.kart-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            APP.selectedKart = kKey;
            updateStatsPanel();
            updatePreviewCanvas();
        });
        kartGrid.appendChild(card);
    });

    updateStatsPanel();
    updatePreviewCanvas();
}

function updateStatsPanel() {
    const stats = getEffectiveStats(APP.selectedChar, APP.selectedKart);
    const raw = stats.raw;
    const panel = document.getElementById('stats-panel');
    const rows = [
        { label: '🏎 Speed', val: raw.speed, color: '#ff4444' },
        { label: '⚡ Accel', val: raw.accel, color: '#ffcc00' },
        { label: '🔄 Handling', val: raw.handling, color: '#44cc44' },
        { label: '⚖️ Weight', val: raw.weight, color: '#8888ff' },
        { label: '🌀 Drift', val: raw.drift, color: '#ff8800' },
        { label: '📦 Items', val: raw.items, color: '#cc44cc' },
    ];
    panel.innerHTML = rows.map(r => `
    <div class="stat-row">
      <div class="stat-label">${r.label}</div>
      <div class="stat-bar-bg">
        <div class="stat-bar" style="width:${r.val * 10}%;background:${r.color}"></div>
      </div>
    </div>`).join('');
}

function updatePreviewCanvas() {
    const canvas = document.getElementById('preview-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const char = CHARACTERS[APP.selectedChar];
    const kart = KARTS[APP.selectedKart] || KARTS.standard;
    const col = '#' + (kart.color || 0xff3333).toString(16).padStart(6, '0');

    // Background gradient
    const grad = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
    grad.addColorStop(0, 'rgba(30,20,60,0.8)');
    grad.addColorStop(1, 'rgba(10,5,30,0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Draw kart body
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 45, H / 2 - 8, 90, 30, 8);
    ctx.fill();

    // Nose
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 30, H / 2 - 22, 60, 18, 6);
    ctx.fill();

    // Wheels
    ctx.fillStyle = '#222';
    [[W / 2 - 40, H / 2 + 16], [W / 2 + 40, H / 2 + 16], [W / 2 - 40, H / 2 - 2], [W / 2 + 40, H / 2 - 2]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.ellipse(x, y, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
    });

    // Driver head
    ctx.fillStyle = '#ffcc99';
    ctx.beginPath(); ctx.arc(W / 2 + 5, H / 2 - 28, 16, 0, Math.PI * 2); ctx.fill();

    // Character emoji
    ctx.font = '44px serif';
    ctx.textAlign = 'center';
    ctx.fillText(char.emoji, W / 2, H / 2 - 60);

    // Name
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Nunito, sans-serif';
    ctx.fillText(char.name + ' · ' + kart.name, W / 2, H - 10);
}

/* ── Circuit select screens ─────────────────────────────────── */
function buildCircuitSelect(containerId) {
    const grid = document.getElementById(containerId);
    grid.innerHTML = '';
    Object.entries(CIRCUITS).forEach(([key, circ]) => {
        const card = document.createElement('div');
        card.className = 'circuit-card' + (key === APP.selectedCircuit ? ' selected' : '');
        card.innerHTML = `<div class="c-emoji">${circ.meta.emoji}</div>
      <div class="c-name">${circ.meta.name}</div>
      <div class="c-diff">${circ.meta.difficulty} · ${circ.meta.description}</div>`;
        card.addEventListener('click', () => {
            document.querySelectorAll(`#${containerId} .circuit-card`).forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            APP.selectedCircuit = key;
        });
        grid.appendChild(card);
    });
}

/* ── Lobby UI ────────────────────────────────────────────────── */
function updateLobbyUI(players, myId, isHost) {
    const container = document.getElementById('lobby-players');
    container.innerHTML = '';
    for (let i = 0; i < 8; i++) {
        const p = players[i];
        const card = document.createElement('div');
        if (p) {
            const char = CHARACTERS[p.character] || CHARACTERS.mario;
            card.className = 'lobby-player-card' + (p.ready ? ' ready' : '');
            card.innerHTML = `<div class="p-char">${char.emoji}</div>
        <div class="p-name">${p.name}${p.id === myId ? ' (you)' : ''}</div>
        <div class="p-status">${p.ready ? '✅ Ready' : '⏳ Waiting'}</div>`;
        } else {
            card.className = 'lobby-player-card';
            card.innerHTML = `<div class="p-char" style="opacity:0.3">👤</div><div class="p-name" style="opacity:0.3">—</div>`;
        }
        container.appendChild(card);
    }
    // Show circuit selector only for host
    document.getElementById('circuit-selector-wrap').style.display = isHost ? '' : 'none';
}

function addChatMessage(name, message) {
    const box = document.getElementById('lobby-chat');
    const line = document.createElement('div');
    line.innerHTML = `<span style="color:#ffd700;font-weight:700">${name}</span>: ${message}`;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
}

/* ── Race bootstrapper ───────────────────────────────────────── */
function launchRace(circuitId, players, isMulti) {
    GAME.isMulti = isMulti;
    GAME.initRenderer();
    GAME.initScene(circuitId);
    GAME.setupInput();

    // Find our slot
    const playerIds = players.map(p => p.id);
    const myIdx = playerIds.indexOf(NET.playerId);
    const slot = myIdx >= 0 ? myIdx : 0;

    GAME.spawnLocalKart(APP.selectedChar, APP.selectedKart, slot);

    if (isMulti) {
        // Spawn remote karts
        players.forEach((p, i) => {
            if (p.id !== NET.playerId) {
                GAME.spawnRemoteKart(p.id, p.character || 'mario', p.kart || 'standard', i);
            }
        });

        // Network callbacks
        NET.onPlayerMoved = (data) => {
            const rk = GAME.remoteKarts[data.id];
            if (rk) rk.receiveNetworkUpdate(data);
        };

        NET.onRankingsUpdate = (data) => {
            GAME.rankings = data.rankings.map(r => ({
                ...r,
                _isLocal: r.id === NET.playerId,
            }));
        };

        NET.onPlayerLeft = (data) => {
            GAME.removeRemoteKart(data.playerId);
        };

        NET.onPlayerFinished = (data) => {
            console.log('[Race] Player finished:', data.name);
        };

        NET.onRaceFinished = (data) => {
            const order = data.finishOrder.map(e => ({
                ...e,
                character: NET.players[e.id]?.character || 'mario',
                _isLocal: e.id === NET.playerId,
            }));
            if (GAME.hud) GAME.hud.showFinish(order);
            GAME.stopLoop();
            AUDIO.stopMusic();
        };

        NET.onPlayerHit = (data) => {
            if (data.victimId === NET.playerId && GAME.localKart) {
                GAME.localKart.physics.applyHit();
                showItemFlash('red');
                AUDIO.play('hit');
            }
        };
    }

    showScreen('game-screen');
    GAME.startCountdown(() => {
        GAME.startLoop();
        // Start sending position
        if (isMulti) setInterval(() => {
            if (GAME.localKart) NET.sendPosition(GAME.localKart);
        }, 1000 / MK.POSITION_SEND_RATE);
    });

    // HUD update loop (separate from game physics)
    const hudInterval = setInterval(() => {
        if (!GAME.running) { clearInterval(hudInterval); return; }
        if (GAME.hud && GAME.localKart) {
            GAME.hud.update(
                GAME.localKart,
                Object.values(GAME.remoteKarts),
                GAME.rankings.length ? GAME.rankings : [{ id: 'local', name: GAME.localKart.charData.name, character: APP.selectedChar, rank: 1, lap: GAME.localKart.lap, _isLocal: true }]
            );
        }
    }, 50);
}

/* ── Bootstrap ────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
    AUDIO.init();

    // ── Main menu ─────────────────────────────────────────────
    document.getElementById('btn-solo').addEventListener('click', () => {
        AUDIO.resume();
        APP.mode = 'solo';
        buildCharSelect();
        showScreen('char-select');
    });

    document.getElementById('btn-multi').addEventListener('click', () => {
        AUDIO.resume();
        APP.mode = 'multi';
        showScreen('multi-menu');
    });

    document.getElementById('btn-options').addEventListener('click', () => showScreen('options-screen'));

    // ── Character select ─────────────────────────────────────
    document.getElementById('btn-go-circuit').addEventListener('click', () => {
        buildCircuitSelect('circuit-select-grid');
        showScreen('circuit-select');
    });

    document.getElementById('btn-back-char').addEventListener('click', () => {
        if (APP.mode === 'multi') showScreen('lobby-screen');
        else showScreen('main-menu');
    });

    // ── Circuit select ────────────────────────────────────────
    document.getElementById('btn-start-race').addEventListener('click', () => {
        if (APP.mode === 'solo') {
            launchRace(APP.selectedCircuit, [{ id: NET.playerId || 'local' }], false);
        } else {
            // Multi: send ready to server
            NET.sendReady(APP.selectedCircuit);
            showScreen('lobby-screen');
        }
    });

    document.getElementById('btn-back-circuit').addEventListener('click', () => {
        if (APP.mode === 'multi') showScreen('lobby-screen');
        else showScreen('char-select');
    });

    // ── Multiplayer menu ─────────────────────────────────────
    document.getElementById('btn-create-lobby').addEventListener('click', () => {
        const name = document.getElementById('mp-name').value.trim() || 'Player';
        APP.playerName = name;
        NET.connect();
        NET.onLobbyCreated = (data) => {
            document.getElementById('lobby-code-display').textContent = data.code;
            buildCircuitSelect('circuit-grid');
            updateLobbyUI(data.players, data.playerId, true);
            showScreen('lobby-screen');
        };
        NET.onError = (err) => alert('Error: ' + err.message);
        NET.createLobby(name, APP.selectedChar, APP.selectedKart);
    });

    document.getElementById('btn-join-lobby').addEventListener('click', () => {
        const code = document.getElementById('mp-code').value.trim();
        const name = document.getElementById('mp-name').value.trim() || 'Player';
        APP.playerName = name;
        if (!code || code.length !== 6) { alert('Enter a 6-digit code!'); return; }
        NET.connect();
        NET.onLobbyJoined = (data) => {
            document.getElementById('lobby-code-display').textContent = data.code;
            buildCircuitSelect('circuit-grid');
            const players = Object.values(NET.players);
            updateLobbyUI(players, data.playerId, NET.isHost);
            showScreen('lobby-screen');
        };
        NET.onError = (err) => alert('Error: ' + err.message);
        NET.joinLobby(code, name, APP.selectedChar, APP.selectedKart);
    });

    document.getElementById('btn-back-main').addEventListener('click', () => showScreen('main-menu'));

    // ── Lobby ─────────────────────────────────────────────────
    document.getElementById('btn-ready').addEventListener('click', () => {
        buildCharSelect();
        showScreen('char-select');
    });

    document.getElementById('btn-leave-lobby').addEventListener('click', () => {
        NET.leave();
        showScreen('main-menu');
    });

    document.getElementById('btn-chat-send').addEventListener('click', () => {
        const input = document.getElementById('chat-input');
        const msg = input.value.trim();
        if (msg) { NET.sendChat(msg); input.value = ''; }
    });
    document.getElementById('chat-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') document.getElementById('btn-chat-send').click();
    });

    NET.onPlayerJoined = (data) => {
        const players = Object.values(NET.players);
        updateLobbyUI(players, NET.playerId, NET.isHost);
        addChatMessage('🎮 System', `${data.player.name} joined!`);
    };

    NET.onPlayerLeft = (data) => {
        const players = Object.values(NET.players);
        updateLobbyUI(players, NET.playerId, NET.isHost);
        addChatMessage('🎮 System', 'A player left.');
    };

    NET.onPlayerReady = (data) => {
        const players = Object.values(NET.players);
        updateLobbyUI(players, NET.playerId, NET.isHost);
    };

    NET.onNewHost = (hostId) => {
        updateLobbyUI(Object.values(NET.players), NET.playerId, NET.isHost);
        addChatMessage('🎮 System', 'You are now the host!');
    };

    NET.onRaceStart = (data) => {
        const circ = data.circuit || APP.selectedCircuit;
        launchRace(circ, data.players, true);
    };

    NET.onChat = (data) => { addChatMessage(data.name, data.message); };

    // ── Pause / Finish ─────────────────────────────────────────
    document.getElementById('btn-resume').addEventListener('click', () => {
        GAME.togglePause();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        GAME.destroy();
        document.getElementById('pause-overlay').classList.add('hidden');
        if (APP.mode === 'solo') {
            launchRace(APP.selectedCircuit, [{ id: 'local' }], false);
        } else {
            showScreen('lobby-screen');
        }
    });

    document.getElementById('btn-quit-race').addEventListener('click', () => {
        GAME.destroy();
        document.getElementById('pause-overlay').classList.add('hidden');
        showScreen('main-menu');
    });

    document.getElementById('btn-play-again').addEventListener('click', () => {
        GAME.destroy();
        document.getElementById('finish-overlay').classList.add('hidden');
        if (APP.mode === 'solo') {
            launchRace(APP.selectedCircuit, [{ id: 'local' }], false);
        } else {
            showScreen('lobby-screen');
        }
    });

    document.getElementById('btn-finish-home').addEventListener('click', () => {
        GAME.destroy();
        document.getElementById('finish-overlay').classList.add('hidden');
        if (APP.mode === 'multi') NET.leave();
        showScreen('main-menu');
    });

    // ── Options ────────────────────────────────────────────────
    document.getElementById('btn-save-options').addEventListener('click', () => {
        APP.musicVol = parseInt(document.getElementById('opt-music').value) / 100;
        APP.sfxVol = parseInt(document.getElementById('opt-sfx').value) / 100;
        AUDIO.setMusicVol(APP.musicVol);
        AUDIO.setSfxVol(APP.sfxVol);
        showScreen('main-menu');
    });
    document.getElementById('btn-back-options').addEventListener('click', () => showScreen('main-menu'));

    // ── Start loading ─────────────────────────────────────────
    showScreen('loading-screen');  // ensure visible
    setTimeout(simulateLoading, 200);
});
