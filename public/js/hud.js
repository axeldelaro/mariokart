// ════════════════════════════════════════════════════════════
//  hud.js  –  HUD rendering (minimap, speedometer, rankings)
// ════════════════════════════════════════════════════════════
'use strict';

class HUD {
    constructor() {
        this.minimap = document.getElementById('hud-minimap');
        this.mmCtx = this.minimap.getContext('2d');
        this.rankEl = document.getElementById('hud-rank');
        this.lapEl = document.getElementById('hud-lap-num');
        this.timeEl = document.getElementById('hud-time');
        this.itemEl = document.getElementById('hud-item-icon');
        this.itemBox = document.getElementById('hud-item-box');
        this.speedEl = document.getElementById('hud-speed-num');
        this.svgEl = document.getElementById('hud-speedometer');
        this.rankingsEl = document.getElementById('hud-rankings');
        this.itemHint = document.getElementById('hud-item-hint');

        this._minimapPath = [];
        this._startTime = 0;
        this._paused = false;
        this._pausedElapsed = 0;
        this._lastTime = 0;
        this._buildSpeedometer();
    }

    _buildSpeedometer() {
        // SVG arc gauge
        this.svgEl.innerHTML = `
      <path id="spd-bg" d="M10,60 A55,55 0 0,1 110,60" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8" stroke-linecap="round"/>
      <path id="spd-arc" d="M10,60 A55,55 0 0,1 110,60" fill="none" stroke="#ffd700" stroke-width="8" stroke-linecap="round" stroke-dasharray="172" stroke-dashoffset="172"/>
    `;
        this._spdArc = document.getElementById('spd-arc');
    }

    init(minimapPath, startTime) {
        this._minimapPath = minimapPath || [];
        this._startTime = startTime || Date.now();
        this._paused = false;
        this._pausedElapsed = 0;
    }

    update(localKart, remoteKarts, rankings) {
        if (!localKart) return;
        const p = localKart.physics;

        // ── Rank ──────────────────────────────────────────────────
        const rank = localKart.rank || 1;
        const suf = ['st', 'nd', 'rd'][rank - 1] || 'th';
        this.rankEl.innerHTML = `${rank}<sup>${suf}</sup>`;

        // ── Lap ────────────────────────────────────────────────────
        this.lapEl.textContent = Math.min(localKart.lap + 1, MK.TOTAL_LAPS);

        // ── Time ───────────────────────────────────────────────────
        const elapsed = Date.now() - this._startTime;
        this.timeEl.textContent = formatTime(elapsed);
        this._lastTime = elapsed;

        // ── Speed ──────────────────────────────────────────────────
        const spd = Math.abs(Math.round(p.speed * 6));
        this.speedEl.textContent = spd;
        const maxSpd = localKart.stats.maxSpeed;
        const pct = Math.min(1, Math.abs(p.speed) / (maxSpd + 5));
        const totalLen = 172;
        const offset = totalLen * (1 - pct);
        if (this._spdArc) this._spdArc.setAttribute('stroke-dashoffset', offset.toFixed(1));
        // Color from green→yellow→red
        const hue = Math.round((1 - pct) * 120);
        if (this._spdArc) this._spdArc.setAttribute('stroke', `hsl(${hue},100%,55%)`);

        // ── Item ───────────────────────────────────────────────────
        if (localKart.item) {
            this.itemEl.textContent = ITEM_ICONS[localKart.item] || '?';
            this.itemBox.classList.add('has-item');
            this.itemHint.classList.remove('hidden');
        } else {
            this.itemEl.textContent = '—';
            this.itemBox.classList.remove('has-item');
            this.itemHint.classList.add('hidden');
        }

        // ── Rankings sidebar ───────────────────────────────────────
        if (rankings && rankings.length) {
            this.rankingsEl.innerHTML = rankings.map(r => {
                const isMe = r.id === localKart._netId || r._isLocal;
                const suf2 = ['st', 'nd', 'rd'][r.rank - 1] || 'th';
                const char = CHARACTERS[r.character] || CHARACTERS.mario;
                return `<div class="rank-row${isMe ? ' local-player' : ''}">
          <span class="rank-num">${r.rank}${suf2}</span>
          <span class="rank-char">${char.emoji}</span>
          <span class="rank-name">${r.name.substring(0, 8)}</span>
        </div>`;
            }).join('');
        }

        // ── Minimap ────────────────────────────────────────────────
        this._drawMinimap(localKart, remoteKarts);
    }

