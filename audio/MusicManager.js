// Gerenciador de música via WebAudio puro (sem arquivos externos): um pequeno conjunto de salão, com piano, baixo, flauta e clarinete.
// Expõe: window.MusicManager
//
// Música registrada: { seconds, parts: { piano: [{ midi, at, length, velocity }], bass: [...], flute: [...], clarinet: [...] } },
// com tempos em segundos. As notas são criadas aos poucos, à medida que tocam: agendar minutos de música de uma vez pesaria no celular.
(function () {
    const AHEAD = 2.5;          // quantos segundos ficam agendados à frente...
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
        bass:     [1, 0.6, 0.3, 0.14, 0.07, 0.03],
        flute:    [1, 0.3, 0.09, 0.03, 0.01],
        clarinet: [1, 0.05, 0.5, 0.06, 0.26, 0.05, 0.12, 0.02, 0.05],
    };
    // Volume de cada instrumento e posição entre as caixas (-1 esquerda, 1 direita)
    const MIX = { piano: [0.3, -0.12], bass: [0.34, 0], flute: [0.2, 0.28], clarinet: [0.17, 0.25] };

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
        wet.gain.value = 0.2;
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
            out.connect(master); out.connect(room);
            const real = new Float32Array(HARMONICS[name].length + 1), imag = new Float32Array(real.length);
            HARMONICS[name].forEach((h, i) => { imag[i + 1] = h; });
            desk.channels[name] = channel;
            desk.waves[name] = ac.createPeriodicWave(real, imag);
        });
        return desk;
    }

    // Toca uma nota e devolve os osciladores criados
    function playNote(ac, desk, name, { midi, length, velocity }, when) {
        const freq = midiToFreq(midi), gain = ac.createGain(), tone = ac.createBiquadFilter(), sources = [];
        const struck = name === 'piano' || name === 'bass';
        const end = when + length + (struck ? 0.35 : 0.09);
        const voice = (detune) => {
            const o = ac.createOscillator();
            o.setPeriodicWave(desk.waves[name]);
            o.frequency.value = freq;
            o.detune.value = detune;
            o.connect(tone);
            o.start(when); o.stop(end);
            sources.push(o);
            return o;
        };
        tone.type = 'lowpass';
        gain.gain.setValueAtTime(0.0001, when);
        if (struck) {
            // Martelo: ataque imediato e brilhante, que escurece e some aos poucos. Notas graves duram mais. Duas cordas quase afinadas
            const decay = Math.max(0.35, 1.5 - (midi - 36) * 0.018);
            tone.frequency.setValueAtTime(Math.min(9000, freq * (5 + velocity * 5)), when);
            tone.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2.2), when + 0.7);
            gain.gain.linearRampToValueAtTime(velocity, when + 0.006);
            gain.gain.setTargetAtTime(velocity * 0.12, when + 0.006, decay);
            gain.gain.setTargetAtTime(0.0001, when + length, 0.09);
            voice(-2.5); voice(2.5);
        } else {
            // Sopro: entra macio, sustenta e ganha vibrato nas notas longas
            tone.frequency.value = Math.min(7000, freq * 6);
            gain.gain.linearRampToValueAtTime(velocity * 0.85, when + 0.05);
            gain.gain.linearRampToValueAtTime(velocity, when + Math.max(0.08, length * 0.5));
            gain.gain.setTargetAtTime(0.0001, when + length - 0.02, 0.03);
            const o = voice(0);
            if (length > 0.6) {
                const vibrato = ac.createOscillator(), depth = ac.createGain();
                vibrato.frequency.value = 5.1;
                depth.gain.setValueAtTime(0, when + 0.25);
                depth.gain.linearRampToValueAtTime(11, when + 0.7);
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
            this._volume = 0.22;        // fundo: abaixo dos efeitos sonoros do jogo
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

        async play(key, opts) {
            const song = this._songs.get(key);
            if (!song) throw new Error(`Song not registered: ${key}`);
            if (this._playingKey === key) return;

            this.stop();
            this._playingKey = key;
            if (!this._ac) this._ac = new (window.AudioContext || window.webkitAudioContext)();

            // Política de autoplay: o resume pode precisar ser disparado por um gesto do usuário.
            try { if (this._ac.state === 'suspended') await this._ac.resume(); } catch (e) {}
            if (this._playingKey !== key) return;      // desligaram a música enquanto o áudio acordava

            this._desk = createDesk(this._ac, this._volume);
            this._loop = !(opts && opts.loop === false);
            this._start = this._ac.currentTime + 0.1;   // quando começou a volta atual
            this._next = 0;                             // próxima nota a agendar
            this._schedule(song);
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
                    if (!this._loop) return;
                    this._start += song.seconds;
                    this._next = 0;
                }
                const note = song.notes[this._next], when = this._start + note.at;
                if (when > now + AHEAD) break;
                // Com a aba em segundo plano o navegador atrasa o relógio: nota que já passou é pulada
                if (when >= now) this._sources.push(...playNote(this._ac, this._desk, note.name, note, when));
                this._next++;
            }
            this._timer = setTimeout(() => this._schedule(song), TICK);
        }
    }

    window.MusicManager = new _MusicManager();
})();
