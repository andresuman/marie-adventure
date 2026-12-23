# vendor/

Bibliotecas de terceiros copiadas para o repositório: o jogo não busca nada em CDN e abre offline.

| Arquivo | Origem | Licença |
|---|---|---|
| `phaser-3.60.0.min.js` | pacote npm [`phaser@3.60.0`](https://www.npmjs.com/package/phaser/v/3.60.0), `dist/phaser.min.js` | MIT (`PHASER-LICENSE.md`) |
| `three-0.185.0/` | pacote npm [`three@0.185.0`](https://www.npmjs.com/package/three/v/0.185.0), `build/three.module.min.js` e `build/three.core.min.js` | MIT (`three-0.185.0/LICENSE`) |
| `fredoka/fredoka-latin.woff2` | fonte Fredoka, pacote npm [`@fontsource-variable/fredoka@5.3.1`](https://www.npmjs.com/package/@fontsource-variable/fredoka/v/5.3.1) | SIL OFL 1.1 (`fredoka/LICENSE`) |

A 0.185.0 é a última versão do Three.js que publica os arquivos já minificados; as seguintes exigiriam uma etapa de build.

Para atualizar o Phaser: `npm pack phaser@<versão>`, extrair `package/dist/phaser.min.js` e `package/LICENSE.md`, salvar como
`vendor/phaser-<versão>.min.js`, apagar o antigo e trocar o caminho no `index.html`. Não edite o arquivo minificado.
