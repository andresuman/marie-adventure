# A Aventura de Marie Curie: guia para o Claude Code

Jogo educativo em Phaser, com visual 3D em Three.js, publicado no GitHub Pages a partir da `main`. Projeto pessoal e pequeno: nada de
infraestrutura além do necessário. Como jogar e rodar está no `README.md`; convenções e testes, no `CONTRIBUTING.md`.

**Este arquivo guarda só decisões e armadilhas que o código não mostra.** Não repetir aqui valores, quantidades nem listas de arquivos:
ficam velhos. O mesmo vale para os outros documentos.

## Arquitetura

- Os scripts são clássicos e dividem o escopo global: a ordem no `index.html` importa. Só `world3d/` usa módulos, carregados por
  `view3d.js` quando o 3D está ligado.
- O **Phaser é dono do jogo** (física, regras, toque, sons). O 3D só desenha, copiando o estado a cada quadro. Regra nova vale nos dois
  visuais; objeto novo no mundo precisa entrar em `World3D.attachGame()`, e tela nova precisa chamar `View3D.attachMenu()`.
- Sem 3D no aparelho, sem download ou com contexto perdido, o jogo segue em 2D. Esse caminho não pode quebrar.
- O `sumanzada-adventure` nasceu daqui e divide o motor 3D, o cenário da fase 2 e a música. São **cópias independentes**: mudança em um
  só vai para o outro se o usuário pedir, e à mão.

## Regras que parecem erro, mas não são

- `onContact()` precisa do guard de `dead` e `invincible`: o Phaser ainda dispara colisões depois do fim da partida.
- Ao fechar a pergunta, a ordem é emitir `quiz-resolvido`, retomar a `GameScene` e só então parar a cena. Emitir antes reposiciona a
  Marie enquanto a física está pausada. Usar `once`, e não `on`.
- Cena pausada não ouve toque: ao fechar a pergunta, os botões são soltos à força, senão Marie continua pulando sozinha.
- O bloco de pergunta só abre durante um pulo do jogador, para não disparar com empurrão ou dano.
- Cada pergunta tem uma resposta certa e exatamente duas erradas: a tela tem três botões fixos.
- As áreas de colisão são menores que os desenhos, de propósito. Ao mudar escala, conferir com `debug: true`.
- Jogar de novo sempre passa `{ level: 1 }`; a troca de fase leva pontos e vidas.

## Visual

- **Não inclinar nem girar a câmera 3D**: a projeção faz o plano da ação cair exatamente sobre a tela do Phaser, e é isso que mantém
  textos e colisões alinhados.
- Cenário por código, nas posições da pintura 2D: formas simples, cores chapadas, sem detalhes miúdos. Texto, só no letreiro da praça e na
  fachada do Balneário. Pontos da cidade são referência reconhecível, não protagonistas.
- Marie e capivaras são sempre desenho: modeladas em 3D, perdem a graça.
- 1926 segue fotos da época: Morro Pelado sem pedra, Thermas com pergolado, Hotel Glória em enxaimel, garrafa de vidro azulado escrita
  "Lindoya" com y. Vegetação nativa e discreta, sem palmeiras nem árvores floridas.
- Marcas reais (carro, garrafa) aparecem sem logotipo.
- `Interface3D` redesenha os textos sozinho, mas não copia `Graphics`: a cena dá a versão 3D em `objeto.draw3D`.

## Desempenho

O alvo é o celular, e aqui não há um para testar: antes de publicar algo que roda o tempo todo, medir o custo de processador.

- A música é **arquivo gravado**: tocada nota por nota no aparelho, gastava quase tanto processador quanto a parte principal do jogo.
- **30 quadros por segundo é normal**: o iPhone em pouca energia limita o navegador a isso ou menos. O jogo precisa andar na velocidade certa e
  nítido assim mesmo; por isso `game.js` troca o `smoothDelta` do Phaser, que causaria câmera lenta.
- Nada do que se vê pode depender do número de quadros: a câmera se aproxima por tempo, e o 3D desenha entre dois passos da física.
- Com o 3D ligado, o Phaser não desenha o canvas escondido, e os textos só são redesenhados quando mudam (`Interface3D._summary`).
- Queixa de lentidão: antes de mexer em qualquer coisa, pedir um print com `?fps` no endereço, em 3D e em 2D, com e sem o modo de pouca
  energia. Número igual em 3D e 2D quer dizer que o cenário não é o problema.

## Som

- Efeitos e música usam WebAudio. **Nada de elemento de áudio** (`new Audio()`): o iPhone o trata como aplicativo de música e ele toca
  mesmo com a chave de silencioso ligada. `navigator.audioSession` não resolveu.
- O navegador só libera som depois de um gesto. Até lá o relógio do áudio fica parado, e a música espera no começo.
- A música já é gravada no nível de fundo.
- A partitura, o arranjo e o sintetizador ficam em `tools/music/`; depois de mexer, gravar de novo com `render.js`. A melodia de "Tardes
  em Lindóia" vem da partitura: **não corrigir de ouvido**. Bateria, cavaquinho e cordas são arranjo e podem mudar.
- Nos efeitos, a queda de volume com rampa exponencial vai até 0.001, nunca 0.
