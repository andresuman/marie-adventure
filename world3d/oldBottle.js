// Garrafa antiga da Lindoya (com y), objetivo da fase 1: vidro âmbar-esverdeado, gargalo longo, tampinha de metal e rótulo creme e azul.
// Feita a partir de fotos de uma garrafa da época. Mesmas convenções de bottle.js.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { clear } from './bottle.js';

const ORDER = 11;
const LABEL = { y: 13, height: 38, radius: 17.3 };

const PROFILE = [[0, 1.5], [12, 1.2], [15.6, 0], [16.8, 2], [17, 6], [17, 54], [16.2, 60], [13.4, 68], [9.6, 77], [7.4, 85], [6.7, 92], [6.6, 98], [7.6, 98.6], [7.8, 101], [6.8, 102.4]];
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 36);

function labelTexture() {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 716;
    const g = c.getContext('2d'), w = c.width, h = c.height, t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    g.fillStyle = '#f3ead0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f3f7d';
    g.lineWidth = 16; g.strokeRect(-40, 40, w + 80, h - 80);
    g.fillStyle = '#cfe0c4'; g.fillRect(0, 84, w, h - 330);
    // Nome estreito e alto, como no rótulo original; um na frente e outro atrás
    g.font = 'bold 400px "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#1b3a78';
    [0.5, 0].forEach(u => [0, 1].forEach(turn => { g.save(); g.translate((u + turn) * w, h * 0.6); g.scale(0.37, 1); g.fillText('LINDOYA', 0, 0); g.restore(); }));
    // Faixas no lugar das letras miúdas
    [0.5, 0, 1].forEach(u => { g.fillStyle = '#7d8fae'; g.fillRect(u * w - 170, h * 0.72, 340, 18); g.fillRect(u * w - 120, h * 0.79, 240, 18); });
    return t;
}

export function oldBottleParts() {
    const phong = (o) => new THREE.MeshPhongMaterial({ fog: false, ...o });
    const water = PROFILE.filter(([, y]) => y < 80).map(([r, y]) => [Math.max(0, r - 1), y + 0.6]);
    const cap = new THREE.CylinderGeometry(8.2, 9, 5, 21).toNonIndexed();
    cap.computeVertexNormals();
    const shine = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false });
    return [
        { geometry: lathe(PROFILE), material: clear({ color: 0x6b5c12, center: 0.36, edge: 0.75, side: THREE.BackSide }), order: ORDER },
        { geometry: lathe(water), material: clear({ color: 0xb5a02c, center: 0.38, edge: 0.6 }), order: ORDER + 0.1 },
        { geometry: lathe(PROFILE), material: clear({ color: 0x4a420c, center: 0.12, edge: 0.85, power: 2.2 }), order: ORDER + 0.2 },
        // Reflexos do vidro, no corpo e no gargalo
        { geometry: new THREE.LatheGeometry(PROFILE.filter(([, y]) => y > 52 && y < 97).map(([r, y]) => new THREE.Vector2(r + 0.15, y)), 3, -0.7, 0.2), material: shine, order: ORDER + 0.3 },
        {
            geometry: new THREE.CylinderGeometry(LABEL.radius, LABEL.radius, LABEL.height, 40, 1, true).rotateY(Math.PI).translate(0, LABEL.y + LABEL.height / 2, 0),
            material: phong({ map: labelTexture(), specular: 0x222222, shininess: 20 }), order: ORDER,
        },
        { geometry: cap.translate(0, 104.5, 0), material: phong({ color: 0x4a5560, specular: 0x999999, shininess: 50 }), order: ORDER },
    ];
}
