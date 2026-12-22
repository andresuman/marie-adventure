// Fonte dançante do lago da praça: uma fila de jatos que sobe e desce em sequência. É só paisagem: fica atrás da ação.
// Cada parte (coluna, véu, gotas, espuma) é uma malha instanciada; a cada quadro só mudam altura e posição.

const COUNT = 26;
const FROM = 1572, TO = 1872, Z = -88;    // faixa de água diante dos hotéis, antes da ponte
const MAX = 86, MIN = 9;                  // altura em px: no máximo, os telhados dos hotéis continuam aparecendo
const DROPS = 3;                          // gotas por jato
const STEP = 4.5, BLEND = 1.4;            // duração de cada figura e da passagem para a seguinte, em s

// Figuras da dança: altura (0 a 1) do jato `i`, na posição `u` (0 a 1) da fila, no instante `t`
const FIGURES = [
    (u, i, t) => 0.45 + 0.35 * Math.sin((u * 1.5 - t * 0.38) * Math.PI * 2),                  // onda
    (u, i, t) => 0.2 + 0.05 * Math.sin(t * 3 + i),                                            // todos baixos
    (u, i, t) => 0.18 + 0.82 * Math.cos((u - 0.5) * Math.PI) ** 4 * (0.8 + 0.2 * Math.sin(t * 2.2)),   // centro sobe
    (u, i, t) => 0.5 + 0.38 * Math.sin(t * 2.4) * (i % 2 ? 1 : -1),                           // alternados
    (u, i, t) => 0.88 + 0.12 * Math.sin(t * 3.4 + i * 1.7),                                   // final: todos altos
];

function jetHeight(i, t) {
    const u = i / (COUNT - 1), k = Math.floor(t / STEP), into = t - k * STEP;
    const now = FIGURES[k % FIGURES.length](u, i, t), next = FIGURES[(k + 1) % FIGURES.length](u, i, t);
    const x = Math.min(1, Math.max(0, (into - (STEP - BLEND)) / BLEND));
    return MIN + (MAX - MIN) * (now + (next - now) * x * x * (3 - 2 * x));
}

export function buildFountain(T, waterY) {
    const lathe = (pts, sides) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), sides);
    const layer = (geometry, count, opacity) => {
        const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity, depthWrite: false, side: T.DoubleSide,
        }), count);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        // Área fixa: as alturas mudam a cada quadro e o descarte fora da tela não pode depender da primeira
        mesh.boundingSphere = new T.Sphere(new T.Vector3((FROM + TO) / 2, waterY + MAX / 2, Z), (TO - FROM) / 2 + 40);
        return mesh;
    };
    // Coluna que engrossa e abre no alto; véu mais largo de água caindo; ambos com altura 1
    const column = layer(lathe([[1.5, 0], [1, 0.3], [1.1, 0.7], [1.9, 0.9], [1.3, 0.97], [0, 1]], 6), COUNT, 0.72);
    const veil = layer(lathe([[4.6, 0], [4.4, 0.35], [3.6, 0.7], [1.6, 0.93], [0, 0.97]], 7), COUNT, 0.2);
    const drops = layer(new T.OctahedronGeometry(1, 0), COUNT * DROPS, 0.85);
    const foam = layer(new T.IcosahedronGeometry(1, 0), COUNT, 0.6);
    const layers = [veil, column, drops, foam];

    // Reflexo: as mesmas colunas de cabeça para baixo, desenhadas antes da superfície da água
    const mirror = new T.InstancedMesh(column.geometry, column.material, COUNT);
    mirror.instanceMatrix = column.instanceMatrix;
    mirror.boundingSphere = column.boundingSphere;
    mirror.renderOrder = -1;
    mirror.scale.y = -1;
    mirror.position.y = 2 * waterY;

    const root = new T.Group();
    root.add(...layers, mirror);

    const d = new T.Object3D();
    const put = (mesh, i, x, y, z, sx, sy, sz) => {
        d.position.set(x, y, z);
        d.scale.set(sx, sy, sz);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
    };
    return {
        root,
        update(t) {
            for (let i = 0; i < COUNT; i++) {
                const x = FROM + (TO - FROM) * i / (COUNT - 1), h = jetHeight(i, t), wide = 0.75 + h / MAX * 0.5;
                put(column, i, x, waterY, Z, wide, h, wide);
                put(veil, i, x, waterY, Z, wide, h * 0.94, wide);
                put(foam, i, x, waterY + 0.5, Z, 5.2 * wide, 1.7, 4 * wide);
                for (let k = 0; k < DROPS; k++) {
                    // Cai do alto do jato, abrindo para os lados
                    const fall = (t * 0.9 + k / DROPS + i * 0.37) % 1, side = (k - 1) * 5 + Math.sin(i * 2.3 + k) * 2;
                    put(drops, i * DROPS + k, x + side * fall, waterY + h * (1 - fall * fall), Z + 2, 0.75, 1.3, 0.75);
                }
            }
            layers.forEach(m => { m.instanceMatrix.needsUpdate = true; });
        },
    };
}
