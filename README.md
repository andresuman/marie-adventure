# A Aventura de Marie Curie

Jogo de plataforma com perguntas, feito para celebrar os 100 anos da visita de Marie Curie a Águas de Lindóia (1926–2026).
Ajude a cientista a atravessar a cidade em 1926 e nos dias de hoje, pulando capivaras e respondendo curiosidades históricas, até
chegar à garrafa de água.

**Jogue no navegador:** https://andresuman.github.io/marie-adventure/

## Como jogar

| Ação | Teclado | Celular |
|---|---|---|
| Andar | setas ou A / D | ◄ ► |
| Pular | seta para cima, W ou Espaço | ▲ |
| Responder | setas e Enter | toque na alternativa |

- Pule por cima das capivaras: cada salto limpo seguido vale mais. Encostar custa uma vida; cair em cima custa pontos.
- Alcance os blocos de pergunta com um pulo. Acertar dá bônus, e errar não tira nada.
- Chegue à garrafa antes de o tempo acabar.

Na tela inicial, **VISUAL** alterna entre 3D e 2D e **MÚSICA** liga e desliga o som de fundo.

## Desenvolvimento

HTML e JavaScript puros, sem build. Para rodar, use qualquer servidor estático na raiz do projeto:

```bash
python3 -m http.server 8000
```

As perguntas ficam em `data/quiz.json`. Para contribuir, veja o [guia de contribuição](CONTRIBUTING.md).

## Créditos

- Desenvolvido por Andre Suman, [@andresuman](https://github.com/andresuman). Código sob licença [MIT](LICENSE).
- Música: *Tardes em Lindóia*, de Zequinha de Abreu, a partir da partitura do [Instituto Musica Brasilis](https://musicabrasilis.org.br).
- Feito com [Phaser](https://phaser.io/) e [Three.js](https://threejs.org/).
