// ════════════════════════════════════════════════════════════
//  circuits.js  –  Track definitions & 3D geometry builders
// ════════════════════════════════════════════════════════════
'use strict';

/* Each circuit provides:
   - meta       : display info
   - checkpoints: array of {x,z,r} circles (world-space) for lap detection
   - startPos   : array of {x,y,z,ry} for starting grid
   - build(scene): builds and returns { trackMesh, collidables, itemBoxPositions, minimapPath }
*/

const CIRCUITS = {

    // ── Figure-8 Circuit ─────────────────────────────────────────────────────
    figure8: {
        meta: {
            id: 'figure8',
            name: 'Figure-8 Circuit',
            emoji: '♾️',
            difficulty: '⭐',
            description: 'Classic starter circuit – a beautiful figure-eight.',
            bgColor: 0x87ceeb,
            grassColor: 0x3daf5c,
            groundColor: 0x5c9e3d,
        },
        checkpoints: [
            { x: 0, z: -36, r: 14 },
            { x: 28, z: -20, r: 12 },
            { x: 28, z: 20, r: 12 },
            { x: 0, z: 36, r: 14 },
            { x: -28, z: 20, r: 12 },
            { x: -28, z: -20, r: 12 },
        ],
        startPos: [
            { x: 2, y: 0.5, z: 0, ry: 0 },
            { x: -2, y: 0.5, z: 0, ry: 0 },
            { x: 4, y: 0.5, z: 3, ry: 0 },
            { x: -4, y: 0.5, z: 3, ry: 0 },
            { x: 2, y: 0.5, z: 6, ry: 0 },
            { x: -2, y: 0.5, z: 6, ry: 0 },
            { x: 4, y: 0.5, z: 9, ry: 0 },
            { x: -4, y: 0.5, z: 9, ry: 0 },
        ],
        build(scene) { return buildFigure8(scene, this.meta); }
    },

    // ── Yoshi Falls ──────────────────────────────────────────────────────────
    yoshifalls: {
        meta: {
            id: 'yoshifalls',
            name: "Yoshi Falls",
            emoji: '🌊',
            difficulty: '⭐',
            description: 'Spiral track around a central waterfall.',
            bgColor: 0x60a8e8,
            grassColor: 0x20a060,
            groundColor: 0x308050,
        },
        checkpoints: [
            { x: 40, z: 0, r: 12 },
            { x: 24, z: -32, r: 12 },
            { x: -24, z: -32, r: 12 },
            { x: -40, z: 0, r: 12 },
            { x: -24, z: 32, r: 12 },
            { x: 24, z: 32, r: 12 },
        ],
        startPos: [
            { x: 2, y: 0.5, z: -5, ry: Math.PI * 0.5 },
            { x: -2, y: 0.5, z: -5, ry: Math.PI * 0.5 },
            { x: 2, y: 0.5, z: -9, ry: Math.PI * 0.5 },
            { x: -2, y: 0.5, z: -9, ry: Math.PI * 0.5 },
            { x: 4, y: 0.5, z: -5, ry: Math.PI * 0.5 },
            { x: -4, y: 0.5, z: -5, ry: Math.PI * 0.5 },
            { x: 4, y: 0.5, z: -9, ry: Math.PI * 0.5 },
            { x: -4, y: 0.5, z: -9, ry: Math.PI * 0.5 },
        ],
        build(scene) { return buildYoshiFalls(scene, this.meta); }
    },

    // ── Cheep Cheep Beach ────────────────────────────────────────────────────
    cheepcheep: {
        meta: {
            id: 'cheepcheep',
            name: 'Cheep Cheep Beach',
            emoji: '🏖️',
            difficulty: '⭐⭐',
            description: 'Sandy beach with water hazards.',
            bgColor: 0x1a90e0,
            grassColor: 0xd4b86a,
            groundColor: 0xe8c87a,
        },
        checkpoints: [
            { x: 45, z: 0, r: 13 },
            { x: 20, z: -38, r: 12 },
            { x: 0, z: -50, r: 12 },
            { x: -30, z: -38, r: 12 },
            { x: -45, z: 0, r: 13 },
            { x: -20, z: 38, r: 12 },
            { x: 0, z: 50, r: 12 },
            { x: 30, z: 38, r: 12 },
        ],
        startPos: [
            { x: 2, y: 0.5, z: -4, ry: Math.PI * 0.5 },
            { x: -2, y: 0.5, z: -4, ry: Math.PI * 0.5 },
            { x: 4, y: 0.5, z: -4, ry: Math.PI * 0.5 },
            { x: -4, y: 0.5, z: -4, ry: Math.PI * 0.5 },
            { x: 2, y: 0.5, z: -8, ry: Math.PI * 0.5 },
            { x: -2, y: 0.5, z: -8, ry: Math.PI * 0.5 },
            { x: 4, y: 0.5, z: -8, ry: Math.PI * 0.5 },
            { x: -4, y: 0.5, z: -8, ry: Math.PI * 0.5 },
        ],
        build(scene) { return buildCheepCheep(scene, this.meta); }
    },

    // ── Luigi's Mansion ──────────────────────────────────────────────────────
    luigimansion: {
        meta: {
            id: 'luigimansion',
            name: "Luigi's Mansion",
            emoji: '👻',
            difficulty: '⭐⭐⭐',
            description: 'Spooky track through a haunted mansion.',
            bgColor: 0x1a1a40,
            grassColor: 0x1c3a1c,
            groundColor: 0x2a2a3a,
        },
        checkpoints: [
            { x: 0, z: -40, r: 12 },
            { x: 40, z: -40, r: 10 },
            { x: 40, z: 0, r: 10 },
            { x: 40, z: 40, r: 10 },
            { x: 0, z: 40, r: 12 },
            { x: -40, z: 40, r: 10 },
            { x: -40, z: 0, r: 10 },
            { x: -40, z: -40, r: 10 },
        ],
        startPos: [
            { x: 2, y: 0.5, z: -5, ry: 0 },
            { x: -2, y: 0.5, z: -5, ry: 0 },
            { x: 4, y: 0.5, z: -5, ry: 0 },
            { x: -4, y: 0.5, z: -5, ry: 0 },
            { x: 2, y: 0.5, z: -9, ry: 0 },
            { x: -2, y: 0.5, z: -9, ry: 0 },
            { x: 4, y: 0.5, z: -9, ry: 0 },
            { x: -4, y: 0.5, z: -9, ry: 0 },
        ],
        build(scene) { return buildLuigiMansion(scene, this.meta); }
    },
};

