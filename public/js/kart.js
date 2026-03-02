// ════════════════════════════════════════════════════════════
//  kart.js  –  3D Kart model + player controller
// ════════════════════════════════════════════════════════════
'use strict';

class Kart {
    constructor(scene, charKey, kartKey, isLocal = true) {
        this.charKey = charKey;
        this.kartKey = kartKey;
        this.isLocal = isLocal;
        this.charData = CHARACTERS[charKey];
        this.kartData = KARTS[kartKey] || KARTS.standard;
        this.stats = getEffectiveStats(charKey, kartKey);
        this.physics = new KartPhysics(this.stats);
        this.scene = scene;

        this.lap = 0;
        this.checkpointIdx = 0;
        this.checkpointsMet = new Set();
        this.finished = false;
        this.finishTime = null;
        this.rank = 1;

        this.item = null;
        this.itemCount = 0;  // triple mushroom etc.

        // Interpolation for remote players
        this._targetPos = null;
        this._targetRot = null;
        this._interpAlpha = 0.15;

        // Drift spark particles
        this._sparks = [];

        this._buildMesh();
        this._buildNameTag();
    }

    _buildMesh() {
        this.group = new THREE.Group();

        // Body
        const bodyGeo = new THREE.BoxGeometry(1.3, 0.55, 2.1);
        const bodyMat = new THREE.MeshLambertMaterial({ color: this.kartData.color });
        this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        this.bodyMesh.position.y = 0.28;
        this.bodyMesh.castShadow = true;
        this.bodyMesh.receiveShadow = true;
        this.group.add(this.bodyMesh);

        // Nose / spoiler
        const noseGeo = new THREE.BoxGeometry(0.9, 0.3, 0.5);
        const noseMat = new THREE.MeshLambertMaterial({ color: this.kartData.color });
        const noseMesh = new THREE.Mesh(noseGeo, noseMat);
        noseMesh.position.set(0, 0.5, -0.9);
        this.group.add(noseMesh);

        // Wheels (4)
        const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
        const wheelMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
        const wheelPositions = [
            { x: 0.78, y: 0.22, z: 0.65 },
            { x: -0.78, y: 0.22, z: 0.65 },
            { x: 0.78, y: 0.22, z: -0.65 },
            { x: -0.78, y: 0.22, z: -0.65 },
        ];
        this._wheels = [];
        wheelPositions.forEach(wp => {
            const w = new THREE.Mesh(wheelGeo, wheelMat);
            w.position.set(wp.x, wp.y, wp.z);
            w.rotation.z = Math.PI / 2;
            w.castShadow = true;
            this.group.add(w);
            this._wheels.push(w);
        });

        // Driver (simple sphere+cylinder)
        const headGeo = new THREE.SphereGeometry(0.3, 8, 8);
        const charColor = parseInt(this.charData.color.replace('#', ''), 16);
        const headMat = new THREE.MeshLambertMaterial({ color: 0xffcc99 });
        this._head = new THREE.Mesh(headGeo, headMat);
        this._head.position.set(0, 0.75, 0.2);
        this._head.castShadow = true;
        this.group.add(this._head);

        const bodyDriverGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.5, 8);
        const bodyDriverMat = new THREE.MeshLambertMaterial({ color: charColor });
        const bodyDriver = new THREE.Mesh(bodyDriverGeo, bodyDriverMat);
        bodyDriver.position.set(0, 0.52, 0.2);
        this.group.add(bodyDriver);

        // Star glow (hidden by default)
        const starGeo = new THREE.SphereGeometry(1.4, 12, 12);
        const starMat = new THREE.MeshLambertMaterial({ color: 0xffee00, transparent: true, opacity: 0.25, wireframe: true });
        this._starGlow = new THREE.Mesh(starGeo, starMat);
        this._starGlow.visible = false;
        this.group.add(this._starGlow);

        // Shadow (flat circle)
        const shadowGeo = new THREE.CircleGeometry(0.8, 12);
        const shadowMat = new THREE.MeshLambertMaterial({ color: 0x000000, transparent: true, opacity: 0.28 });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = -0.24;
        this.group.add(shadow);

