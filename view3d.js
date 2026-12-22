// Preferência de visual (3D, o padrão, ou 2D) e carga do mundo 3D.
// Quem escolhe 2D não baixa o Three.js; qualquer falha (sem WebGL2, sem rede, contexto perdido) deixa o jogo em 2D.
window.View3D = (function () {
    const KEY = 'marie-view';
    let memory = null;       // reserva quando o localStorage está bloqueado
    let supported = null;
    let world = null;
    let loading = null;

    function readStored() {
        try {
            return localStorage.getItem(KEY);
        } catch {
            return null;     // storage indisponível: vale o que está em memória
        }
    }

    function isSupported() {
        if (supported === null) {
            try {
                const gl = document.createElement('canvas').getContext('webgl2');
                supported = !!gl;
                // Devolve o contexto de teste: celulares limitam quantos podem existir ao mesmo tempo
                const ext = gl && gl.getExtension('WEBGL_lose_context');
                if (ext) ext.loseContext();
            } catch {
                supported = false;
            }
        }
        return supported;
    }

    function isEnabled() {
        return (memory || readStored() || '3d') === '3d' && isSupported();
    }

    function load() {
        if (!loading) {
            loading = import('./world3d/World3D.js')
                .then(m => { world = new m.World3D(); return world; })
                .catch(() => { loading = null; return null; });   // próxima partida tenta de novo
        }
        return loading;
    }

    // Se o módulo ainda estiver baixando, a tela começa em 2D e troca quando ele chegar (se ela ainda estiver
    // aberta e o jogador não tiver voltado para 2D nesse meio-tempo)
    function show(scene, attach) {
        if (!isEnabled()) return;
        if (world) { attach(world); return; }
        let ended = false;
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { ended = true; });
        load().then(w => { if (w && !ended && isEnabled()) attach(w); });
    }

    // Começa a baixar junto com o jogo, para a tela inicial já abrir em 3D
    if (isEnabled()) load();

    return {
        isSupported,
        isEnabled,
        load,
        get world() { return world; },

        setEnabled(on) {
            memory = on ? '3d' : '2d';
            try {
                localStorage.setItem(KEY, memory);
            } catch {
                // Sem persistência: a escolha vale só nesta sessão
            }
            if (on) load();
        },

        // Partida: chamado no fim de GameScene.create()
        attachGame(scene) {
            show(scene, w => w.attachGame(scene));
        },

        // Demais telas: a cidade em 3D no lugar do fundo 2D (opções em World3D.attachMenu)
        attachMenu(scene, options) {
            show(scene, w => w.attachMenu(scene, options));
        },

        // Volta a tela atual para o 2D sem sair dela
        backTo2D() {
            if (world) world.backTo2D();
        },
    };
})();
