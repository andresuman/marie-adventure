// Cenário low-poly de Águas de Lindóia, todo por código, nas mesmas posições (x) da pintura do visual 2D
// (assets/background2.png). Unidades e eixos: ver World3D.js.
//
// Tudo que é parado é fundido em poucas malhas com cor por vértice: são milhares de peças, e desenhar uma por uma
// seria pesado demais para celular.

import { buildFountain } from './fountain.js';

const SIDEWALK_BACK = -30;    // a calçada vai daqui...
const SIDEWALK_FRONT = 62;    // ...até aqui (os pés aparecem perto de z = 35); depois só rua, para nada esconder a ação
const FAR_BACK = -1500;
const BURIED = -13;           // abaixo disto (rua e margem do lago) nada aparece
const CHUNK = 700;            // largura dos pedaços fundidos: o que está fora da tela não é desenhado

const C = {
    grass: 0x5fae35, grassFar: 0x4c9a3a, path: 0xd9c49a, stone: 0x8d8272, asphalt: 0x474b55,
    cream: 0xf3e2c0, timber: 0x4a2c1c, roof: 0xd8482a, roofDark: 0xa93220, glass: 0x26324e,
    white: 0xf4f4f0, signRed: 0xc8202c, trunk: 0x6b4a2e, purple: 0xa65cc9, redLeaf: 0xc14a2a,
    brick: 0xc9724a, brickDark: 0xa9512f, beige: 0xe6cfae, yellow: 0xf0b429, pool: 0x35b5e0, metal: 0xc9ced6,
};
const GREENS = [0x2f7a2c, 0x3b8c33, 0x276628, 0x4b9c3c, 0x2d6f38];

