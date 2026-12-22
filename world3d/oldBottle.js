// Garrafa antiga da Lindoya (com y), objetivo da fase 1: vidro azulado, ombros largos, tampa de metal e rótulo creme.
// Proporções da garrafa desenhada do visual 2D (assets/bottle.png). Mesmas convenções de bottle.js.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { clear } from './bottle.js';

const ORDER = 11;
const LABEL = { y: 14, height: 41, radius: 21.7, angle: 2.05 };       // só na frente: dos lados aparece o vidro

const PROFILE = [[0, 1.8], [14, 1.4], [18.4, 0], [20.6, 1.8], [21.3, 5], [21.3, 58], [20.6, 62], [17.6, 67.5], [13, 73], [9.8, 78], [8.2, 83], [7.7, 88], [7.7, 96]];
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);

function labelTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 950;
    const g = c.getContext('2d'), w = c.width, h = c.height, t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    g.fillStyle = '#f3e3bf'; g.fillRect(0, 0, w, h);
    // Moldura dupla com os cantos marcados
    g.strokeStyle = '#a07c50';
    g.lineWidth = 34; g.strokeRect(17, 17, w - 34, h - 34);
    g.lineWidth = 9; g.strokeRect(66, 66, w - 132, h - 132);
    g.fillStyle = '#a07c50';
    [[66, 66], [w - 66, 66], [66, h - 66], [w - 66, h - 66]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 46, 0, Math.PI * 2); g.fill(); });
    // Emblema em formas simples: ramo verde com três folhas e uma fita azul
    const leaf = (x, y, a, len, wide, color) => {
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color;
        g.beginPath(); g.ellipse(0, -len / 2, wide, len / 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    };
    const cx = w / 2;
    [[-1.15, 190], [1.15, 190], [-0.6, 175], [0.6, 175]].forEach(([a, len]) => leaf(cx, 380, a, len, 38, '#5f7d3a'));
    leaf(cx, 370, 0, 220, 50, '#7d9a45');
    g.fillStyle = '#d9b64a'; g.beginPath(); g.arc(cx, 350, 52, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2f8aa3'; g.lineWidth = 34; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, 510, 96, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
    // Nome em letras altas e estreitas
    g.font = 'bold 290px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#17336f';
    g.save(); g.translate(cx, 770); g.scale(0.62, 1); g.fillText('LINDOYA', 0, 0); g.restore();
    return t;
}

export function oldBottleParts() {
    const phong = (o) => new THREE.MeshPhongMaterial({ fog: false, ...o });
    const water = PROFILE.filter(([, y]) => y < 80).map(([r, y]) => [Math.max(0, r - 1.2), y + 0.6]);
    const lid = (rTop, rBase, h, y, color) => {
        const g = new THREE.CylinderGeometry(rTop, rBase, h, 28).toNonIndexed();
        g.computeVertexNormals();
        return { geometry: g.translate(0, y, 0), material: phong({ color, specular: 0xaaaaaa, shininess: 45 }), order: ORDER };
    };
    // Reflexo vertical no vidro, entre as alturas y0 e y1
    const streak = (y0, y1, start, width, opacity) => ({
        geometry: new THREE.LatheGeometry(PROFILE.filter(([, y]) => y >= y0 && y <= y1).map(([r, y]) => new THREE.Vector2(r + 0.2, y)), 3, start, width),
        material: new THREE.MeshBasicMaterial({ color: 0xf4ffff, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }), order: ORDER + 0.3,
    });
    const L = LABEL;
    return [
        { geometry: lathe(PROFILE), material: clear({ color: 0x8ccbd3, center: 0.42, edge: 0.8, side: THREE.BackSide }), order: ORDER },
        { geometry: lathe(water), material: clear({ color: 0xc4ecf0, center: 0.3, edge: 0.5 }), order: ORDER + 0.1 },
        { geometry: lathe(PROFILE), material: clear({ color: 0x4f9aa8, center: 0.1, edge: 0.9, power: 2.4 }), order: ORDER + 0.2 },
        streak(58, 96, -0.75, 0.24, 0.75), streak(5, 58, -1.28, 0.12, 0.6), streak(58, 80, 0.7, 0.12, 0.45),
        {
            geometry: new THREE.CylinderGeometry(L.radius, L.radius, L.height, 24, 1, true, -L.angle / 2, L.angle).translate(0, L.y + L.height / 2, 0),
            material: phong({ map: labelTexture(), specular: 0x222222, shininess: 20 }), order: ORDER,
        },
        lid(9, 9.3, 4.4, 97.6, 0x8c8468), lid(8.6, 8.6, 1.4, 100.4, 0x6a644e), lid(9, 9.6, 6.6, 104.2, 0xa39a7c),
    ];
}
