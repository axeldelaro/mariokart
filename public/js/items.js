// ════════════════════════════════════════════════════════════
//  items.js  –  Item system (projectiles, pick-ups)
// ════════════════════════════════════════════════════════════
'use strict';

class ItemManager {
    constructor(scene) {
        this.scene = scene;
        this.projectiles = [];   // active shells, bob-ombs
        this.groundItems = [];   // dropped bananas / fake items
        this._explosions = [];
    }

    // ── Give item to local player ─────────────────────────────
    static getRandomItemForRank(rank) {
        return getRandomItem(rank);
    }

    // ── Use item ──────────────────────────────────────────────
    useItem(kart, itemType, allKarts, networkHandler) {
        if (!itemType) return null;

        AUDIO.play('item_use');
        let used = itemType;

        switch (itemType) {
            case ITEM.MUSHROOM:
            case ITEM.TRIPLE_MUSHROOM:
                kart.physics.applyBoost(MK.MUSHROOM_BOOST, MK.MUSHROOM_DURATION);
                AUDIO.play('boost');
                break;

            case ITEM.STAR:
                kart.physics.boostFrames = MK.STAR_DURATION;
                kart.physics.boostSpeed = 10;
                kart._starGlow.visible = true;
                kart._starInvincible = true;
                setTimeout(() => { kart._starInvincible = false; kart._starGlow.visible = false; }, MK.STAR_DURATION * (1000 / 60));
                AUDIO.play('star');
                break;

            case ITEM.GREEN_SHELL:
                this._fireShell(kart, 'green', networkHandler);
                break;

            case ITEM.RED_SHELL:
                this._fireShell(kart, 'red', networkHandler, allKarts);
                break;

            case ITEM.BLUE_SHELL:
                this._fireBlueShell(kart, allKarts, networkHandler);
                break;

            case ITEM.BANANA:
                this._dropBanana(kart, networkHandler);
                break;

            case ITEM.FAKE_ITEM:
                this._dropFakeItem(kart, networkHandler);
                break;

            case ITEM.BOB_OMB:
                this._throwBobOmb(kart, networkHandler);
                break;

            case ITEM.LIGHTNING:
                this._useLightning(allKarts, networkHandler);
                break;

            default: break;
        }
        return used;
    }

    // ── Shell fire ────────────────────────────────────────────
    _fireShell(kart, type, networkHandler, targets) {
        const color = type === 'green' ? 0x00cc44 : 0xff2200;
        const geo = new THREE.SphereGeometry(0.42, 8, 8);
        const mat = new THREE.MeshLambertMaterial({ color });
        const mesh = new THREE.Mesh(geo, mat);

        const fwd = new THREE.Vector3(
            Math.sin(kart.physics.heading), 0, Math.cos(kart.physics.heading)
        );
        const startPos = kart.physics.pos.clone().add(fwd.clone().multiplyScalar(1.5));
        mesh.position.copy(startPos);
        mesh.castShadow = true;
        this.scene.add(mesh);

        const proj = {
            mesh,
            type,
            vel: fwd.clone().multiplyScalar(MK.SHELL_SPEED),
            bounces: type === 'green' ? MK.SHELL_BOUNCE : 0,
            life: 300,
            owner: kart,
            targets,
        };
        // Red shell homing — update vel each frame toward nearest target
        if (type === 'red' && targets && targets.length > 1) {
            proj.homing = true;
        }
        this.projectiles.push(proj);
        AUDIO.play('shell');
    }