// Sorteio com semente fixa: a cidade é sempre a mesma em toda partida
function seededRandom(seed) {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

// Junta peças coloridas em malhas únicas, separadas por faixa de x
class Builder {
    constructor(THREE) {
        this.T = THREE;
        this.chunks = new Map();
        this.color = new THREE.Color();
        this.dummy = new THREE.Object3D();
    }

    // opts: x, y, z, rx, ry, rz, sx, sy, sz
    add(geometry, color, o = {}) {
        const d = this.dummy;
        d.position.set(o.x || 0, o.y || 0, o.z || 0);
        d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
        d.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
        d.updateMatrix();
        const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
        g.applyMatrix4(d.matrix);

        const key = Math.floor((o.x || 0) / CHUNK);
        if (!this.chunks.has(key)) this.chunks.set(key, { pos: [], col: [] });
        const chunk = this.chunks.get(key);
        const p = g.attributes.position.array;
        this.color.set(color);
        for (let i = 0; i < p.length; i += 9) {
            // Triângulo enterrado não entra: além de inútil, o reflexo do lago (malha espelhada em y) o traria
            // de volta por cima do chão
            if (Math.max(p[i + 1], p[i + 4], p[i + 7]) < BURIED) continue;
            for (let k = 0; k < 9; k++) chunk.pos.push(p[i + k]);
            for (let k = 0; k < 3; k++) chunk.col.push(this.color.r, this.color.g, this.color.b);
        }
        g.dispose();
    }

    // Caixa apoiada em `y` (base), centrada em x e z
    box(x, y, z, w, h, d, color, o = {}) {
        this.unitBox = this.unitBox || new this.T.BoxGeometry(1, 1, 1);
        this.add(this.unitBox, color, { x, y: y + h / 2, z, sx: w, sy: h, sz: d, ...o });
    }

    build(material) {
        const T = this.T;
        return [...this.chunks.values()].map(({ pos, col }) => {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
            g.computeVertexNormals();      // sem índice, cada face fica com a própria normal (visual facetado)
            return new T.Mesh(g, material);
        });
    }
}

export function buildScenery(THREE, { groundImage, worldWidth }) {
    const T = THREE;
    // Cada trecho da cidade recomeça o próprio sorteio: mexer em um não muda as árvores dos outros
    let rnd = seededRandom(1);
    const section = (seed) => { rnd = seededRandom(seed); };
    const range = (a, b) => a + rnd() * (b - a);
    const pick = (list) => list[Math.floor(rnd() * list.length)];

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xa9d6f2, 900, 2300);
    scene.background = skyTexture(T);
    scene.add(new T.HemisphereLight(0xe8f4ff, 0x6a7a48, 2.1));
    const sun = new T.DirectionalLight(0xfff0d0, 2.4);
    sun.position.set(-0.5, 0.9, 0.8);
    scene.add(sun);

    // `city` aparece também refletido no lago; `land` (chão, calçada) não
    const city = new Builder(T);
    const land = new Builder(T);

    // ── Peças básicas ─────────────────────────────────────────────────────────
    const blob = new T.IcosahedronGeometry(1, 1);
    const cone8 = new T.ConeGeometry(1, 1, 8);
    const cone6 = new T.ConeGeometry(1, 1, 6);
    const cyl8 = new T.CylinderGeometry(1, 1, 1, 8);
    const cyl20 = new T.CylinderGeometry(1, 1, 1, 20);
    const cone20 = new T.ConeGeometry(1, 1, 20);
    const frond = new T.ConeGeometry(1, 1, 3);

    function tree(x, z, h, color = pick(GREENS)) {
        const r = h * range(0.26, 0.34);
        city.add(cyl8, C.trunk, { x, y: h * 0.2, z, sx: h * 0.035, sy: h * 0.4, sz: h * 0.035 });
        city.add(blob, color, { x, y: h * 0.62, z, sx: r, sy: r * 1.05, sz: r, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.6, y: h * 0.5, z: z + r * 0.2, sx: r * 0.7, sy: r * 0.65, sz: r * 0.7, ry: rnd() * 6 });
        city.add(blob, color, { x: x - r * 0.6, y: h * 0.53, z: z - r * 0.1, sx: r * 0.7, sy: r * 0.7, sz: r * 0.7, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.1, y: h * 0.82, z, sx: r * 0.68, sy: r * 0.62, sz: r * 0.68, ry: rnd() * 6 });
    }

    function pine(x, z, h) {
        const color = pick([0x1f5a30, 0x26683a, 0x1b4f2c]);
        city.add(cyl8, C.trunk, { x, y: h * 0.08, z, sx: h * 0.03, sy: h * 0.16, sz: h * 0.03 });
        [[0.36, 0.2, 0.42], [0.58, 0.155, 0.38], [0.8, 0.105, 0.38]].forEach(([y, r, ch]) =>
            city.add(cone6, color, { x, y: h * y, z, sx: h * r, sy: h * ch, sz: h * r, ry: rnd() * 2 }));
    }

    function palm(x, z, h) {
        city.add(cyl8, 0x8a6a48, { x, y: h * 0.45, z, sx: h * 0.03, sy: h * 0.9, sz: h * 0.03 });
        for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2, len = h * 0.42;
            // Folha = cone achatado deitado para fora e um pouco caído
            const geo = frond.clone().translate(0, 0.5, 0);
            const g = geo.scale(h * 0.05, len, h * 0.02).rotateZ(-Math.PI / 2 - 0.35).rotateY(a);
            city.add(g, i % 2 ? 0x3f8f3a : 0x4fa544, { x, y: h * 0.9, z });
            geo.dispose();
        }
    }

    function bush(x, z, r, color) {
        city.add(blob, color, { x, y: r * 0.55, z, sx: r, sy: r * 0.85, sz: r, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.8, y: r * 0.4, z: z + 3, sx: r * 0.65, sy: r * 0.6, sz: r * 0.65, ry: rnd() * 6 });
    }

    // Curva de rua pelos pontos [x, z]
    const street = (points) => new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    // Faixa que acompanha uma rua; `side` desloca do eixo, e a largura vai de w0 a w1 no fim do trecho [from, to]
    function streetStrip(route, from, to, side, w0, w1, y, color) {
        const N = Math.ceil((to - from) * 60), pos = [];
        const edge = (n) => {
            const t = from + (to - from) * n / N, c = route.getPointAt(t), d = route.getTangentAt(t);
            const half = (w0 + (w1 - w0) * n / N) / 2, nx = -d.z, nz = d.x;     // normal para a direita de quem vai
            return [side - half, side + half].map(o => [c.x + nx * o, y, c.z + nz * o]);
        };
        for (let n = 0; n < N; n++) {
            const [l0, r0] = edge(n), [l1, r1] = edge(n + 1);
            pos.push(...l0, ...r0, ...r1, ...l0, ...r1, ...l1);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        land.add(g, color);
    }

    // ── Chão ──────────────────────────────────────────────────────────────────
    // O lago é um buraco no gramado: a água fica um pouco abaixo e a cidade refletida, embaixo dela
    const lakeShape = lakeOutline(T);
    const lawn = new T.Shape();
    const X0 = -900, X1 = worldWidth + 900;
    lawn.moveTo(X0, -SIDEWALK_BACK); lawn.lineTo(X1, -SIDEWALK_BACK);
    lawn.lineTo(X1, -FAR_BACK); lawn.lineTo(X0, -FAR_BACK); lawn.closePath();
    lawn.holes.push(lakeShape);
    const lawnMesh = new T.Mesh(
        new T.ShapeGeometry(lawn).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: grassTexture(T) })
    );
    scene.add(lawnMesh);

    // Margem de pedra ao redor da água
    const shore = lakeShape.getPoints(10);
    for (let i = 0; i < shore.length; i++) {
        const a = shore[i], b = shore[(i + 1) % shore.length];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.5) continue;
        const mx = (a.x + b.x) / 2, mz = -(a.y + b.y) / 2, ry = Math.atan2(b.y - a.y, b.x - a.x);
        land.box(mx, -9, mz, len + 2, 9, 5, C.stone, { ry });
        land.box(mx, 0, mz, len + 2, 2, 5, 0xe4e2da, { ry });
    }

    // Calçada com a mesma textura do visual 2D, meio-fio e rua
    // Só a faixa de pedras da textura do 2D (o resto dela é a terra embaixo da calçada)
    const pave = canvasTexture(T, 192, 44, (g) => g.drawImage(groundImage, 0, 0, 192, 44, 0, 0, 192, 44));
    pave.wrapS = pave.wrapT = T.RepeatWrapping;
    pave.repeat.set((X1 - X0) / 96, (SIDEWALK_FRONT - SIDEWALK_BACK) / 32);
    pave.anisotropy = 8;
    const paveMesh = new T.Mesh(
        new T.PlaneGeometry(X1 - X0, SIDEWALK_FRONT - SIDEWALK_BACK).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: pave })
    );
    paveMesh.position.set((X0 + X1) / 2, 0, (SIDEWALK_FRONT + SIDEWALK_BACK) / 2);
    scene.add(paveMesh);
    for (let x = X0; x < X1; x += 40) land.box(x + 20, -10, SIDEWALK_FRONT + 3, 39, 10.6, 6, 0xb9bcc2);
    // Laje contínua por baixo dos blocos do meio-fio, senão o céu aparece pelas frestas
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -11, SIDEWALK_FRONT + 2.5, CHUNK / 2, 10.8, 5, 0x83868c);
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -12, SIDEWALK_FRONT + 106, CHUNK / 2, 2, 200, C.asphalt);

    // ── Entrada da cidade: portal enxaimel (x 0–450) ──────────────────────────
    section(1);
    portal(250, -105);
    function portal(cx, z) {
        const WALL = new T.Color(1.05, 1.05, 1.08), TIMBER = 0x38231b, TILE = 0xd9602f, STONE = 0xb3a68f, FACES = [-1, 0, 1];
        // Porta ou janela de topo em arco
        const archShape = (w, h) => {
            const sh = new T.Shape();
            sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - w / 2);
            sh.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
            sh.closePath();
            return new T.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 5 });
        };

        const tower = (x) => {
            // Tronco octogonal com uma face virada para a câmera
            const ring = (r0, r1, y, h, color) => city.add(new T.CylinderGeometry(r1, r0, h, 8).rotateY(Math.PI / 8), color, { x, y: y + h / 2, z });
            // Desenha nas três faces visíveis de um andar de raio r; u = deslocamento na largura da face
            const onFaces = (r, draw) => FACES.forEach(f => {
                const a = f * Math.PI / 4, ap = r * Math.cos(Math.PI / 8) + 0.6, w = 2 * r * Math.sin(Math.PI / 8);
                const spot = (u) => ({ x: x + Math.sin(a) * ap + Math.cos(a) * u, z: z + Math.cos(a) * ap - Math.sin(a) * u, ry: a });
                const plank = (u, y, bw, bh, color, rz = 0) => city.box(0, 0, 0, bw, bh, 1.8, color, { ...spot(u), y: y + bh / 2, rz });
                const cross = (y0, y1, half) => [1, -1].forEach(d => plank(0, (y0 + y1) / 2 - 1, Math.hypot(half * 2, y1 - y0), 2, TIMBER, d * Math.atan2(y1 - y0, half * 2)));
                draw({ f, w, plank, cross, arch: (g, y, color) => city.add(g, color, { ...spot(0), y }) });
            });

            // Térreo, com base de pedra, porta e janelas em arco
            ring(46, 46, 0, 58, WALL); ring(48, 48, 0, 7, STONE);
            const door = archShape(16, 38), window = archShape(13, 24);
            onFaces(46, ({ f, w, plank, cross, arch }) => {
                [-w / 2, w / 2].forEach(u => plank(u, 7, 3, 51, TIMBER));
                if (f === 0) { arch(door, 7, 0x5b3324); return; }
                arch(window, 24, C.glass);
                plank(0, 21.5, w * 0.62, 2, TIMBER);
                cross(8, 21, w * 0.3);
            });
            // Andar de cima, mais largo: pares de janelas sobre os painéis em "X"
            ring(47, 51, 56, 4, TIMBER); ring(51, 51, 58, 60, WALL);
            onFaces(51, ({ w, plank, cross }) => {
                [-w / 2, w / 2].forEach(u => plank(u, 58, 3.2, 60, TIMBER));
                [58, 87, 109].forEach(y => plank(0, y, w, 2.4, TIMBER));
                cross(61, 87, w * 0.44);
                [-1, 1].forEach(d => { plank(d * w * 0.21, 88, w * 0.37, 21, TIMBER); plank(d * w * 0.21, 90, w * 0.27, 17.5, C.glass); });
            });
            // Beiral escuro, saia do telhado, torreão e ponta
            ring(55, 63, 115, 5, TIMBER); ring(63, 21, 120, 24, TILE);
            ring(20.5, 20.5, 140, 33, WALL);
            onFaces(20.5, ({ w, plank }) => {
                [-w / 2, w / 2].forEach(u => plank(u, 142, 2, 31, TIMBER));
                plank(0, 150, w, 1.8, TIMBER);
                plank(0, 152, w * 0.66, 17, C.glass);
            });
            ring(22, 30, 171, 4, TIMBER); ring(30, 16, 175, 6, 0x9c4526);
            city.add(cone8, TILE, { x, y: 199, z, sx: 17, sy: 40, sz: 17, ry: Math.PI / 8 });
        };
        tower(cx - 134); tower(cx + 134);

        // Passagem: dois arcos baixos com moldura de pedra e um pilar fino no meio
        const HALF = 88, SPAN = 38, SPRING = 46, RISE = 18;
        const archPath = (Path, ax, grow) => {
            const p2 = new Path();
            p2.moveTo(ax - SPAN - grow, 0); p2.lineTo(ax - SPAN - grow, SPRING);
            p2.absellipse(ax, SPRING, SPAN + grow, RISE + grow, Math.PI, 0, true);
            p2.lineTo(ax + SPAN + grow, 0); p2.closePath();
            return p2;
        };
        const wall = new T.Shape();
        wall.moveTo(-HALF, 0); wall.lineTo(HALF, 0); wall.lineTo(HALF, 76); wall.lineTo(-HALF, 76); wall.closePath();
        [-43, 43].forEach(ax => {
            wall.holes.push(archPath(T.Path, ax, 0));
            const frame = archPath(T.Shape, ax, 4);
            frame.holes.push(archPath(T.Path, ax, 0));
            city.add(new T.ExtrudeGeometry(frame, { depth: 38, bevelEnabled: false, curveSegments: 10 }), STONE, { x: cx, z: z - 19 });
        });
        city.add(new T.ExtrudeGeometry(wall, { depth: 34, bevelEnabled: false, curveSegments: 10 }), WALL, { x: cx, z: z - 17 });

        // Telhado de duas águas, com o frontão grande no centro
        const prism = (half, h) => {
            const sh = new T.Shape();
            sh.moveTo(-half, 0); sh.lineTo(half, 0); sh.lineTo(0, h); sh.closePath();
            return sh;
        };
        city.box(cx, 73, z, HALF * 2, 3.5, 56, TIMBER);
        city.add(new T.ExtrudeGeometry(prism(29, 27), { depth: HALF * 2, bevelEnabled: false }), TILE, { x: cx - HALF, y: 76, z, ry: Math.PI / 2 });
        const GW = 50, GH = 50, GY = 74, front = z + 27;
        city.add(new T.ExtrudeGeometry(prism(GW, GH), { depth: 40, bevelEnabled: false }), WALL, { x: cx, y: GY, z: front - 40 });
        const slope = Math.atan2(GH, GW), len = Math.hypot(GW, GH) + 9;
        [-1, 1].forEach(d => {
            // Água do telhado do frontão e, na frente dela, o beiral escuro
            city.box(0, 0, 0, len, 4, 46, TILE, { x: cx + d * GW * 0.52, y: GY + GH / 2 + 2.4, z: front - 20, rz: -d * slope });
            city.box(0, 0, 0, len, 5.5, 3, TIMBER, { x: cx + d * GW * 0.52, y: GY + GH / 2 + 1.6, z: front + 3, rz: -d * slope });
        });
        const strut = (xa, ya, xb, yb) => city.box(0, 0, 0, Math.hypot(xb - xa, yb - ya), 2, 1.6, TIMBER,
            { x: cx + (xa + xb) / 2, y: GY + (ya + yb) / 2, z: front + 0.8, rz: Math.atan2(yb - ya, xb - xa) });
        strut(-46, 3, 46, 3); strut(-24, 25, 24, 25); strut(0, 25, 0, 46);
        [-1, 1].forEach(d => { strut(d * 20, 3, d * 20, 27); strut(0, 26, d * 11, 37); strut(d * 20, 19, d * 34, 4); });

        // Rua que atravessa o portal e segue em curva até sumir atrás das árvores da direita: em linha reta ela
        // teria que acabar em algum ponto do gramado, à vista
        const route = street([
            [cx, -28], [cx, -170], [cx + 4, -320], [cx + 30, -470], [cx + 95, -600], [cx + 220, -690], [cx + 400, -735], [cx + 620, -752], [cx + 860, -756],
        ]);
        const strip = (...args) => streetStrip(route, ...args);
        strip(0, 1, 0, 166, 96, 0.5, C.asphalt);
        [-1, 1].forEach(d => strip(0.06, 1, d * 5, 2.4, 2, 0.8, 0xe9b93a));
        strip(0.09, 0.26, 0, 7, 1, 1, C.grass);
        land.box(cx, 0, z + 44, 15, 7, 52, STONE);
        [30, 46, 62].forEach((dz, i) => bush(cx - 2, z + dz, 7 + (i % 2) * 2, pick(GREENS)));
    }
    [[4, -56, 24], [174, -56, 17], [450, -58, 21]].forEach(([x, z, r]) => bush(x, z, r, C.purple));
    [[70, -54, 16], [-26, -50, 19]].forEach(([x, z, r]) => bush(x, z, r, C.redLeaf));
    bush(338, -54, 12, 0x3b8c33);
    // Pinheiros altos atrás do portal, mais fechados do lado direito
    for (let i = 0; i < 12; i++) pine(range(-280, 40), range(-420, -190), range(120, 200));
    for (let i = 0; i < 16; i++) pine(range(420, 600), range(-400, -190), range(170, 260));

    // ── Bosque (x 450–800) ────────────────────────────────────────────────────
    section(2);
    for (let i = 0; i < 16; i++) tree(range(515, 595), range(-250, -75), range(120, 215));
    for (let i = 0; i < 14; i++) tree(range(770, 1000), range(-560, -400), range(110, 180));
    bush(505, -48, 15, 0x3b8c33); bush(560, -46, 12, 0x4b9c3c); bush(612, -50, 15, 0x2f7a2c);

    // ── Letreiro ÁGUAS DE LINDÓIA na outra margem do lago (x 805–1415) ────────
    // Como o da praça: letras de tamanhos e alturas diferentes, umas na frente das outras, cada uma na sua base
    section(3);
    cityName(1110, -232);
    function cityName(cx, z) {
        const K = 0.55, PLATFORM = 12, DEPTH = 11;

        // Traços que formam as letras, em um plano com origem no canto inferior esquerdo de cada uma
        const poly = (pts) => {
            const sh = new T.Shape();
            pts.forEach(([x, y], n) => (n ? sh.lineTo(x, y) : sh.moveTo(x, y)));
            sh.closePath();
            return sh;
        };
        const bar = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
        const slant = (x0, y0, x1, y1, t) => poly([[x0, y0], [x0 + t, y0], [x1 + t, y1], [x1, y1]]);
        const ring = (x, y, rx, ry, from, to, t) => {
            const pts = [], N = 14;
            for (let n = 0; n <= N; n++) { const a = (from + (to - from) * n / N) * Math.PI / 180; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
            for (let n = N; n >= 0; n--) { const a = (from + (to - from) * n / N) * Math.PI / 180; pts.push([x + Math.cos(a) * (rx - t), y + Math.sin(a) * (ry - t)]); }
            return poly(pts);
        };
        const glyph = {
            A: (w, h, t) => [slant(0, 0, w / 2 - t / 2, h, t), slant(w - t, 0, w / 2 - t / 2, h, t), bar(w * 0.2, h * 0.24, w * 0.6, t * 0.75)],
            G: (w, h, t) => [ring(w / 2, h / 2, w / 2, h / 2, 42, 335, t), bar(w * 0.52, h * 0.38, w * 0.48, t * 0.85), bar(w - t, h * 0.16, t, h * 0.3)],
            U: (w, h, t) => [bar(0, w * 0.48, t, h - w * 0.48), bar(w - t, w * 0.48, t, h - w * 0.48), ring(w / 2, w / 2, w / 2, w / 2, 180, 360, t)],
            S: (w, h, t) => [ring(w / 2, h / 2 + (h / 2 + t / 2) / 2 - t / 2, w * 0.47, (h / 2 + t / 2) / 2, 25, 272, t), ring(w / 2, (h / 2 + t / 2) / 2, w / 2, (h / 2 + t / 2) / 2, -155, 92, t)],
            D: (w, h, t) => [bar(0, 0, t, h), ring(t * 0.8, h / 2, w - t * 0.8, h / 2, -90, 90, t)],
            E: (w, h, t) => [bar(0, 0, t, h), bar(0, 0, w, t * 0.85), bar(0, h / 2 - t * 0.42, w * 0.86, t * 0.85), bar(0, h - t * 0.85, w, t * 0.85)],
            L: (w, h, t) => [bar(0, 0, t, h), bar(0, 0, w, t * 0.9)],
            I: (w, h, t) => [bar(w / 2 - t / 2, 0, t, h), bar(0, h - t * 0.7, w, t * 0.7), bar(0, 0, w, t * 0.7)],
            N: (w, h, t) => [bar(0, 0, t, h), bar(w - t, 0, t, h), slant(w - t, 0, 0, h, t)],
            O: (w, h, t) => [ring(w / 2, h / 2, w / 2, h / 2, 0, 360, t)],
        };

        // Medidas tiradas da foto de frente: x, altura da base da letra, largura, altura, traço, camada (+ = à frente).
        // foot = base branca: [x, largura embaixo, largura em cima]; sem ela a letra vai até a plataforma
        // Só branco e vermelho. O branco passa de 1 para sair branco mesmo sob o sol amarelado da cena
        const R = C.signRed, W = new T.Color(1.12, 1.13, 1.22);
        const letters = [
            { l: 'A', x: 10, y: 30, w: 126, h: 138, t: 27, color: R, layer: 0, foot: [0, 150, 138], accent: 92 },
            { l: 'G', x: 136, y: 84, w: 74, h: 82, t: 17, color: W, layer: -1, foot: [160, 56, 34] },
            { l: 'U', x: 209, y: 10, w: 88, h: 116, t: 20, color: W, layer: 1, foot: [212, 84, 80] },
            { l: 'A', x: 288, y: 14, w: 98, h: 146, t: 25, color: W, layer: -1, foot: [286, 96, 92] },
            { l: 'S', x: 384, y: 38, w: 74, h: 104, t: 18, color: W, layer: 1, foot: [372, 108, 62] },
            { l: 'D', x: 491, y: 44, w: 70, h: 84, t: 17, color: W, layer: 0, foot: [486, 72, 62] },
            { l: 'E', x: 592, y: 44, w: 66, h: 84, t: 17, color: W, layer: 0, foot: [582, 74, 64], tilt: -0.12 },
            { l: 'L', x: 722, y: 40, w: 78, h: 122, t: 25, color: W, layer: 0, foot: [690, 138, 98] },
            { l: 'I', x: 800, y: 46, w: 48, h: 98, t: 19, color: W, layer: 1, foot: [796, 56, 48] },
            { l: 'N', x: 862, y: 48, w: 58, h: 62, t: 14, color: W, layer: 1, foot: [854, 74, 64] },
            { l: 'D', x: 927, y: 14, w: 78, h: 108, t: 20, color: W, layer: -1, foot: [925, 78, 74] },
            { l: 'O', x: 1000, y: 46, w: 54, h: 72, t: 15, color: W, layer: 1, foot: [1000, 88, 58], accent: 34 },
            { l: 'I', x: 1058, y: 46, w: 28, h: 66, t: 13, color: W, layer: 1 },
            { l: 'A', x: 1052, y: 34, w: 96, h: 124, t: 23, color: R, layer: -1, foot: [1056, 92, 86] },
        ];
        const left = cx - 1150 * K / 2;
        letters.forEach(({ l, x, y, w, h, t, color, layer, foot, accent, tilt = 0 }) => {
            const at = (extra) => ({ x: left + x * K, y: PLATFORM + y * K, z: z + layer * 13 - DEPTH / 2, sx: K, sy: K, rz: tilt, ...extra });
            glyph[l](w, h, t).forEach(sh => city.add(new T.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: false }), color, at()));
            if (accent) {
                const mark = poly([[accent - 8, h + 5], [accent + 8, h + 5], [accent + 24, h + 30], [accent + 4, h + 30]]);
                city.add(new T.ExtrudeGeometry(mark, { depth: DEPTH, bevelEnabled: false }), W, at());
            }
            if (foot) {
                const [fx, bottom, top] = foot, side = (bottom - top) / 2;
                city.add(new T.ExtrudeGeometry(poly([[0, 0], [bottom, 0], [bottom - side, y + 1], [side, y + 1]]), { depth: DEPTH + 7, bevelEnabled: false }),
                    W, { x: left + fx * K, y: PLATFORM, z: z + layer * 13 - DEPTH / 2 - 3.5, sx: K, sy: K });
            }
        });
        city.box(cx, 0, z, 1150 * K + 40, PLATFORM, 46, 0xb3aa9c);

        // Pin de mapa entre o D e o E: vermelho liso, com o furo redondo que o identifica de longe
        const px = left + 576 * K, tip = PLATFORM + 62 * K, r = 20.5, head = tip + 33;
        const pin = new T.Shape();
        pin.moveTo(0, -33);
        pin.quadraticCurveTo(-r * 0.75, -r * 0.95, -r * 0.94, -r * 0.34);
        pin.absarc(0, 0, r, Math.PI + 0.35, -0.35, true);
        pin.quadraticCurveTo(r * 0.75, -r * 0.95, 0, -33);
        const hole = new T.Path();
        hole.absarc(0, 0, 8, 0, Math.PI * 2, false);
        pin.holes.push(hole);
        city.add(new T.ExtrudeGeometry(pin, { depth: 6, bevelEnabled: false, curveSegments: 10 }), C.signRed, { x: px, y: head, z: z + 8, rz: -0.06 });
    }
    // Capela branca de telhado inclinado, à esquerda do letreiro (atrás dele, branco sobre branco some)
    const chapel = new T.Shape();
    chapel.moveTo(-62, 0); chapel.lineTo(62, 0); chapel.lineTo(62, 118); chapel.lineTo(-62, 52); chapel.closePath();
    city.add(new T.ExtrudeGeometry(chapel, { depth: 80, bevelEnabled: false }), C.white, { x: 655, z: -430 });
    for (let i = 0; i < 4; i++) city.box(620 + i * 18, 14, -349, 5, 34, 2, C.glass);
    [770, 1150, 1410].forEach((x, i) => palm(x, -330 - i * 12, 150));
    for (let i = 0; i < 26; i++) tree(range(980, 1520), range(-430, -310), range(80, 150));
    for (let i = 0; i < 9; i++) tree(range(1440, 1510), range(-375, -345), range(95, 150));
    for (let x = 900; x < 1480; x += 34) bush(x, -292, range(9, 13), pick(GREENS));

    // ── Centro: praça Adhemar de Barros, com hotéis, fonte e ponte (x 1500–2170) 
    section(4);
    function building(x, z, w, h, d, color, bands, floors) {
        city.box(x, 0, z, w, h, d, color);
        city.box(x, h, z, w + 5, 5, d + 5, C.white);
        const fh = h / (floors + 0.6), cols = Math.max(3, Math.round(w / 15)), cw = w / cols;
        for (let f = 0; f < floors; f++) {
            const y = fh * (f + 0.55);
            for (let c = 0; c < cols; c++) city.box(x + (c - (cols - 1) / 2) * cw, y, z + d / 2, cw * 0.56, fh * 0.5, 1.6, C.glass);
            if (bands) city.box(x, y - fh * 0.22, z + d / 2, w, fh * 0.14, 5, bands);
        }
    }
    // Telhado de quatro águas em telha, comum nos hotéis da praça
    const hip = new T.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
    const tiles = (x, y, z, w, h, d) => city.add(hip, C.roofDark, { x, y: y + h / 2, z, sx: w, sy: h, sz: d });
    // Telhado comprido, com cumeeira
    function longRoof(x, y, z, w, h, d) {
        const a = w / 2, b = d / 2, c = a - b, A = [-a, 0, b], B = [a, 0, b], D = [a, 0, -b], E = [-a, 0, -b], F = [-c, h, 0], G = [c, h, 0];
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([A, B, G, A, G, F, B, D, G, D, E, F, D, F, G, E, A, F].flat(), 3));
        city.add(g, C.roofDark, { x, y, z });
    }

    // Rua entre a praça e os hotéis, continuação da que atravessa o portal: sai de trás do bosque e some atrás do Balneário.
    // Do outro lado dela é tudo calçada: prédio nenhum pisa na grama
    const avenue = street([[1110, -756], [1300, -650], [1430, -510], [1530, -395], [1630, -352], [1800, -350], [2000, -350], [2190, -354], [2285, -420], [2335, -560], [2350, -760]]);
    const PAVING = 0xcfc8ba;
    land.box(1880, 0, -540, 680, 0.4, 320, PAVING);
    streetStrip(avenue, 0, 1, 0, 100, 100, 0.8, PAVING);
    streetStrip(avenue, 0, 1, 0, 78, 78, 1.2, C.asphalt);
    streetStrip(avenue, 0, 1, 0, 3.5, 3.5, 1.6, 0xe9b93a);

    // Da esquerda para a direita, na ordem da vista real da praça. Prédio creme de telhado vermelho
    building(1610, -520, 112, 140, 60, 0xf4ecd8, 0xa9835f, 10);
    longRoof(1610, 145, -520, 124, 20, 74);
    building(1712, -560, 54, 74, 40, C.white, 0xd9d4c8, 5);

    // Hotel bege de telhado reto, com uma sacada escura por janela
    const hotelX = 1801, hotelZ = -470, FLOORS = 7, COLS = 7;
    city.box(hotelX, 0, hotelZ, 118, 108, 60, 0xe3c596);
    city.box(hotelX, 108, hotelZ, 121, 3, 63, 0xcdae80);
    for (let f = 0; f < FLOORS; f++) {
        for (let c = 0; c < COLS; c++) {
            const x = hotelX + (c - (COLS - 1) / 2) * 16.2, y = 12 + f * 13.4;
            city.box(x, y, hotelZ + 30, 6.5, 8.5, 1.4, C.glass);
            city.box(x, y - 1, hotelZ + 32.5, 10.5, 4, 5, 0x6d4630);
        }
    }

    // Hotel Panorama: torre redonda branca com anéis de sacada, coroa larga de tijolo e tambor branco em cima
    const ring = (y, radius, h, color) => city.add(cyl20, color, { x: 1886, y: y + h / 2, z: -560, sx: radius, sy: h, sz: radius });
    const TOWER_WHITE = new T.Color(1.06, 1.05, 1.02);
    ring(0, 41, 234, 0x8c93a0);
    for (let f = 0; f < 15; f++) ring(20 + f * 14.4, 43.6, 9.4, TOWER_WHITE);
    ring(232, 47, 5, C.brickDark);
    ring(237, 50, 6, C.brick);
    ring(243, 47.5, 7, C.glass);
    ring(250, 50.5, 7, C.brickDark);
    ring(257, 31, 13, TOWER_WHITE);
    ring(262, 31.5, 3.5, 0x8c93a0);
    ring(270, 33, 2, C.brickDark);
    city.add(cone20, C.brick, { x: 1886, y: 276, z: -560, sx: 32, sy: 8, sz: 32 });

    // Torre creme e vermelha: coluna de sacadas no meio e telhado escalonado
    const redX = 1972, redZ = -540, RED = 0xb8402c;
    city.box(redX, 0, redZ, 80, 160, 60, 0xf0dcc0);
    [-37, 37].forEach(dx => city.box(redX + dx, 0, redZ + 30, 8, 160, 4, RED));
    city.box(redX, 0, redZ + 30, 30, 160, 2, RED);
    for (let f = 0; f < 11; f++) {
        const y = 14 + f * 13;
        [-23, 23].forEach(dx => city.box(redX + dx, y, redZ + 30, 12, 7, 1.6, C.glass));
        city.box(redX, y + 3, redZ + 31, 22, 6, 1.6, C.glass);
        city.box(redX, y - 2, redZ + 34, 34, 5, 8, 0xd65a40);
    }
    city.box(redX, 160, redZ, 85, 5, 65, RED);
    city.box(redX - 12, 165, redZ, 44, 12, 44, 0xf0dcc0);
    tiles(redX - 12, 176, redZ, 58, 20, 58);

    // Casarão branco comprido: arcos embaixo, janelas em cima, canto redondo e telhado de telha
    const houseX = 2092, houseZ = -420, HOUSE_W = 176, houseFront = houseZ + 24;
    city.box(houseX, 0, houseZ, HOUSE_W, 50, 48, C.white);
    city.box(houseX, 24, houseFront, HOUSE_W, 2, 2.4, 0xd9d4c8);
    for (let i = 0; i < 12; i++) {
        const x = houseX + 6 + (i - 5.5) * 13.2;
        city.box(x, 32, houseFront, 5.4, 9, 1.4, 0x7a4632);
        city.box(x, 0, houseFront, 7.6, 13, 1.4, C.glass);
        city.add(cyl8, C.glass, { x, y: 13, z: houseFront, sx: 3.8, sy: 1.4, sz: 3.8, rx: Math.PI / 2 });
    }
    longRoof(houseX, 50, houseZ, HOUSE_W + 10, 15, 60);
    city.add(cyl20, C.white, { x: houseX - HOUSE_W / 2, y: 27, z: houseFront - 6, sx: 14, sy: 54, sz: 14 });
    city.add(cone20, C.roofDark, { x: houseX - HOUSE_W / 2, y: 59, z: houseFront - 6, sx: 17, sy: 11, sz: 17 });

    // Árvores ao pé dos prédios; mais baixas diante do casarão, para não esconder os arcos
    for (let i = 0; i < 15; i++) tree(range(1560, 1950), range(-425, -404), range(46, 78));
    [2030, 2088, 2150].forEach(x => bush(x, -391, 8, pick(GREENS)));
    // Gramado da praça: canteiros floridos e arvorezinhas
    const flower = new T.IcosahedronGeometry(1, 0);
    [[1560, -285, 30], [1668, -262, 34], [1800, -290, 36]].forEach(([x, z, r], i) => {
        city.add(cyl20, 0xe4e2da, { x, y: 0.8, z, sx: r, sy: 1.8, sz: r * 0.5 });
        for (let k = 0; k < 9; k++) city.add(flower, k % 2 ? 0x4b9c3c : [0xd8485a, 0xf0b429, C.purple][i], { x: x + (k - 4) * r * 0.2, y: 3, z: z + (k % 2) * 6 - 3, sx: 5.4, sy: 4.4, sz: 5, ry: k });
    });
    [[1612, -286], [1735, -282], [1856, -284]].forEach(([x, z]) => tree(x, z, range(46, 56)));
    [1905, 1950, 2196].forEach(x => palm(x, -262, 92));

    // Passeio na língua de terra, com sebes e palmeiras, e a ponte que o liga ao outro lado, no meio do lago
    land.box(1770, 0, -142, 250, 1, 13, C.path);
    land.box(1652, 0, -190, 13, 1, 96, C.path);
    land.box(2130, 0, -141, 170, 1, 13, C.path);
    [1700, 1732, 1812, 1844].forEach(x => city.box(x, 0, -129, 24, 6, 6, 0x9fb63a));
    [1716, 1766, 1816].forEach(x => city.box(x, 0, -156, 30, 7, 6, 0x4b9c3c));
    palm(1680, -132, 104); palm(1836, -156, 116); palm(1868, -153, 84);
    bridge(1896, 2054, -141);
    function bridge(x0, x1, z) {
        const PANELS = 12, RISE = 21, RAIL = 13, WIDTH = 17;
        const deckY = (t) => 1.5 + Math.sin(t * Math.PI) * RISE;
        const beam = (xa, ya, xb, yb, bz, t, d, color) => city.box((xa + xb) / 2, 0, bz, Math.hypot(xb - xa, yb - ya) + t * 0.6, t, d, color,
            { y: (ya + yb) / 2, rz: Math.atan2(yb - ya, xb - xa) });
        for (let i = 0; i < PANELS; i++) {
            const ta = i / PANELS, tb = (i + 1) / PANELS, tm = (ta + tb) / 2;
            const xa = x0 + (x1 - x0) * ta, xb = x0 + (x1 - x0) * tb, xm = (xa + xb) / 2;
            const ya = deckY(ta), yb = deckY(tb), ym = deckY(tm) + RAIL;
            beam(xa, ya, xb, yb, z, 2.6, WIDTH, 0xa9a49a);
            // Guarda-corpo em treliça: diagonais em zigue-zague entre o piso e o corrimão
            [z - WIDTH / 2, z + WIDTH / 2].forEach(side => {
                beam(xa, ya + 1, xb, yb + 1, side, 2, 1.8, C.white);
                beam(xa, ya, xm, ym, side, 1.3, 1.3, C.white);
                beam(xm, ym, xb, yb, side, 1.3, 1.3, C.white);
                if (i) beam(xa - (xb - xa) / 2, deckY(ta - 0.5 / PANELS) + RAIL, xm, ym, side, 2, 1.8, C.white);
            });
        }
    }

    // ── Praça e Balneário Municipal (x 2200–2972) ─────────────────────────────
    section(5);
    for (let i = 0; i < 8; i++) tree(range(2250, 2285), range(-235, -90), range(90, 145));
    for (let i = 0; i < 12; i++) tree(range(2215, 2350), range(-340, -255), range(105, 195));     // começa depois do casarão da praça
    balneario(2600, -275);
    function balneario(cx, z) {
        const W = 540, D = 130, left = cx - W / 2, front = z + D / 2, back = z - D / 2, BAYS = 11;
        const WHITE = new T.Color(1.02, 1.02, 1.0), YELLOW = 0xfbd233, TILES = 0xdcbf94;
        const L1 = 44, L2 = 77, TOP = 130, ROOF = 141;     // laje da varanda, laje do bloco amarelo, topo do amarelo, cobertura
        const GLASS_X = left + 104, GLASS_W = 58;          // único trecho envidraçado: curto, com amarelo dos dois lados

        // Piso da praça por baixo de tudo
        land.box(cx, -1, z + 95, W + 60, 1.6, 300, TILES);

        // Térreo aberto sobre pilares: enxerga-se o pátio e a galeria baixa dos fundos
        for (let i = 0; i <= BAYS; i++) {
            const x = left + 6 + i * (W - 12) / BAYS;
            [front - 5, z, back + 5].forEach(pz => city.box(x, 0, pz, 6, L1, 6, WHITE));
            city.box(x, L1 + 5, front - 5, 5.5, L2 - L1 - 5, 5.5, WHITE);
        }
        city.box(left + 60, 0, z - 10, 110, L1, 80, 0xcfc4ad);
        for (let i = 0; i < 4; i++) city.box(left + 22 + i * 25, 8, z + 31, 18, 28, 2, C.glass);
        city.box(cx, 0, back - 70, W, 30, 8, YELLOW); city.box(cx, 30, back - 66, W + 6, 3, 22, WHITE);
        land.box(cx + 40, 0, back - 28, 260, 1.8, 26, C.pool);

        // Varanda do segundo piso, recuada, com guarda-corpo
        city.box(cx, L1, z, W + 8, 5, D + 8, WHITE);
        city.box(cx, L1 + 5, z - 10, W - 8, L2 - L1 - 5, 60, 0xd8ccb2);
        [L1 + 9, L1 + 14].forEach(y => city.box(cx, y, front + 3, W + 8, 1.3, 1.3, C.metal));

        // Bloco de cima: pastilha amarela, janelas corridas e cobertura branca fina
        city.box(cx, L2, z, W + 8, 5, D + 8, WHITE);
        city.box(cx, L2 + 5, z, W, ROOF - L2 - 5, D - 6, C.glass);
        [[left, GLASS_X], [GLASS_X + GLASS_W, left + W]].forEach(([a, b]) =>
            city.box((a + b) / 2, L2 + 5, front - 4, b - a, TOP - L2 - 5, 6, YELLOW));
        for (let i = 0; i <= 32; i++) city.box(left + 3 + i * (W - 6) / 32, TOP, front - 3, i % 4 ? 1.6 : 4, ROOF - TOP, 3, WHITE);
        for (let i = 0; i <= 4; i++) city.box(GLASS_X + i * GLASS_W / 4, L2 + 5, front - 3, 2.4, ROOF - L2 - 5, 3, WHITE);
        [105, TOP - 1].forEach(y => city.box(GLASS_X + GLASS_W / 2, y, front - 3, GLASS_W, 2.4, 3, WHITE));
        city.box(cx, ROOF, z, W + 14, 5, D + 14, WHITE);
        const sign = new T.Mesh(new T.PlaneGeometry(220, 24), new T.MeshLambertMaterial({ map: signTexture(T), transparent: true }));
        sign.position.set(cx + 70, (L2 + 5 + TOP) / 2, front - 0.6);
        scene.add(sign);

        // Jardim: espelho d'água, canteiros de borda branca, lâminas brancas inclinadas e bandeiras
        const lawn2 = (x, gz, w, d) => { land.box(x, 0, gz, w, 2.4, d, WHITE); land.box(x, 1, gz, w - 5, 2.4, d - 5, C.grass); };
        land.box(cx + 20, 0, front + 24, 190, 3, 28, WHITE); land.box(cx + 20, 1, front + 24, 182, 3, 21, C.pool);
        bush(cx - 34, front + 24, 8, pick(GREENS)); bush(cx - 4, front + 22, 6, 0x9fb63a);
        lawn2(cx - 170, front + 26, 150, 34); lawn2(cx - 120, front + 76, 190, 36); lawn2(cx + 196, front + 28, 120, 34); lawn2(cx + 170, front + 84, 150, 30);
        for (let i = 0; i < 9; i++) city.box(cx + 6 + i * 11, 1, front + 72, 3, 19, 24, WHITE, { rz: 0.55 });
        [[-222, 0xf2c12e], [-210, 0x2e9e4a], [-198, 0xe8e8ee]].forEach(([dx, color]) => {
            city.box(cx + dx, 0, front + 62, 1.6, 86, 1.6, C.metal);
            city.box(cx + dx + 9, 71, front + 62, 17, 11, 1, color);
        });
        // Mata fechada logo atrás do prédio
        for (let i = 0; i < 26; i++) tree(left - 10 + i * (W + 40) / 25, range(back - 190, back - 110), range(165, 225), pick([0x24592a, 0x2c6630, 0x1f4d26, 0x376f33]));
    }
    // Cicas e palmeiras da frente, longe da placa
    [[2352, 40], [2470, 34], [2752, 38]].forEach(([x, h]) => palm(x, -66, h));
    [2862, 2905, 2948].forEach((x, i) => palm(x, -84 - (i % 2) * 30, 100 + i * 12));
    for (let i = 0; i < 9; i++) bush(2800 + i * 28, range(-70, -50), range(10, 15), i % 3 ? pick(GREENS) : C.redLeaf);
    for (let i = 0; i < 18; i++) tree(range(2925, 3280), range(-420, -160), range(90, 170));
    // Guarda-corpo branco entre a calçada e a praça
    for (let x = 2330; x < 2560; x += 9) city.box(x, 0, -36, 1.5, 22, 1.5, C.white);
    city.box(2445, 21, -36, 232, 2.4, 2.4, C.white);

    // ── Morros ────────────────────────────────────────────────────────────────
    section(6);
    const hill = new T.IcosahedronGeometry(1, 3);
    const hills = [
        [-420, -1000, 420, 300], [60, -1250, 460, 330], [480, -1050, 380, 300], [900, -1250, 480, 290], [1330, -1150, 380, 230],
        [2140, -1200, 400, 260], [2330, -760, 270, 235], [2650, -1000, 420, 270], [3080, -1250, 520, 330], [3560, -1050, 460, 300],
    ];
    hills.forEach(([x, z, r, h], i) => {
        city.add(hill, [0x3f8a3a, 0x4a9440, 0x377d3a][i % 3], { x, y: 10, z, sx: r, sy: h, sz: r * 0.6, ry: i });
        for (let k = 0; k < 22; k++) {
            // Copas espalhadas na encosta visível
            const a = range(-0.8, 0.8), t = range(0.15, 0.95);
            const hy = h * Math.sqrt(Math.max(0, 1 - t * t)) - 10;
            if (hy > 0) city.add(blob, pick(GREENS), { x: x + Math.sin(a) * r * t, y: hy, z: z + Math.cos(a) * r * 0.6 * t, sx: 26, sy: 24, sz: 26, ry: k });
        }
    });
    // Morro do Cristo: baixo e comprido, capim claro com mata na crista. Fica abaixo do topo do hotel redondo,
    // que é quem domina a vista da praça
    city.add(hill, 0x93a045, { x: 1735, y: 10, z: -900, sx: 250, sy: 228, sz: 150 });
    city.add(hill, 0x86973f, { x: 1560, y: 10, z: -930, sx: 290, sy: 176, sz: 150 });
    city.add(hill, 0x5c7f36, { x: 1905, y: 10, z: -925, sx: 230, sy: 205, sz: 150 });
    [[1735, -900, 250, 228, 0.15, 1.1, 34], [1560, -930, 290, 176, -1.1, 0.35, 26], [1905, -925, 230, 205, -0.6, 1.2, 40]]
        .forEach(([x, z, rx, h, from, to, count]) => {
            for (let i = 0; i < count; i++) {
                const a = range(from, to), front = range(0.05, 0.4);     // ângulo ao longo da crista
                const up = Math.cos(a) * Math.cos(front);
                city.add(blob, pick([0x2c5a28, 0x356b2d, 0x244d24, 0x41752f]), {
                    x: x + Math.sin(a) * rx, y: 10 + up * h, z: z + Math.sin(front) * 150,
                    sx: range(9, 15), sy: range(8, 13), sz: 11, ry: i,
                });
            }
        });
    [1775, 1792, 1812].forEach((x, i) => city.box(x, 215, -905, 1.3, 48 - i * 9, 1.3, 0xb8bec6));   // antenas
    christ(1722, 233, -896, 0.36);

    // Colina da igreja, atrás do Balneário. A mata abraça a igreja; acima dela o morro é de capim aberto, com poucas copas
    const CHURCH = { x: 3066, y: 168, z: -690 };
    const WOODS = [0x2c5a28, 0x356b2d, 0x244d24, 0x3f7a30, 0x2d6b34];
    city.add(hill, 0x86a046, { x: 3230, y: 10, z: -860, sx: 330, sy: 250, sz: 170 });
    city.add(hill, 0x4a8a38, { x: 3075, y: 0, z: -720, sx: 215, sy: 168, sz: 130 });
    city.add(cyl20, 0x4a8a38, { x: CHURCH.x + 6, y: CHURCH.y - 9, z: CHURCH.z, sx: 88, sy: 18, sz: 66 });
    // Algumas copas soltas na crista
    [[-0.62, 22], [-0.5, 17], [0.12, 20], [0.2, 26], [0.31, 18]].forEach(([a, r], i) => city.add(blob, WOODS[i % 5],
        { x: 3230 + Math.sin(a) * 330, y: 8 + Math.cos(a) * 250, z: -850, sx: r * 1.25, sy: r, sz: r, ry: i }));
    // Mata que abraça a igreja: duas pontas mais cheias e o meio baixo, atrás do telhado. [x, altura do centro, raio, z]
    [[2958, 158, 27, -742], [2984, 172, 31, -752], [3010, 164, 24, -748], [3128, 186, 25, -748], [3152, 196, 33, -752], [3182, 184, 27, -738], [3204, 172, 31, -722], [3170, 168, 22, -704], [3236, 160, 24, -712]]
        .forEach(([x, y, r, z], i) => city.add(blob, WOODS[(i * 2) % 5], { x, y, z, sx: r * 1.12, sy: r, sz: r * 0.8, ry: i * 1.7 }));
    // Arbustos que escondem a beirada do patamar, e copas espaçadas na frente da colina, que não cobrem a igreja
    for (let i = 0; i < 12; i++) {
        const a = -1.7 + i / 11 * 3.4, r = range(12, 19);
        city.add(blob, pick(WOODS), { x: CHURCH.x + 6 + Math.sin(a) * 90, y: CHURCH.y - 13 + (i % 3) * 2.5, z: CHURCH.z + Math.cos(a) * 68, sx: r * 1.3, sy: r * 0.85, sz: 14, ry: i });
    }
    for (let i = 0; i < 20; i++) {
        const a = range(-1.2, 1.2), y = range(20, 135), r = Math.sqrt(1 - (y / 168) ** 2);
        city.add(blob, pick(WOODS), { x: 3075 + Math.sin(a) * 215 * r, y, z: -720 + Math.cos(a) * 130 * r, sx: range(15, 24), sy: range(13, 19), sz: 17, ry: i });
    }
    church(CHURCH.x, CHURCH.y, CHURCH.z, 1.3, -0.62);

    // Igreja amarela e branca de cúpula azul. Desenhada de frente (+z) e depois girada: aparecem a fachada e a lateral
    function church(cx, base, z, k, ry) {
        const YELLOW = new T.Color(1.12, 0.86, 0.36), WHITE = new T.Color(1.08, 1.08, 1.06), TILE = 0xb9683c, BLUE = 0x1f55c4, DARK = 0x3a3f52;
        const put = (geo, color, x, y, dz, sx, sy, sz, o = {}) => {
            const m = new T.Matrix4().compose(new T.Vector3(x, y, dz), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(sx, sy, sz));
            city.add(geo.clone().applyMatrix4(m), color, { x: cx, y: base, z, ry, sx: k, sy: k, sz: k });
        };
        const cube = new T.BoxGeometry(1, 1, 1);
        const box = (x, y, dz, w, h, d, color) => put(cube, color, x, y + h / 2, dz, w, h, d);
        // Prisma do telhado e do frontão: base de 1 a 1, cumeeira ao longo de z
        const prism = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
        const arch = (x, y, dz, w, h, side) => {      // janela em arco, na frente ou na lateral
            if (side) { box(x, y, dz, 1, h, w, DARK); put(cyl20, DARK, x, y + h, dz, w / 2, 1, w / 2, { rz: Math.PI / 2 }); }
            else { box(x, y, dz, w, h, 1, DARK); put(cyl20, DARK, x, y + h, dz, w / 2, 1, w / 2, { rx: Math.PI / 2 }); }
        };

        // Nave larga, com pináculos nos cantos da frente
        box(0, 0, -6, 54, 28, 78, YELLOW);
        box(0, 26, -6, 56, 2.5, 80, WHITE);
        put(prism, YELLOW, 0, 28, 32.6, 54, 18, 1.6);
        put(prism, TILE, 0, 28.5, -7, 61, 20, 79);
        [-27, 27].forEach(x => {
            [32.5, -44].forEach(dz => box(x, 0, dz, 3.4, 27, 3.4, WHITE));
            box(x, 28, 33, 3.2, 4, 3.2, WHITE); put(cone6, WHITE, x, 35, 33, 1.8, 6.5, 1.8);
        });
        [-32, -14, 4, 20].forEach(dz => arch(27, 9, dz, 5, 9, true));
        [-21.5, 21.5].forEach(x => arch(x, 9, 33, 4.4, 8));
        // Fachada mais estreita e baixa, à frente da nave: frontão, pilastras, porta e pináculos
        box(0, 0, 40, 32, 25, 16, YELLOW);
        box(0, 24, 40, 34.5, 2.6, 18, WHITE);
        put(prism, WHITE, 0, 26.6, 40, 35, 13, 17);
        put(prism, YELLOW, 0, 27.6, 48.4, 26, 9.4, 1);
        [-15, -6.4, 6.4, 15].forEach(x => box(x, 0, 48, 2.6, 24, 1.8, WHITE));
        arch(0, 0, 48.3, 6.4, 12); [-10.7, 10.7].forEach(x => arch(x, 8, 48.3, 4.4, 8));
        [-16, 16].forEach(x => { box(x, 26, 47, 3.4, 5, 3.4, WHITE); put(cone6, WHITE, x, 34.5, 47, 1.9, 7, 1.9); });
        box(0, 39, 47, 1.4, 9, 1.4, WHITE); box(0, 43.5, 47, 5.6, 1.4, 1.4, WHITE);        // cruz do frontão

        // Torre: fica no chão, encostada na lateral esquerda e recuada, e não em cima do telhado. Deste ângulo a nave esconde a
        // base dela. Metade de baixo mais larga, com parapeito; dois andares de sinos; cúpula azul
        const TX = -37, TZ = -20;
        box(TX, 0, TZ, 20, 48, 20, YELLOW);
        [-9.4, 9.4].forEach(x => [-9.4, 9.4].forEach(dz => { box(TX + x, 0, TZ + dz, 2.6, 48, 2.6, WHITE); put(cone6, WHITE, TX + x, 57, TZ + dz, 1.3, 5, 1.3); }));
        box(TX, 26, TZ, 21.6, 1.8, 21.6, WHITE);
        box(TX, 48, TZ, 23, 2.4, 23, WHITE); box(TX, 50, TZ, 21, 4, 21, WHITE);
        box(TX, 54, TZ, 14, 30, 14, YELLOW);
        [-6.4, 6.4].forEach(x => [-6.4, 6.4].forEach(dz => box(TX + x, 54, TZ + dz, 2.3, 30, 2.3, WHITE)));
        [[68.5, 1.8], [83, 2.8]].forEach(([y, h]) => box(TX, y, TZ, 16.6, h, 16.6, WHITE));
        [57, 72].forEach(y => { arch(TX, y, TZ + 7.2, 4.6, 6.4); arch(TX + 7.2, y, TZ, 4.6, 6.4, true); });
        put(cyl20, WHITE, TX, 87, TZ, 7, 3.4, 7);
        put(new T.SphereGeometry(1, 16, 10), BLUE, TX, 94, TZ, 8.8, 8.8, 8.8);
        box(TX, 102, TZ, 1.8, 3, 1.8, WHITE); box(TX, 104.5, TZ, 1.3, 8.5, 1.3, WHITE); box(TX, 108.5, TZ, 5, 1.3, 1.3, WHITE);
        // Mureta branca do adro
        box(0, 0, 60, 54, 4.5, 2, WHITE); box(27, 0, 46, 2, 4.5, 28, WHITE);
    }

    // Cristo branco sobre a torre redonda com rampa azul. É um detalhe da paisagem: pequeno, mas reconhecível
    function christ(cx, base, z, k) {
        const STONE = 0xffffff, FOLD = 0xb4bac4, SHADE = 0xdde1e6, BLUE = 0x1f4f9c;
        const put = (geo, color, x, y, dz, sx, sy, sz, o = {}) =>
            city.add(geo, color, { x: cx + x * k, y: base + y * k, z: z + dz * k, sx: sx * k, sy: sy * k, sz: sz * k, ...o });
        const cube = new T.BoxGeometry(1, 1, 1);

        // Torre: branca, com a rampa azul em volta e o mirante no topo
        put(new T.CylinderGeometry(25, 31, 46, 16), STONE, 0, 5, 0, 1, 1, 1);
        put(new T.CylinderGeometry(33, 32, 9, 16), BLUE, 0, 8, 0, 1, 1, 1, { rz: 0.09 });
        put(new T.CylinderGeometry(29, 27, 9, 16), BLUE, 0, 29, 0, 1, 1, 1);
        put(cube, BLUE, 0, 37, 0, 15, 11, 13);
        const f = 42;   // altura dos pés

        // Manto visto de frente: barra larga, cintura e mangas que caem dos braços abertos
        const half = [[8.6, 0], [7.4, 18], [6.4, 34], [7.6, 41], [15, 44.5], [24, 46], [31.5, 49], [32, 55.5], [20, 59], [9, 61.5], [3, 64]];
        const robe = new T.Shape();
        robe.moveTo(half[0][0], half[0][1]);
        half.slice(1).forEach(([x, y]) => robe.lineTo(x, y));
        [...half].reverse().forEach(([x, y]) => robe.lineTo(-x, y));
        robe.closePath();
        put(new T.ExtrudeGeometry(robe, { depth: 5, bevelThickness: 1.6, bevelSize: 0.8, bevelSegments: 1 }), STONE, 0, f, -2.5, 1, 1, 1);
        // Volume do corpo e do peito
        put(new T.CylinderGeometry(6.2, 8.8, 46, 12), STONE, 0, f + 23, 1, 1, 1, 0.85);
        put(new T.CylinderGeometry(4.6, 6.4, 18, 12), STONE, 0, f + 53, 0.6, 1.25, 1, 0.75);
        // Pregas da túnica, faixa do manto e sombra embaixo das mangas
        [-5, -1.8, 1.6, 4.8].forEach((x, i) => put(cube, i % 2 ? SHADE : FOLD, x, f + 17, 8.2 - Math.abs(x) * 0.28, 1, 33, 1.2));
        put(cube, FOLD, 0.5, f + 41, 6, 15, 1.8, 1.6, { rz: 0.42 });
        put(cube, SHADE, -1, f + 50, 5.2, 1.2, 14, 1.2, { rz: -0.3 });
        [-1, 1].forEach(side => {
            put(cube, FOLD, side * 21, f + 47.2, 4.6, 21, 1.5, 1.2, { rz: side * 0.15 });
            put(cube, SHADE, side * 20, f + 52, 4.8, 23, 1, 1, { rz: -side * 0.05 });
            // Mãos abertas, com o polegar para cima
            put(cube, STONE, side * 37, f + 52.4, 0.5, 10, 3.6, 2.6);
            put(cube, STONE, side * 35.5, f + 55, 0.8, 1.6, 3, 1.8);
        });

        // Cabeça levemente inclinada para a frente, cabelo até os ombros e barba
        put(new T.CylinderGeometry(2.4, 3, 5, 8), SHADE, 0, f + 64, 0.6, 1, 1, 1);
        put(new T.SphereGeometry(1, 12, 9), FOLD, 0, f + 70.4, -0.6, 5.2, 6.2, 5);
        [-1, 1].forEach(side => put(cube, FOLD, side * 4, f + 65.6, -0.2, 2.4, 8, 4));
        put(new T.SphereGeometry(1, 12, 9), STONE, 0, f + 69.6, 1.6, 3.9, 5, 4.2);
        put(new T.ConeGeometry(2.7, 5, 8), SHADE, 0, f + 65.2, 3.4, 1, 1, 0.8, { rx: Math.PI });
    }

    // ── Montagem ──────────────────────────────────────────────────────────────
    const matte = new T.MeshLambertMaterial({ vertexColors: true });
    const cityMeshes = city.build(matte);
    scene.add(...cityMeshes, ...land.build(matte));

    // Reflexo: a mesma malha de cabeça para baixo, vista através da água. Só os trechos perto do lago
    const WATER_Y = -5;
    const mirror = new T.Group();
    cityMeshes.forEach(m => {
        m.geometry.computeBoundingBox();
        const { min, max } = m.geometry.boundingBox;
        if (max.x > 600 && min.x < 2350) mirror.add(new T.Mesh(m.geometry, matte));
    });
    mirror.scale.y = -1;
    mirror.position.y = 2 * WATER_Y;
    scene.add(mirror);

    const ripples = waterTexture(T);
    const water = new T.Mesh(
        new T.ShapeGeometry(lakeOutline(T)).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ map: ripples, transparent: true, opacity: 0.72, depthWrite: false })
    );
    water.position.y = WATER_Y;
    scene.add(water);
    const fountain = buildFountain(T, WATER_Y);
    scene.add(fountain.root);

    section(7);
    const clouds = new T.Group();
    const cloudMat = new T.MeshBasicMaterial({ color: 0xf4faff, fog: false });
    for (let i = 0; i < 12; i++) {
        const cx = -500 + i * 370 + range(-90, 90), cy = range(450, 550);   // entre o placar e o Cristo, para não atrapalhar a leitura de nenhum
        for (let k = 0; k < 4; k++) {
            const m = new T.Mesh(blob, cloudMat);
            m.position.set(cx + (k - 1.5) * 44, cy + (k % 2) * 12, -1700);
            m.scale.set(range(36, 58), range(14, 24), 20);
            clouds.add(m);
        }
    }
    scene.add(clouds);

    return {
        scene,
        update(seconds) {
            ripples.offset.set(seconds * 0.012, seconds * 0.02);
            clouds.position.x = (seconds * 4) % 370;
            fountain.update(seconds);
        },
    };
}

