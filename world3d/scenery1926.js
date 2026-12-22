// Cenário da fase 1: a Thermas de Lindoya de 1926, estilizada. Low-poly, todo por código, nas mesmas posições (x) da pintura do
// visual 2D (assets/background.png), com as formas tiradas de fotos da cidade. As peças comuns vêm de kit.js.
//
// Da esquerda para a direita: lago, rua Santo Antônio (a primeira da cidade) com o Morro Pelado ao fundo, Thermas (o antigo
// balneário), fonte de pedra, Hotel Glória, igreja na colina e o outro lago.
import { createKit, canvasTexture, C, GREENS } from './kit.js';

export function buildScenery1926(T, { worldWidth }) {
    const {
        city, land, section, range, pick, rnd, finish, blob, cyl8, cyl20, hill, tree, bush,
        street, streetStrip, paved, place, gable, tiles, longRoof, church,
    } = createKit(T, {
        worldWidth,
        lakes: [leftLake(T), rightLake(T)],
        pavement: cobbleTexture(T), pavementSize: [150, 100],
        curb: 0x9a8a6c, curbSeam: 0x6f6148, below: 0x6b4a2c,
    });
    const cyl6 = new T.CylinderGeometry(1, 1, 1, 5);
    const TILE = 0xc8623a, TILE_DARK = 0xa94e2c, WOOD = 0x7a4a26, STONE = 0xb9ab92, WHITE = new T.Color(1.05, 1.04, 1.0);
    const FLOWERS = [0xf2f2ea, 0xe8649a, 0xf0a030, 0xd8485a];

    // Vegetação nativa da Serra da Mantiqueira. Sem palmeiras: não eram plantadas na cidade em 1926.
    // Araucária: tronco reto e limpo, e a copa em taça só no alto, com tufos na ponta dos galhos
    const tuft = new T.IcosahedronGeometry(1, 0);
    function araucaria(x, z, h) {
        city.add(cyl8, 0x6a5140, { x, y: h * 0.47, z, sx: h * 0.021, sy: h * 0.94, sz: h * 0.021 });
        [[0.75, 0.25, 9], [0.86, 0.2, 7], [0.95, 0.12, 5]].forEach(([y, reach, count], tier) => {
            const turn = rnd() * 6;
            for (let i = 0; i < count; i++) {
                const a = turn + i / count * Math.PI * 2, dx = Math.sin(a) * h * reach, dz = Math.cos(a) * h * reach, rise = h * 0.05;
                city.add(cyl6, 0x5d4a38, { x: x + dx / 2, y: h * y + rise / 2, z: z + dz / 2, sx: h * 0.007, sy: Math.hypot(h * reach, rise), sz: h * 0.007, ry: a, rx: Math.PI / 2 - Math.atan2(rise, h * reach) });
                city.add(tuft, i % 2 ? 0x2a5f34 : 0x1f4c2b, { x: x + dx, y: h * y + rise, z: z + dz, sx: h * 0.085, sy: h * 0.042, sz: h * 0.085, ry: i + tier });
            }
        });
        city.add(tuft, 0x2a5f34, { x, y: h, z, sx: h * 0.07, sy: h * 0.04, sz: h * 0.07 });
    }
    // Quaresmeira: copa roxa arredondada, com galhos aparentes. Poucas: é um toque de cor, não o assunto da paisagem
    function quaresmeira(x, z, h) {
        const r = h * 0.27, colors = [0xa94bbd, 0xc070cf, 0x8b3a9e];
        city.add(cyl8, 0x6b5443, { x, y: h * 0.25, z, sx: h * 0.026, sy: h * 0.5, sz: h * 0.026 });
        [-1, 1].forEach(d => city.add(cyl8, 0x6b5443, { x: x + d * h * 0.1, y: h * 0.52, z, sx: h * 0.016, sy: h * 0.3, sz: h * 0.016, rz: -d * 0.7 }));
        [[0, 0.8, 0, 0.85], [-0.75, 0.62, 0.1, 0.72], [0.75, 0.64, 0, 0.74], [0.1, 0.62, 0.5, 0.7], [-0.3, 0.76, -0.3, 0.7]].forEach(([dx, y, dz, k], i) =>
            city.add(blob, colors[i % colors.length], { x: x + dx * r, y: h * y, z: z + dz * r, sx: r * k, sy: r * k * 0.8, sz: r * k, ry: rnd() * 6 }));
    }
    // Samambaia: folhas que sobem e se curvam até quase o chão
    function fern(x, z, h, color = 0x3f8f3a) {
        for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2 + rnd() * 0.4, len = h * range(0.8, 1.1), pos = [], N = 5;
            const rib = (t) => [Math.sin(t * 1.5) * len * 0.75, Math.sin(t * Math.PI * 0.8) * h * 0.62, (0.16 - 0.15 * t * t) * h * Math.min(1, t * 4 + 0.3)];
            for (let n = 0; n < N; n++) {
                const [x0, y0, w0] = rib(n / N), [x1, y1, w1] = rib((n + 1) / N);
                pos.push(x0, y0, w0, x1, y1, w1, x1, y1, -w1, x0, y0, w0, x1, y1, -w1, x0, y0, -w0);
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            city.add(g, i % 2 ? color : 0x57a343, { x, y: 0.5, z, ry: a });
        }
    }
    function flowers(x, z, count, spread) {
        for (let i = 0; i < count; i++) {
            city.add(blob, i % 3 ? 0x3d8a34 : pick(FLOWERS), { x: x + range(-spread, spread), y: 3, z: z + range(-6, 6), sx: range(4, 7), sy: range(4, 6), sz: 5, ry: i });
        }
    }

    // ── Lago (x 0–440) ────────────────────────────────────────────────────────
    section(1);
    for (let i = 0; i < 17; i++) tree(-230 + i * 42 + range(-9, 9), range(-370, -285), range(95, 150));
    for (let i = 0; i < 14; i++) tree(range(-260, 470), range(-520, -430), range(130, 190), pick([0x24592a, 0x2c6630, 0x1f4d26]));
    [[-60, -262], [70, -266], [190, -262], [310, -258], [392, -240]].forEach(([x, z]) => flowers(x, z, 9, 42));
    quaresmeira(404, -78, 74); araucaria(150, -400, 226); tree(462, -128, 132, 0x3b8c33);
    [[372, -46, 26], [424, -50, 30], [466, -46, 22], [40, -44, 26], [98, -42, 20]].forEach(([x, z, h]) => fern(x, z, h));
    [[410, -56, 9], [424, -60, 7]].forEach(([x, z, r]) => city.add(blob, 0x9a8f80, { x, y: r * 0.4, z, sx: r * 1.4, sy: r, sz: r }));
    bush(452, -58, 13, 0x3b8c33);

    // ── Rua Santo Antônio (x 470–1080) ────────────────────────────────────────
    section(2);
    paved(505, 1090, -92, -26, 0.5);        // passa um pouco da beirada do piso, para não aparecer grama na emenda
    land.box(822, 0, -99, 536, 2.6, 15, STONE);                              // calçada diante das casas
    const lane = street([[545, -40], [512, -130], [474, -215], [428, -320], [372, -445], [300, -600], [240, -760]]);
    streetStrip(lane, 0, 1, 0, 70, 58, 0.8, 0xb8935f);
    streetStrip(lane, 0.1, 1, 36, 9, 9, 1.6, STONE);

    // Casa térrea da época: porta e janelas de madeira, barrado e telhado de duas águas com beiral.
    // `parts`: [largura, cor, aberturas], para casas geminadas; em cada abertura, 'p' é porta e 'j' é janela
    function house(x, z, d, h, parts, ry = 0) {
        const { box, put } = place(x, 0, z, ry), w = parts.reduce((sum, p) => sum + p[0], 0), front = d / 2;
        let left = -w / 2;
        parts.forEach(([pw, color, openings]) => {
            const cx = left + pw / 2;
            box(cx, 0, 0, pw, h, d, color);
            box(cx, 0, front, pw, 7, 1.6, 0x9c8a74);
            [left + 1.6, left + pw - 1.6].forEach(px => box(px, 0, front, 3.2, h, 2, 0xd9cdb6));
            [...openings].forEach((kind, i) => {
                const ox = left + pw * (i + 0.5) / openings.length;
                if (kind === 'p') { box(ox, 0, front + 0.4, 18, 44, 1.6, 0x55321a); box(ox, 1, front + 1.2, 14, 41, 1.6, WOOD); }
                else { box(ox, 19, front + 0.4, 19, 25, 1.6, 0x55321a); [-4.4, 4.4].forEach(dx => box(ox + dx, 21, front + 1.2, 7.6, 21, 1.6, 0x94602f)); }
            });
            left += pw;
        });
        [-1, 1].forEach(s => put(gable, parts[s < 0 ? 0 : parts.length - 1][1], s * (w / 2 - 0.8), h, 0, d, d * 0.42, 1.6, { ry: Math.PI / 2 }));
        // Águas do telhado: a da frente aparece inteira, com fileiras de telha em dois tons
        const run = d / 2 + 9, slope = Math.atan2(d * 0.42, d / 2), len = run / Math.cos(slope);
        [1, -1].forEach(s => {
            for (let r = 0; r < 5; r++) {
                const t = (r + 0.5) / 5 * run;
                box(0, h + d * 0.42 - Math.tan(slope) * t - 0.4, s * t, w + 12, 2.6, len / 5 + 1.2, r % 2 ? TILE : 0xb9552f, { rx: s * slope });
            }
        });
        box(0, h + d * 0.42, 0, w + 12, 3, 5, TILE_DARK);
    }
    house(644, -142, 60, 58, [[158, 0xf4ecd8, 'jjpj']]);
    house(812, -142, 60, 58, [[92, 0xcdeadd, 'jpj'], [72, 0xf5e18c, 'pj']]);
    house(985, -142, 60, 58, [[112, 0xf0806c, 'jpj']]);
    // As que descem a rua, de frente para ela
    [[559, -262, 0xf6e7bd], [521, -342, 0xdfe9ea], [483, -424, 0xf4ecd8], [444, -508, 0xf2dcae]].forEach(([x, z, color]) => house(x, z, 46, 44, [[74, color, 'jpj']], -1.13));
    // Cerca de ripas entre as casas
    for (let i = 0; i < 5; i++) city.box(727 + i * 3.4, 0, -118, 2.6, 34, 1.4, 0xb9b1a2);
    [[896, -118, 26], [918, -120, 32], [1052, -112, 34], [1070, -96, 26]].forEach(([x, z, h]) => fern(x, z, h));
    tree(908, -158, 88, 0x2f7a2c); araucaria(925, -262, 196);
    tree(1052, -205, 150, 0x3b8c33); tree(1030, -262, 190, 0x2d6f38);
    for (let i = 0; i < 22; i++) tree(range(560, 1075), range(-420, -270), range(85, 135));
    fordT(700, -78);
    land.add(cyl20, 0x7a6240, { x: 700, y: 0.9, z: -78, sx: 62, sy: 0.6, sz: 24, ry: 0.36 });      // sombra

    // Ford T de 1926, com medidas proporcionais às do carro real. Desenhado de lado, com a frente em -x; o giro mostra o radiador
    function fordT(x, z) {
        const { box, put } = place(x, 1, z, 0.36, 0.88);
        const BLACK = 0x2a2d36, DEEP = 0x1b1d23, TOP = 0x383b43, NICKEL = 0xc6cbd2, WOOD_SPOKE = 0xd79a35, GLASS = 0xa9cbd8;
        // Perfil lateral com espessura `w` (largura do carro), centrado em z
        const profile = (pts, w, color) => put(new T.ExtrudeGeometry(new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), color, 0, 0, 0, 1, 1, w);
        // Seção de topo arredondado, vista de frente, que corre ao longo do carro (capô)
        const hood = (x0, x1, w, y0, h, color) => {
            const sh = new T.Shape(), r = w * 0.36;
            sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - r); sh.quadraticCurveTo(w / 2 - 1, h - 1, 0, h); sh.quadraticCurveTo(-w / 2 + 1, h - 1, -w / 2, h - r);
            put(new T.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 4 }), color, x0, y0, 0, 1, 1, 1, { ry: Math.PI / 2 });
        };

        box(-2, 14, 0, 112, 5, 26, DEEP);                                    // chassi
        hood(-56, -24, 25, 19, 29, BLACK);
        [[-24, 29], [-19, 35], [-14, 41]].forEach(([a, w], n) => hood(a, a + 6, w, 19, 30 + n * 2, BLACK));      // o capô se abre até a cabine
        for (let n = 0; n < 7; n++) box(-46 + n * 2.6, 28, 12.7, 1, 9, 0.6, DEEP);       // respiros
        // Cabine: traseira arredondada, pilares e vidros
        profile([[-9, 18], [-9, 53], [58, 53], [63, 48], [65, 38], [63, 27], [57, 18]], 46, BLACK);
        profile([[-8, 53], [-5, 76], [55, 76], [58, 53]], 44, BLACK);
        [[8.5, 23], [38, 26]].forEach(([wx, ww]) => [-1, 1].forEach(d => box(wx, 56.5, d * 22, ww, 16, 0.8, GLASS)));
        box(-7.6, 56, 0, 1.4, 17, 37, GLASS, { rz: -0.13 }); box(-8.6, 56, 0, 1.4, 17, 2, BLACK, { rz: -0.13 });      // para-brisa em duas folhas
        box(24.5, 20, 23.1, 0.7, 34, 0.5, DEEP); box(-3, 20, 23.1, 0.7, 34, 0.5, DEEP); box(20, 48, 23.4, 4, 1.4, 1.4, NICKEL);     // porta e maçaneta
        box(27, 53, 0, 72, 1.3, 47, 0x8f2f28);                               // friso
        profile([[-17, 73], [-16, 75.5], [-8, 78.5], [8, 80.6], [40, 80.6], [54, 79], [60, 75]], 49, TOP);           // teto de lona, com a aba na frente
        // Radiador niquelado, faróis e barra
        hood(-59.5, -56, 27, 17, 32.5, NICKEL); hood(-60.2, -58, 21, 19.5, 27, DEEP);
        put(cyl8, NICKEL, -58, 51, 0, 1.6, 4, 1.6);
        [-1, 1].forEach(d => {
            put(cyl20, NICKEL, -60, 37, d * 18.5, 5.6, 6, 5.6, { rz: Math.PI / 2 });
            put(cyl20, 0xfff3cf, -63.2, 37, d * 18.5, 4.6, 1, 4.6, { rz: Math.PI / 2 });
        });
        box(-61, 30, 0, 1.4, 1.6, 34, NICKEL);

        // Para-lama e estribo em uma linha só: sobe na roda da frente, desce até o estribo e sobe de novo atrás
        const sweep = new T.CatmullRomCurve3([[-70, 24], [-64, 33], [-51, 37.5], [-39, 34], [-30, 24], [-21, 14.5], [-8, 12], [12, 12], [27, 13], [34, 24], [43, 34], [54, 36.5], [65, 30], [71, 19]].map(([a, b]) => new T.Vector3(a, b, 0)));
        const STEPS = 34, pts = sweep.getPoints(STEPS);
        for (let n = 0; n < STEPS; n++) {
            const a = pts[n], b = pts[n + 1], len = a.distanceTo(b) + 0.7, tilt = Math.atan2(b.y - a.y, b.x - a.x), y = (a.y + b.y) / 2 - 1.1;
            [-1, 1].forEach(d => box((a.x + b.x) / 2, y, d * 27, len, 2.2, 14, 0x343843, { rz: tilt }));
        }
        // Rodas grandes de raios de madeira, com aro claro
        const tire = new T.TorusGeometry(13, 2.5, 6, 20), rim = new T.TorusGeometry(10.6, 0.9, 5, 20);
        [-51, 51].forEach(wx => [-27, 27].forEach(wz => {
            put(tire, 0x17181c, wx, 15, wz, 1, 1, 1.1); put(rim, 0xe6e0cf, wx, 15, wz, 1, 1, 1.6);
            for (let a = 0; a < 6; a++) put(cyl8, WOOD_SPOKE, wx, 15, wz, 0.85, 20.5, 0.85, { rz: a * Math.PI / 6 });
            put(cyl8, DEEP, wx, 15, wz, 2.8, 5, 2.8, { rx: Math.PI / 2 }); put(cyl8, NICKEL, wx, 15, wz, 1.3, 7, 1.3, { rx: Math.PI / 2 });
        }));
        [-51, 51].forEach(wx => box(wx, 14, 0, 2.4, 2.4, 52, DEEP));         // eixos
    }

    // ── Thermas: a piscina do antigo balneário, com pergolado branco e galeria em curva (x 1085–1265) ──
    section(3);
    land.box(1290, 0, -165, 430, 0.8, 270, 0xcdbfa4);                        // praça de pedra
    thermas(1172, -112);
    function thermas(cx, front) {
        const W = 176, back = front - 118, CREAM = 0xf6ead0;
        const kiosk = (x, z, s, h, roof) => {      // pavilhão quadrado com arcos escuros e telhado de quatro águas
            [-1, 1].forEach(a => [-1, 1].forEach(b => city.box(x + a * s * 0.42, 0, z + b * s * 0.42, s * 0.17, h, s * 0.17, WHITE)));
            city.box(x, 0, z, s * 0.66, h, s * 0.66, 0xa9a08c);
            // Vão em arco: miolo escuro e cantos brancos arredondados
            city.box(x, 9, z + s * 0.36, s * 0.62, h - 27, 1, 0x4d5a5c);
            city.add(cyl20, 0x4d5a5c, { x, y: h - 18, z: z + s * 0.36, sx: s * 0.31, sy: 1, sz: 8, rx: Math.PI / 2 });
            city.box(x, h - 9, z, s, 9, s, WHITE);
            city.box(x, 0, z, s, 9, s, WHITE);
            tiles(x, h, z, s * 1.35, roof, s * 1.35);
        };
        // Piscina
        land.box(cx, 0.6, front - 62, W - 26, 1.4, 86, 0xf0ece0);
        land.box(cx, 1.4, front - 62, W - 36, 1.4, 74, 0x4fc0e4);
        // Galeria em semicírculo no fundo: parede creme, colunas e telhado de telha
        const N = 16, RX = W / 2 - 6, RZ = 74;
        for (let i = 0; i < N; i++) {
            const at = (k, rx, rz) => [cx + Math.cos(Math.PI * k / N) * rx, back - Math.sin(Math.PI * k / N) * rz];
            const [x0, z0] = at(i, RX, RZ), [x1, z1] = at(i + 1, RX, RZ), len = Math.hypot(x1 - x0, z1 - z0) + 1.5;
            const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ry = Math.atan2(-(z1 - z0), x1 - x0);
            city.box(mx, 0, mz, len, 54, 5, CREAM, { ry });
            const [px, pz] = at(i + 0.5, RX - 17, RZ - 17);
            city.box(px, 0, pz, 3.4, 46, 3.4, WHITE);
            const [rx, rz] = at(i + 0.5, RX - 8, RZ - 8);
            const inward = ry + (Math.cos(ry) * (back - rz) - Math.sin(ry) * (cx - rx) > 0 ? 0 : Math.PI);
            const { box } = place(rx, 50, rz, inward);
            for (let r = 0; r < 3; r++) box(0, 12 - r * 5, -8 + r * 9, len * (1.12 - r * 0.1), 3, 11, r % 2 ? 0xb9552f : TILE, { rx: 0.5 });
        }
        kiosk(cx, front - 104, 28, 40, 17);
        // Pergolado branco da frente: colunas, vigas atravessadas e guarda-corpo treliçado
        const pergola = (x0, x1, z) => {
            const n = Math.round((x1 - x0) / 19);
            for (let i = 0; i <= n; i++) {
                const x = x0 + (x1 - x0) * i / n;
                [0, -13].forEach(dz => city.box(x, 0, z + dz, 4, 38, 4, WHITE));
                if (i < n) {
                    const mx = x + (x1 - x0) / n / 2, s = (x1 - x0) / n - 5;
                    city.box(mx, 13, z, s, 1.6, 1.6, WHITE); city.box(mx, 3, z, s, 1.6, 1.6, WHITE);
                    [-1, 1].forEach(d => city.box(mx, 8 - 0.7, z, s, 1.2, 1.2, WHITE, { rz: d * 0.62 }));
                }
            }
            [0, -13].forEach(dz => city.box((x0 + x1) / 2, 38, z + dz, x1 - x0 + 8, 3, 3, WHITE));
            for (let x = x0 - 2; x <= x1 + 2; x += 6.4) city.box(x, 41, z - 6.5, 2, 2, 24, WHITE);
        };
        pergola(cx - W / 2 + 32, cx + W / 2 - 32, front);
        [-1, 1].forEach(d => {
            kiosk(cx + d * (W / 2 - 12), front - 6, 32, 46, 18);
            kiosk(cx + d * (W / 2 - 10), back - 2, 30, 52, 17);
        });
    }
    // Encosta com mata e duas araucárias atrás das Thermas
    city.add(hill, 0x4f8a3a, { x: 1165, y: 0, z: -560, sx: 230, sy: 128, sz: 170 });
    araucaria(1116, -430, 204); araucaria(1156, -452, 180);
    for (let i = 0; i < 13; i++) tree(1068 + i * 18, range(-430, -385), range(78, 128));

    // ── Fonte de pedra da praça (x 1262–1378) ─────────────────────────────────
    section(4);
    const jets = [];
    stoneFountain(1320, -84);
    function stoneFountain(cx, z) {
        const ROCK = 0xa39a88, ROCK_LIGHT = 0xc4baa6, WATER = 0x58b9e6;
        const basin = (x, y, dz, rx, rz, h) => {
            city.add(cyl20, ROCK, { x, y: y + h / 2, z: z + dz, sx: rx, sy: h, sz: rz });
            city.add(cyl20, ROCK_LIGHT, { x, y: y + h, z: z + dz, sx: rx * 1.04, sy: 1.8, sz: rz * 1.04 });
            city.add(cyl20, WATER, { x, y: y + h + 1, z: z + dz, sx: rx * 0.9, sy: 1, sz: rz * 0.86 });
        };
        // Nicho em arco com a queda d'água
        const niche = (x, y, dz, w, h) => {
            [-1, 1].forEach(d => city.box(x + d * w * 0.4, y, z + dz, w * 0.22, h, 5, ROCK));
            city.add(new T.TorusGeometry(w * 0.4, w * 0.11, 5, 10, Math.PI), ROCK_LIGHT, { x, y: y + h, z: z + dz, sz: 2 });
            city.box(x, y, z + dz - 1, w * 0.6, h + w * 0.25, 1.6, 0x7fcdf0);
            jets.push({ x, y: y + 1, z: z + dz + 3, h: h * 0.8, fall: { w: w * 0.58, h: h + w * 0.2 } });
        };
        basin(cx, 0, 0, 60, 20, 6); basin(cx - 26, 4, -8, 24, 12, 7); basin(cx + 26, 4, -8, 24, 12, 7); basin(cx, 6, -10, 20, 12, 12);
        niche(cx - 38, 11, -13, 15, 15); niche(cx - 17, 12, -16, 16, 25); niche(cx + 17, 12, -16, 16, 25); niche(cx + 38, 11, -13, 15, 15);
        // Coluna do meio
        city.add(cyl8, ROCK, { x: cx, y: 30, z: z - 10, sx: 4, sy: 26, sz: 4 });
        city.add(cyl20, ROCK_LIGHT, { x: cx, y: 42, z: z - 10, sx: 11, sy: 3, sz: 9 });
        jets.push({ x: cx, y: 43, z: z - 10, h: 17 });
    }

    // ── Hotel Glória: enxaimel, com duas empenas altas e a torre de canto (x 1290–1510) ──
    section(5);
    hotelGloria(1412, -262);
    function hotelGloria(cx, z) {
        const { box, put } = place(cx, 0, z), W = 214, D = 56, F = D / 2, TIMBER = 0x5a3426, ROSE = 0xd08a70, ROOF = 0xc5643c, PLASTER = WHITE;
        const windowAt = (x, y, wz = F) => { box(x, y, wz + 0.4, 9, 11, 1.6, TIMBER); box(x, y + 1.2, wz + 1, 7, 8.6, 1.6, 0x8fa3ad); };
        // Térreo rosado com saia de telha; dois andares brancos com madeiramento
        box(0, 0, 0, W, 27, D, ROSE); box(0, 0, F, W, 6, 2, 0x8d8272);
        box(0, 27, 0, W, 48, D, PLASTER);
        for (let i = 0; i < 15; i++) windowAt(-W / 2 + 8 + i * 14.2, 10);
        for (let r = 0; r < 2; r++) box(0, 25 + r * 3.4, F + 9 - r * 6, W + 8, 2.6, 9, r ? 0xb4552f : ROOF, { rx: 0.5 });
        [33, 52, 72].forEach(y => box(0, y, F + 0.5, W, 2, 1.6, TIMBER));
        for (let i = 0; i <= 15; i++) box(-W / 2 + i * W / 15, 31, F + 0.5, 1.8, 44, 1.6, TIMBER);
        [36, 56].forEach(y => { for (let i = 0; i < 15; i++) windowAt(-W / 2 + (i + 0.5) * W / 15, y); });
        longRoof(cx, 75, z, W + 12, 24, D + 14);
        // Empenas: triângulo branco embaixo, ripado marrom no alto, e telhado íngreme que segue para trás
        [[-82, 40, 52], [-14, 52, 66]].forEach(([x, w, h]) => {
            box(x, 27, F + 2, w, 48, 6, PLASTER);
            [-w / 2 + 1, -w / 6, w / 6, w / 2 - 1].forEach(dx => box(x + dx, 30, F + 5.4, 2, 45, 1.4, TIMBER));
            [33, 52, 72].forEach(y => box(x, y, F + 5.4, w, 2, 1.4, TIMBER));
            [36, 56].forEach(y => [-w / 3, 0, w / 3].forEach(dx => windowAt(x + dx, y, F + 5)));
            box(x, 50, F + 8, w * 0.62, 6, 6, 0xf0ead8); box(x, 52, F + 11.2, w * 0.62, 1.4, 0.8, TIMBER);       // sacada
            put(gable, ROOF, x, 74, F - 20, w + 12, h, 54);
            put(gable, PLASTER, x, 75, F + 6.4, w, h - 6, 2);
            put(gable, 0x7a3f2c, x, 75 + (h - 6) * 0.45, F + 7.4, w * 0.55, (h - 6) * 0.55, 1.4);
            [-1, 1].forEach(d => box(x + d * w * 0.27, 75 + h * 0.42, F + 8.4, Math.hypot(w / 2, h) + 3, 3, 2.4, TIMBER, { rz: -d * Math.atan2(h, w / 2 + 3) }));
        });
        // Torre octogonal do canto, com varanda, beiral largo e telhado em cone; na base, o salão envidraçado
        const TX = W / 2 - 16, TZ = F - 4, oct = (y, r, h, color) => put(cyl8, color, TX, y + h / 2, TZ, r, h, r, { ry: Math.PI / 8 });
        const octCone = new T.ConeGeometry(1, 1, 8);
        oct(0, 31, 7, 0x8d8272); oct(7, 30, 22, PLASTER); oct(12, 30.5, 13, 0x8fa3ad); oct(24, 31.5, 2.5, TIMBER);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; box(TX + Math.sin(a) * 30.4, 7, TZ + Math.cos(a) * 30.4, 2.6, 21, 2.6, TIMBER); }
        put(octCone, ROOF, TX, 35, TZ, 38, 14, 38, { ry: Math.PI / 8 });
        oct(30, 24, 48, PLASTER); [34, 52, 72].forEach(y => oct(y, 24.6, 2, TIMBER)); oct(38, 24.4, 9, 0x8fa3ad); oct(57, 24.4, 9, 0x8fa3ad);
        oct(50, 29, 2.4, 0xf0ead8); oct(56, 29.4, 1.6, TIMBER);
        oct(78, 22, 26, PLASTER); [80, 91, 101].forEach(y => oct(y, 22.6, 2, TIMBER)); oct(93, 22.4, 7, 0x8fa3ad);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; box(TX + Math.sin(a) * 22.2, 78, TZ + Math.cos(a) * 22.2, 2, 26, 2, TIMBER); }
        oct(104, 29, 3, TIMBER);
        put(octCone, ROOF, TX, 125, TZ, 30, 38, 30, { ry: Math.PI / 8 });
        // Chaminé e entrada com telhadinho próprio
        box(34, 92, -6, 8, 24, 8, PLASTER); box(34, 116, -6, 10, 3, 10, ROOF);
        box(-14, 0, F + 12, 30, 24, 18, PLASTER); box(-14, 0, F + 21.4, 15, 18, 1.4, TIMBER);
        put(gable, ROOF, -14, 24, F + 12, 40, 19, 24); put(gable, PLASTER, -14, 24.6, F + 24.2, 29, 14, 1);
    }
    [1330, 1450, 1492].forEach(x => bush(x, -190, 10, 0x6f9a34));

    // ── Igreja na colina (x 1500–1770) ────────────────────────────────────────
    section(6);
    const HILL = { x: 1636, z: -330, y: 86 };
    city.add(hill, 0x57ab38, { x: HILL.x, y: -2, z: HILL.z, sx: 205, sy: HILL.y, sz: 178 });
    city.add(cyl20, 0x57ab38, { x: HILL.x - 4, y: HILL.y - 8, z: HILL.z, sx: 98, sy: 16, sz: 76 });
    church(HILL.x - 8, HILL.y, HILL.z + 4, 1.36, -0.62);
    // Cerquinha branca
    for (let i = 0; i < 22; i++) {
        const a = -1.5 + i / 21 * 3, x = HILL.x - 4 + Math.sin(a) * 94, zz = HILL.z + Math.cos(a) * 73;
        if (Math.abs(a + 0.45) > 0.2) city.box(x, HILL.y - 1, zz, 2.4, 10, 2.4, WHITE);
    }
    [[1518, -350, 190], [1734, -400, 180]].forEach(([x, z, h]) => tree(x, z, h, pick(GREENS)));
    araucaria(1752, -450, 232);      // longe da torre: a cúpula azul precisa do céu atrás
    for (let i = 0; i < 16; i++) tree(range(1500, 1800), range(-560, -460), range(170, 235), pick([0x2c6630, 0x2f7a2c, 0x24592a]));
    // Uma quaresmeira e samambaias no pé da colina
    quaresmeira(1692, -96, 58);
    [[1604, -58, 24], [1672, -56, 28], [1744, -60, 26], [1506, -56, 22]].forEach(([x, z, h]) => fern(x, z, h));
    bush(1552, -56, 13, 0x3b8c33); bush(1720, -54, 14, 0x2f7a2c);

    // ── Lago da direita (x 1790 em diante) ────────────────────────────────────
    section(7);
    for (let i = 0; i < 15; i++) tree(1800 + i * 34 + range(-9, 9), range(-370, -290), range(80, 135));
    flowers(1850, -46, 9, 32); flowers(1930, -48, 9, 34); flowers(1950, -250, 12, 70);
    tree(1784, -130, 104, 0x3b8c33); [[1800, -50, 22], [1902, -48, 24], [1960, -52, 28]].forEach(([x, z, h]) => fern(x, z, h));
    for (let i = 0; i < 10; i++) tree(range(2010, 2300), range(-250, -70), range(100, 160));

    // ── Morro Pelado e serras ─────────────────────────────────────────────────
    section(8);
    morroPelado(742, -1010, 600, 368, 330);
    // Forma tirada de foto: domo largo e assimétrico, mais comprido à esquerda, com vales que descem do topo como dobras
    function morroPelado(cx, cz, half, H, depth) {
        const OUTLINE = [[-1, 0], [-0.8, 0.13], [-0.62, 0.3], [-0.47, 0.5], [-0.32, 0.73], [-0.18, 0.905], [-0.06, 0.98], [0.09, 1], [0.24, 0.98], [0.37, 0.88], [0.5, 0.69], [0.64, 0.45], [0.8, 0.22], [1, 0]];
        const outline = (u) => {
            let i = 0;
            while (i < OUTLINE.length - 2 && OUTLINE[i + 1][0] < u) i++;
            const [a, ha] = OUTLINE[i], [b, hb] = OUTLINE[i + 1], t = (u - a) / (b - a);
            return ha + (hb - ha) * t;
        };
        const NX = 72, NZ = 12, PEAK = 0.08;
        // Dobras que descem do topo e se abrem: +1 = crista, -1 = vale. A onda é pontuda para a crista ficar marcada
        const fold = (u, v) => {
            const a = Math.atan2(u - PEAK, v * 1.15 + 0.16), w = Math.sin(a * 9.5 + 1.9 + v * 1.1);
            return 1 - 2 * Math.abs(Math.asin(w) / Math.PI - 0.5) ** 0.85;
        };
        const point = (i, j) => {
            const u = i / NX * 2 - 1, v = j / NZ, spread = 1 + v * 0.12, grow = Math.min(1, v * 2.2);
            const h = outline(u) * (1 - v ** 1.8) * (1 - 0.13 * (1 - fold(u, v)) * grow);
            return [cx + u * half * spread, 4 + h * H, cz + v * depth + fold(u, v) * grow * 46 * outline(u)];
        };
        const pos = [];
        for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) pos.push(...point(i, j), ...point(i, j + 1), ...point(i + 1, j + 1), ...point(i, j), ...point(i + 1, j + 1), ...point(i + 1, j));
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        const RIDGE = new T.Color(0x7c8f3c), VALLEY = new T.Color(0x24502a), GRASS = new T.Color(0x94b544);
        city.add(g, (x, y, z) => {
            const v = Math.max(0, Math.min(1, (z - cz) / depth)), u = (x - cx) / half / (1 + v * 0.12), f = fold(u, v) * 0.5 + 0.5;
            if (u < -0.5 && v > 0.25 && f > 0.55) return GRASS;                          // pasto claro no ombro esquerdo
            return VALLEY.clone().lerp(RIDGE, Math.min(1, f * 0.85 + (y / H) ** 4 * 0.35));
        });
        // Mata no pé do morro
        for (let i = 0; i < 46; i++) {
            const u = range(-1, 1), r = range(18, 30);
            city.add(blob, pick([0x2c5a28, 0x356b2d, 0x3b7a34]), { x: cx + u * half * 1.05, y: range(4, 40), z: cz + depth + range(-20, 40), sx: r * 1.2, sy: r, sz: r, ry: i });
        }
    }
    [
        [-380, -1050, 420, 230], [40, -1300, 480, 210], [1180, -1250, 400, 250], [1420, -1100, 330, 190], [2380, -1000, 380, 250],
    ].forEach(([x, z, r, h], i) => {
        city.add(hill, [0x4a8a40, 0x5b9a4a, 0x437f3c][i % 3], { x, y: 6, z, sx: r, sy: h, sz: r * 0.6, ry: i });
        for (let k = 0; k < 14; k++) {
            const a = range(-0.8, 0.8), t = range(0.15, 0.9), hy = h * Math.sqrt(1 - t * t) - 8;
            city.add(blob, pick(GREENS), { x: x + Math.sin(a) * r * t, y: hy, z: z + Math.cos(a) * r * 0.6 * t, sx: 26, sy: 22, sz: 26, ry: k });
        }
    });
    // Serras arredondadas ao longe, à direita, já azuladas pela distância
    [[1790, -1420, 420, 330], [2150, -1460, 460, 370]].forEach(([x, z, w, h]) => city.add(hill, 0x4f7f6a, { x, y: 0, z, sx: w, sy: h, sz: 160 }));

    const spray = stoneFountainWater(T, jets);
    const stage = finish({ from: -300, to: 2300, animate: spray.update });
    stage.scene.add(spray.root);
    return stage;
}

