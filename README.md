# DeMolay Pará

Mapa interativo e diretório das seis regiões administrativas do DeMolay Pará. Reúne 23 capítulos e 7 priorados em 19 municípios.

As cores indicam os municípios com unidades cadastradas. Os municípios neutros não têm unidades no recorte selecionado. Os contornos são municipais e não delimitam a jurisdição completa de cada região. Os marcadores representam sedes municipais, sem endereços de reunião. Selecione um ponto colorido para consultar as unidades da cidade.

## Publicação

O site é estático e todos os recursos necessários para navegar ficam no próprio projeto. O GitHub Pages usa a raiz da branch `gh-pages`. A página está em [j0ao-s.github.io/mapa-demolay-pa](https://j0ao-s.github.io/mapa-demolay-pa/).

Para publicar uma atualização testada, envie a versão da branch `main` com `git push origin main main:gh-pages`. O GitHub recompila a página quando a branch `gh-pages` recebe a atualização.

Para testar localmente, execute `python3 -m http.server 3000` na raiz do projeto e abra [localhost](http://localhost:3000). Para validar os dados, execute `node testes/dados.cjs` com Node.js 18 ou posterior.

## Atualização

Edite [dados/unidades.json](dados/unidades.json). Cada cidade tem código IBGE, nome, número da região, coordenadas em latitude e longitude e listas de capítulos e priorados. Os filtros e contadores usam essas listas. Ajuste também os totais de referência nos testes, no HTML e na imagem de compartilhamento quando o cadastro mudar.

A primeira edição inclui as correções de Cametá na 1ª Região, Novo Progresso na 3ª e o priorado de Dom Eliseu na 6ª.

## Fontes e créditos

- Cadastros e regiões conforme os dados fornecidos pelo organizador.
- [Malhas municipais do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/estados/15?formato=application/vnd.geo+json&intrarregiao=municipio&qualidade=intermediaria) simplificadas para a web e [limites estaduais do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&intrarregiao=UF&qualidade=minima).
- [Natural Earth](https://www.naturalearthdata.com/), terra e hidrografia na escala 1:10 milhões, domínio público.
- [Municípios Brasileiros](https://github.com/kelvins/municipios-brasileiros), Kelvin S. do Prado, licença MIT.
- [Leaflet 1.9.4](https://leafletjs.com/), licença BSD de 2 cláusulas. Fontes Manrope e Source Serif 4 sob SIL Open Font License. Os textos das licenças estão em [lib](lib/).
