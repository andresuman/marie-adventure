// Peças e montagem comuns aos cenários: chão, lago, árvores, ruas, telhados, igreja, céu, água e nuvens.
// Cada fase tem o seu arquivo (scenery.js, scenery1926.js) e usa este kit. Unidades e eixos: ver World3D.js.
//
// Tudo que é parado é fundido em poucas malhas com cor por vértice: são milhares de peças, e desenhar uma por uma
// seria pesado demais para celular.

const SIDEWALK_BACK = -30;    // a calçada vai daqui...
const SIDEWALK_FRONT = 62;    // ...até aqui (os pés aparecem perto de z = 35); depois só rua, para nada esconder a ação
const FAR_BACK = -1500;
const BURIED = -13;           // abaixo disto (rua e margem do lago) nada aparece
const CHUNK = 700;            // largura dos pedaços fundidos: o que está fora da tela não é desenhado

export const WATER_Y = -5;       // superfície dos lagos

export const C = {
    grass: 0x5fae35, grassFar: 0x4c9a3a, path: 0xd9c49a, stone: 0x8d8272, asphalt: 0x474b55,
    cream: 0xf3e2c0, timber: 0x4a2c1c, roof: 0xd8482a, roofDark: 0xa93220, glass: 0x26324e,
    white: 0xf4f4f0, signRed: 0xc8202c, trunk: 0x6b4a2e, purple: 0xa65cc9, redLeaf: 0xc14a2a,
    brick: 0xc9724a, brickDark: 0xa9512f, beige: 0xe6cfae, yellow: 0xf0b429, pool: 0x35b5e0, metal: 0xc9ced6,
};
export const GREENS = [0x2f7a2c, 0x3b8c33, 0x276628, 0x4b9c3c, 0x2d6f38];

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

    // opts: x, y, z, rx, ry, rz, sx, sy, sz. A cor pode ser uma função (x, y, z) do centro de cada triângulo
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
        const shade = typeof color === 'function' ? color : null;
        if (!shade) this.color.set(color);
        for (let i = 0; i < p.length; i += 9) {
            // Triângulo enterrado não entra: além de inútil, o reflexo do lago (malha espelhada em y) o traria
            // de volta por cima do chão
            if (Math.max(p[i + 1], p[i + 4], p[i + 7]) < BURIED) continue;
            for (let k = 0; k < 9; k++) chunk.pos.push(p[i + k]);
            if (shade) this.color.set(shade((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3));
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

// lakes: contornos em (x, -z); pavement: textura do piso, que se repete a cada pavementSize [x, z] px;
// curb, curbSeam, below: cores da beirada da frente
export function createKit(T, { worldWidth, lakes, pavement, pavementSize, curb, curbSeam, below }) {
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
    const lawn = new T.Shape();
    const X0 = -900, X1 = worldWidth + 900;
    lawn.moveTo(X0, -SIDEWALK_BACK); lawn.lineTo(X1, -SIDEWALK_BACK);
    lawn.lineTo(X1, -FAR_BACK); lawn.lineTo(X0, -FAR_BACK); lawn.closePath();
    lawn.holes.push(...lakes);
    const lawnMesh = new T.Mesh(
        new T.ShapeGeometry(lawn).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: grassTexture(T) })
    );
    scene.add(lawnMesh);

    // Margem de pedra ao redor da água
    lakes.map(l => l.getPoints(10)).forEach(shore => { for (let i = 0; i < shore.length; i++) {
        const a = shore[i], b = shore[(i + 1) % shore.length];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.5) continue;
        const mx = (a.x + b.x) / 2, mz = -(a.y + b.y) / 2, ry = Math.atan2(b.y - a.y, b.x - a.x);
        land.box(mx, -9, mz, len + 2, 9, 5, C.stone, { ry });
        land.box(mx, 0, mz, len + 2, 2, 5, 0xe4e2da, { ry });
    } });

    // Piso por onde se anda. `paved` também serve para outras áreas com o mesmo calçamento
    pavement.wrapS = pavement.wrapT = T.RepeatWrapping;
    pavement.anisotropy = 8;
    function paved(x0, x1, z0, z1, y = 0) {
        const map = pavement.clone();
        map.repeat.set((x1 - x0) / pavementSize[0], (z1 - z0) / pavementSize[1]);
        const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map }));
        m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
        scene.add(m);
    }
    paved(X0, X1, SIDEWALK_BACK, SIDEWALK_FRONT);
    for (let x = X0; x < X1; x += 40) land.box(x + 20, -10, SIDEWALK_FRONT + 3, 39, 10.6, 6, curb);
    // Laje contínua por baixo dos blocos do meio-fio, senão o céu aparece pelas frestas
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -11, SIDEWALK_FRONT + 2.5, CHUNK / 2, 10.8, 5, curbSeam);
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -12, SIDEWALK_FRONT + 106, CHUNK / 2, 2, 200, below);

    // Construção desenhada de frente (+z), em volta da origem, e depois posta no lugar: girada em `ry` e ampliada `k` vezes
    function place(cx, base, cz, ry = 0, k = 1) {
        const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
        const put = (geo, color, x, y, z, sx = 1, sy = 1, sz = 1, o = {}) => {
            m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(sx, sy, sz));
            city.add(geo.clone().applyMatrix4(m), color, { x: cx, y: base, z: cz, ry, sx: k, sy: k, sz: k });
        };
        const box = (x, y, z, w, h, d, color, o) => put(unit, color, x, y + h / 2, z, w, h, d, o);
        return { put, box };
    }
    const unit = new T.BoxGeometry(1, 1, 1);
    // Prisma de telhado de duas águas: base de lado 1, altura 1, cumeeira ao longo de z
    const gable = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);

    // ── Prédios e telhados ────────────────────────────────────────────────────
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

    const hill = new T.IcosahedronGeometry(1, 3);

    // Montagem: funde as peças, cria o reflexo (só dos trechos de x entre `from` e `to`), a água e as nuvens
    function finish({ from, to, animate = () => {} }) {
        const matte = new T.MeshLambertMaterial({ vertexColors: true });
        const cityMeshes = city.build(matte);
        scene.add(...cityMeshes, ...land.build(matte));

        // Reflexo: a mesma malha de cabeça para baixo, vista através da água. Só os trechos perto do lago
        const mirror = new T.Group();
        cityMeshes.forEach(m => {
            m.geometry.computeBoundingBox();
            const { min, max } = m.geometry.boundingBox;
            if (max.x > from && min.x < to) mirror.add(new T.Mesh(reflected(T, m.geometry), matte));
        });
        mirror.scale.y = -1;
        mirror.position.y = 2 * WATER_Y;
        scene.add(mirror);

        const ripples = waterTexture(T);
        const water = new T.Mesh(
            new T.ShapeGeometry(lakes).rotateX(-Math.PI / 2),
            new T.MeshBasicMaterial({ map: ripples, transparent: true, opacity: 0.72, depthWrite: false })
        );
        water.position.y = WATER_Y;
        scene.add(water);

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
                animate(seconds);
            },
        };
    }

    return {
        scene, city, land, section, range, pick, rnd: () => rnd(), finish,
        blob, cone6, cone8, cyl8, cyl20, cone20, frond, hill, hip,
        tree, pine, palm, bush, street, streetStrip, paved, place, gable, building, tiles, longRoof, church,
    };
}

// Só o que pode aparecer refletido. Visto da câmera do jogo, o raio que bate na água sobe devagar: o que está alto demais para a
// distância nunca chega ao olho, e desenhá-lo de novo seria desperdício
const REFLECTION_SLOPE = 0.23, REFLECTION_NEAR = 40;
function reflected(T, geometry) {
    const from = geometry.attributes.position.array, tint = geometry.attributes.color.array, pos = [], col = [];
    for (let i = 0; i < from.length; i += 9) {
        const low = Math.min(from[i + 1], from[i + 4], from[i + 7]), far = -Math.min(from[i + 2], from[i + 5], from[i + 8]);
        if (low > Math.max(0, far - REFLECTION_NEAR) * REFLECTION_SLOPE + 6) continue;
        for (let k = 0; k < 9; k++) { pos.push(from[i + k]); col.push(tint[i + k]); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
}

// ── Texturas desenhadas em canvas ─────────────────────────────────────────────
export function canvasTexture(T, w, h, draw) {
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
