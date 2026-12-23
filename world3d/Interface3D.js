// Interface do visual 3D: redesenha textos, corações, cards e botões na resolução do aparelho, com fonte e acabamento
// modernos, em um canvas acima dos outros.
//
// O canvas do Phaser tem 480×270 px e é ampliado: uma fonte lisa desenhada nele sairia serrilhada. Aqui vale a mesma regra
// do World3D: o Phaser continua dono da interface (posição, texto, cor, animação, clique) e esta camada só copia o estado a
// cada quadro. Texto novo em qualquer cena aparece aqui sozinho.
/* global GAME_WIDTH, GAME_HEIGHT */

const FONT = 'Fredoka';
const FONT_URL = new URL('../vendor/fredoka/fredoka-latin.woff2', import.meta.url);
// Resolve quando a fonte chega. Sem ela (falha de rede), vale a do sistema
export const fontReady = new FontFace(FONT, `url(${FONT_URL})`, { weight: '300 700' }).load()
    .then(face => { document.fonts.add(face); })
    .catch(() => {});
const WEIGHT = 600, BODY_WEIGHT = 500, LINE = 1.28;      // títulos e botões; parágrafos; entrelinha dos parágrafos
const INK = '#0b1a33';             // contorno: azul bem escuro em vez do preto do pixel art
const SYMBOLS = '▶►◄←▲★✔✘';          // desenhados como formas: a fonte não os tem e alguns celulares trocam por emoji

// Cinzas do estilo antigo, feitos para fundo preto, somem sobre a cidade
const LIGHTER = { '#888888': '#b9c4d4', '#aaaaaa': '#d2dae5', '#cccccc': '#e6ebf2' };

const css = (color, alpha = 1) => `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`;

const HIDDEN_WORK = ['preRender', 'render', 'postRender'];     // desenho do Phaser, dispensado enquanto o canvas dele está escondido

export class Interface3D {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'interface3d';
        this.canvas.style.cssText = 'position:fixed;z-index:2;display:none;pointer-events:none;image-rendering:auto;';
        this.ctx = this.canvas.getContext('2d');
        document.body.appendChild(this.canvas);
        this.widths = new Map();       // medidas de texto já feitas (medir a cada quadro é caro)

