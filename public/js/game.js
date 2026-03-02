// ════════════════════════════════════════════════════════════
//  game.js  –  Main Three.js game loop & scene management
// ════════════════════════════════════════════════════════════
'use strict';

class Game {
    constructor() {
        this.running = false;
        this.paused = false;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.localKart = null;
        this.remoteKarts = {};   // socketId → Kart
        this.allKarts = [];
        this.collidables = [];
        this.itemBoxMeshes = [];
        this.itemBoxRespawn = new Map();
        this.itemManager = null;
        this.hud = null;
        this.circuit = null;
        this.rankings = [];
        this.isMulti = false;
        this.raceStartTime = 0;
        this.countdownStep = 0;
        this._animId = null;
        this._clock = null;
        this._keys = {};
        this._lastSendTime = 0;
        this._decorMeshes = [];  // ghosts etc.
        this._inputAccel = false;
        this._inputBrake = false;
        this._inputLeft = false;
        this._inputRight = false;
        this._inputDrift = false;
    }

    // ── Init Three.js renderer ─────────────────────────────────
    initRenderer() {
        const canvas = document.getElementById('game-canvas');
        const W = window.innerWidth, H = window.innerHeight;

        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        this.renderer.setSize(W, H);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.camera = new THREE.PerspectiveCamera(65, W / H, 0.1, 1000);
        this._camPos = new THREE.Vector3();
        this._camTarget = new THREE.Vector3();

        window.addEventListener('resize', () => {
            const W2 = window.innerWidth, H2 = window.innerHeight;
            this.renderer.setSize(W2, H2);
            this.camera.aspect = W2 / H2;
            this.camera.updateProjectionMatrix();
        });
    }

    // ── Build scene for a circuit ──────────────────────────────
    initScene(circuitId) {
        if (this.scene) {
            // Dispose old scene
            while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
        }
        this.scene = new THREE.Scene();
        this.circuit = CIRCUITS[circuitId];
        const meta = this.circuit.meta;

        // Sky
        this.scene.background = new THREE.Color(meta.bgColor);
        this.scene.fog = new THREE.FogExp2(meta.bgColor, 0.008);

        // Lights
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambient);
        const sun = new THREE.DirectionalLight(0xffffff, 1.0);
        sun.position.set(50, 100, 50);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 300;
        sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
        sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
        this.scene.add(sun);

        // Build circuit geometry
        const result = this.circuit.build(this.scene);
        this.collidables = result.collidables || [];
        this.itemBoxMeshes = this.scene.children.filter(m => m.userData && m.userData.isItemBox);
        this._minimapPath = result.minimapPath || [];

        // Collect decorative floaters
        this._decorMeshes = this.scene.children.filter(m => m._floatUpdate);