// ─── Geometry Helpers ─────────────────────────────────────────────────────────

function makeGround(scene, color, size = 300) {
    const geo = new THREE.PlaneGeometry(size, size);
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}

function makeRoadSegment(scene, x, z, w, d, ry = 0, color = MK.COL.ROAD) {
    const geo = new THREE.BoxGeometry(w, 0.15, d);
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.075, z);
    mesh.rotation.y = ry;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}

function makeRoadArc(scene, cx, cz, radius, arcStart, arcEnd, roadWidth, color = MK.COL.ROAD, segments = 24) {
    const meshes = [];
    for (let i = 0; i < segments; i++) {
        const t0 = arcStart + (arcEnd - arcStart) * (i / segments);
        const t1 = arcStart + (arcEnd - arcStart) * ((i + 1) / segments);
        const mx = cx + radius * Math.cos((t0 + t1) * 0.5);
        const mz = cz + radius * Math.sin((t0 + t1) * 0.5);
        const angle = (t0 + t1) * 0.5 + Math.PI * 0.5;
        const segLen = radius * Math.abs(t1 - t0) * 1.05;
        meshes.push(makeRoadSegment(scene, mx, mz, roadWidth, segLen, -angle + Math.PI, color));
    }
    return meshes;
}

function makeWall(scene, x, z, w, d, h = 1.5, ry = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshLambertMaterial({ color: MK.COL.BARRIER });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, h / 2, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.isWall = true;
    scene.add(mesh);
    return mesh;
}

function makeItemBox(scene, x, z) {
    const geo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    const mat = new THREE.MeshLambertMaterial({ color: MK.COL.ITEM_BOX, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.8, z);
    mesh.userData.isItemBox = true;
    mesh.userData.active = true;
    scene.add(mesh);
    return mesh;
}

function makeStartLine(scene, x, z, w, ry = 0) {
    const geo = new THREE.BoxGeometry(w, 0.02, 0.3);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.16, z);
    mesh.rotation.y = ry;
    scene.add(mesh);
}