// Água em movimento da fonte de pedra: jatos baixos que respiram, água escorrendo dentro dos arcos e gotas que caem nas bacias.
// Discreta de propósito: a fonte dançante é a atração da fase 2
function stoneFountainWater(T, jets) {
    const arches = jets.filter(j => j.fall), root = new T.Group();
    const layer = (geometry, count, material) => {
        const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...material }), count);
        mesh.boundingSphere = new T.Sphere(new T.Vector3(jets[0].x, 30, jets[0].z), 160);
        root.add(mesh);
        return mesh;
    };
    // Faixas claras que descem: a textura rola, a peça fica parada
    const streaks = canvasTexture(T, 64, 128, (g) => {
        g.fillStyle = '#6cc2ec'; g.fillRect(0, 0, 64, 128);
        [[3, 0, 70], [12, 50, 60], [20, 10, 46], [29, 74, 50], [37, 20, 74], [46, 88, 34], [54, 34, 58], [60, 96, 30]].forEach(([x, y, len], i) => {
            g.fillStyle = i % 2 ? '#ffffff' : '#c9ecfb';
            [0, -128].forEach(wrap => g.fillRect(x, y + wrap, 5, len));
        });
    });
    streaks.wrapT = T.RepeatWrapping;
    const falls = layer(new T.PlaneGeometry(1, 1), arches.length, { map: streaks, opacity: 0.95 });
    const m = new T.Matrix4();
    arches.forEach(({ x, y, z, fall }, i) => falls.setMatrixAt(i, m.makeScale(fall.w, fall.h, 1).setPosition(x, y + fall.h / 2, z - 1.6)));

    const column = new T.LatheGeometry([[2.4, 0], [1.5, 0.4], [1.2, 0.8], [0, 1]].map(([r, y]) => new T.Vector2(r, y)), 7);
    const jet = layer(column, jets.length, { color: 0xf2fbff, opacity: 0.8 });
    // Gotas: do jato do meio, em volta toda, até a bacia; dos arcos, um salto curto para a frente
    const drops = [];
    jets.forEach((j, n) => {
        for (let i = 0; i < (j.fall ? 5 : 14); i++) {
            const a = j.fall ? (i / 4 - 0.5) * 2 : i / 14 * Math.PI * 2;
            drops.push(j.fall
                ? { ...j, dx: a * j.fall.w * 0.55, dz: 7 + (i % 2) * 2, top: j.h, drop: j.h + 3, phase: i * 0.37 + n * 0.21 }
                : { ...j, dx: Math.sin(a) * 15, dz: Math.cos(a) * 11, top: j.h, drop: j.h + 23, phase: i * 0.61 });
        }
    });
    const drop = layer(new T.OctahedronGeometry(1.15, 0), drops.length, { color: 0xffffff, opacity: 0.95 });
    return {
        root,
        update(t) {
            streaks.offset.y = (t * 0.9) % 1;
            jets.forEach(({ x, y, z, h }, i) => jet.setMatrixAt(i, m.makeScale(1, h * (0.86 + 0.18 * Math.sin(t * 5 + i * 1.9)), 1).setPosition(x, y, z)));
            drops.forEach(({ x, y, z, dx, dz, top, drop: fall, phase }, i) => {
                const k = (t * 0.95 + phase) % 1;         // 0 = no alto do jato, 1 = na água
                drop.setMatrixAt(i, m.makeScale(0.9, 1.5, 0.9).setPosition(x + dx * k, y + top + 5 * k - (fall + 5) * k * k, z + dz * k));
            });
            jet.instanceMatrix.needsUpdate = drop.instanceMatrix.needsUpdate = true;
        },
    };
}

