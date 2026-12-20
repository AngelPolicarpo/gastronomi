# GastronoMi

Cardápio de empadões e brownies com pedidos pelo WhatsApp.

## Testar localmente

Na pasta do repositório, execute `python3 -m http.server 8000` e acesse
[localhost:8000](http://localhost:8000/). O site é estático e dispensa compilação.

## Atualizar o cardápio

Edite [assets/js/dados.js](assets/js/dados.js) para alterar preços, sabores,
contato e horários. Preserve os identificadores dos produtos para manter
a compatibilidade com as sacolas salvas.

## Publicar

O GitHub Pages deve servir a raiz da branch `main`. Após ativar o Pages,
envie as atualizações com `git push origin main`. Se o endereço do site mudar,
revise os campos `canonical`, `og:url` e `og:image` em `index.html`.
