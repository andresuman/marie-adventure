// Grava os arranjos de score.js em audio/<nome>.mp3. Rodar depois de mudar a partitura ou os timbres:
//   cd tests && npm install && npx playwright install chromium && cd ..
//   NODE_PATH=tests/node_modules node tools/music/render.js        (precisa do ffmpeg)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const RATE = 44100;
const VOLUME = 0.18;         // já no nível de fundo: o iPhone não deixa a página mudar o volume de um arquivo
const SEGMENT = 12;          // trechos curtos, em segundos: gravar tudo de uma vez esgota a memória do navegador
const TAIL = 5;              // sobra para a última nota de cada trecho terminar de soar

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    for (const file of ['synth.js', 'score.js']) await page.addScriptTag({ path: path.join(__dirname, file) });
    const songs = await page.evaluate(() => Object.keys(window.Songs).map(name => ({ name, seconds: window.Songs[name].seconds })));

    for (const { name, seconds } of songs) {
        const mix = [0, 1].map(() => new Float32Array(Math.ceil((seconds + SEGMENT + TAIL) * RATE)));
        for (let from = 0; from < seconds; from += SEGMENT) {
            const channels = await page.evaluate(async ([key, start, length, tail, rate, volume]) => {
                const offline = new OfflineAudioContext(2, (length + tail) * rate, rate), desk = window.Synth.createDesk(offline, volume);
                window.Songs[key].notes.filter(n => n.at >= start && n.at < start + length)
                    .forEach(n => window.Synth.playNote(offline, desk, n.name, n, n.at - start));
                const sound = await offline.startRendering();
                return [0, 1].map(c => {
                    const bytes = new Uint8Array(sound.getChannelData(c).buffer);
                    let text = '';
                    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
                    return btoa(text);
                });
            }, [name, from, SEGMENT, TAIL, RATE, VOLUME]);
            channels.forEach((text, c) => {
                const bytes = Buffer.from(text, 'base64'), samples = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4), at = Math.round(from * RATE);
                samples.forEach((v, i) => { mix[c][at + i] += v; });
            });
        }
        const frames = Math.round(seconds * RATE), pcm = Buffer.alloc(frames * 8);
        for (let i = 0; i < frames; i++) mix.forEach((channel, c) => pcm.writeFloatLE(channel[i], i * 8 + c * 4));
        const out = path.join(__dirname, '../../audio', `${name}.mp3`);
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', '-', '-b:a', '96k', out], { input: pcm, maxBuffer: 1 << 30 });
        console.log(`${name}: ${seconds.toFixed(1)} s, ${Math.round(fs.statSync(out).size / 1024)} KB`);
    }
    await browser.close();
})();