function makeDecorTree(scene, x, z) {
    // Trunk
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6),
        new THREE.MeshLambertMaterial({ color: 0x8B4513 })
    );
    trunk.position.set(x, 0.75, z);
    trunk.castShadow = true;
    scene.add(trunk);
    // Foliage
    const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.5, 2.5, 8),
        new THREE.MeshLambertMaterial({ color: 0x228B22 })
    );
    crown.position.set(x, 2.75, z);
    crown.castShadow = true;
    scene.add(crown);
}

function buildMinimapPath(points) {
    // points: array of {x,z}
    return points;
}

// ─── Figure-8 Circuit ─────────────────────────────────────────────────────────
function buildFigure8(scene, meta) {
    const collidables = [];
    const itemBoxPositions = [];

    makeGround(scene, meta.grassColor);

    const ROAD_W = 12;

    // Centre crossing strip
    makeRoadSegment(scene, 0, 0, ROAD_W * 2.2, ROAD_W, 0, MK.COL.ROAD);

    // Left loop
    makeRoadArc(scene, -28, 0, 22, -Math.PI, Math.PI, ROAD_W, MK.COL.ROAD, 32);
    // Right loop
    makeRoadArc(scene, 28, 0, 22, -Math.PI, Math.PI, ROAD_W, MK.COL.ROAD, 32);

    // Start/finish line
    makeStartLine(scene, 0, 0, ROAD_W);

    // Walls — outer
    makeRoadArc(scene, -28, 0, 28.5, -Math.PI, Math.PI, 0.6, MK.COL.BARRIER, 32).forEach(m => { m.userData.isWall = true; collidables.push(m); });
    makeRoadArc(scene, 28, 0, 28.5, -Math.PI, Math.PI, 0.6, MK.COL.BARRIER, 32).forEach(m => { m.userData.isWall = true; collidables.push(m); });
    // Walls — inner
    makeRoadArc(scene, -28, 0, 15.5, -Math.PI, Math.PI, 0.6, 0xfafafa, 24).forEach(m => { m.userData.isWall = true; collidables.push(m); });
    makeRoadArc(scene, 28, 0, 15.5, -Math.PI, Math.PI, 0.6, 0xfafafa, 24).forEach(m => { m.userData.isWall = true; collidables.push(m); });

    // Item boxes
    const ibp = [
        [-28, -22], [-40, 0], [-28, 22],
        [28, -22], [40, 0], [28, 22],
        [0, -12], [0, 12],
    ];
    ibp.forEach(([x, z]) => {
        itemBoxPositions.push({ x, y: 0.8, z });
        makeItemBox(scene, x, z);
    });

    // Trees
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        makeDecorTree(scene, -28 + Math.cos(a) * 35, Math.sin(a) * 35);
        makeDecorTree(scene, 28 + Math.cos(a) * 35, Math.sin(a) * 35);
    }

    const minimapPath = buildMinimapPath([
        { x: 0, z: 0 }, { x: -28, z: -22 }, { x: -28, z: -35 }, { x: -28, z: 22 }, { x: 0, z: 0 },
        { x: 28, z: -22 }, { x: 28, z: -35 }, { x: 28, z: 22 }, { x: 0, z: 0 }
    ]);

    return { collidables, itemBoxPositions, minimapPath };
}

