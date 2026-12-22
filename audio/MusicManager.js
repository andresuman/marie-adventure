// Gerenciador de música via WebAudio puro (sem arquivos externos): um pequeno conjunto, com piano, baixo, flauta,
// clarinete, cavaquinho, cordas e bateria.
// Expõe: window.MusicManager
//
// Música registrada: { seconds, parts: { piano: [{ midi, at, length, velocity }], bass: [...], ..., drums: [{ hit, at, length, velocity }] } },
// com tempos em segundos. As notas são criadas aos poucos, à medida que tocam: agendar minutos de música de uma vez pesaria no celular.
(function () {
    const AHEAD = 1.5;          // quantos segundos ficam agendados à frente...
    const TICK = 600;           // ...e de quanto em quanto tempo (ms) se agenda mais

    function noteToMidi(note) {
        // Exemplos: C4 (dó central = 60), F#5, Bb3
        const m = /^([A-G])([#b]?)(-?\d+)$/.exec(note);
        if (!m) throw new Error(`Nota inválida: ${note}`);
        return (parseInt(m[3], 10) + 1) * 12 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + ({ '#': 1, b: -1 }[m[2]] || 0);
    }

    const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    // Força de cada harmônico (o primeiro é a própria nota): é o que dá o timbre
    const HARMONICS = {
        piano:    [1, 0.52, 0.34, 0.2, 0.13, 0.09, 0.05, 0.04, 0.02],
        bass:     [1, 0.8, 0.7, 0.5, 0.35, 0.22, 0.12, 0.06],
        flute:    [1, 0.3, 0.09, 0.03, 0.01],
        clarinet: [1, 0.05, 0.5, 0.06, 0.26, 0.05, 0.12, 0.02, 0.05],
        cavaquinho: [1, 0.7, 0.55, 0.4, 0.3, 0.22, 0.16, 0.1],
        strings:  [1, 0.5, 0.33, 0.22, 0.14, 0.08],
    };
    // Instrumentos de corda batida ou dedilhada, com a duração relativa do som; os demais sustentam a nota
    const STRUCK = { piano: 1, bass: 1, cavaquinho: 0.22 };
    // Volume de cada instrumento e posição entre as caixas (-1 esquerda, 1 direita)
    const MIX = {
        piano: [0.42, -0.12], bass: [0.5, 0], flute: [0.23, 0.28], clarinet: [0.2, 0.25],
        cavaquinho: [0.34, -0.4], strings: [0.12, 0.35], drums: [0.72, 0],
    };

    // Mesa de som: um canal por instrumento, um pouco de eco de sala e um limitador no fim
    function createDesk(ac, volume) {
        const master = ac.createGain(), limiter = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain();
        master.gain.value = volume;
        limiter.threshold.value = -10; limiter.ratio.value = 6;
        const length = Math.floor(ac.sampleRate * 1.3), echo = ac.createBuffer(2, length, ac.sampleRate);
        for (let c = 0; c < 2; c++) {
            const data = echo.getChannelData(c);
            for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2);
        }
        room.buffer = echo;
        wet.gain.value = 0.8;
        room.connect(wet); wet.connect(master);
        master.connect(limiter); limiter.connect(ac.destination);

        const desk = { master, channels: {}, waves: {} };
        Object.keys(MIX).forEach(name => {
            const [gain, pan] = MIX[name], channel = ac.createGain();
            channel.gain.value = gain;
            let out = channel;
            if (ac.createStereoPanner) {           // não existe no Safari antigo: lá fica tudo no centro
                out = ac.createStereoPanner();
                out.pan.value = pan;
                channel.connect(out);
            }
            out.connect(master);
            if (name !== 'bass' && name !== 'drums') out.connect(room);      // eco no grave embola
            desk.channels[name] = channel;
            if (!HARMONICS[name]) return;           // bateria
            const real = new Float32Array(HARMONICS[name].length + 1), imag = new Float32Array(real.length);
            HARMONICS[name].forEach((h, i) => { imag[i + 1] = h; });
            desk.waves[name] = ac.createPeriodicWave(real, imag);
        });
        // Chiado de 1 s, matéria-prima da caixa e do chocalho
        desk.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const hiss = desk.noise.getChannelData(0);
        for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
        return desk;
    }

    function playDrum(ac, desk, { hit, velocity }, when) {
        const gain = ac.createGain();
        let source, last = gain;
        const fade = (peak, time) => {
            gain.gain.setValueAtTime(peak * velocity, when);
            gain.gain.exponentialRampToValueAtTime(0.0001, when + time);
            return when + time;
        };
        let end;
        if (hit === 'kick') {
            source = ac.createOscillator();
            // Começa agudo: o alto-falante do celular não reproduz o grave, e é essa batida inicial que se ouve nele
            source.frequency.setValueAtTime(360, when);
            source.frequency.exponentialRampToValueAtTime(55, when + 0.07);
            end = fade(1, 0.24);
        } else {
            // Vassourinha (médio) e chocalho (agudo e curto)
            const band = ac.createBiquadFilter();
            source = ac.createBufferSource();
            source.buffer = desk.noise;
            band.type = hit === 'snare' ? 'bandpass' : 'highpass';
            band.frequency.value = hit === 'snare' ? 2300 : 5500;
            band.Q.value = 0.6;
            band.connect(gain);
            last = band;
            end = fade(hit === 'snare' ? 2.2 : 1, hit === 'snare' ? 0.17 : 0.06);
        }
        source.connect(last); gain.connect(desk.channels.drums);
        // Cada batida usa um trecho diferente do chiado: repetir o mesmo soa como máquina
        if (source.buffer) source.start(when, Math.random() * 0.7);
        else source.start(when);
        source.stop(end);
        source._stopAt = end;
        source.onended = () => gain.disconnect();
        return [source];
    }

    // Toca uma nota e devolve os osciladores criados
    function playNote(ac, desk, name, note, when) {
        if (name === 'drums') return playDrum(ac, desk, note, when);
        const { midi, length, velocity } = note;
        const freq = midiToFreq(midi), gain = ac.createGain(), tone = ac.createBiquadFilter(), sources = [];
        const struck = STRUCK[name], soft = name === 'strings';
        const release = soft ? 0.14 : 0.04, end = when + length + (struck ? 0.4 : release * 5);
        const voice = (detune, level = 1) => {
            const o = ac.createOscillator();
            o.setPeriodicWave(desk.waves[name]);
            o.frequency.value = freq;
            o.detune.value = detune;
            if (level === 1) o.connect(tone);
            else {
                const g = ac.createGain();
                g.gain.value = level;
                o.connect(g); g.connect(tone);
            }
            o.start(when); o.stop(end);
            sources.push(o);
            return o;
        };
        tone.type = 'lowpass';
        gain.gain.setValueAtTime(0.0001, when);
        if (struck) {
            // Martelo: ataque imediato e brilhante, que escurece e some aos poucos. Notas graves duram mais
            const decay = Math.max(0.35, 1.5 - (midi - 36) * 0.018) * struck;
            tone.frequency.setValueAtTime(Math.min(9000, freq * (5 + velocity * 5)), when);
            tone.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2.2), when + 0.7);
            gain.gain.linearRampToValueAtTime(velocity, when + 0.006);
            gain.gain.setTargetAtTime(velocity * 0.12, when + 0.006, decay);
            gain.gain.setTargetAtTime(0.0001, when + length, 0.09);
            // A segunda corda, quase afinada, é bem mais fraca: com forças iguais as duas se anulam, e a nota longa some e volta
            voice(0);
            if (name === 'piano') voice(4, 0.2);
        } else {
            // Sopro e cordas: entram macios, sustentam e o sopro ganha vibrato nas notas longas
            tone.frequency.value = Math.min(7000, freq * 6);
            gain.gain.linearRampToValueAtTime(velocity * 0.85, when + (soft ? 0.16 : 0.05));
            gain.gain.linearRampToValueAtTime(velocity, when + Math.max(soft ? 0.2 : 0.08, length * 0.5));
            gain.gain.setTargetAtTime(0.0001, when + length - 0.02, release);
            const o = voice(soft ? -6 : 0);
            if (soft) voice(7, 0.5);
            else if (length > 0.6) {
                const vibrato = ac.createOscillator(), depth = ac.createGain();
                vibrato.frequency.value = 5.1;
                depth.gain.setValueAtTime(0, when + 0.25);
                depth.gain.linearRampToValueAtTime(name === 'clarinet' ? 5 : 11, when + 0.7);
                vibrato.connect(depth); depth.connect(o.detune);
                vibrato.start(when); vibrato.stop(end);
                sources.push(vibrato);
            }
        }
        tone.connect(gain); gain.connect(desk.channels[name]);
        sources.forEach(o => { o._stopAt = end; });
        sources[0].onended = () => gain.disconnect();
        return sources;
    }

    class _MusicManager {
        constructor() {
            this._songs = new Map();
            this._playingKey = null;
            this._timer = null;
            this._sources = [];
            this._volume = 0.18;        // fundo: abaixo dos efeitos sonoros do jogo
            this.noteToMidi = noteToMidi;
            this.createDesk = createDesk;       // separados para dar para gravar a música fora do jogo (OfflineAudioContext)
            this.playNote = playNote;
        }

        // Junta as partes em uma lista só, em ordem de tempo
        registerSong(key, { seconds, parts }) {
            const notes = Object.keys(parts).flatMap(name => parts[name].map(n => ({ ...n, name })));
            notes.sort((a, b) => a.at - b.at);
            this._songs.set(key, { seconds, notes });
        }

        song(key) {
            return this._songs.get(key);
        }

        isPlaying(key) {
            return this._playingKey === key;
        }

        play(key) {
            const song = this._songs.get(key);
            if (!song) throw new Error(`Song not registered: ${key}`);
            if (this._playingKey === key) return;

            this.stop();
            this._playingKey = key;
            if (!this._ac) this._listen(this._ac = new (window.AudioContext || window.webkitAudioContext)());

            // O navegador só libera o som depois de um toque ou tecla. Até lá o relógio do contexto fica parado: a música já fica
            // agendada e começa sozinha quando ele acordar
            this._desk = createDesk(this._ac, this._volume);
            this._start = this._ac.currentTime + 0.1;   // quando começou a volta atual
            this._next = 0;                             // próxima nota a agendar
            this._schedule(song);
            this._wake();
        }

        _wake() {
            if (this._playingKey && !document.hidden && this._ac.state !== 'running') this._ac.resume().catch(() => {});
        }

        _listen(ac) {
            // Celulares só aceitam alguns destes eventos como gesto, e o iOS volta a bloquear depois de uma ligação: tenta em todos
            ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, () => this._wake(), true));
            // Fora da tela (outra aba ou aplicativo) a música pausa, junto com o jogo
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) ac.suspend().catch(() => {});
                else this._wake();
            });
        }

        stop() {
            this._playingKey = null;
            clearTimeout(this._timer);
            if (!this._desk) return;
            // Baixa o volume antes de cortar, para não estalar. Notas já agendadas tocariam mesmo assim: é preciso cancelar uma a uma
            const now = this._ac.currentTime, { master } = this._desk;
            master.gain.setValueAtTime(this._volume, now);
            master.gain.linearRampToValueAtTime(0, now + 0.08);
            this._sources.forEach(o => { try { o.stop(now + 0.09); } catch (e) {} });
            setTimeout(() => master.disconnect(), 300);
            this._sources = [];
            this._desk = null;
        }

        _schedule(song) {
            const now = this._ac.currentTime;
            // Descarta o que já terminou, para a lista não crescer sem fim
            this._sources = this._sources.filter(o => o._stopAt > now);
            for (;;) {
                if (this._next >= song.notes.length) {
                    this._start += song.seconds;
                    this._next = 0;
                }
                const note = song.notes[this._next], when = this._start + note.at;
                if (when > now + AHEAD) break;
                // Se o navegador travar por um instante, nota que já passou é pulada
                if (when >= now) this._sources.push(...playNote(this._ac, this._desk, note.name, note, when));
                this._next++;
            }
            this._timer = setTimeout(() => this._schedule(song), TICK);
        }
    }

    window.MusicManager = new _MusicManager();
})();
