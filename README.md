# A Aventura de Marie Curie

Jogo de plataforma, com visual 3D ou 2D, + desafio de perguntas educativo em **Phaser 3** (HTML/JS puro), rodando direto no navegador — sem instalação, sem dependências de build.

Criado para celebrar os **100 anos da visita de Marie Curie a Águas de Lindóia** (1926–2026). Ajude a cientista a correr pelas ruas da cidade termal, desviar das capivaras, coletar blocos de perguntas com curiosidades históricas e chegar até a garrafa de água antes que o tempo acabe — em **duas fases**: Thermas de Lindoya (1926) e Águas de Lindóia (2026).

## Jogar online

**https://andresuman.github.io/marie-adventure/**

## Como jogar

| Ação | Teclado | Mobile |
|------|---------|--------|
| Andar | ← / → ou A / D | ◄ ► |
| Pular | ↑ ou W ou Espaço | ▲ |
| Selecionar resposta | ↑ / ↓ | toque na alternativa |
| Confirmar resposta | Enter, Espaço ou 1 / 2 / 3 | toque na alternativa |

- **Objetivo:** chegue até a garrafa de água no fim de cada fase antes do tempo acabar.
- Desvie das capivaras pulando por cima — cada passagem limpa (no ar) vale **+100 × combo**.
- Capivaras aparecem continuamente e ficam mais rápidas com o passar do tempo.
- Colete os **blocos de perguntas** no ar para responder curiosidades sobre Marie Curie, Thermas de Lindoya e Águas de Lindóia.
- Ao coletar um bloco, a ação pausa e uma pergunta aparece em tela cheia. Responda e leia a explicação histórica antes de continuar.
- Cada resposta correta no desafio de perguntas rende **+500 pontos**; respostas erradas não tiram vida nem pontos.
- Pisar em uma capivara perde os pontos acumulados no combo atual e zera o multiplicador.
- Encostar de lado em uma capivara custa uma vida e zera o multiplicador.
- Nos últimos 10 segundos o cronômetro fica vermelho e um bip soa a cada segundo.
- O jogo tem **5 vidas**; o jogo termina ao perdê-las todas ou ao esgotar o tempo.
- Vidas e pontuação acumuladas na fase 1 **são mantidas** na fase 2; somente o combo é zerado.
- O **recorde** é salvo automaticamente no navegador (localStorage).

## Desafio de perguntas educativo

- Cada fase sorteia até **3 perguntas** do banco correspondente em `data/quiz.json`.
- Os blocos de perguntas usam o sprite `assets/question-block.png` e ficam suspensos no cenário para incentivar o jogador a pular e coletar.
- As perguntas têm 1 resposta correta, 2 respostas erradas e uma explicação curta exibida após a escolha.
- As alternativas são embaralhadas automaticamente quando o desafio abre, então a resposta correta não fica presa a uma posição fixa.
- Ao voltar do desafio, as capivaras visíveis são removidas para evitar colisões surpresa imediatamente após a retomada.

Formato de cada pergunta em `data/quiz.json`:

```json
{
  "pergunta": "Texto da pergunta",
  "respostaCorreta": "Alternativa correta",
  "respostasErradas": [
    "Alternativa errada 1",
    "Alternativa errada 2"
  ],
  "explicacao": "Texto exibido após responder."
}
```

## Visual 3D ou 2D

- O jogo abre em **3D**. O botão **VISUAL**, na tela inicial, troca para o 2D em pixel art, e a escolha fica salva no navegador.
- As regras, os personagens e as perguntas são os mesmos nos dois.
- **Fase 1 (1926):** rua Santo Antônio com um Ford da época, Morro Pelado, Thermas, Hotel Glória e a igreja de cúpula azul.
- **Fase 2 (2026):** portal, letreiro, praça com a fonte dançante, Hotel Panorama e Balneário.
- Se o aparelho não suportar 3D (WebGL2), o jogo passa sozinho para o 2D.
- O cenário é feito por código com Three.js, sem arquivos de modelo.

## Áudio