    _fireBlueShell(kart, allKarts, networkHandler) {
        // Find rank-1 kart
        const target = allKarts.find(k => k.rank === 1 && k !== kart) || allKarts[0];
        if (!target) return;
        const color = 0x2266ff;
        const geo = new THREE.SphereGeometry(0.55, 8, 8);
        const mat = new THREE.MeshLambertMaterial({ color, emissive: 0x2266ff, emissiveIntensity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(kart.physics.pos);
        this.scene.add(mesh);
        const proj = { mesh, type: 'blue', vel: new THREE.Vector3(), life: 600, owner: kart, target };
        this.projectiles.push(proj);
        AUDIO.play('shell');
    }

    // ── Drop items ────────────────────────────────────────────
    _dropBanana(kart, networkHandler) {
        const geo = new THREE.SphereGeometry(0.4, 6, 6);
        geo.scale(1, 0.4, 1);
        const mat = new THREE.MeshLambertMaterial({ color: 0xffe000 });
        const mesh = new THREE.Mesh(geo, mat);
        const fwd = new THREE.Vector3(Math.sin(kart.physics.heading), 0, Math.cos(kart.physics.heading));
        mesh.position.copy(kart.physics.pos).addScaledVector(fwd, -1.5);
        mesh.position.y = 0.22;
        this.scene.add(mesh);
        this.groundItems.push({ mesh, type: ITEM.BANANA, life: 999999, despawn: Date.now() + 20000 });
    }

    _dropFakeItem(kart, networkHandler) {
        const geo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
        const mat = new THREE.MeshLambertMaterial({ color: 0xcc0000, transparent: true, opacity: 0.8 });
        const mesh = new THREE.Mesh(geo, mat);
        const fwd = new THREE.Vector3(Math.sin(kart.physics.heading), 0, Math.cos(kart.physics.heading));
        mesh.position.copy(kart.physics.pos).addScaledVector(fwd, -1.5);
        mesh.position.y = 0.8;
        this.scene.add(mesh);
        this.groundItems.push({ mesh, type: ITEM.FAKE_ITEM, life: 999999, despawn: Date.now() + 15000 });
    }

    _throwBobOmb(kart, networkHandler) {
        const geo = new THREE.SphereGeometry(0.5, 8, 8);
        const mat = new THREE.MeshLambertMaterial({ color: 0x111111 });
        const mesh = new THREE.Mesh(geo, mat);
        const fwd = new THREE.Vector3(Math.sin(kart.physics.heading), 0, Math.cos(kart.physics.heading));
        mesh.position.copy(kart.physics.pos).add(fwd.clone().multiplyScalar(1.5));
        mesh.position.y = 1.2;
        this.scene.add(mesh);
        const proj = {
            mesh, type: 'bombomb',
            vel: fwd.clone().multiplyScalar(8).add(new THREE.Vector3(0, 5, 0)),
            life: MK.BOB_OMB_FUSE,
            gravity: true,
            owner: kart,
        };
        this.projectiles.push(proj);
        AUDIO.play('item_use');
    }

    _useLightning(allKarts, networkHandler) {
        allKarts.forEach(k => {
            if (!k.isLocal) k.physics.applyLightning();
        });
        showItemFlash('yellow');
        AUDIO.play('lightning');
    }

    // ── Update loop ───────────────────────────────────────────
    update(dt, localKart, allKarts, collidables) {
        const now = Date.now();

        // ── Projectiles ──────────────────────────────────────────
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.life--;

            if (p.homing && p.targets && p.targets.length) {
                // Home toward first non-owner kart ranked lower (rank 1 not self)
                const tgt = p.targets.find(k => k !== p.owner);
                if (tgt) {
                    const diff = tgt.physics.pos.clone().sub(p.mesh.position).normalize();
                    p.vel.lerp(diff.multiplyScalar(MK.SHELL_SPEED), 0.05);
                }
            }

            if (p.type === 'blue' && p.target) {
                const diff = p.target.physics.pos.clone().sub(p.mesh.position);
                const dist = diff.length();
                if (dist > 2) {
                    p.vel = diff.normalize().multiplyScalar(20);
                } else {
                    // Explode
                    this._explodeAt(p.mesh.position.clone(), allKarts, 5, p.owner);
                    this.scene.remove(p.mesh);
                    this.projectiles.splice(i, 1);
                    AUDIO.play('explosion');
                    continue;
                }
            }

            if (p.gravity) {
                p.vel.y -= 18 * dt;
                if (p.mesh.position.y <= 0.5) {
                    p.mesh.position.y = 0.5;
                    // Bob-omb lands = start fuse countdown (visual flash) and explode after 1s
                    if (!p._fusing) {
                        p._fusing = true;
                        setTimeout(() => {
                            if (p.mesh.parent) {
                                this._explodeAt(p.mesh.position.clone(), allKarts, MK.BOB_OMB_RADIUS, p.owner);
                                this.scene.remove(p.mesh);
                                const idx2 = this.projectiles.indexOf(p);
                                if (idx2 >= 0) this.projectiles.splice(idx2, 1);
                            }
                        }, 1500);
                    }
                    p.vel.set(0, 0, 0);
                }
            }

            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.rotation.y += 5 * dt;

            // Wall bounce for green shell
            if (p.type === 'green' && p.bounces > 0) {
                for (const wall of collidables) {
                    if (!wall.userData.isWall) continue;
                    const wPos = new THREE.Vector3(); wall.getWorldPosition(wPos);
                    const wSize = new THREE.Vector3(); new THREE.Box3().setFromObject(wall).getSize(wSize);
                    if (Math.abs(p.mesh.position.x - wPos.x) < wSize.x * 0.5 + 0.5 &&
                        Math.abs(p.mesh.position.z - wPos.z) < wSize.z * 0.5 + 0.5) {
                        p.vel.x *= -1; p.vel.z *= -1; p.bounces--;
                        AUDIO.play('shell_bounce');
                    }
                }
            }

            // Hit local kart
            if (p.owner !== localKart) {
                const dist = p.mesh.position.distanceTo(localKart.physics.pos);
                if (dist < 1.4) {
                    this._hitKart(localKart, p.type);
                    this.scene.remove(p.mesh);
                    this.projectiles.splice(i, 1);
                    continue;
                }
            }

            // Hit other karts
            for (const k of allKarts) {
                if (k === p.owner || k === localKart) continue;
                const dist2 = p.mesh.position.distanceTo(k.physics.pos);
                if (dist2 < 1.4) {
                    this.scene.remove(p.mesh);
                    this.projectiles.splice(i, 1);
                    break;
                }
            }

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.projectiles.splice(i, 1);
            }
        }

        // ── Ground items ──────────────────────────────────────────
        for (let i = this.groundItems.length - 1; i >= 0; i--) {
            const gi = this.groundItems[i];
            gi.mesh.rotation.y += 1.5 * dt;

            // Despawn
            if (now > gi.despawn) {
                this.scene.remove(gi.mesh);
                this.groundItems.splice(i, 1);
                continue;
            }

            // Local kart collision
            const dist = gi.mesh.position.distanceTo(localKart.physics.pos);
            if (dist < 1.2) {
                this._hitKart(localKart, gi.type);
                this.scene.remove(gi.mesh);
                this.groundItems.splice(i, 1);
                continue;
            }
        }

        // ── Explosions ────────────────────────────────────────────
        for (let i = this._explosions.length - 1; i >= 0; i--) {
            const ex = this._explosions[i];
            ex.life -= dt;
            ex.mesh.scale.addScalar(5 * dt);
            ex.mesh.material.opacity = Math.max(0, ex.life * 2);
            if (ex.life <= 0) { this.scene.remove(ex.mesh); this._explosions.splice(i, 1); }
        }
    }

