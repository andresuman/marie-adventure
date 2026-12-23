// Teste de fumaça: joga de verdade em um navegador e confere o que o jogador vê.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openGame } = require('../lib/browser');

async function withGame(options, run) {
    const g = await openGame(options);
    try { await run(g); } finally { await g.close(); }
}

// Coleta o primeiro bloco de pergunta, como em um pulo do jogador
const openQuiz = async (g) => {
    await g.game(() => {
        const gs = window.__game.scene.getScene('GameScene');
        gs._playerJumping = true;
        gs._onCollect(gs.marie, gs.collectibles.getChildren()[0]);
    });
    await g.waitScene('QuizScene');
};

// O mundo 3D copia a partida: Marie no mesmo ponto da tela que no Phaser, modelos certos e peso que um celular aguenta
const checkPhase = async (g) => {
    await g.page.waitForFunction(() => window.View3D.world.host && window.View3D.world.host.scene.key === 'GameScene', null, { timeout: 10000 });
    await g.game(() => window.__game.scene.getScene('GameScene').spawnCapybara(400));
    const s = await g.game(() => new Promise(done => {
        const gs = window.__game.scene.getScene('GameScene'), world = window.View3D.world;
        gs.events.once('render', () => setTimeout(() => gs.events.once('render', () => {
            // Projeta o painel da Marie: tem que cair no mesmo ponto da tela que o sprite do Phaser
            const p = world.panels.get(gs.marie).mesh.position.clone().setZ(0).project(world.camera);
            done({
                projected: [(p.x + 1) * 240, (1 - p.y) * 135],
                expected: [gs.marie.x - gs.cameras.main.scrollX, gs.marie.y],
                models: [gs.bottle, gs.collectibles.getChildren()[0], gs.capybaras.getChildren()[0], gs.marie].map(o => !!world.panels.get(o).model),
                triangles: world.renderer.info.render.triangles,
                hidden2D: !gs.marie.visible && !gs.backdrop.visible,
            });
        }), 200));
    }));
    s.projected.forEach((v, i) => assert.ok(Math.abs(v - s.expected[i]) < 0.5, `painel em ${s.projected}, sprite em ${s.expected}`));
    assert.deepEqual(s.models, [true, true, false, false], 'garrafa e bloco são modelos 3D; capivara e Marie seguem em imagem');
    assert.ok(s.triangles < 250000, `cena pesada demais para celular: ${s.triangles} triângulos`);
    assert.ok(s.hidden2D, 'o desenho 2D deve ficar escondido');
};

test('partida em 2D: fase 1, pergunta, fase 2 e vitória, sem baixar o Three.js', () => withGame({ view: '2d' }, async (g) => {
    await g.page.keyboard.press('Space');
    await g.waitScene('GameScene');
    await openQuiz(g);
    await g.page.waitForTimeout(200);
    await g.page.keyboard.press(String(1 + await g.game(() => window.__game.scene.getScene('QuizScene').correta)));
    await g.page.keyboard.press('Enter');
    await g.page.waitForFunction(() => !window.__game.scene.isActive('QuizScene') && window.__game.scene.isActive('GameScene'));
    assert.equal(await g.game(() => window.__game.scene.getScene('GameScene').score), 500);

    const reachBottle = () => g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.onReachBottle(gs.marie, gs.bottle); });
    await reachBottle();
    await g.page.waitForFunction(() => window.__game.scene.getScene('GameScene').level === 2 && window.__game.scene.isActive('GameScene'), null, { timeout: 5000 });
    assert.equal(await g.game(() => window.__game.scene.getScene('GameScene').score), 500, 'os pontos passam para a fase 2');
    await g.page.waitForTimeout(200);
    await reachBottle();
    await g.waitScene('WinScene');
    assert.equal(await g.game(() => performance.getEntriesByType('resource').filter(r => /three-|world3d/.test(r.name)).length), 0);
    assert.deepEqual(g.errors, []);
}));

