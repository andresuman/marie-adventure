const GAME_WIDTH  = 480;
const GAME_HEIGHT = 270;

const config = {
    type: Phaser.AUTO,
    // Transparente: no visual 3D o mundo é desenhado em um canvas atrás deste (world3d/World3D.js)
    transparent: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 700 },
            debug: false
        }
    },
    scene: [BootScene, TitleScene, GameScene, HUDScene, GameOverScene, WinScene, QuizScene]
};

// Exposto para os testes automáticos (tests/smoke) lerem o estado das cenas
window.__game = new Phaser.Game(config);

// O Phaser não deixa o tempo de um quadro passar do de 60 por segundo ao começar, ou sem o foco da janela. Em aparelho mais lento, ou
// limitado a 30 (iPhone em pouca energia), o jogo andaria em câmera lenta. Aqui vale o tempo real, só suavizado
let frameTime = 1000 / 60;
window.__game.loop.smoothDelta = (delta) => {
    frameTime += (Math.min(delta, 100) - frameTime) * 0.25;
    return frameTime;
};

// Diagnóstico em aparelho de verdade: abrir o jogo com ?fps no endereço
if (new URLSearchParams(window.location.search).has('fps')) {
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:9;padding:3px 8px;background:#000c;color:#fff;font:12px monospace;pointer-events:none';
    document.body.appendChild(panel);
    let frames = 0, busy = 0, since = performance.now();
    const step = window.__game.step;
    window.__game.step = function (...args) {
        const started = performance.now();
        step.apply(this, args);
        frames++;
        busy += performance.now() - started;
    };
    setInterval(() => {
        const now = performance.now(), world = window.View3D.world;
        panel.textContent = `${Math.round(frames * 1000 / (now - since))} quadros/s · ${(busy / Math.max(1, frames)).toFixed(1)} ms de processador · 3D ${world && world.host ? world.renderer.getPixelRatio() : 'desligado'}`;
        frames = busy = 0;
        since = now;
    }, 1000);
}
