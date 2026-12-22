class TitleScene extends Phaser.Scene {
    constructor() { super({ key: 'TitleScene' }); }

    _ensureMusicStarted() {
        try {
            if (!window.MusicManager) return;
            if (window.GAME_SETTINGS && window.GAME_SETTINGS.musicEnabled === false) return;
            // Só inicia uma vez (e evita retrigger em hover/click repetidos)
            if (!window.MusicManager.isPlaying('game-theme')) {
                window.MusicManager.play('game-theme', { loop: true });
            }
        } catch (e) {}
    }

    async _ensureAudioUnlocked() {
        // Browsers mobile exigem um gesto do usuário antes de reproduzir qualquer WebAudio.
        // Este desbloqueio é apenas para SFX; não inicia a música.
        try {
            if (window.AudioUnlock && window.AudioUnlock.unlock) {
                await window.AudioUnlock.unlock();
            }
        } catch (e) {}
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // Overlay escuro sobre o background — garante contraste suficiente para os textos da tela inicial
        this.backdrop = this.add.image(0, 0, 'background').setOrigin(0, 0);
        this.overlay  = this.add.rectangle(W/2, H/2, W, H, 0x000a1a, 0.82);

        const txt = (x, y, str, style) =>
            this.add.text(x, y, str, { fontFamily: 'monospace', resolution: 3, ...style })
                .setOrigin(0.5);

        // Título
        txt(W/2, 28, 'A AVENTURA DE MARIE CURIE', {
            fontSize: '26px',
            color: '#ffe040',
            stroke: '#000000',
            strokeThickness: 6
        });

        txt(W/2, 57, '100 anos da visita de Marie Curie  •  1926 – 2026', {
            fontSize: '10px',
            color: '#66ccff',
            stroke: '#000000',
            strokeThickness: 3
        });

        // Objetivo
        txt(W/2, 90, 'Pule por cima das capivaras!', {
            fontSize: '12px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        });

        txt(W/2, 108, 'Encostar perde vida  ·  Cair em cima perde pontos', {
            fontSize: '11px',
            color: '#ff8844',
            stroke: '#000000',
            strokeThickness: 3
        });

        const hs = window.HighScore ? window.HighScore.get() : 0;
        if (hs > 0) {
            txt(W/2, 140, `RECORDE   ${String(hs).padStart(5, '0')}`, {
                fontSize: '12px',
                color: '#aaaaaa',
                stroke: '#000000',
                strokeThickness: 3
            });
        }

        // Botão jogar
        const btn = txt(W/2, 170, '▶  JOGAR', {
            fontSize: '16px',
            color: '#111111',
            stroke: '#000000',
            strokeThickness: 1,
            backgroundColor: '#ffe040',
            padding: { x: 24, y: 10 }
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerover',  () => btn.setBackgroundColor('#ffffff'));
        btn.on('pointerout',   () => btn.setBackgroundColor('#ffe040'));
        btn.on('pointerdown',  () => {
            this._ensureAudioUnlocked();
            this._ensureMusicStarted();
            this.scene.start('GameScene');
        });

        // Botão de música: ícone desenhado (caixinha + ondas / X) + label
        const musicOn = () => window.GAME_SETTINGS.musicEnabled;
        const swY = 216;
        // Com o botão de visual ao lado, a música vai para a esquerda; sem 3D disponível ela fica centralizada
        const has3D  = window.View3D.isSupported();
        const musicX = has3D ? W / 2 - 75 : W / 2;
        const ix  = musicX - 47; // aresta esquerda do ícone

        const swLabel = txt(musicX + 20, swY, 'MÚSICA', {
            fontSize: '14px', color: '#ffffff',
            stroke: '#000000', strokeThickness: 3,
        });
        const swIcon = this.add.graphics();
        // Visual 3D: o mesmo alto-falante, com cantos redondos
        swIcon.draw3D = (g) => {
            const on = musicOn(), color = on ? '#ffffff' : '#b9c4d4';
            g.lineCap = g.lineJoin = 'round';
            const speaker = () => {
                g.beginPath(); g.moveTo(ix, swY - 4); g.lineTo(ix + 5, swY - 4); g.lineTo(ix + 13, swY - 9);
                g.lineTo(ix + 13, swY + 9); g.lineTo(ix + 5, swY + 4); g.lineTo(ix, swY + 4); g.closePath();
            };
            const waves = () => {
                g.beginPath();
                if (on) [5, 10].forEach(r => { g.moveTo(ix + 15 + r * 0.6, swY - r * 0.8); g.arc(ix + 15, swY, r, -0.93, 0.93); });
                else { g.moveTo(ix + 18, swY - 4); g.lineTo(ix + 26, swY + 4); g.moveTo(ix + 26, swY - 4); g.lineTo(ix + 18, swY + 4); }
            };
            speaker(); g.lineWidth = 3.5; g.strokeStyle = '#0b1a33'; g.stroke();
            g.fillStyle = color; g.fill();
            waves(); g.lineWidth = 4.5; g.stroke(); g.lineWidth = 2; g.strokeStyle = color; g.stroke();
        };

        const drawMusicBtn = (on) => {
            swIcon.clear();
            const hex = on ? 0xffffff : 0x888888;

            const hornPts = [
                { x: ix + 6,  y: swY - 5 },
                { x: ix + 16, y: swY - 8 },
                { x: ix + 16, y: swY + 8 },
                { x: ix + 6,  y: swY + 5 },
            ];

            swIcon.fillStyle(hex, 1);
            swIcon.fillRect(ix, swY - 5, 6, 10);
            swIcon.fillPoints(hornPts, true);

            // Contorno preto (harmônico com o strokeThickness dos textos)
            swIcon.lineStyle(2, 0x000000, 1);
            swIcon.strokeRect(ix, swY - 5, 6, 10);
            swIcon.strokePoints(hornPts, true);

            if (on) {
                // Contorno duplo (preto espesso + cor fina por cima) para o ícone ser legível sobre qualquer cor de fundo
                swIcon.lineStyle(4, 0x000000, 1);
                swIcon.beginPath();
                swIcon.arc(ix + 16, swY, 5, -Math.PI * 0.4, Math.PI * 0.4, false);
                swIcon.strokePath();
                swIcon.beginPath();
                swIcon.arc(ix + 16, swY, 10, -Math.PI * 0.4, Math.PI * 0.4, false);
                swIcon.strokePath();

                swIcon.lineStyle(2, hex, 1);
                swIcon.beginPath();
                swIcon.arc(ix + 16, swY, 5, -Math.PI * 0.4, Math.PI * 0.4, false);
                swIcon.strokePath();
                swIcon.beginPath();
                swIcon.arc(ix + 16, swY, 10, -Math.PI * 0.4, Math.PI * 0.4, false);
                swIcon.strokePath();
            } else {
                // Mesmo padrão de contorno duplo do ícone de som ativo
                swIcon.lineStyle(4, 0x000000, 1);
                swIcon.beginPath();
                swIcon.moveTo(ix + 19, swY - 5);
                swIcon.lineTo(ix + 26, swY + 5);
                swIcon.strokePath();
                swIcon.beginPath();
                swIcon.moveTo(ix + 26, swY - 5);
                swIcon.lineTo(ix + 19, swY + 5);
                swIcon.strokePath();

                swIcon.lineStyle(2, hex, 1);
                swIcon.beginPath();
                swIcon.moveTo(ix + 19, swY - 5);
                swIcon.lineTo(ix + 26, swY + 5);
                swIcon.strokePath();
                swIcon.beginPath();
                swIcon.moveTo(ix + 26, swY - 5);
                swIcon.lineTo(ix + 19, swY + 5);
                swIcon.strokePath();
            }

            swLabel.setColor(on ? '#ffffff' : '#888888');
        };
        drawMusicBtn(musicOn());

        // Zona interativa generosa para mobile
        this.musicZone = this.add.zone(musicX - 10, swY, 140, 36)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                window.GAME_SETTINGS.musicEnabled = !window.GAME_SETTINGS.musicEnabled;
                drawMusicBtn(musicOn());
                if (window.GAME_SETTINGS.musicEnabled) {
                    this._ensureMusicStarted();
                } else {
                    if (window.MusicManager) window.MusicManager.stop();
                }
            });

        // Botão de visual 2D/3D: a própria tela inicial já troca na hora
        if (has3D) {
            const viewX = W / 2 + 80;
            const label = (on) => `VISUAL: ${on ? '3D' : '2D'}`;
            this.viewTxt = txt(viewX, swY, label(window.View3D.isEnabled()), {
                fontSize: '14px', color: '#ffffff',
                stroke: '#000000', strokeThickness: 3,
            });
            const paint = () => {
                const on = window.View3D.isEnabled();
                this.viewTxt.setText(label(on)).setColor(on ? '#66ccff' : '#ffffff');
            };
            paint();
            const show3D = () => window.View3D.attachMenu(this, { flat: [this.backdrop], overlay: this.overlay, overlayAlpha: 0.7 });
            show3D();

            this.viewZone = this.add.zone(viewX, swY, 140, 36)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => {
                    window.View3D.setEnabled(!window.View3D.isEnabled());
                    paint();
                    if (window.View3D.isEnabled()) show3D();
                    else window.View3D.backTo2D();
                });
        }

        // Crédito
        txt(W/2, 252, 'Desenvolvido por Andre Suman  |  @andresuman', {
            fontSize: '11px',
            color: '#cccccc',
            stroke: '#000000',
            strokeThickness: 3
        });

        // Teclado também inicia
        this.input.keyboard.once('keydown', () => {
            this._ensureAudioUnlocked();
            this._ensureMusicStarted();
            this.scene.start('GameScene');
        });

        // iOS/Safari: às vezes só destrava áudio em 'pointerdown' do canvas.
        this.input.once('pointerdown', () => this._ensureAudioUnlocked());

        this.tweens.add({ targets: btn, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
    }
}