    _drawMinimap(localKart, remoteKarts) {
        const c = this.mmCtx;
        const W = this.minimap.width;
        const H = this.minimap.height;
        c.clearRect(0, 0, W, H);

        if (!this._minimapPath.length) return;

        // Compute bounds
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        this._minimapPath.forEach(p => {
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
            minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
        });
        const pad = 14;
        const scaleX = (W - pad * 2) / (maxX - minX || 1);
        const scaleZ = (H - pad * 2) / (maxZ - minZ || 1);
        const sc = Math.min(scaleX, scaleZ);

        const toX = (wx) => pad + (wx - minX) * sc;
        const toY = (wz) => pad + (wz - minZ) * sc;

        // Draw track path
        c.beginPath();
        c.strokeStyle = 'rgba(255,255,255,0.5)';
        c.lineWidth = 6;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        this._minimapPath.forEach((p, i) => {
            i === 0 ? c.moveTo(toX(p.x), toY(p.z)) : c.lineTo(toX(p.x), toY(p.z));
        });
        c.closePath();
        c.stroke();

        // Remote karts
        if (remoteKarts) {
            remoteKarts.forEach(k => {
                const char = CHARACTERS[k.charKey] || CHARACTERS.mario;
                c.beginPath();
                c.fillStyle = char.color || '#88aaff';
                const kx = toX(k.group.position.x);
                const ky = toY(k.group.position.z);
                c.arc(kx, ky, 4, 0, Math.PI * 2);
                c.fill();
            });
        }

        // Local kart (white, bigger)
        c.beginPath();
        c.fillStyle = '#ffffff';
        c.strokeStyle = '#ffcc00';
        c.lineWidth = 2;
        const lx = toX(localKart.physics.pos.x);
        const ly = toY(localKart.physics.pos.z);
        c.arc(lx, ly, 5.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Heading arrow
        c.save();
        c.translate(lx, ly);
        c.rotate(-localKart.physics.heading);
        c.fillStyle = '#ffcc00';
        c.beginPath();
        c.moveTo(0, -8); c.lineTo(-3, -4); c.lineTo(3, -4);
        c.closePath(); c.fill();
        c.restore();
    }

    showCountdown(n) {
        const overlay = document.getElementById('countdown-overlay');
        const text = document.getElementById('countdown-text');
        overlay.classList.remove('hidden');
        text.textContent = n > 0 ? n : 'GO!';
        text.style.color = n > 0 ? '#ffd700' : '#00ee44';
        text.style.animation = 'none';
        void text.offsetWidth; // reflow
        text.style.animation = 'countPop 0.5s ease';
    }

    hideCountdown() {
        const overlay = document.getElementById('countdown-overlay');
        setTimeout(() => overlay.classList.add('hidden'), 700);
    }

    showFinish(order) {
        const overlay = document.getElementById('finish-overlay');
        const podium = document.getElementById('podium');
        const title = document.getElementById('finish-title');
        overlay.classList.remove('hidden');

        const localRank = order.findIndex(e => e._isLocal) + 1;
        const rankNames = ['🥇 1st Place!', '🥈 2nd Place!', '🥉 3rd Place!', `${localRank}th Place…`];
        title.textContent = rankNames[Math.min(localRank - 1, 3)] || 'Race Finished!';

        podium.innerHTML = order.slice(0, 3).map((e, i) => {
            const char = CHARACTERS[e.character] || CHARACTERS.mario;
            const placeClass = ['p1', 'p2', 'p3'][i] || '';
            const places = ['🥇', '🥈', '🥉'];
            return `<div class="podium-entry">
        <div class="podium-place ${placeClass}">${places[i]}</div>
        <div class="podium-char">${char.emoji}</div>
        <div class="podium-name">${e.name}</div>
        <div class="podium-time">${e.time ? formatTime(e.time) : '--'}</div>
      </div>`;
        }).join('');

        AUDIO.play('finish');
    }
}

function formatTime(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
