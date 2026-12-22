const GAME_WIDTH  = 480;
const GAME_HEIGHT = 270;

// Configurações globais simples do jogo (pode ser alterado via console)
window.GAME_SETTINGS = window.GAME_SETTINGS || {
    // Música desligada por padrão. O jogador liga pelo botão na tela inicial.
    musicEnabled: false,
};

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
