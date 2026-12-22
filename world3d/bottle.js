// Garrafa de água mineral, o objetivo da fase: plástico transparente, água, tampa azul e rótulo escrito "Lindóia".
// Proporções de uma garrafa comum de 500 ml, um pouco mais larga para se destacar no cenário. Medidas em px do jogo, com a
// base em y = 0; a altura é a do sprite do Phaser.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { fontReady } from './Interface3D.js';

const HEIGHT = 108;
const LABEL = { y: 44, height: 27, radius: 18.7 };
// A ordem de desenho fica entre o cenário e o personagem (ver renderOrder em World3D._addPanel)
const ORDER = 11;

// Contorno: [raio, altura]. Os frisos ficam da base até o rótulo
function profile() {
    const pts = [[0, 1.6], [9, 1.4], [13.5, 0], [16.4, 1], [18, 4]];
    for (let y = 8; y <= 40; y += 1.6) pts.push([17.7 + Math.sin((y - 8) / 32 * Math.PI * 10) * 0.75, y]);
    pts.push([18.3, 42.5], [18.3, 73], [18.4, 76], [17.6, 81], [15, 87], [11.2, 92], [8, 95.5], [7.2, 97.5], [7.2, 99]);
    return pts;
}

const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 36);

function labelTexture() {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 476;
    const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const draw = () => {
        const w = c.width, h = c.height;
        g.fillStyle = '#1559c7'; g.fillRect(0, 0, w, h);
        // Onda clara embaixo: a água, em uma forma só
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.8 + Math.sin(x / w * Math.PI * 12) * 22);
        g.lineTo(w, h); g.closePath();
        g.fillStyle = '#6cc7f2'; g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20);
        g.font = '700 172px Fredoka, system-ui, sans-serif';
        g.textAlign = 'center';
        // Um nome na frente e outro atrás
        [0.5, 0].forEach(u => [0, 1].forEach(turn => g.fillText('Lindóia', (u + turn) * w, h * 0.57)));
        t.needsUpdate = true;
    };
    draw();
    fontReady.then(draw);
    return t;
}

// Material de coisa transparente: quase invisível de frente e mais opaco onde a superfície vira de lado. É o contorno que
// faz ler "plástico" e "água"; cor no meio faria parecer produto de limpeza
// `shine`: luz nas partes voltadas para cima, que desenha os frisos e o ombro
export function clear({ color, center, edge, power = 2.4, shine = 0, side = THREE.FrontSide }) {
    return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side,
        uniforms: { color: { value: new THREE.Color(color) }, center: { value: center }, edge: { value: edge }, power: { value: power }, shine: { value: shine } },
        vertexShader: `
            varying vec3 vNormal; varying vec3 vView;
            void main() {
                vec4 p = modelViewMatrix * vec4(position, 1.0);
                vNormal = normalMatrix * normal; vView = -p.xyz;
                gl_Position = projectionMatrix * p;
            }`,
        fragmentShader: `
            uniform vec3 color; uniform float center; uniform float edge; uniform float power; uniform float shine;
            varying vec3 vNormal; varying vec3 vView;
            void main() {
                float facing = abs(dot(normalize(vNormal), normalize(vView)));
                gl_FragColor = vec4(color, min(0.95, mix(center, edge, pow(1.0 - facing, power)) + shine * smoothstep(0.15, 0.7, normalize(vNormal).y)));
                #include <colorspace_fragment>
            }`,
    });
}

export function bottleParts() {
    const outline = profile();
    const inside = outline.filter(([, y]) => y < 86).map(([r, y]) => [Math.max(0, r - 1), y + 0.6]);
    const cap = new THREE.CylinderGeometry(8.6, 8.9, 9, 26).toNonIndexed();
    cap.computeVertexNormals();
    const phong = (o) => new THREE.MeshPhongMaterial({ fog: false, ...o });
    const streak = (start, width, opacity) => ({
        geometry: new THREE.LatheGeometry(outline.filter(([, y]) => (y > 6 && y < 42) || (y > 75 && y < 93)).map(([r, y]) => new THREE.Vector2(r + 0.15, y)), 3, start, width),
        material: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }), order: ORDER + 0.3,
    });
    return [
        // Fundo do plástico, água, frente do plástico: nesta ordem as transparências se somam certo
        { geometry: lathe(outline), material: clear({ color: 0xf2f8fb, center: 0.1, edge: 0.5, side: THREE.BackSide }), order: ORDER },
        { geometry: lathe(inside), material: clear({ color: 0xe2f0f7, center: 0.2, edge: 0.5 }), order: ORDER + 0.1 },
        // Superfície da água: um anel claro na altura em que ela termina
        { geometry: new THREE.TorusGeometry(14, 0.35, 5, 36).rotateX(Math.PI / 2).translate(0, 86.4, 0), material: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false }), order: ORDER + 0.15 },
        { geometry: lathe(outline), material: clear({ color: 0xffffff, center: 0.06, edge: 0.88, power: 2.6, shine: 0.38 }), order: ORDER + 0.2 },
        // Reflexos verticais do plástico
        streak(-0.62, 0.17, 0.7), streak(0.95, 0.09, 0.45),
        {
            geometry: new THREE.CylinderGeometry(LABEL.radius, LABEL.radius, LABEL.height, 40, 1, true).rotateY(Math.PI).translate(0, LABEL.y + LABEL.height / 2, 0),
            material: phong({ map: labelTexture(), specular: 0x333333, shininess: 30 }), order: ORDER,
        },
        { geometry: cap.translate(0, 103.5, 0), material: phong({ color: 0x1a5fd0, specular: 0x555555 }), order: ORDER },
        { geometry: new THREE.CylinderGeometry(9.6, 9.6, 1.6, 26).translate(0, 98, 0), material: phong({ color: 0x1a5fd0 }), order: ORDER },
    ];
}

export class Bottle {
    constructor(parts) {
        // Object3D, e não Group: um Group seria desenhado por inteiro depois do personagem
        this.root = new THREE.Object3D();
        parts.forEach(({ geometry, material, order }) => {
            const m = new THREE.Mesh(geometry, material);
            m.renderOrder = order;
            this.root.add(m);
        });
    }

    update(obj, y, seconds) {
        this.root.scale.setScalar(obj.displayHeight / HEIGHT);
        this.root.position.set(obj.x, 0, 0);
        // A garrafa sempre aparece à direita da tela: o giro fixo vira o rótulo para a câmera. Por cima, um balanço leve
        this.root.rotation.y = -0.31 + Math.sin(seconds * 1.3) * 0.12;
    }
}