        fontReady.then(() => { this.widths.clear(); this.drawn = null; });
    }

    show(game) {
        if (this.game) return;
        this.game = game;
        this._onRender = () => this._draw();
        game.events.on('postrender', this._onRender);
        game.canvas.style.opacity = '0';        // segue recebendo toque e clique, só não aparece
        // O que não aparece não precisa ser desenhado. As cenas e as câmeras do Phaser continuam andando normalmente
        HIDDEN_WORK.forEach(name => { game.renderer[name] = () => {}; });
        this.drawn = null;
        this.canvas.style.display = 'block';
    }

    hide() {
        if (!this.game) return;
        this.game.events.off('postrender', this._onRender);
        this.game.canvas.style.opacity = '';
        HIDDEN_WORK.forEach(name => { delete this.game.renderer[name]; });      // volta a valer o método original
        this.canvas.style.display = 'none';
        this.game = null;
    }

    fit(rect, pixelRatio) {
        this.drawn = null;                      // mudar o tamanho apaga o canvas
        this.canvas.width = Math.round(rect.width * pixelRatio);
        this.canvas.height = Math.round(rect.height * pixelRatio);
        Object.assign(this.canvas.style, {
            left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
        });
    }

    // Resumo de tudo que aparece. Durante a partida quase nada muda de um quadro para o outro, e redesenhar os textos é caro no celular.
    // Um draw3D que dependa de algo além do próprio objeto precisa guardar esse estado nele (ver fill3D)
    _summary() {
        const parts = [];
        const add = (obj) => {
            if (!obj.visible || obj.alpha <= 0 || obj.type === 'Zone') return;
            const st = obj.style;
            parts.push(obj.type, obj.x, obj.y, obj.scaleX, obj.scaleY, obj.alpha, obj.width, obj.height, obj.fill3D, obj.fillColor, obj.fillAlpha,
                obj.isStroked, obj.strokeColor, obj.texture && obj.type !== 'Text' ? obj.texture.key : '', obj.text, st && st.color, st && st.backgroundColor);
            if (obj.list) obj.list.forEach(add);
        };
        this.game.scene.getScenes(true).forEach(scene => {
            const cam = scene.cameras.main;
            scene.children.list.forEach(obj => {
                if (!obj.visible) return;
                parts.push(obj.depth, cam.scrollX * obj.scrollFactorX, cam.scrollY * obj.scrollFactorY);
                add(obj);
            });
        });
        return parts.join('|');
    }

    _draw() {
        const summary = this._summary();
        if (summary === this.drawn) return;
        this.drawn = summary;
        const g = this.ctx, k = this.canvas.width / GAME_WIDTH;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, this.canvas.width, this.canvas.height);
        g.setTransform(k, 0, 0, k, 0, 0);
        g.lineJoin = 'round';
        this.game.scene.getScenes(true).forEach(scene => {
            const cam = scene.cameras.main;
            // Mesma ordem do Phaser: profundidade e, no empate, ordem de criação (sort é estável)
            [...scene.children.list].sort((a, b) => a.depth - b.depth).forEach(obj => {
                g.save();
                g.translate(-cam.scrollX * obj.scrollFactorX, -cam.scrollY * obj.scrollFactorY);
                this._object(obj);
                g.restore();
            });
        });
    }

    _object(obj) {
        if (!obj.visible || obj.alpha <= 0) return;
        const g = this.ctx;
        g.save();
        g.translate(obj.x, obj.y);
        g.scale(obj.scaleX, obj.scaleY);
        g.globalAlpha *= obj.alpha;
        // Desenho feito à mão no Phaser (Graphics): a cena informa a versão 3D em obj.draw3D
        if (obj.draw3D) obj.draw3D(g);
        else if (obj.type === 'Container') obj.list.forEach(child => this._object(child));
        else if (obj.type === 'Text') this._text(obj);
        else if (obj.type === 'Rectangle') this._panel(obj);
        else if (obj.type === 'Image' || obj.type === 'Sprite') this._image(obj);
        g.restore();
    }

    // ── Painéis e imagens ─────────────────────────────────────────────────────

    _panel(obj) {
        const g = this.ctx, w = obj.width, h = obj.height;
        const x = -w * obj.originX, y = -h * obj.originY;
        if (w >= GAME_WIDTH && h >= GAME_HEIGHT) {          // escurecimento da tela inteira
            g.fillStyle = css(obj.fillColor, obj.fillAlpha);
            g.fillRect(x, y, w, h);
            return;
        }
        const highlighted = obj.isStroked && obj.strokeColor !== 0xffffff;
        g.beginPath();
        roundRect(g, x, y, w, h, 9);
        g.fillStyle = highlighted ? 'rgba(20,48,92,0.86)' : 'rgba(10,26,52,0.78)';
        g.fill();
        if (obj.isStroked) {
            g.lineWidth = highlighted ? 2.4 : 1;
            g.strokeStyle = highlighted ? css(obj.strokeColor) : 'rgba(255,255,255,0.45)';
            g.stroke();
        }
    }

    _image(obj) {
        const g = this.ctx;
        if (obj.texture.key === 'heart') { heart(g, obj); return; }
        const w = obj.width, h = obj.height;
        g.imageSmoothingQuality = 'high';
        g.drawImage(obj.texture.getSourceImage(), -w * obj.originX, -h * obj.originY, w, h);
    }

    // ── Textos ────────────────────────────────────────────────────────────────

    _text(obj) {
        const g = this.ctx, st = obj.style, isButton = !!st.backgroundColor;
        const cx = (0.5 - obj.originX) * obj.width, cy = (0.5 - obj.originY) * obj.height;
        const pad = isButton ? obj.padding.left + obj.padding.right : 0;

        if (isButton) {
            // O Phaser pisca o botão até 50% de transparência; sobre a cidade isso o apagaria. Aqui o piscar vira um pulso
            const pulse = 0.96 + 0.08 * (g.globalAlpha - 0.5);
            g.globalAlpha = 1;
            g.translate(cx, cy); g.scale(pulse, pulse); g.translate(-cx, -cy);
            const w = obj.width, h = obj.height, x = cx - w / 2, y = cy - h / 2;
            g.beginPath(); roundRect(g, x, y + 2.5, w, h, h / 2); g.fillStyle = 'rgba(8,20,40,0.45)'; g.fill();
            g.beginPath(); roundRect(g, x, y, w, h, h / 2); g.fillStyle = st.backgroundColor; g.fill();
        }

        if (st.wordWrapWidth) { this._paragraph(obj, cx, cy); return; }

        const runs = splitSymbols(obj.text);
        // Nunca passa da largura que o texto ocupa no Phaser, que é a que cada tela reservou para ele
        // (linhas empilhadas do placar, com 10 px de distância, não comportam o aumento)
        const px = parseFloat(st.fontSize);
        let size = obj.originY === 0 ? px : px * 1.12;
        let width = this._width(runs, size);
        const room = obj.width - pad;
        if (width > room) { size *= room / width; width = room; }

        let x = isButton || obj.originX === 0.5 ? cx - width / 2 : obj.originX === 1 ? cx + obj.width / 2 - width : cx - obj.width / 2;
        const baseline = cy + size * 0.35;
        const outline = isButton ? 0 : Math.min(st.strokeThickness, 6) * 0.62;
        g.font = `${WEIGHT} ${size}px ${FONT}, system-ui, sans-serif`;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        runs.forEach(run => {
            const w = this._width([run], size);
            if (outline) {
                g.lineWidth = outline;
                g.strokeStyle = INK;
                if (run.symbol) { symbol(g, run.text, x, cy, size); g.stroke(); } else g.strokeText(run.text, x, baseline);
            }
            g.fillStyle = isButton ? INK : (LIGHTER[st.color] || st.color);
            if (run.symbol) { symbol(g, run.text, x, cy, size); g.fill(); } else g.fillText(run.text, x, baseline);
            x += w;
        });
    }

    // Texto de várias linhas (tela de perguntas). A quebra é refeita com a fonte nova, na largura que a cena reservou, e a
    // letra só diminui se o parágrafo passar da altura que ele tem no Phaser
    _paragraph(obj, cx, cy) {
        const g = this.ctx, st = obj.style, room = st.wordWrapWidth, left = obj.originX === 0;
        const limit = Math.max(obj.height * 1.2, parseFloat(st.fontSize) * (left ? 3 : 1.6));
        // Alternativas (alinhadas à esquerda) têm folga no botão; o resultado, que era monospace, sai em negrito
        const weight = st.fontFamily === 'monospace' ? WEIGHT : BODY_WEIGHT;
        let size = parseFloat(st.fontSize) * (left ? 1.3 : 1.15), lines;
        for (;;) {
            lines = obj.text.split('\n').flatMap(part => this._wrap(part, size, room, weight));
            if (lines.length * size * LINE <= limit || size < 8) break;
            size *= 0.96;
        }
        const x0 = left ? cx - obj.width / 2 : cx, top = cy - (lines.length - 1) * size * LINE / 2;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`;
        g.fillStyle = st.color === '#111111' ? INK : st.color;
        lines.forEach((line, i) => {
            const y = top + i * size * LINE, runs = splitSymbols(line);
            let x = left ? x0 : x0 - this._width(runs, size, weight) / 2;
            runs.forEach(run => {
                if (run.symbol) { symbol(g, run.text, x, y, size); g.fill(); } else g.fillText(run.text, x, y + size * 0.35);
                x += this._width([run], size, weight);
            });
        });
    }

    _wrap(text, size, room, weight) {
        const lines = [];
        text.split(' ').forEach(word => {
            const last = lines.length - 1, joined = last < 0 ? word : `${lines[last]} ${word}`;
            if (last >= 0 && this._width(splitSymbols(joined), size, weight) <= room) lines[last] = joined;
            else lines.push(word);
        });
        return lines;
    }

    _width(runs, size, weight = WEIGHT) {
        // Mede uma vez em 100 px e escala
        return runs.reduce((sum, run) => {
            if (run.symbol) return sum + size * 0.86;
            const key = weight + run.text;
            if (!this.widths.has(key)) {
                if (this.widths.size > 400) this.widths.clear();     // pontuação muda o tempo todo
                this.ctx.font = `${weight} 100px ${FONT}, system-ui, sans-serif`;
                this.widths.set(key, this.ctx.measureText(run.text).width / 100);
            }
            return sum + this.widths.get(key) * size;
        }, 0);
    }
}

// Retângulo de cantos redondos. Não usa ctx.roundRect, que não existe no Safari do iOS 15
function roundRect(g, x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}

// "▶  JOGAR" → [símbolo, texto]. Os espaços largos do estilo antigo viram um só
function splitSymbols(text) {
    return text.replace(/ {2,}/g, '  ').split(new RegExp(`([${SYMBOLS}])`)).filter(Boolean)
        .map(part => ({ text: part, symbol: part.length === 1 && SYMBOLS.includes(part) }));
}

// Traça o símbolo em um quadrado de lado ~0,7 do tamanho da letra, começando em x e centrado em cy
function symbol(g, char, x, cy, size) {
    const r = size * 0.34, cx = x + size * 0.38;
    const shape = (pts) => {
        g.beginPath();
        pts.forEach(([px, py], i) => (i ? g.lineTo(cx + px * r, cy + py * r) : g.moveTo(cx + px * r, cy + py * r)));
        g.closePath();
    };
    if (char === '▶' || char === '►') shape([[-0.75, -1], [1, 0], [-0.75, 1]]);
    else if (char === '◄') shape([[0.75, -1], [-1, 0], [0.75, 1]]);
    else if (char === '▲') shape([[-1, 0.75], [0, -1], [1, 0.75]]);
    else if (char === '←') shape([[-1.1, 0], [-0.1, -0.95], [-0.1, -0.32], [1.1, -0.32], [1.1, 0.32], [-0.1, 0.32], [-0.1, 0.95]]);
    else if (char === '✔') shape([[-1.05, 0.05], [-0.65, -0.35], [-0.25, 0.05], [0.7, -0.95], [1.1, -0.55], [-0.25, 0.85]]);
    else if (char === '✘') shape([[-0.9, -0.55], [-0.55, -0.9], [0, -0.35], [0.55, -0.9], [0.9, -0.55], [0.35, 0], [0.9, 0.55], [0.55, 0.9], [0, 0.35], [-0.55, 0.9], [-0.9, 0.55], [-0.35, 0]]);
    else shape(Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 0.5 : 1.12;
        return [Math.cos(a) * d, Math.sin(a) * d];
    }));
}

// Coração liso no lugar do de pixels. Vida perdida chega com alpha baixo e fica só como silhueta
function heart(g, obj) {
    const w = obj.width, h = obj.height;
    g.translate(-w * obj.originX, -h * obj.originY);
    g.beginPath();
    g.moveTo(w / 2, h);
    g.bezierCurveTo(-w * 0.32, h * 0.45, w * 0.08, -h * 0.28, w / 2, h * 0.22);
    g.bezierCurveTo(w * 0.92, -h * 0.28, w * 1.32, h * 0.45, w / 2, h);
    g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#f4384b'; g.fill();
    g.beginPath(); g.ellipse(w * 0.3, h * 0.3, w * 0.1, h * 0.08, -0.6, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
}
