// Desenha a cidade em 3D (na partida e nos menus), em um canvas atrás do canvas (transparente) do Phaser.
// O Phaser continua dono do jogo: física, regras, HUD, textos e toque. Aqui só se copia o estado dele a cada quadro.
//
// Coordenadas: 1 unidade = 1 px do jogo; x é o mesmo do Phaser; y = 0 é o topo do chão (para cima é positivo);
// z = 0 é o plano da ação (z negativo = fundo).
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { buildScenery } from './scenery.js';
import { buildScenery1926 } from './scenery1926.js';
import { Interface3D } from './Interface3D.js';
import { Models } from './models.js';

// Constantes globais dos scripts clássicos (GameScene.js e game.js)
/* global GROUND_Y, GAME_WIDTH, GAME_HEIGHT */

// Cenário de cada fase: quem monta, e a pintura do 2D que dá a largura do mundo
const STAGES = {
    1: { build: buildScenery1926, backdrop: 'background' },
    2: { build: buildScenery, backdrop: 'background2' },
};

const EYE_HEIGHT   = 112;   // altura do olho acima do chão: o quanto se vê do chão atrás da ação
const EYE_DISTANCE = 520;   // distância do olho ao plano da ação: menor = perspectiva mais forte
const NEAR = 60, FAR = 3000;
const STROLL_SPEED = 26;    // passeio da câmera nos menus (px/s)
const MAX_PIXEL_RATIO = 2;  // telas de celular chegam a 3–4: acima de 2 custa caro e não se nota
const SLOW_FRAME = 24;      // ms por quadro (perto de 40 por segundo) a partir dos quais se tenta uma resolução menor

// A física anda em passos fixos de 1/60 s. Quando os quadros não coincidem com eles, um quadro traz 2 passos e o seguinte 3, e o
// movimento sai aos trancos. Aqui o objeto é desenhado na posição exata do instante, entre os dois últimos passos
function drawnPosition(obj) {
    const body = obj.body;
    if (!body || !body.enable || !body.moves) return { x: obj.x, y: obj.y };
    const world = body.world, left = 1 - Math.min(1, world._elapsed * world.fps / 1000);
    return { x: obj.x - body.deltaX() * left, y: obj.y - body.deltaY() * left };
}

export class World3D {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'world3d';
        // image-rendering: o CSS da página pede "pixelated" para canvas, o que serrilharia o 3D
        this.canvas.style.cssText = 'position:fixed;z-index:0;display:none;pointer-events:none;image-rendering:auto;';

        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
        document.body.appendChild(this.canvas);

        this.ui = new Interface3D();

        this.camera = new THREE.PerspectiveCamera();
        this.camera.matrixAutoUpdate = true;
        this._setProjection();

        this.textures = new Map();   // chave da textura no Phaser → THREE.Texture
        this.panels   = new Map();   // objeto do Phaser → painel (imagem) ou modelo 3D
        this.models   = new Models();
        this.sceneries = new Map();  // fase → cenário já montado
        this.host = null;            // cena do Phaser que está usando o mundo
        this.stroll = 0;             // relógio do passeio da câmera nos menus (s)
        this.frames = 0;             // quadros desenhados (lido pelos testes)