- **SFX** (pulo, passagem limpa, coleta de bloco de perguntas, resposta correta/errada, pisar em capivara, dano, vitória) ativos por padrão em todos os navegadores.
- **Música de fundo** — *Tardes em Lindóia*, valsa de Zequinha de Abreu em homenagem à cidade, transcrita da partitura original. Bucólica na fase 1 (1926) e animada na fase 2 (2026). Ligada por padrão, começa no primeiro toque; o botão **MÚSICA** na tela inicial desliga, e a escolha fica salva no navegador.

## Rodar localmente

Na raiz do projeto:

```bash
python3 -m http.server 8000
```

Abra no navegador:

```
http://localhost:8000
```

> **Dica:** se o navegador não refletir uma alteração nos arquivos `.js`, faça *hard refresh*:
> `Cmd+Shift+R` (macOS) / `Ctrl+F5` (Windows/Linux)

## Testes

Só para desenvolvimento: o jogo continua sem build e sem npm. O teste joga as duas fases em um navegador, em 2D e em 3D, e confere a música.

```bash
cd tests && npm install && npx playwright install chromium
npm test
```

## Requisitos

- Qualquer navegador moderno com suporte à Web Audio API (Chrome, Firefox, Safari, Edge).
- Para rodar localmente, um servidor HTTP simples (ex.: `python3 -m http.server`).

## Estrutura

```
marie-adventure/
├── index.html              # Ponto de entrada
├── game.js                 # Configuração do Phaser
├── HighScore.js            # Persistência de recorde (localStorage)
├── view3d.js               # Escolha do visual (3D ou 2D) e carga do mundo 3D
├── data/
│   └── quiz.json           # Banco de perguntas por fase
├── scenes/
│   ├── BootScene.js        # Carregamento de assets e animações
│   ├── TitleScene.js       # Tela inicial e toggle de música
│   ├── GameScene.js        # Loop principal, capivaras, blocos de perguntas e fases
│   ├── HUDScene.js         # Pontos, vidas, tempo e combo
│   ├── QuizScene.js        # Overlay do desafio de perguntas, alternativas, feedback e explicação
│   ├── GameOverScene.js    # Tela de fim de jogo
│   └── WinScene.js         # Tela de vitória
├── audio/
│   ├── AudioUnlock.js      # Desbloqueio da Web Audio API no mobile
│   ├── MusicManager.js     # Toca os instrumentos, todos sintetizados (WebAudio puro)
│   └── GameTheme.js        # Tardes em Lindóia, transcrita da partitura
├── world3d/                # Visual 3D
│   ├── World3D.js          # Câmera, sombras e cópia do estado do jogo a cada quadro
│   ├── Interface3D.js      # Textos, botões e tela de perguntas com letra nítida
│   ├── kit.js              # Peças comuns aos cenários: árvores, ruas, telhados, igreja, água
│   ├── scenery1926.js      # Cenário da fase 1
│   ├── scenery.js          # Cenário da fase 2
│   ├── fountain.js         # Fonte dançante da fase 2
│   ├── models.js           # Escolhe o modelo 3D de cada objeto
│   ├── questionBlock.js    # Bloco de pergunta
│   ├── bottle.js           # Garrafa Lindóia de hoje
│   └── oldBottle.js        # Garrafa Lindoya antiga
├── vendor/                 # Three.js e fonte Fredoka, só para o visual 3D
├── tests/                  # Teste automático no navegador
├── assets/                 # Sprites, cenário e bloco de perguntas (PNG)
└── docs/                   # Referências visuais e spritesheets originais
```

## Licença

[MIT](LICENSE) — Andre Suman Pereira, 2026.
Contribuições são bem-vindas — veja o [guia de contribuição](CONTRIBUTING.md).

## Créditos

- Música: *Tardes em Lindóia* (Zequinha de Abreu, 1880–1935), a partir da [partitura do Instituto Musica Brasilis](https://musicabrasilis.org.br)
- Engine: [Phaser 3](https://phaser.io/) v3.60
- Visual 3D: [Three.js](https://threejs.org/) 0.185
- Fonte do visual 3D: [Fredoka](https://fonts.google.com/specimen/Fredoka) (SIL OFL 1.1)
