# Guia de contribuição

- Código em inglês; comentários, commits e textos do jogo em português.
- Comentários explicam o **porquê**, não o que a linha faz.
- Sem build e sem dependências no jogo.
- Ao mudar um `.js` carregado pelo `index.html`, atualize o `?v=` dele, senão o navegador pode usar a versão antiga.
- Mudança visual precisa funcionar em 3D e em 2D.

Antes de abrir o pull request, rode os testes, que jogam uma partida em um navegador de verdade (o GitHub também roda a cada push):

```bash
cd tests && npm install && npx playwright install chromium
npm test
```