        this.panelGeometry  = new THREE.PlaneGeometry(1, 1);
        this.shadowGeometry = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);

        this.canvas.addEventListener('webglcontextlost', () => this.backTo2D());
    }

    // Projeção deslocada (off-axis): com o olho acima do chão, uma câmera inclinada distorceria o plano da ação.
    // Deslocando o recorte em vez de inclinar, z = 0 cai exatamente nos 480×270 do Phaser, e os textos
    // flutuantes, o HUD e as colisões continuam batendo com o que se vê.
    _setProjection() {
        const k = NEAR / EYE_DISTANCE;
        const top    = (GROUND_Y - EYE_HEIGHT) * k;
        const bottom = (GROUND_Y - GAME_HEIGHT - EYE_HEIGHT) * k;
        const half   = (GAME_WIDTH / 2) * k;
        this.camera.projectionMatrix.makePerspective(-half, half, top, bottom, NEAR, FAR);
        this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
        this.camera.position.set(GAME_WIDTH / 2, EYE_HEIGHT, EYE_DISTANCE);
    }

    // ── Partida: o mundo copia o estado da GameScene ──────────────────────────
    attachGame(gs) {
        gs.cameras.main.setRoundPixels(false);      // arredondar é para o pixel art; aqui faria o cenário tremer
        this._show(gs, {
            stage: gs.level,
            flat: [gs.backdrop, ...gs.ground.getChildren()],
            sync: () => {
                // A ordem define quem fica na frente quando se sobrepõem
                this._syncPanel(gs.bottle, 1, 3);
                gs.collectibles.getChildren().forEach(o => this._syncPanel(o, 2));
                gs.capybaras.getChildren().forEach(o => this._syncPanel(o, 3));
                this._syncPanel(gs.marie, 4);
            },
            cameraX: () => gs.cameras.main.scrollX + GAME_WIDTH / 2,
        });
    }

    // ── Menus: a cidade ao fundo, com passeio lento da câmera ou parada em um ponto ──
    // flat: imagens 2D a esconder; overlay: escurecimento, que em 3D fica mais leve para a cidade aparecer;
    // stage: fase cujo cenário aparece; x: posição fixa da câmera (sem ela, passeia pela fase); actors: figurantes (ver _makeActor)
    attachMenu(scene, { stage = 1, flat = [], overlay = null, overlayAlpha = 0.5, x = null, actors = [] }) {
        const cast = actors.map(a => this._makeActor(scene, a, x));
        this._show(scene, {
            stage, flat, overlay, overlayAlpha,
            sync: (seconds) => cast.forEach(a => { a.update(seconds); this._syncPanel(a, a.order); }),
            cameraX: () => (x === null ? this._strollX() : x),
        });
    }

    // Vai e volta pela fase. O relógio continua entre as telas, então da inicial para a escolha não há salto
    _strollX() {
        const first = GAME_WIDTH / 2, length = this.worldWidth - GAME_WIDTH;
        const p = (this.stroll * STROLL_SPEED) % (2 * length);
        return first + (p < length ? p : 2 * length - p);
    }

    // Figurante com a mesma interface que _syncPanel lê de um sprite do Phaser.
    // screenX: posição na tela (0–480); hop: altura do pulinho; walk: velocidade (px/s), cruzando a tela sem parar
    _makeActor(scene, { frames, fps = 8, scale, screenX, hop = 0, walk = 0, flipX = false, order = 3, sink = 0.1 }, cameraX) {
        const size = (key) => scene.textures.get(key).getSourceImage();
        const actor = { active: true, alpha: 1, flipX, order, texture: { key: frames[0] }, setVisible() {} };
        actor.update = (t) => {
            const key = frames[Math.floor(t * fps) % frames.length];
            const h = size(key).height * scale;
            const lap = GAME_WIDTH + 120;
            const sx = walk ? (((screenX + walk * t + 60) % lap) + lap) % lap - 60 : screenX;
            actor.texture.key = key;
            actor.displayWidth = size(key).width * scale;
            actor.displayHeight = h;
            actor.x = cameraX - GAME_WIDTH / 2 + sx;
            actor.y = GROUND_Y - h / 2 + h * sink - Math.abs(Math.sin(t * 5)) * hop;
        };
        return actor;
    }

    // ── Ligar e desligar ──────────────────────────────────────────────────────
    _show(host, view) {
        if (this.host) this.detach();
        if (this.renderer.getContext().isContextLost()) return;   // segue em 2D
        this.host = host;
        this.view = view;

        // Cada cenário é montado uma vez e reaproveitado
        const { build, backdrop } = STAGES[view.stage];
        this.worldWidth = host.textures.get(backdrop).getSourceImage().width;
        if (!this.sceneries.has(view.stage)) {
            this.sceneries.set(view.stage, build(THREE, {
                groundImage: host.textures.get('ground2').getSourceImage(), worldWidth: this.worldWidth,
            }));
        }
        this.scenery = this.sceneries.get(view.stage);

        view.flat.forEach(o => o.setVisible(false));
        if (view.overlay) view.overlay.setAlpha(view.overlayAlpha);

        this._onResize   = () => this._fitCanvas();
        this._onSync     = (time, delta) => this._sync(time, delta);
        this._onRender   = () => this._render();
        // Só desliga se ainda for a tela atual: a próxima pode já ter assumido o canvas
        this._onShutdown = () => { if (this.host === host) this.detach(); };
        host.scale.on('resize', this._onResize);
        host.events.on('postupdate', this._onSync);
        // A câmera do Phaser só acerta o scroll ao desenhar: depois de 'render' ela já é a deste quadro
        host.events.on('render', this._onRender);
        host.events.once('shutdown', this._onShutdown);

        this.canvas.style.display = 'block';
        this.ui.show(host.game);
        this.pace = { last: 0, count: -60, total: 0 };     // os primeiros quadros são de preparação e não contam
        this._fitCanvas();
        this._sync(0, 0);
    }

    detach() {
        const host = this.host;
        if (!host) return;
        this.host = null;
        host.scale.off('resize', this._onResize);
        host.events.off('postupdate', this._onSync);
        host.events.off('render', this._onRender);
        host.events.off('shutdown', this._onShutdown);
        [...this.panels.keys()].forEach(o => this._removePanel(o));
        this.canvas.style.display = 'none';
        this.ui.hide();
    }

    // Volta a mostrar o 2D na tela atual: botão da tela inicial, ou contexto WebGL perdido no meio da partida
    // (comum em celular com pouca memória)
    backTo2D() {
        if (!this.host) return;
        this.view.flat.forEach(o => o.setVisible(true));
        this.host.cameras.main.setRoundPixels(true);
        if (this.view.overlay) this.view.overlay.setAlpha(1);
        this.panels.forEach((_, o) => { if (o.active) o.setVisible(true); });
        this.detach();
    }

    _fitCanvas() {
        const r = this.host.game.canvas.getBoundingClientRect();
        this.renderer.setSize(r.width, r.height, false);
        Object.assign(this.canvas.style, {
            left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
        });
        this.ui.fit(r, Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));     // os textos ficam sempre nítidos
    }

    // ── Painéis: um para cada objeto vivo do jogo ─────────────────────────────

    _texture(key) {
        let tex = this.textures.get(key);
        if (!tex) {
            // Reaproveita a imagem que o Phaser já baixou (ou desenhou)
            tex = new THREE.Texture(this.host.textures.get(key).getSourceImage());
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            tex.needsUpdate = true;
            this.textures.set(key, tex);
        }
        return tex;
    }

    _addPanel(obj, order) {
        const model = this.models.create(obj.texture.key);
        // Sem teste de profundidade: nada do cenário fica na frente da ação, e com ele a calçada esconderia os pés
        // (como no 2D, os sprites passam alguns px abaixo da linha do chão)
        const mesh = model ? model.root : new THREE.Mesh(this.panelGeometry, new THREE.MeshBasicMaterial({
            transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, fog: false, depthTest: false, depthWrite: false,
        }));
        // Modelos são opacos e desenhados antes; a imagem do personagem fica sempre por cima deles
        mesh.renderOrder = 10 + order;
        const shadow = new THREE.Mesh(this.shadowGeometry, new THREE.MeshBasicMaterial({
            color: 0x101418, transparent: true, depthWrite: false, fog: false,
        }));
        shadow.renderOrder = 5;
        this.scenery.scene.add(mesh, shadow);
        const panel = { mesh, shadow, model };
        this.panels.set(obj, panel);
        return panel;
    }

    _removePanel(obj) {
        const { mesh, shadow, model } = this.panels.get(obj);
        this.scenery.scene.remove(mesh, shadow);
        if (!model) mesh.material.dispose();      // os dos modelos são compartilhados
        shadow.material.dispose();
        this.panels.delete(obj);
    }

    _sync(time, delta) {
        this.panels.forEach((_, o) => { if (!o.active) this._removePanel(o); });
        this.stroll += delta / 1000;
        this.seconds = time / 1000;
        this.view.sync(this.seconds);
        this.scenery.update(time / 1000);
    }

    // sink: quantos px o desenho passa abaixo da linha do chão quando está apoiado (padrão: 10% da altura, a folga
    // das hitboxes da GameScene)
    _syncPanel(obj, order, sink = obj.displayHeight * 0.1) {
        if (!obj.active) return;
        obj.setVisible(false);
        const panel = this.panels.get(obj) || this._addPanel(obj, order);
        const { mesh, shadow } = panel;
        const w = obj.displayWidth, h = obj.displayHeight;
        const at = drawnPosition(obj), y = GROUND_Y - at.y;
        panel.x = at.x;

        if (panel.model) {
            panel.model.update(obj, y, this.seconds);
        } else {
            const map = this._texture(obj.texture.key);
            if (mesh.material.map !== map) { mesh.material.map = map; mesh.material.needsUpdate = true; }
            mesh.material.opacity = obj.alpha;
            // Ao piscar após dano a opacidade cai abaixo do corte: ele acompanha para o personagem não sumir
            mesh.material.alphaTest = 0.35 * obj.alpha;
            mesh.position.set(at.x, y, 0);
            mesh.scale.set(obj.flipX ? -w : w, h, 1);
        }

        // Sombra encolhe e clareia com a altura: ajuda a ler o pulo e onde o item está
        const near = Math.max(0.35, 1 - Math.max(0, y - h / 2 + sink) / 220);
        // Ponto da calçada que aparece na tela na mesma altura dos pés
        panel.shadowZ = EYE_DISTANCE * sink / (EYE_HEIGHT + sink);
        shadow.position.set(at.x, 0.6, panel.shadowZ);
        shadow.scale.set(Math.min(w, 90) * 0.9 * near, 1, 17 * near);
        shadow.material.opacity = 0.42 * near * obj.alpha;
    }

    _render() {
        const cx = this.view.cameraX();
        this.camera.position.x = cx;
        // A sombra está um pouco à frente do plano da ação: sem compensar, a perspectiva a afastaria do dono
        this.panels.forEach(({ shadow, shadowZ, x }) => {
            shadow.position.x = cx + (x - cx) * (EYE_DISTANCE - shadowZ) / EYE_DISTANCE;
        });
        this.renderer.render(this.scenery.scene, this.camera);
        this.frames++;
        this._keepPace();
    }

    // Mede o ritmo a cada 40 quadros. Lento, tenta uma resolução um degrau menor e só fica com ela se o ritmo melhorar: aparelho
    // limitado a 30 quadros (iPhone em pouca energia) parece lento, mas baixar a resolução só embaçaria a imagem
    _keepPace() {
        const p = this.pace, now = performance.now(), gap = now - p.last;
        p.last = now;
        if (gap > 250 || this.paceSettled) return;  // pausa ou troca de aba não é lentidão
        if (++p.count > 0) p.total += gap;
        if (p.count < 40) return;
        const average = p.total / p.count, ratio = this.renderer.getPixelRatio();
        p.count = p.total = 0;
        if (this.trial && average > this.trial.average * 0.9) {
            this._setResolution(this.trial.ratio);
            this.paceSettled = true;
        } else if (average > SLOW_FRAME && ratio > 1) {
            this.trial = { average, ratio };
            this._setResolution(Math.max(1, ratio - 0.5));
        } else {
            this.trial = null;
        }
    }

    _setResolution(ratio) {
        this.renderer.setPixelRatio(ratio);
        this._fitCanvas();
    }
}