// Contorno do lago em (x, -z). Usado como buraco do gramado e como superfície da água
function lakeOutline(T) {
    const s = new T.Shape();
    s.moveTo(700, 62);
    s.bezierCurveTo(900, 44, 1200, 44, 1500, 50);
    s.bezierCurveTo(1800, 54, 2000, 44, 2180, 58);
    // Ponta estreita da direita, onde a ponte chega
    s.bezierCurveTo(2250, 66, 2240, 118, 2180, 124);
    s.bezierCurveTo(2120, 126, 2070, 122, 2050, 132);
    s.bezierCurveTo(2034, 142, 2040, 154, 2060, 157);
    s.bezierCurveTo(2120, 160, 2200, 162, 2190, 196);
    s.bezierCurveTo(2170, 240, 2000, 246, 1900, 244);
    // Língua de terra do passeio, com água na frente e atrás
    s.bezierCurveTo(1800, 242, 1700, 238, 1690, 205);
    s.bezierCurveTo(1684, 172, 1740, 166, 1800, 164);
    s.bezierCurveTo(1860, 163, 1906, 164, 1908, 144);
    s.bezierCurveTo(1906, 122, 1850, 120, 1790, 120);
    s.bezierCurveTo(1700, 120, 1640, 124, 1620, 160);
    s.bezierCurveTo(1606, 200, 1620, 228, 1540, 228);
    s.bezierCurveTo(1340, 232, 1330, 196, 1100, 198);
    s.bezierCurveTo(900, 200, 800, 196, 720, 160);
    s.bezierCurveTo(660, 130, 650, 74, 700, 62);
    return s;
}

