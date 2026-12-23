class WinScene extends Phaser.Scene {
    constructor() { super({ key: 'WinScene' }); }

    init(data) {
        this.finalScore  = data.score || 0;
        this.finalTime   = data.time  || 0;
        this.finalLevel  = data.level || 2;
        this.isNewRecord = window.HighScore ? window.HighScore.check(this.finalScore) : false;
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // Fundo próprio: o canvas do jogo é transparente. No visual 3D, Marie comemora ao lado da garrafa
        const backdrop = this.add.rectangle(W/2, H/2, W, H, 0x5c94fc);
        const overlay  = this.add.rectangle(W/2, H/2, W, H, 0x002210, 0.90);
        window.View3D.attachMenu(this, {
            flat: [backdrop], overlay, stage: 2, x: 2910,
            actors: [
                { frames: ['marie_walk1', 'marie_walk2', 'marie_walk3', 'marie_walk4'], scale: MARIE_SCALE, screenX: 72, hop: 26, order: 4 },
                { frames: ['bottle2'], scale: 0.48, screenX: 412, sink: 0.03 },
            ],
        });

        const txt = (x, y, str, style) =>
            this.add.text(x, y, str, { fontFamily: 'monospace', resolution: 3, ...style })
                .setOrigin(0.5);

        txt(W/2, 30, 'VOCÊ VENCEU!', {
            fontSize: '28px',
            color: '#aaff44',
            stroke: '#000000',
            strokeThickness: 6
        });

        txt(W/2, 62, '100 anos depois, a água ainda cura!', {
            fontSize: '13px',
            color: '#ffe040',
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

        // Crédito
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
