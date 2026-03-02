// ════════════════════════════════════════════════════════════
//  physics.js  –  Kart physics & collision
// ════════════════════════════════════════════════════════════
'use strict';

class KartPhysics {
    constructor(stats) {
        this.stats = stats;
        this.pos = new THREE.Vector3(0, 0.5, 0);
        this.vel = new THREE.Vector3();
        this.heading = 0;       // radians
        this.speed = 0;         // scalar km/h equivalent
        this.lateralVel = 0;    // slide component

        // Drift state
        this.drifting = false;
        this.driftDir = 0;      // +1 or -1
        this.driftFrames = 0;
        this.miniTurboCharge = 0;  // 0-1
        this.miniTurboActive = false;
        this.miniTurboFrames = 0;
        this.miniTurboLevel = 0;   // 1=mini, 2=super

        // Boost state
        this.boostFrames = 0;
        this.boostSpeed = 0;

        // Hit state
        this.hitFrames = 0;
        this.spinFrames = 0;
        this.shrinkFrames = 0;   // lightning effect

        this.onGround = true;
        this.offRoad = false;
    }

    update(input, dt) {
        const s = this.stats;

        // ── Boost management ──────────────────────────────────
        let activeBoost = 0;
        if (this.boostFrames > 0) {
            activeBoost = this.boostSpeed;
            this.boostFrames--;
        }
        if (this.miniTurboActive) {
            if (this.miniTurboFrames > 0) {
                activeBoost = Math.max(activeBoost, MK.MINI_TURBO_BOOST * (this.miniTurboLevel === 2 ? 1.4 : 1));
                this.miniTurboFrames--;
            } else {
                this.miniTurboActive = false;
            }
        }

        // ── Hit & spin state ──────────────────────────────────
        if (this.hitFrames > 0) { this.hitFrames--; this.speed *= 0.88; return; }
        if (this.spinFrames > 0) { this.spinFrames--; this.heading += 0.18; this.speed *= 0.92; return; }

        const maxSpd = (this.shrinkFrames > 0) ? s.maxSpeed * 0.5 : s.maxSpeed + activeBoost;
        if (this.shrinkFrames > 0) this.shrinkFrames--;

        // ── Acceleration / braking ────────────────────────────
        if (input.accel) {
            this.speed += s.acceleration * 60 * dt;
        } else if (input.brake) {
            this.speed -= s.acceleration * 40 * dt;
        } else {
            // Natural deceleration
            this.speed *= (1 - 2.0 * dt);
        }

        // Off-road friction
        if (this.offRoad) { this.speed *= (1 - 2.5 * dt); }

        this.speed = Math.max(-s.maxSpeed * 0.4, Math.min(maxSpd, this.speed));

        // ── Steering ──────────────────────────────────────────
        const turnAmount = input.left ? 1 : (input.right ? -1 : 0);
        const speedFactor = Math.abs(this.speed) / s.maxSpeed;
        const baseTurn = s.handling * speedFactor;

        if (this.drifting) {
            // Drift steering — wider, biased toward drift dir
            const driftTurn = baseTurn * 1.4 * (turnAmount === this.driftDir ? 1.1 : 0.5);
            this.heading += driftTurn * dt * 60 * (this.speed >= 0 ? 1 : -1) * this.driftDir;
            this.lateralVel += this.driftDir * s.handling * 80 * dt;

            // Drift charge
            this.driftFrames++;
            if (this.driftFrames > MK.MINI_TURBO_THRESHOLD * 2) {
                this.miniTurboCharge = 1; this.miniTurboLevel = 2;
            } else if (this.driftFrames > MK.MINI_TURBO_THRESHOLD) {
                this.miniTurboCharge = 0.5 + (this.driftFrames - MK.MINI_TURBO_THRESHOLD) / MK.MINI_TURBO_THRESHOLD * 0.5;
                this.miniTurboLevel = 1;
            } else {
                this.miniTurboCharge = this.driftFrames / MK.MINI_TURBO_THRESHOLD;
            }
        } else {
            this.heading += baseTurn * turnAmount * dt * 60 * (this.speed >= 0 ? 1 : -1);
            this.lateralVel *= MK.DRIFT_FACTOR;
            this.driftFrames = 0;
            this.miniTurboCharge = 0;
        }

        this.lateralVel = Math.max(-8, Math.min(8, this.lateralVel));

        // ── Start drift ────────────────────────────────────────
        if (input.drift && !this.drifting && Math.abs(this.speed) > s.maxSpeed * 0.25 && turnAmount !== 0) {
            this.drifting = true;
            this.driftDir = turnAmount;
            this.driftFrames = 0;
        }
        if (!input.drift && this.drifting) {
            this.drifting = false;
            if (this.miniTurboCharge >= 0.5) {
                this.miniTurboActive = true;
                this.miniTurboFrames = MK.MINI_TURBO_DURATION * (this.miniTurboLevel === 2 ? 1.5 : 1);
            }
            this.driftFrames = 0;
            this.miniTurboCharge = 0;
        }

        // ── Move ───────────────────────────────────────────────
        const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
        const right = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));

        const moveVec = fwd.clone().multiplyScalar(this.speed * dt)
            .add(right.clone().multiplyScalar(-this.lateralVel * dt));

        this.pos.add(moveVec);
        this.pos.y = 0.5; // flat ground
    }

    applyBoost(speed, frames) {
        this.boostSpeed = speed;
        this.boostFrames = frames;
    }

    applyHit() {
        this.hitFrames = 50;
        this.speed *= -0.4;
    }

    applySpin() {
        this.spinFrames = 80;
    }

    applyLightning() {
        this.shrinkFrames = 400;
        this.speed *= 0.4;
    }

    // Simple AABB wall bounce
    checkWallCollision(collidables) {
        const r = MK.KART_RADIUS;
        for (const wall of collidables) {
            if (!wall.userData.isWall) continue;
            wall.updateMatrixWorld(true);
            const wPos = new THREE.Vector3();
            wall.getWorldPosition(wPos);
            const wSize = new THREE.Vector3();
            new THREE.Box3().setFromObject(wall).getSize(wSize);

            const dx = Math.abs(this.pos.x - wPos.x) - (wSize.x * 0.5 + r);
            const dz = Math.abs(this.pos.z - wPos.z) - (wSize.z * 0.5 + r);

            if (dx < 0 && dz < 0) {
                // Push out on shortest axis
                if (dx > dz) {
                    this.pos.x += (this.pos.x < wPos.x ? dx : -dx);
                    this.speed *= -MK.WALL_BOUNCE;
                    this.vel.x *= -MK.WALL_BOUNCE;
                } else {
                    this.pos.z += (this.pos.z < wPos.z ? dz : -dz);
                    this.speed *= -MK.WALL_BOUNCE;
                    this.vel.z *= -MK.WALL_BOUNCE;
                }
            }
        }
    }
}