    _hitKart(k, type) {
        if (k._starInvincible) return;
        switch (type) {
            case ITEM.BANANA: case ITEM.FAKE_ITEM: k.physics.applySpin(); showItemFlash('red'); AUDIO.play('hit'); break;
            case 'green': case 'red': k.physics.applyHit(); showItemFlash('red'); AUDIO.play('hit'); break;
            case 'blue': k.physics.applyHit(); showItemFlash('blue'); AUDIO.play('explosion'); break;
            case 'bombomb': k.physics.applyHit(); k.physics.speed = 0; showItemFlash('red'); AUDIO.play('explosion'); break;
            default: k.physics.applyHit(); break;
        }
    }

    _explodeAt(pos, allKarts, radius, owner) {
        // Visual
        const geo = new THREE.SphereGeometry(1, 8, 8);
        const mat = new THREE.MeshLambertMaterial({ color: 0xff7700, transparent: true, opacity: 0.8 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pos);
        this.scene.add(mesh);
        this._explosions.push({ mesh, life: 0.5 });

        // Inner flash
        const geo2 = new THREE.SphereGeometry(0.5, 8, 8);
        const mat2 = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
        const mesh2 = new THREE.Mesh(geo2, mat2);
        mesh2.position.copy(pos);
        this.scene.add(mesh2);
        this._explosions.push({ mesh: mesh2, life: 0.25 });

        // Damage karts in radius
        allKarts.forEach(k => {
            if (k === owner) return;
            if (k.physics.pos.distanceTo(pos) < radius) {
                this._hitKart(k, 'bombomb');
            }
        });
        showItemFlash('red');
    }
}

function showItemFlash(type) {
    let el = document.getElementById('item-flash');
    if (!el) {
        el = document.createElement('div');
        el.id = 'item-flash';
        document.body.appendChild(el);
    }
    el.className = type;
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => { el.className = ''; }, 350);
}
