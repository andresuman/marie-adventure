// Abre o jogo no Chromium (Playwright) coletando qualquer erro de página, console ou rede.
const { startServer } = require('./server');

// view: '3d' ou '2d'; block: padrão de URL cujo download deve falhar
async function openGame({ view = '3d', block } = {}) {
    const { chromium } = require('playwright');
    const server = await startServer();
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    page.on('pageerror', e => errors.push(`erro de página: ${e.message}`));
    // Avisos de GPU do Chromium sem placa de vídeo não são problema do jogo
    page.on('console', m => { if (m.type() === 'error' && !/GPU|WebGL/i.test(m.text())) errors.push(`console.error: ${m.text()}`); });
    page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
    page.on('requestfailed', r => errors.push(`requisição falhou: ${r.url()}`));

    // O script de analytics (Cloudflare) não pode depender da internet nem contar acessos de teste
    await page.route('**://*.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    // Sem acesso ao CDN (rede restrita), PHASER_FILE aponta para uma cópia local do phaser.min.js 3.60
    if (process.env.PHASER_FILE) await page.route('**/phaser@3.60.0/**', r => r.fulfill({ path: process.env.PHASER_FILE, contentType: 'application/javascript' }));
    if (block) await page.route(block, r => r.abort());
    await page.addInitScript(v => localStorage.setItem('marie-view', v), view);
    await page.goto(server.url);
    await page.waitForFunction(() => window.__game && window.__game.scene.isActive('TitleScene'), null, { timeout: 20000 });

    const waitScene = (key) => page.waitForFunction(k => window.__game.scene.isActive(k), key, { timeout: 15000 });
    return {
        page, errors, waitScene,
        game: (fn, arg) => page.evaluate(fn, arg),
        // Tela que está usando o mundo 3D agora (null = tela em 2D)
        host: () => page.evaluate(() => (window.View3D.world && window.View3D.world.host ? window.View3D.world.host.scene.key : null)),
        async startPhase(level) {
            await page.evaluate(n => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: n }), level);
            await waitScene('GameScene');
            await waitScene('HUDScene');
        },
        async close() { await browser.close(); await server.close(); },
    };
}

module.exports = { openGame };