// Contornos dos lagos em (x, -z)
function leftLake(T) {
    const s = new T.Shape();
    s.moveTo(-260, 60);
    s.bezierCurveTo(0, 46, 250, 44, 345, 58);
    s.bezierCurveTo(420, 72, 400, 120, 392, 150);
    s.bezierCurveTo(370, 205, 260, 238, 110, 240);
    s.bezierCurveTo(-60, 242, -200, 230, -280, 190);
    s.bezierCurveTo(-340, 150, -330, 70, -260, 60);
    return s;
}

function rightLake(T) {
    const s = new T.Shape();
    s.moveTo(1830, 74);
    s.bezierCurveTo(1920, 58, 2080, 60, 2160, 80);
    s.bezierCurveTo(2230, 110, 2200, 200, 2080, 226);
    s.bezierCurveTo(1960, 240, 1850, 226, 1822, 180);
    s.bezierCurveTo(1800, 140, 1790, 86, 1830, 74);
    return s;
}

// Calçamento de pedra irregular em tons de terra
function cobbleTexture(T) {
    let s = 9;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const W = 384, H = 256, ROWS = 8;
    return canvasTexture(T, W, H, (g) => {
        g.fillStyle = '#94744a'; g.fillRect(0, 0, W, H);
        for (let r = 0; r < ROWS; r++) {
            const cols = 7 + (r % 2), cw = W / cols, ch = H / ROWS, shift = r % 2 ? 0 : cw * 0.4;
            for (let c = 0; c < cols; c++) {
                g.fillStyle = ['#c9a56e', '#bd9760', '#d3b27c', '#b58e58', '#c7a067'][Math.floor(rnd() * 5)];
                const x = c * cw + shift, y = r * ch, i = 2.5, k = 5 + rnd() * 4;
                // A pedra que passa da borda continua do outro lado, para a textura emendar
                [0, -W].forEach(o => {
                    g.beginPath();
                    g.moveTo(x + o + i + k, y + i); g.lineTo(x + o + cw - i - k, y + i + rnd() * 2); g.lineTo(x + o + cw - i, y + ch * 0.5); g.lineTo(x + o + cw - i - k, y + ch - i);
                    g.lineTo(x + o + i + k, y + ch - i); g.lineTo(x + o + i, y + ch * 0.5); g.closePath(); g.fill();
                });
            }
        }
    });
}