        this.itemManager = new ItemManager(this.scene);
        this.hud = new HUD();
    }

    // ── Spawn local kart ───────────────────────────────────────
    spawnLocalKart(charKey, kartKey, slotIndex = 0) {
        if (this.localKart) { this.localKart.destroy(); }
        this.localKart = new Kart(this.scene, charKey, kartKey, true);

        const sp = this.circuit.startPos[slotIndex] || this.circuit.startPos[0];
        this.localKart.setPosition(sp.x, sp.y || 0.5, sp.z);
        this.localKart.setHeading(sp.ry || 0);
        this.localKart._netId = NET.playerId;
        this.allKarts = [this.localKart, ...Object.values(this.remoteKarts)];
        return this.localKart;
    }

    // ── Spawn remote kart ──────────────────────────────────────
    spawnRemoteKart(playerId, charKey, kartKey, slotIndex = 0) {
        if (this.remoteKarts[playerId]) {
            this.remoteKarts[playerId].destroy();
        }
        const k = new Kart(this.scene, charKey, kartKey, false);
        const sp = this.circuit.startPos[slotIndex] || this.circuit.startPos[0];
        k.setPosition(sp.x, sp.y || 0.5, sp.z);
        k.setHeading(sp.ry || 0);
        k._netId = playerId;
        this.remoteKarts[playerId] = k;
        this.allKarts = [this.localKart, ...Object.values(this.remoteKarts)];
        return k;
    }

    removeRemoteKart(playerId) {
        if (this.remoteKarts[playerId]) {
            this.remoteKarts[playerId].destroy();
            delete this.remoteKarts[playerId];
            this.allKarts = [this.localKart, ...Object.values(this.remoteKarts)];
        }
    }

    // ── Keyboard input ─────────────────────────────────────────
    setupInput() {
        const down = (e) => {
            this._keys[e.code] = true;
            if (e.code === 'Space') { e.preventDefault(); this._onUseItem(); }
            if (e.code === 'Escape') { this.togglePause(); }
        };
        const up = (e) => { this._keys[e.code] = false; };
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        this._removeInput = () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }

    _gatherInput() {
        return {
            accel: this._keys['ArrowUp'] || this._keys['KeyW'],
            brake: this._keys['ArrowDown'] || this._keys['KeyS'],
            left: this._keys['ArrowLeft'] || this._keys['KeyA'],
            right: this._keys['ArrowRight'] || this._keys['KeyD'],
            drift: this._keys['KeyZ'] || this._keys['ShiftLeft'],
        };
    }

    _onUseItem() {
        if (!this.localKart || !this.localKart.item) return;
        const usedItem = this.itemManager.useItem(
            this.localKart, this.localKart.item,
            this.allKarts,
            NET
        );
        if (usedItem && this.isMulti) NET.sendItemUsed(usedItem, {});
        // Handle triple mushroom
        if (this.localKart.item === ITEM.TRIPLE_MUSHROOM) {
            this.localKart.itemCount = (this.localKart.itemCount || 3) - 1;
            if (this.localKart.itemCount <= 0) { this.localKart.item = null; }
        } else {
            this.localKart.item = null;
        }
    }

    togglePause() {
        if (this.localKart && this.localKart.finished) return;
        this.paused = !this.paused;
        document.getElementById('pause-overlay').classList.toggle('hidden', !this.paused);
        if (this.paused) AUDIO.stopMusic();
        else AUDIO.startMusic(this.circuit ? this.circuit.meta.id : 'default');
    }

    // ── Countdown & Race start ─────────────────────────────────
    startCountdown(callback) {
        this.paused = true;
        let count = 3;
        this.hud.showCountdown(count);
        AUDIO.play('countdown');
        const tick = () => {
            count--;
            if (count > 0) {
                this.hud.showCountdown(count);
                AUDIO.play('countdown');
                setTimeout(tick, 1000);
            } else {
                this.hud.showCountdown(0); // GO!
                AUDIO.play('go');
                this.hud.hideCountdown();
                this.paused = false;
                this.raceStartTime = Date.now();
                this.hud.init(this._minimapPath, this.raceStartTime);
                AUDIO.startMusic(this.circuit.meta.id);
                if (callback) callback();
            }
        };
        setTimeout(tick, 1000);
    }

    // ── Main game loop ─────────────────────────────────────────
    startLoop() {
        this.running = true;
        this._clock = new THREE.Clock();
        const loop = () => {
            this._animId = requestAnimationFrame(loop);
            const dt = Math.min(this._clock.getDelta(), 0.05);
            if (!this.paused) this._tick(dt);
            this.renderer.render(this.scene, this.camera);
        };
        loop();
    }

    stopLoop() {
        this.running = false;
        if (this._animId) cancelAnimationFrame(this._animId);
    }

    _tick(dt) {
        const t = performance.now() / 1000;

        // ── Local kart ─────────────────────────────────────────
        if (this.localKart) {
            const input = this._gatherInput();
            this.localKart.updateLocal(input, dt, this.collidables, this.circuit.checkpoints);

            // Item box pickup
            this.itemBoxMeshes.forEach(box => {
                if (!box.userData.active) return;
                const dist = box.position.distanceTo(this.localKart.physics.pos);
                if (dist < 1.5) {
                    if (!this.localKart.item) {
                        const rank = this.localKart.rank || 1;
                        this.localKart.item = ItemManager.getRandomItemForRank(rank);
                        if (this.localKart.item === ITEM.TRIPLE_MUSHROOM) this.localKart.itemCount = 3;
                        AUDIO.play('item_get');
                    }
                    box.userData.active = false;
                    box.visible = false;
                    const respawnTime = Date.now() + MK.ITEM_BOX_RESPAWN;
                    this.itemBoxRespawn.set(box, respawnTime);
                }
            });

            // Item box respawn
            this.itemBoxRespawn.forEach((time, box) => {
                if (Date.now() > time) {
                    box.userData.active = true;
                    box.visible = true;
                    this.itemBoxRespawn.delete(box);
                }
            });

            // Spin item boxes
            this.itemBoxMeshes.forEach(b => { b.rotation.y += MK.ITEM_BOX_SPIN_SPEED; });

            // Network send
            if (this.isMulti) {
                NET.sendPosition(this.localKart);
                if (this.localKart.finished && !this.localKart._sentFinish) {
                    this.localKart._sentFinish = true;
                    NET.sendFinished(this.localKart.finishTime - this.raceStartTime);
                }
            }

            // Local rankings (solo)
            if (!this.isMulti) {
                this._updateLocalRankings();
            }

            // Finish detection (solo)
            if (this.localKart.finished && !this.localKart._finishHandled) {
                this.localKart._finishHandled = true;
                this._handleFinish();
            }
        }

        // ── Remote karts ───────────────────────────────────────
        Object.values(this.remoteKarts).forEach(k => k.updateRemote(dt));

        // ── Items ───────────────────────────────────────────────
        if (this.itemManager && this.localKart) {
            this.itemManager.update(dt, this.localKart, this.allKarts, this.collidables);
        }

        // ── Camera follow ───────────────────────────────────────
        if (this.localKart) {
            this._updateCamera(dt);
        }

        // ── Decor animations ───────────────────────────────────
        this._decorMeshes.forEach(m => { if (m._floatUpdate) m._floatUpdate(t); });
    }

    _updateCamera(dt) {
        const k = this.localKart;
        const h = k.physics.heading;
        const targetPos = new THREE.Vector3(
            k.physics.pos.x - Math.sin(h) * MK.CAM_BEHIND,
            k.physics.pos.y + MK.CAM_HEIGHT,
            k.physics.pos.z - Math.cos(h) * MK.CAM_BEHIND
        );
        const lookAt = new THREE.Vector3(
            k.physics.pos.x + Math.sin(h) * MK.CAM_LOOK_AHEAD,
            k.physics.pos.y + 0.5,
            k.physics.pos.z + Math.cos(h) * MK.CAM_LOOK_AHEAD
        );
        // Drift sway
        if (k.physics.drifting) {
            targetPos.x += k.physics.driftDir * 1.2;
        }
        this.camera.position.lerp(targetPos, MK.CAM_LERP);
        if (!this._camTarget) this._camTarget = new THREE.Vector3();
        this._camTarget.lerp(lookAt, MK.CAM_LERP);
        this.camera.lookAt(this._camTarget);
    }

    _updateLocalRankings() {
        const all = this.allKarts.map(k => ({
            id: k._netId || 'local',
            name: k.charData.name,
            character: k.charKey,
            lap: k.lap,
            checkpoint: k.checkpointIdx,
            rank: 1,
            _isLocal: k === this.localKart,
        }));
        all.sort((a, b) => {
            if (b.lap !== a.lap) return b.lap - a.lap;
            return b.checkpoint - a.checkpoint;
        });
        all.forEach((e, i) => { e.rank = i + 1; });
        this.allKarts.forEach(k => {
            const entry = all.find(e => e._isLocal === (k === this.localKart));
            if (entry) k.rank = entry.rank;
        });
        this.rankings = all;
    }

    _handleFinish() {
        const elapsed = Date.now() - this.raceStartTime;
        const order = this.rankings.map((r, i) => ({
            ...r,
            time: r._isLocal ? elapsed : null,
        }));
        if (this.hud) this.hud.showFinish(order);
        this.stopLoop();
        AUDIO.stopMusic();
    }

    destroy() {
        this.stopLoop();
        if (this._removeInput) this._removeInput();
        if (this.localKart) this.localKart.destroy();
        Object.values(this.remoteKarts).forEach(k => k.destroy());
        this.remoteKarts = {};
        this.allKarts = [];
        this.collidables = [];
        this.itemBoxMeshes = [];
        this.itemBoxRespawn.clear();
        AUDIO.stopMusic();
    }
}

// Singleton
const GAME = new Game();
