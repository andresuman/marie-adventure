// Tema do jogo: "Tardes em Lindóia", valsa lenta de Zequinha de Abreu (1880–1935), composta em homenagem à cidade.
// Transcrita nota a nota da partitura original para piano (Irmãos Vitale, 1930; Instituto Musica Brasilis). Só a música: a letra,
// de Pinto Martins, não é usada.
//
// Notação: cada compasso (3/4) é separado por "|" e soma 6 colcheias. "C5:3" = nota com duração de 3 colcheias (sem número = 1).
//   ~   prolonga a nota anterior (ligadura)      r   pausa      Ab4+C5   acorde
//   '   na melodia: nota sem a dobra uma oitava abaixo
//
// A mesma música em dois arranjos: bucólico na fase 1 (1926) e animado na fase 2 (2026). Ver ARRANGEMENTS.
(function () {
    const MM = window.MusicManager;
    if (!MM) return;

    const TRANSPOSE = 2;        // de Mi♭ para Fá maior, o tom dos efeitos sonoros do jogo (passagem limpa, acerto)

    const INTRO = {
        melody: `Bb4':3 Bb4 Ab4 G4 | Bb4':3 Bb4 Ab4 G4 | Bb4':6 | Bb5':4 r:2`,
        inner:  `Bb3+Eb4+G4:2 Eb4+G4:2 r:2 | Bb3+E4+G4:2 E4+G4:2 r:2 | Bb3+D4+Ab4:6 | Bb4+D5+Ab5:4 r:2`,
        bass:   `Eb2+Eb3:6 | E2+E3:6 | F2+F3 D2 F2 Ab2 D3 F3 | Bb3:4 r:2`,
        chords: `Eb | C7 | Bb7 | Bb7`,
        level:  [0.6, 0.65, 0.7, 0.75],
        slow:   { 2: [1, 1, 1.05, 1.15, 1.25, 1.35], 3: [1.45, 1.45, 1.45, 1.45, 1, 1] },
    };

    const A = {
        melody: `Bb4:3 C5 Eb5 D5 | C5:3 Bb4 Eb4 F4 | G4:6 | ~:6 | G4:2 F4:2 Eb4:2 | D4:2 Eb4:2 r D5 | C5:6 | ~:6
               | C5:3 D5 F5 D5 | C5:3 Ab4 G4 F4 | Ab4:6 | ~:6 | D4:2 F4:2 Ab4:2 | D5:2 F#4:2 r D5 | C5:6 | ~:6
               | Bb4:3 C5 Eb5 D5 | C5:3 Bb4 Eb4 F4 | G4:6 | ~:6 | E4:2 G4:2 Bb4:2 | Db5:2 C5:2 r G5 | G5:6 | F5:6
               | F5':2 Eb5':3 D5 | F5':2 Eb5':3 C5 | C5:4 Bb4:2 | ~ Bb4' G4' Eb4' C4' Bb3' | A3':3 C4' G4' F4' | Ab3':3 D4' G4' F4' | Eb4':6 | ~:2 r:4`,
        inner:  `r:2 Eb4+G4:2 r:2 | r:2 Eb4+G4:2 r:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:6 | r:6 | r:2 F4+Ab4:2 F4+Ab4:2 | r:2 F4+Ab4:2 F4+Ab4:2
               | r:2 F4+Ab4:2 r:2 | r:2 F4+Ab4:2 r:2 | r:2 D4+F4:2 D4+F4:2 | r:2 D4+F4:2 D4+F4:2 | r:6 | r:6 | r:2 Eb4+G4:2 Eb4+G4:2 | r:2 Eb4+G4:2 Eb4+G4:2
               | r:2 Eb4+G4:2 r:2 | r:2 Eb4+G4:2 r:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:6 | r:6 | r:2 Ab4+C5:2 Ab4+C5:2 | r:2 Ab4+C5:2 Ab4+C5:2
               | F4+Ab4+C5:2 Eb4+Ab4:3 r | F4+Ab4+C5:2 Eb4+Ab4:3 r | r:2 Eb4+G4:2 r:2 | r:6 | r:2 C4+Eb4:2 r:2 | r:2 D4+F4:2 r:2 | G3:2 G3+Bb3:4 | ~:2 r:4`,
        bass:   `Eb2+Eb3:6 | Bb1+Bb2:6 | Eb2:3 G2 Ab2 A2 | Bb2:2 A2 Ab2 G2 F2 | Eb2:6 | Bb1:4 E2:2 | F2:3 F2 F#2 G2 | Ab2:3 Ab2 G2 Gb2
               | F2:6 | Bb1:6 | F2:3 F2 F#2 G2 | Ab2:3 Ab2 G2 Gb2 | F2:6 | Bb1:4 r:2 | Eb2:3 G2 Ab2 A2 | Bb2:2 A2 Ab2 G2 F2
               | Eb2:6 | Bb1:6 | Eb2:3 G2 Ab2 A2 | Bb2 A2 Ab2 G2 Gb2 F2 | E2:6 | C2:6 | F1+F2:6 | Ab1+Ab2:6
               | F1+F2:6 | F#1+F#2:6 | G1+G2:6 | Bb1+Bb2:6 | C2+C3:6 | Bb1+Bb2:6 | Eb2+Eb3:4 Bb2:2 | Eb2:2 r:4`,
        chords: `Eb | Eb | Eb | Eb | Eb | Bb7:2 Eb:2 C7:2 | Fm | Fm | Fm | Bb7 | Bb7 | Bb7 | Bb7 | Bbaug | Eb | Eb | Eb | Eb | Eb | Eb | C7 | C7 | Fm | Fm | Fm | Ab | Eb | Eb | F7 | Bb7 | Eb | Eb`,
        level:  [[0, 0.7], [20, 0.78], [22, 0.88], [24, 1], [26, 0.85], [27, 0.7], [30, 0.62]],
        slow:   { 13: [1, 1, 1.05, 1.05, 3, 1.1], 30: 1.08, 31: 1.12 },          // fermata no meio da parte e respiro no fim
    };

    const B = {
        melody: `G4:6 | ~ Eb5 D5 C5 B4 Bb4 | Ab4:6 | ~ F5 E5 Eb5 D5 C5 | B4:6 | ~ G5 Gb5 F5 Eb5 D5 | C5:6 | G4:6
               | Eb5:2 C5:2 G4:2 | Eb4:2 C4:2 r C#4 | D4:6 | ~:6 | D5:2 B4:2 G4:2 | F4:2 D4:2 r C4 | G4:6 | ~:6
               | G4:6 | ~ Eb5 D5 C5 B4 Bb4 | Ab4:6 | ~ F5 E5 Eb5 D5 C5 | B4:6 | ~ G5 Gb5 F5 Eb5 D5 | C5:6 | ~ C4' D4' Eb4' D4' C4'
               | Ab4:6 | ~ D4' Eb4' F4' Eb4' D4' | G4:6 | ~ G4 A4 B4 C5 D5 | Eb5:6 | D5:4 Eb5:2 | C5 Eb4' G4' C5' Eb5' G5' | C6':2 r:4`,
        inner:  `r:2 C4+Eb4:2 C4+Eb4:2 | r:6 | r:2 C4+F4:2 C4+F4:2 | r:6 | r:2 D4+G4:2 D4+G4:2 | r:6 | r:2 Eb4+G4:2 Eb4+G4:2 | r:2 C4+Eb4:2 C4+Eb4:2
               | r:6 | r:6 | r:2 F3+B3:2 F3+B3:2 | r:2 F3+B3:2 F3+B3:2 | r:6 | r:6 | r:2 C4+Eb4:2 C4+Eb4:2 | r:2 C4+Eb4:2 C4+Eb4:2
               | r:2 C4+Eb4:2 C4+Eb4:2 | r:6 | r:2 C4+F4:2 C4+F4:2 | r:6 | r:2 D4+G4:2 D4+G4:2 | r:6 | r:2 Eb4+G4:2 Eb4+G4:2 | r:6
               | r:2 C4+F4:2 C4+F4:2 | r:6 | r:2 C4+Eb4:2 C4+Eb4:2 | r:6 | r:2 F#4+C5:2 F#4+C5:2 | r:2 F4+B4:2 r:2 | r:6 | r:6`,
        bass:   `C2+C3:6 | Eb2+Eb3:4 E2+E3:2 | F2+F3:6 | F1+F2:4 F#1+F#2:2 | G1+G2:6 | B1+B2:6 | C2+C3:6 | Eb2+Eb3:6
               | C2+C3:6 | G2:4 Eb2:2 | D2:6 | G1+G2:6 | D2:6 | G2:6 | C2:3 Eb2 F2 F#2 | G2:2 Gb2 F2 Eb2 D2
               | C2:6 | Eb2+Eb3:4 E2+E3:2 | F2+F3:6 | F1+F2:4 F#1+F#2:2 | G1+G2:6 | B1+B2:6 | C2+C3:6 | Eb2+Eb3:6
               | F2+F3:6 | Ab1+Ab2:6 | G1+G2:6 | C2+C3:6 | D2+D3:6 | G1+G2:6 | C2+C3:2 G2:2 Eb2:2 | C2:2 r:4`,
        chords: `Cm | Cm:4 C:2 | Fm | Fm:4 D7:2 | G | G7 | Cm | Cm | Cm | Cm:4 Eb7:2 | G7 | G7 | G7 | G7 | Cm | Cm | Cm | Cm:4 C:2 | Fm | Fm:4 D7:2 | G | G7 | Cm | Cm | Fm | Ddim | Cm | Cm | D7 | G7:4 Gaug:2 | Cm | Cm`,
        level:  [[0, 0.82], [8, 0.68], [16, 0.98], [23, 0.7], [27, 0.8], [30, 0.72]],
        slow:   { 29: 1.08, 31: 1.15 },
    };

    // Posição de cada acorde no arranjo de 2026. Em `chords`, "Cm:4 C:2" troca de acorde dentro do compasso, junto com o baixo
    const VOICINGS = {
        Eb: 'Bb3+Eb4+G4', Cm: 'C4+Eb4+G4', Fm: 'Ab3+C4+F4', Ab: 'Ab3+C4+Eb4', C: 'C4+E4+G4', G: 'B3+D4+G4', Ddim: 'Ab3+D4+F4',
        Bb7: 'Ab3+D4+F4', C7: 'Bb3+E4+G4', F7: 'A3+C4+Eb4', G7: 'B3+D4+F4', D7: 'A3+C4+F#4', Eb7: 'Bb3+C#4+G4',
        Bbaug: 'Ab3+D4+F#4', Gaug: 'B3+Eb4+F4',
    };

    // Introdução e as duas primeiras partes; o Trio da partitura fica de fora, porque cada fase dura 1 minuto.
    // `solo`: sopro que canta junto com o piano a partir do compasso `from`. `full`: compasso em que entram as cordas e a flauta
    // uma oitava acima, para o arranjo de 2026 crescer
    const ARRANGEMENTS = {
        'tema-1926': {
            bpm: 100,
            form: [{ part: INTRO }, { part: A, solo: 'flute', from: 8 }, { part: B, solo: 'clarinet', from: 0 }],
        },
        'tema-2026': {
            bpm: 152, modern: true,       // andamento firme (sem `slow`), com bateria, baixo pulsante, cavaquinho e cordas
            form: [{ part: INTRO }, { part: A, solo: 'flute', from: 0, full: 16 }, { part: B, solo: 'clarinet', from: 0, full: 0 }],
        },
    };
    const THEMES = { 1: 'tema-1926', 2: 'tema-2026' };       // fase → arranjo

    const EIGHTHS = 6;

    // "C5:3 D5 | ..." → [{ bar, at, len, notes, single }], com as posições em colcheias
    function parse(text) {
        const events = [];
        text.split('|').forEach((bar, n) => {
            let at = 0;
            bar.trim().split(/\s+/).forEach(token => {
                const [name, len = '1'] = token.split(':'), length = Number(len);
                if (name === '~') events[events.length - 1].len += length;
                else if (name !== 'r') events.push({ bar: n, at, len: length, notes: name.replace("'", '').split('+'), single: name.endsWith("'") });
                at += length;
            });
            if (at !== EIGHTHS) throw new Error(`Tema: compasso ${n + 1} soma ${at} colcheias`);
        });
        return events;
    }

    function arrange({ bpm, form, modern }) {
        const parts = { piano: [], bass: [], flute: [], clarinet: [], cavaquinho: [], strings: [], drums: [] };
        const eighth = 60 / bpm / 2;
        let clock = modern ? 0 : 0.1;        // lugar para o arpejo do primeiro acorde
        form.forEach(({ part, solo, from, full = Infinity }) => {
            const chords = part.chords.split('|').map(c => c.trim()), bars = chords.length;
            // Início de cada compasso em segundos: no arranjo de 1926 alguns são alongados (fermata, rallentando), por inteiro ou
            // colcheia por colcheia
            const starts = [clock];
            const stretch = [];
            for (let n = 0; n < bars; n++) {
                const s = (!modern && part.slow[n]) || 1;
                stretch.push(Array.isArray(s) ? s : Array(EIGHTHS).fill(s));
                starts.push(starts[n] + eighth * stretch[n].reduce((a, b) => a + b));
            }
            const time = (bar, at) => {
                const n = Math.min(bar + Math.floor(at / EIGHTHS), bars), rest = at - (n - bar) * EIGHTHS;
                if (n === bars) return starts[bars];
                return stretch[n].reduce((t, s, i) => t + s * eighth * Math.max(0, Math.min(1, rest - i)), starts[n]);
            };
            const level = (bar) => {
                const value = Array.isArray(part.level[0]) ? part.level.filter(([first]) => first <= bar).pop()[1] : part.level[bar];
                return modern ? 0.45 + value * 0.5 : value;         // contraste menor: a batida pede volume mais constante
            };
            const add = (name, e, velocity, shift = 0) => e.notes.forEach((note, i) => {
                const roll = !modern && e.notes.length > 2 ? (i - e.notes.length) * 0.032 : 0;      // acorde de três notas ou mais sobe em arpejo até a melodia, que cai no tempo
                const at = time(e.bar, e.at);
                parts[name].push({ midi: MM.noteToMidi(note) + TRANSPOSE + shift, at: at + roll, length: time(e.bar, e.at + e.len) - at - roll, velocity: velocity * level(e.bar) });
            });

            parse(part.melody).forEach(e => {
                const joined = solo && e.bar >= from;
                add('piano', e, joined ? 0.62 : 0.95);
                if (!e.single) add('piano', e, joined ? 0.3 : 0.42, -12);
                if (joined) add(solo, e, 0.9);
                if (e.bar >= full && MM.noteToMidi(e.notes[0]) < 82) add('flute', e, 0.32, 12);      // mais agudo que isso fica estridente
            });
            if (modern) addBand(part, chords, full, add, (hit, bar, at, velocity) => parts.drums.push({ hit, at: time(bar, at), length: 0.2, velocity }));
            else {
                parse(part.inner).forEach(e => add('piano', e, 0.32));
                parse(part.bass).forEach(e => add('bass', e, 0.7));
            }
            clock = starts[bars];
        });
        return { seconds: clock, parts };
    }

    // Base do arranjo de 2026
    function addBand(part, chords, full, add, drum) {
        // Baixo: onde a partitura segura uma nota no compasso inteiro, ela vira um salto de oitava; onde o baixo caminha, caminha igual
        parse(part.bass).forEach(e => {
            const low = e.notes[0], single = { ...e, notes: [low] }, up = e.notes.length > 1 || e.len === EIGHTHS ? 12 : 0;
            if (e.len < EIGHTHS) {
                add('bass', single, 0.62);
                if (e.notes.length > 1) add('bass', { ...e, notes: [e.notes[1]] }, 0.35);
                return;
            }
            add('bass', { ...single, len: 2.6 }, 0.66);
            add('bass', { ...single, at: 3, len: 1.6 }, 0.48, up);
            add('bass', { ...single, at: 5, len: 0.8 }, 0.44, up);
        });
        chords.forEach((text, bar) => {
            const spans = [];
            text.split(/\s+/).forEach(token => {
                const [chord, len = EIGHTHS] = token.split(':'), at = spans.reduce((sum, s) => sum + s.len, 0);
                spans.push({ bar, at, len: Number(len), notes: VOICINGS[chord].split('+') });
            });
            if (bar >= full) spans.forEach(span => add('strings', span, 0.5));
            // Cavaquinho: dois desenhos que se alternam, com as cordas tocadas uma logo depois da outra
            (bar % 2 ? [[2, 0.5], [3, 0.3], [5, 0.5]] : [[2, 0.55], [4, 0.5], [5, 0.26]]).forEach(([at, v]) =>
                spans.filter(s => s.at <= at).pop().notes.forEach((note, i) =>
                    add('cavaquinho', { bar, at: at + (at % 2 ? 2 - i : i) * 0.05, len: 0.8, notes: [note] }, v, 12)));
            [0.5, 0.24, 0.42, 0.28, 0.46, 0.3].forEach((v, at) => drum('shaker', bar, at + (at % 2) * 0.05, v));
            if (part === INTRO && bar < 2) return;            // a batida entra no meio da introdução
            drum('kick', bar, 0, 0.9);
            if (bar % 2) drum('kick', bar, 3, 0.55);
            drum('snare', bar, 2, 0.25);
            drum('snare', bar, 4, 0.6);
            if (bar % 8 === 7) [[3, 0.35], [4.5, 0.35], [5, 0.5], [5.5, 0.6]].forEach(([at, v]) => drum('snare', bar, at, v));     // virada no fim da frase
        });
    }

    Object.keys(ARRANGEMENTS).forEach(key => MM.registerSong(key, arrange(ARRANGEMENTS[key])));

    // Música do jogo: ligada por padrão, com a escolha do jogador guardada no navegador
    const KEY = 'marie-music';
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}     // sem storage (Safari privado), vale o padrão

    window.GameMusic = {
        get on() { return on; },

        // Toca o arranjo da fase, se a música estiver ligada. Se ele já estiver tocando, continua de onde está
        play(level) {
            if (!on) return;
            try { MM.play(THEMES[level]); } catch (e) {}       // sem áudio no aparelho, o jogo segue em silêncio
        },

        toggle(level) {
            on = !on;
            try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
            if (on) this.play(level);
            else MM.stop();
        },
    };
})();