        this.scene.add(this.group);
    }

    _buildNameTag() {
        if (this.isLocal) return;
        // A simple sprite (canvas texture) with the character name
        const canvas = document.createElement('canvas');
        canvas.width = 200; canvas.height = 60;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.roundRect(0, 0, 200, 60, 12);
        ctx.fill();
        ctx.font = 'bold 26px Nunito';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(this.charData.name, 100, 40);
        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        this._nameSprite = new THREE.Sprite(mat);
        this._nameSprite.scale.set(3, 0.9, 1);
        this._nameSprite.position.set(0, 2.2, 0);
        this.group.add(this._nameSprite);
    }

    setPosition(x, y, z) {
        this.physics.pos.set(x, y || 0.5, z);
        this.group.position.copy(this.physics.pos);
    }

    setHeading(h) {
        this.physics.heading = h;
        this.group.rotation.y = h;
    }

    // Called each frame for local player
    updateLocal(input, dt, collidables, checkpoints) {
        this.physics.update(input, dt);
        this.physics.checkWallCollision(collidables);

        this.group.position.copy(this.physics.pos);
        this.group.rotation.y = this.physics.heading;

        // Tilt on drift
        const driftTilt = this.physics.drifting ? this.physics.driftDir * 0.18 : 0;
        this.group.rotation.z += (driftTilt - this.group.rotation.z) * 0.15;

        // Wheel spin
        const spin = this.physics.speed * dt * 3;
        this._wheels.forEach(w => { w.rotation.y += spin; });

        // Check checkpoints
        if (checkpoints) this._checkCheckpoints(checkpoints);

        // Star glow
        this._starGlow.visible = this.physics.boostFrames > 0 && this.physics.boostSpeed > 10;

        // Drift sparks
        this._updateSparks(dt);
    }

    // Called each frame for remote players (interpolation)
    updateRemote(dt) {
        if (!this._targetPos) return;
        this.group.position.lerp(this._targetPos, this._interpAlpha);
        // Angle interpolation
        let diff = this._targetRot - this.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.group.rotation.y += diff * this._interpAlpha;
    }

    receiveNetworkUpdate({ position, rotation, lap, checkpoint }) {
        if (!this._targetPos) this._targetPos = new THREE.Vector3();
        this._targetPos.set(position.x, position.y || 0.5, position.z);
        this._targetRot = rotation;
        if (lap !== undefined) this.lap = lap;
        if (checkpoint !== undefined) this.checkpointIdx = checkpoint;
    }

    _checkCheckpoints(checkpoints) {
        // Detect driven-through checkpoints in order
        const nextCP = checkpoints[this.checkpointIdx % checkpoints.length];
        if (!nextCP) return;
        const dx = this.physics.pos.x - nextCP.x;
        const dz = this.physics.pos.z - nextCP.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < nextCP.r) {
            this.checkpointIdx++;
            if (this.checkpointIdx >= checkpoints.length) {
                // Completed a lap
                this.checkpointIdx = 0;
                this.lap++;
                AUDIO.play('lap');
                if (this.lap >= MK.TOTAL_LAPS) {
                    this.finished = true;
                    this.finishTime = Date.now();
                }
            }
        }
    }

    _updateSparks(dt) {
        if (this.physics.drifting && this.physics.miniTurboCharge > 0) {
            const color = this.physics.miniTurboLevel === 2 ? 0x4488ff : 0xff8800;
            for (let i = 0; i < 2; i++) {
                const sg = new THREE.SphereGeometry(0.07, 4, 4);
                const sm = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 1 });
                const spark = new THREE.Mesh(sg, sm);
                const side = this.physics.driftDir;
                spark.position.set(
                    this.physics.pos.x + (side * 0.8) + (Math.random() - 0.5) * 0.4,
                    0.2 + Math.random() * 0.3,
                    this.physics.pos.z + (Math.random() - 0.5) * 0.6
                );
                spark._life = 0.35 + Math.random() * 0.2;
                spark._vel = new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3);
                this.scene.add(spark);
                this._sparks.push(spark);
            }
        }
        for (let i = this._sparks.length - 1; i >= 0; i--) {
            const s = this._sparks[i];
            s._life -= dt;
            s.position.addScaledVector(s._vel, dt);
            s.material.opacity = s._life / 0.5;
            if (s._life <= 0) { this.scene.remove(s); this._sparks.splice(i, 1); }
        }
    }

    destroy() {
        this.scene.remove(this.group);
        this._sparks.forEach(s => this.scene.remove(s));
    }
}