// ─── Yoshi Falls ──────────────────────────────────────────────────────────────
function buildYoshiFalls(scene, meta) {
    const collidables = [];
    const itemBoxPositions = [];

    makeGround(scene, meta.grassColor);

    const ROAD_W = 11;

    // Oval road
    makeRoadArc(scene, 0, 0, 40, -Math.PI, Math.PI, ROAD_W, MK.COL.ROAD, 48);
    makeStartLine(scene, 0, -40, ROAD_W, Math.PI * 0.5);

    // Inner lake (blue cylinder)
    const lakeGeo = new THREE.CylinderGeometry(20, 20, 0.2, 32);
    const lakeMat = new THREE.MeshLambertMaterial({ color: 0x006994, transparent: true, opacity: 0.8 });
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.position.set(0, 0.1, 0);
    scene.add(lake);

    // Waterfall column
    const wfGeo = new THREE.CylinderGeometry(2, 2.5, 6, 12);
    const wfMat = new THREE.MeshLambertMaterial({ color: 0x48aaee, transparent: true, opacity: 0.75 });
    const wf = new THREE.Mesh(wfGeo, wfMat);
    wf.position.set(0, 3, 0);
    scene.add(wf);

    // Walls outer
    makeRoadArc(scene, 0, 0, 46, -Math.PI, Math.PI, 0.6, MK.COL.BARRIER, 48).forEach(m => { m.userData.isWall = true; collidables.push(m); });
    // Walls inner (shoreline)
    makeRoadArc(scene, 0, 0, 34, -Math.PI, Math.PI, 0.6, 0x8ad0ff, 48).forEach(m => { m.userData.isWall = true; collidables.push(m); });

    // Item boxes
    const angles = [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI, 4 * Math.PI / 3, 5 * Math.PI / 3];
    angles.forEach(a => {
        const x = Math.cos(a) * 40, z = Math.sin(a) * 40;
        itemBoxPositions.push({ x, y: 0.8, z });
        makeItemBox(scene, x, z);
    });

    // Palm trees
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
        makeDecorTree(scene, Math.cos(a) * 54, Math.sin(a) * 54);
    }

    const minimapPath = [];
    for (let a = 0; a <= Math.PI * 2; a += Math.PI * 2 / 24) {
        minimapPath.push({ x: Math.cos(a) * 40, z: Math.sin(a) * 40 });
    }

    return { collidables, itemBoxPositions, minimapPath };
}

// ─── Cheep Cheep Beach ────────────────────────────────────────────────────────
function buildCheepCheep(scene, meta) {
    const collidables = [];
    const itemBoxPositions = [];

    // Sandy ground
    const sandGeo = new THREE.PlaneGeometry(300, 300);
    const sandMat = new THREE.MeshLambertMaterial({ color: meta.grassColor });
    const sand = new THREE.Mesh(sandGeo, sandMat);
    sand.rotation.x = -Math.PI / 2;
    sand.receiveShadow = true;
    scene.add(sand);

    const ROAD_W = 12;
    // Large oval, elongated
    makeRoadArc(scene, 0, 0, 48, -Math.PI, Math.PI, ROAD_W, MK.COL.ROAD, 48);
    makeStartLine(scene, 0, -48, ROAD_W, Math.PI * 0.5);

    // Water in center (beach oval theme)
    const waterGeo = new THREE.PlaneGeometry(60, 80);
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x1a8fd1, transparent: true, opacity: 0.7 });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.05;
    scene.add(water);

    // Walls
    makeRoadArc(scene, 0, 0, 54.5, -Math.PI, Math.PI, 0.6, 0xddd690, 48).forEach(m => { m.userData.isWall = true; collidables.push(m); });
    makeRoadArc(scene, 0, 0, 41.5, -Math.PI, Math.PI, 0.6, 0x60b0ff, 48).forEach(m => { m.userData.isWall = true; collidables.push(m); });

    // Item boxes
    const angB = [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75];
    angB.forEach(a => {
        const x = Math.cos(a) * 48, z = Math.sin(a) * 48;
        itemBoxPositions.push({ x, y: 0.8, z });
        makeItemBox(scene, x, z);
    });

    // Shortcut: sand strip cutting across
    makeRoadSegment(scene, 0, 0, ROAD_W * 0.6, 40, 0, 0xb8a060);

    // Decor: palm trees
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        makeDecorTree(scene, Math.cos(a) * 62, Math.sin(a) * 62);
    }

    const minimapPath = [];
    for (let a = 0; a <= Math.PI * 2; a += Math.PI * 2 / 32) {
        minimapPath.push({ x: Math.cos(a) * 48, z: Math.sin(a) * 48 });
    }

    return { collidables, itemBoxPositions, minimapPath };
}

