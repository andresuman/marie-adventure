// Bloco de pergunta: cubo dourado de cantos arredondados com um "?" em cada lado.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { fontReady } from './Interface3D.js';

const SIDE = 40;             // lado do cubo, em px do jogo, na escala 0.28 do sprite (GameScene._spawnCollectibles)
const SPRITE_SCALE = 0.28;

function faceTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const draw = () => {
        g.fillStyle = '#f7b21f'; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = '#ffdf7e'; g.lineWidth = 16; g.strokeRect(20, 20, 216, 216);
        g.font = '700 190px Fredoka, system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillStyle = '#b96f06'; g.fillText('?', 134, 204);
        g.fillStyle = '#ffffff'; g.fillText('?', 128, 197);
        t.needsUpdate = true;
    };
    draw();
    fontReady.then(draw);
    return t;
}

// Caixa com as quinas chanfradas: o contorno arredondado é extrudado e o chanfro fecha a frente e o fundo
export function questionBlockParts() {
    const a = SIDE / 2 - 3, r = 4, s = new THREE.Shape();
    s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
    s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
    const body = new THREE.ExtrudeGeometry(s, { depth: SIDE - 6, bevelThickness: 3, bevelSize: 3, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -(SIDE - 6) / 2);
    return {
        body, face: new THREE.PlaneGeometry(SIDE - 7, SIDE - 7),
        gold: new THREE.MeshLambertMaterial({ color: 0xf2a516, fog: false }),
        label: new THREE.MeshLambertMaterial({ map: faceTexture(), fog: false, color: new THREE.Color(1.2, 1.2, 1.2) }),
    };
}

export class QuestionBlock {
    constructor({ body, face, gold, label }) {
        this.root = new THREE.Group();
        this.root.add(new THREE.Mesh(body, gold));
        for (let i = 0; i < 4; i++) {
            const m = new THREE.Mesh(face, label), a = i * Math.PI / 2;
            m.position.set(Math.sin(a) * (SIDE / 2 + 0.1), 0, Math.cos(a) * (SIDE / 2 + 0.1));
            m.rotation.y = a;
            this.root.add(m);
        }
    }

    update(obj, y, seconds) {
        this.root.position.set(obj.x, y, 0);
        this.root.scale.setScalar(obj.scaleY / SPRITE_SCALE);
        // Dá a volta devagar e para um pouco com um "?" de frente: gira só no fim de cada ciclo de 3 s
        const t = seconds / 3 + obj.x * 0.001, turn = Math.floor(t), k = Math.max(0, (t - turn - 0.6) / 0.4);
        this.root.rotation.set(0.16, (turn + k * k * (3 - 2 * k)) * Math.PI / 2 - 0.22, 0);
    }
}
