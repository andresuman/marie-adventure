class GameOverScene extends Phaser.Scene {
    constructor() { super({ key: 'GameOverScene' }); }

    init(data) {
        this.finalScore  = data.score || 0;
        this.finalLevel  = data.level || 1;   // o visual 3D mostra a cidade da fase em que a partida acabou
        this.isNewRecord = window.HighScore ? window.HighScore.check(this.finalScore) : false;
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // Fundo próprio: o canvas do jogo é transparente. No visual 3D, Marie parada à beira do lago e as capivaras passando
        const backdrop = this.add.rectangle(W/2, H/2, W, H, 0x5c94fc);
        const overlay  = this.add.rectangle(W/2, H/2, W, H, 0x001030, 0.90);
        const capy = { frames: ['capy_walk1', 'capy_walk2', 'capy_walk3'], fps: 6, scale: CAPY_SCALE, walk: -38 };
        window.View3D.attachMenu(this, {
            flat: [backdrop], overlay, stage: this.finalLevel, x: this.finalLevel === 2 ? 1700 : 700,
            actors: [
                { frames: ['marie_idle'], scale: MARIE_SCALE, screenX: 72, order: 2 },
                { ...capy, screenX: 330 }, { ...capy, screenX: 430 },
            ],
        });

        const txt = (x, y, str, style) =>
            this.add.text(x, y, str, { fontFamily: 'monospace', resolution: 3, ...style })
                .setOrigin(0.5);

        txt(W/2, 30, 'FIM DE JOGO', {
            fontSize: '28px',
            color: '#ff4444',
            stroke: '#000000',
            strokeThickness: 6
        });

        txt(W/2, 62, 'Marie não chegou à água desta vez...', {
            fontSize: '13px',
            color: '#ff8844',
            stroke: '#000000',
            strokeThickness: 4
        });

        txt(W/2, 105, `PONTUAÇÃO   ${String(this.finalScore).padStart(5, '0')}`, {
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        });

        if (this.isNewRecord) {
            txt(W/2, 130, '★  NOVO RECORDE!  ★', {
                fontSize: '13px',
                color: '#ffdd00',
                stroke: '#000000',
                strokeThickness: 4
            });
        } else {
            const hs = window.HighScore ? window.HighScore.get() : 0;
            txt(W/2, 130, `RECORDE   ${String(hs).padStart(5, '0')}`, {
                fontSize: '12px',
                color: '#aaaaaa',
                stroke: '#000000',
                strokeThickness: 3
            });
        }

        const btn = txt(W/2, 185, '▶  JOGAR NOVAMENTE', {
            fontSize: '14px',
            color: '#111111',
            stroke: '#000000',
            strokeThickness: 1,
            backgroundColor: '#ffe040',
            padding: { x: 18, y: 9 }
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerover',  () => btn.setBackgroundColor('#ffffff'));
        btn.on('pointerout',   () => btn.setBackgroundColor('#ffe040'));
        btn.on('pointerdown',  () => this.scene.start('GameScene', { level: 1 }));

        // Crédito do desenvolvedor
        txt(W/2, 252, 'Desenvolvido por Andre Suman  |  @andresuman', {
            fontSize: '11px',
            color: '#cccccc',
            stroke: '#000000',
            strokeThickness: 3
        });

        // Delay evita restart acidental por tecla ainda pressionada no fim do jogo; a repetição automática de uma tecla
        // segurada (event.repeat) também não conta como um novo toque
        this.time.delayedCall(1200, () => {
            this.input.keyboard.on('keydown', (event) => { if (!event.repeat) this.scene.start('GameScene', { level: 1 }); });
        });

        this.tweens.add({ targets: btn, alpha: 0.5, duration: 550, yoyo: true, repeat: -1 });
    }
}