// ─── Luigi's Mansion ──────────────────────────────────────────────────────────
function buildLuigiMansion(scene, meta) {
    const collidables = [];
    const itemBoxPositions = [];

    makeGround(scene, meta.grassColor);

    const ROAD_W = 11;

    // Square track segments
    // Top straight
    makeRoadSegment(scene, 0, -40, 80, ROAD_W, 0, 0x333350);
    // Bottom straight
    makeRoadSegment(scene, 0, 40, 80, ROAD_W, 0, 0x333350);
    // Left straight
    makeRoadSegment(scene, -40, 0, ROAD_W, 80, 0, 0x333350);
    // Right straight
    makeRoadSegment(scene, 40, 0, ROAD_W, 80, 0, 0x333350);
    // Corners
    makeRoadArc(scene, 40, -40, ROAD_W * 0.5, -Math.PI * 0.5, 0, ROAD_W, 0x333350, 12);
    makeRoadArc(scene, 40, 40, ROAD_W * 0.5, 0, Math.PI * 0.5, ROAD_W, 0x333350, 12);
    makeRoadArc(scene, -40, 40, ROAD_W * 0.5, Math.PI * 0.5, Math.PI, ROAD_W, 0x333350, 12);
    makeRoadArc(scene, -40, -40, ROAD_W * 0.5, Math.PI, Math.PI * 1.5, ROAD_W, 0x333350, 12);

    makeStartLine(scene, 0, -40, ROAD_W);

    // Walls
    const wallSegs = [
        // outer
        { x: 0, z: -45.5, w: 80, d: 0.5, ry: 0 }, { x: 0, z: 45.5, w: 80, d: 0.5, ry: 0 },
        { x: -45.5, z: 0, w: 0.5, d: 80, ry: 0 }, { x: 45.5, z: 0, w: 0.5, d: 80, ry: 0 },
        // inner
        { x: 0, z: -34.5, w: 68, d: 0.5, ry: 0 }, { x: 0, z: 34.5, w: 68, d: 0.5, ry: 0 },
        { x: -34.5, z: 0, w: 0.5, d: 68, ry: 0 }, { x: 34.5, z: 0, w: 0.5, d: 68, ry: 0 },
    ];
    wallSegs.forEach(ws => collidables.push(makeWall(scene, ws.x, ws.z, ws.w, ws.d, 1.5, ws.ry)));

    // Mansion building in centre (decorative)
    const mansionGeo = new THREE.BoxGeometry(20, 10, 20);
    const mansionMat = new THREE.MeshLambertMaterial({ color: 0x3d2a5e });
    const mansion = new THREE.Mesh(mansionGeo, mansionMat);
    mansion.position.set(0, 5, 0);
    mansion.castShadow = true;
    scene.add(mansion);
    // Roof
    const roofGeo = new THREE.ConeGeometry(15, 6, 4);
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x241a3a });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 13, 0);
    roof.rotation.y = Math.PI / 4;
    scene.add(roof);

    // Ghosts (pure decoration)
    for (let i = 0; i < 5; i++) {
        const gGeo = new THREE.SphereGeometry(0.6, 8, 8);
        const gMat = new THREE.MeshLambertMaterial({ color: 0xeeeeff, transparent: true, opacity: 0.7 });
        const ghost = new THREE.Mesh(gGeo, gMat);
        const ang = (i / 5) * Math.PI * 2;
        ghost.position.set(Math.cos(ang) * 12, 1.5, Math.sin(ang) * 12);
        scene.add(ghost);
        ghost.userData.floatBase = 1.5;
        ghost.userData.floatPhase = ang;
        ghost._isDecor = true;
        ghost._floatUpdate = (t) => {
            ghost.position.y = ghost.userData.floatBase + Math.sin(t * 0.8 + ghost.userData.floatPhase) * 0.6;
        };
    }

    // Item boxes
    const ibp2 = [
        [0, -40], [40, 0], [0, 40], [-40, 0],
        [20, -40], [-20, -40], [20, 40], [-20, 40],
    ];
    ibp2.forEach(([x, z]) => {
        itemBoxPositions.push({ x, y: 0.8, z });
        makeItemBox(scene, x, z);
    });

    // Pumpkins (decor)
    [[20, -10], [20, 10], [-20, -10], [-20, 10]].forEach(([x, z]) => {
        const geo = new THREE.SphereGeometry(0.8, 8, 8);
        const mat = new THREE.MeshLambertMaterial({ color: 0xff6600 });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, 0.8, z);
        scene.add(m);
    });

    const minimapPath = [
        { x: 0, z: -40 }, { x: 40, z: -40 }, { x: 40, z: 0 }, { x: 40, z: 40 },
        { x: 0, z: 40 }, { x: -40, z: 40 }, { x: -40, z: 0 }, { x: -40, z: -40 }, { x: 0, z: -40 }
    ];

    return { collidables, itemBoxPositions, minimapPath };
}