test('pergunta: botões soltos enquanto ela está aberta não ficam presos', () => withGame({ view: '2d' }, async (g) => {
    await g.startPhase(1);
    await g.game(() => {
        const gs = window.__game.scene.getScene('GameScene');
        gs._touchBtns.forEach((b, i) => b.btn.emit('pointerdown', { id: i + 1 }));
    });
    assert.equal(await g.game(() => window.__game.scene.getScene('GameScene').btnJump), true);
    await openQuiz(g);
    await g.game(() => { const q = window.__game.scene.getScene('QuizScene'); q._responder(0); q._fechar(); });
    assert.deepEqual(await g.game(() => {
        const gs = window.__game.scene.getScene('GameScene');
        return [gs.btnLeft, gs.btnRight, gs.btnJump, ...gs._touchBtns.map(b => b.pointerId)];
    }), [false, false, false, null, null, null]);
    assert.deepEqual(g.errors, []);
}));

test('fim de partida: tecla segurada não pula a tela, e o placar não acumula ouvintes', () => withGame({ view: '2d' }, async (g) => {
    const listeners = () => g.game(() => window.__game.scene.getScene('GameScene').events.listenerCount('scoreChanged'));
    await g.startPhase(1);
    const before = await listeners();
    await g.game(() => window.__game.scene.getScene('GameScene').triggerGameOver());
    await g.waitScene('GameOverScene');
    for (let i = 0; i < 35; i++) { await g.page.keyboard.down('ArrowRight'); await g.page.waitForTimeout(50); }
    assert.equal(await g.game(() => window.__game.scene.isActive('GameOverScene')), true, 'a tela de fim continua');
    await g.page.keyboard.up('ArrowRight');
    await g.page.keyboard.press('ArrowRight');
    await g.waitScene('HUDScene');
    assert.equal(await listeners(), before);
    assert.deepEqual(g.errors, []);
}));

test('armazenamento bloqueado: o jogo abre e o recorde vale na sessão', () => withGame({
    view: '2d', init: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqueado', 'SecurityError'); } }),
}, async (g) => {
    assert.deepEqual(await g.game(() => [window.HighScore.check(500), window.HighScore.get()]), [true, 500]);
    assert.deepEqual(g.errors, []);
}));

test('ritmo: em aparelho limitado a 30 quadros por segundo o jogo não anda em câmera lenta', () => withGame({ view: '2d' }, async (g) => {
    const frame = await g.game(() => {
        const loop = window.__game.loop;
        window.dispatchEvent(new Event('blur'));        // sem foco, o Phaser prenderia o tempo do quadro em 16,7 ms
        let delta;
        for (let i = 0; i < 40; i++) delta = loop.smoothDelta(1000 / 30);
        return delta;
    });
    assert.ok(Math.abs(frame - 1000 / 30) < 0.5, `cada quadro valeu ${frame} ms`);

    // A câmera precisa alcançar o jogador no mesmo tempo, com qualquer número de quadros
    await g.startPhase(1);
    const travel = (fps) => g.game((n) => {
        const game = window.__game, gs = game.scene.getScene('GameScene'), cam = gs.cameras.main;
        game.loop.sleep();
        gs.marie.setPosition(700, gs.marie.y);
        cam.scrollX = 300;
        for (let i = 0; i < n / 5; i++) game.step(performance.now(), 1000 / n);
        return cam.scrollX - 300;
    }, fps);
    const [slow, fast] = [await travel(30), await travel(60)];
    assert.ok(fast > 50 && Math.abs(slow - fast) < 6, `em 0,2 s a câmera andou ${slow} px a 30 quadros e ${fast} px a 60`);
}));