// ── Texturas desenhadas em canvas ─────────────────────────────────────────────
function canvasTexture(T, w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
}

function skyTexture(T) {
    return canvasTexture(T, 4, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0a7be0'); grad.addColorStop(0.3, '#3aa5f0'); grad.addColorStop(0.55, '#a9d6f2');
        g.fillStyle = grad; g.fillRect(0, 0, w, h);
    });
}

function grassTexture(T) {
    const rnd = seededRandom(7);
    const t = canvasTexture(T, 128, 128, (g) => {
        g.fillStyle = '#5fae35'; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 260; i++) {
            g.fillStyle = ['#58a430', '#69b83d', '#519a2e'][i % 3];
            g.fillRect(Math.floor(rnd() * 32) * 4, Math.floor(rnd() * 32) * 4, 4, 4);
        }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / 90, 1 / 90);       // ShapeGeometry usa as coordenadas do mundo como UV
    t.anisotropy = 4;
    return t;
}

function waterTexture(T) {
    const rnd = seededRandom(3);
    const t = canvasTexture(T, 256, 256, (g) => {
        g.fillStyle = '#1f6fb0'; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 130; i++) {
            g.fillStyle = ['#2f86c6', '#195f9c', '#6db8e4', '#2a7dbd'][i % 4];
            const len = 8 + Math.floor(rnd() * 8) * 4;
            g.fillRect(Math.floor(rnd() * 64) * 4, Math.floor(rnd() * 64) * 4, len, 3);
        }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / 170, 1 / 110);
    t.anisotropy = 4;
    return t;
}

function signTexture(T) {
    return canvasTexture(T, 1024, 112, (g, w) => {
        g.fillStyle = '#1f4f9c'; g.textAlign = 'center';
        g.font = 'bold 84px Arial, sans-serif'; g.fillText('BALNEÁRIO  MUNICIPAL', w / 2, 86, w - 16);
    });
}
