// Tema do jogo: "Tardes em Lindóia", valsa lenta de Zequinha de Abreu (1880–1935), composta em homenagem à cidade.
// Transcrita nota a nota da partitura original para piano (Irmãos Vitale, 1930; Instituto Musica Brasilis). Só a música: a letra,
// de Pinto Martins, não é usada.
//
// Notação: cada compasso (3/4) é separado por "|" e soma 6 colcheias. "C5:3" = nota com duração de 3 colcheias (sem número = 1).
//   ~   prolonga a nota anterior (ligadura)      r   pausa      Ab4+C5   acorde
//   '   na melodia: nota sem a dobra uma oitava abaixo
(function () {
    const MM = window.MusicManager;
    if (!MM) return;

    const BPM = 112;            // mais andante que o original, para acompanhar a corrida
    const TRANSPOSE = 2;        // de Mi♭ para Fá maior, o tom dos efeitos sonoros do jogo (passagem limpa, acerto)

    const INTRO = {
        melody: `Bb4:3 Bb4 Ab4 G4 | Bb4:3 Bb4 Ab4 G4 | Bb4:6 | Bb5':4 r:2`,
        inner:  `Bb3+Eb4+G4:2 Eb4+G4:2 r:2 | Bb3+E4+G4:2 E4+G4:2 r:2 | Bb3+D4+Ab4:6 | Bb4+D5+Ab5:4 r:2`,
        bass:   `Eb2+Eb3:6 | E2+E3:6 | F2+F3 D2 F2 Ab2 D3 F3 | Bb3:4 r:2`,
        level:  [0.6, 0.65, 0.7, 0.75],
        slow:   { 0: 1.15, 1: 1.15, 2: 1.3, 3: 1.35 },
    };

    const A = {
        melody: `Bb4:3 C5 Eb5 D5 | C5:3 Bb4 Eb4 F4 | G4:6 | ~:6 | G4:2 F4:2 Eb4:2 | D4:2 Eb4:2 r D5 | C5:6 | ~:6
               | C5:3 D5 F5 D5 | C5:3 Ab4 G4 F4 | Ab4:6 | ~:6 | D4:2 F4:2 Ab4:2 | D5:2 F#4:2 r D5 | C5:6 | ~:6
               | Bb4:3 C5 Eb5 D5 | C5:3 Bb4 Eb4 F4 | G4:6 | ~:6 | E4:2 G4:2 Bb4:2 | Db5:2 C5:2 r G5 | G5:6 | F5:6
               | F5:2 Eb5:3 D5 | F5:2 Eb5:3 C5 | C5:4 Bb4:2 | ~ Bb4' G4' Eb4' C4' Bb3' | A3':3 C4' G4' F4' | Ab3':3 D4' G4' F4' | Eb4:6 | ~:2 r:4`,
        inner:  `r:2 Eb4+G4:2 r:2 | r:2 Eb4+G4:2 r:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:6 | r:6 | r:2 F4+Ab4:2 F4+Ab4:2 | r:2 F4+Ab4:2 F4+Ab4:2
               | r:2 F4+Ab4:2 r:2 | r:2 F4+Ab4:2 r:2 | r:2 D4+F4:2 D4+F4:2 | r:2 D4+F4:2 D4+F4:2 | r:6 | r:6 | r:2 Eb4+G4:2 Eb4+G4:2 | r:2 Eb4+G4:2 Eb4+G4:2
               | r:2 Eb4+G4:2 r:2 | r:2 Eb4+G4:2 r:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:2 Bb3+Eb4:2 Bb3+Eb4:2 | r:6 | r:6 | r:2 Ab4+C5:2 Ab4+C5:2 | r:2 Ab4+C5:2 Ab4+C5:2
               | F4+Ab4+C5:2 Eb4+Ab4:3 r | F4+Ab4+C5:2 Eb4+Ab4:3 r | r:2 Eb4+G4:2 r:2 | r:6 | r:2 C4+Eb4:2 r:2 | r:2 D4+F4:2 r:2 | r:2 Bb3:4 | Bb3:2 r:4`,
        bass:   `Eb2+Eb3:6 | Bb1+Bb2:6 | Eb2:3 G2 Ab2 A2 | Bb2:2 A2 Ab2 G2 F2 | Eb2:6 | Bb1:4 E2:2 | F2:3 F2 F#2 G2 | Ab2:3 Ab2 G2 Gb2
               | F2:6 | Bb1:6 | F2:3 F2 F#2 G2 | Ab2:3 Ab2 G2 Gb2 | F2:6 | Bb1:4 r:2 | Eb2:3 G2 Ab2 A2 | Bb2:2 A2 Ab2 G2 F2
               | Eb2:6 | Bb1:6 | Eb2:3 G2 Ab2 A2 | Bb2 A2 Ab2 G2 Gb2 F2 | E2:6 | C2:6 | F1+F2:6 | Ab1+Ab2:6
               | F1+F2:6 | F#1+F#2:6 | G1+G2:6 | Bb1+Bb2:6 | C2+C3:6 | Bb1+Bb2:6 | Eb2+Eb3:4 Bb2:2 | Eb2:2 r:4`,
        level:  [[0, 0.7], [20, 0.78], [22, 0.88], [24, 1], [26, 0.85], [27, 0.7], [30, 0.62]],
        slow:   { 13: 1.22, 30: 1.08, 31: 1.12 },          // fermata no meio da parte e respiro no fim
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
        level:  [[0, 0.82], [8, 0.68], [16, 0.98], [23, 0.7], [27, 0.8], [30, 0.72]],
        slow:   { 29: 1.08, 31: 1.15 },
    };

    // Introdução e as duas primeiras partes (a partitura ainda tem um Trio): perto de 50 s cada, uma para cada fase de 1 minuto.
    // O sopro `solo` canta junto com o piano a partir do compasso `from`
    const FORM = [
        { part: INTRO },
        { part: A, solo: 'flute', from: 16 },
        { part: B, solo: 'clarinet', from: 0 },
    ];

    const EIGHTHS = 6, EIGHTH = 60 / BPM / 2;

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

    const parts = { piano: [], bass: [], flute: [], clarinet: [] };
    let clock = 0;
    FORM.forEach(({ part, solo, from }) => {
        const bars = part.melody.split('|').length;
        // Início de cada compasso em segundos: alguns são alongados (fermata, rallentando)
        const starts = [clock];
        for (let n = 0; n < bars; n++) starts.push(starts[n] + EIGHTHS * EIGHTH * (part.slow[n] || 1));
        const time = (bar, at) => {
            const n = Math.min(bar + Math.floor(at / EIGHTHS), bars), rest = at - (n - bar) * EIGHTHS;
            return n === bars ? starts[bars] : starts[n] + (starts[n + 1] - starts[n]) * rest / EIGHTHS;
        };
        const level = (bar) => (Array.isArray(part.level[0]) ? part.level.filter(([from]) => from <= bar).pop()[1] : part.level[bar]);
        const add = (list, e, velocity, shift = 0) => e.notes.forEach((note, i) => {
            const roll = e.notes.length > 2 ? i * 0.032 : 0;        // acorde de três notas ou mais é arpejado, como na partitura
            const at = time(e.bar, e.at);
            list.push({ midi: MM.noteToMidi(note) + TRANSPOSE + shift, at: at + roll, length: time(e.bar, e.at + e.len) - at - roll, velocity: velocity * level(e.bar) });
        });

        parse(part.melody).forEach(e => {
            const joined = solo && e.bar >= from;
            add(parts.piano, e, joined ? 0.62 : 0.95);
            if (!e.single) add(parts.piano, e, joined ? 0.3 : 0.42, -12);
            if (joined) add(parts[solo], e, 0.9);
        });
        parse(part.inner).forEach(e => add(parts.piano, e, 0.4));
        parse(part.bass).forEach(e => add(parts.bass, e, 0.7));
        clock = starts[bars];
    });

    MM.registerSong('game-theme', { seconds: clock, parts });
})();