test('música: ligada por padrão, o botão desliga e é lembrado, e cada fase toca o seu arranjo', () => withGame({ view: '2d' }, async (g) => {
    const click = async () => {
        await g.page.mouse.click(...await g.game(() => {
            const zone = window.__game.scene.getScene('TitleScene').musicZone, r = window.__game.canvas.getBoundingClientRect();
            return [r.left + zone.x * r.width / 480, r.top + zone.y * r.height / 270];
        }));
    };
    const playing = () => g.game(() => window.GameMusic.playing);
    const sounding = (year) => g.page.waitForFunction(y => (window.GameMusic.playing || '').includes(y), year, { timeout: 8000 });
    // Ligada por padrão: basta o primeiro toque em qualquer lugar
    await g.page.mouse.click(480, 200);
    await sounding('1926');
    await click();
    await g.page.waitForFunction(() => window.GameMusic.playing === null, null, { timeout: 2000 });
    await g.page.reload();
    await g.waitScene('TitleScene');
    assert.deepEqual([await g.game(() => window.GameMusic.on), await playing(), await g.game(() => performance.getEntriesByType('resource').filter(r => r.name.endsWith('.mp3')).length)], [false, null, 0], 'quem desligou continua sem música e não baixa o arquivo');

    await click();
    await g.startPhase(1);
    await sounding('1926');
    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.onReachBottle(gs.marie, gs.bottle); });
    await sounding('2026');
    assert.deepEqual(g.errors.filter(e => !/requisição falhou.*mp3/.test(e)), []);       // trocar de música cancela o download da anterior
}));

test('visual 3D: o botão troca na hora e as duas fases acompanham a partida', () => withGame({}, async (g) => {
    await g.page.waitForFunction(() => window.View3D.world && window.View3D.world.frames > 1, null, { timeout: 20000 });
    const clickVisual = async () => {
        const at = await g.game(() => {
            const zone = window.__game.scene.getScene('TitleScene').viewZone, r = window.__game.canvas.getBoundingClientRect();
            return [r.left + zone.x * r.width / 480, r.top + zone.y * r.height / 270];
        });
        await g.page.mouse.click(...at);
        await g.page.waitForTimeout(120);
    };
    assert.equal(await g.host(), 'TitleScene');
    await clickVisual();
    assert.equal(await g.host(), null);
    assert.ok(await g.game(() => window.__game.scene.getScene('TitleScene').backdrop.visible), 'o fundo 2D deve voltar');
    await clickVisual();
    assert.equal(await g.host(), 'TitleScene');

    await g.startPhase(1);
    await checkPhase(g);
    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.onReachBottle(gs.marie, gs.bottle); });
    await g.page.waitForFunction(() => window.__game.scene.getScene('GameScene').level === 2 && window.__game.scene.isActive('GameScene'), null, { timeout: 8000 });
    await checkPhase(g);

    // A pergunta abre por cima, e errar devolve à partida em 3D
    await openQuiz(g);
    await g.page.waitForTimeout(200);
    await g.page.keyboard.press('Escape');
    await g.page.keyboard.press('Enter');
    await g.page.waitForFunction(() => !window.__game.scene.isActive('QuizScene') && window.__game.scene.isActive('GameScene'));
    assert.equal(await g.host(), 'GameScene');

    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.invincible = false; gs.lives = 1; gs.loseLife(); });
    await g.waitScene('GameOverScene');
    assert.equal(await g.host(), 'GameOverScene');
    assert.deepEqual(g.errors, []);
}));

test('visual 3D: sem o Three.js, ou perdendo o contexto, o jogo segue em 2D', async () => {
    await withGame({ block: '**/three-*/**' }, async (g) => {
        await g.startPhase(2);
        await g.page.waitForTimeout(400);
        assert.ok(await g.game(() => !window.View3D.world && window.__game.scene.getScene('GameScene').backdrop.visible));
        assert.ok(g.errors.every(e => /three|ERR_FAILED/.test(e)), `só o download bloqueado pode falhar: ${g.errors}`);
    });
    await withGame({}, async (g) => {
        await g.page.waitForFunction(() => window.View3D.world, null, { timeout: 20000 });
        await g.startPhase(2);
        await g.page.waitForFunction(() => window.View3D.world.host && window.View3D.world.host.scene.key === 'GameScene' && window.View3D.world.frames > 2, null, { timeout: 20000 });
        await g.game(() => window.View3D.world.renderer.forceContextLoss());
        await g.page.waitForFunction(() => {
            const gs = window.__game.scene.getScene('GameScene');
            return gs.marie.visible && gs.backdrop.visible && window.__game.canvas.style.opacity === '';
        }, null, { timeout: 5000 });
    });
});
