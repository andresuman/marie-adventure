// Música do jogo: "Tardes em Lindóia", gravada em arquivo. Ligada por padrão, com a escolha do jogador guardada no navegador.
(function () {
    const KEY = 'marie-music';
    // Fase → arranjo: bucólico em 1926, animado em 2026. Gravados por tools/music/render.js
    const TRACKS = { 1: 'audio/tardes-em-lindoia-1926.mp3', 2: 'audio/tardes-em-lindoia-2026.mp3' };
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}     // sem storage (Safari privado), vale o padrão

    let player = null;

    // O navegador só libera som depois de um toque ou tecla: a primeira tentativa costuma falhar, e o próximo gesto tenta de novo
    function wake() {
        if (on && player && player.paused && !document.hidden) player.play().catch(() => {});
    }

    function createPlayer() {
        player = new Audio();
        player.loop = true;
        // iPhone: som de fundo, que respeita a chave de silencioso. Sem isto, um arquivo de áudio pode tocar mesmo com ela ligada
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        // Celulares só aceitam alguns destes eventos como gesto
        ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, wake, true));
        // Fora da tela (outra aba ou aplicativo) a música pausa, junto com o jogo
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) player.pause();
            else wake();
        });
    }

    window.GameMusic = {
        get on() { return on; },
        get player() { return player; },        // lido pelos testes

        // Toca o arranjo da fase, se a música estiver ligada. Se ele já estiver tocando, continua de onde está
        play(level) {
            if (!on) return;
            if (!player) createPlayer();
            // Sempre o mesmo player: o iPhone libera o som por elemento, e um novo exigiria outro toque
            if (player.getAttribute('src') !== TRACKS[level]) player.src = TRACKS[level];
            wake();
        },

        toggle(level) {
            on = !on;
            try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
            if (on) this.play(level);
            else if (player) player.pause();
        },
    };
})();
