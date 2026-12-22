# DeMolay Pará

Mapa interativo e diretório das seis regiões administrativas do DeMolay Pará. Reúne 35 capítulos, 12 priorados, 9 castelos e 12 clubes em 28 municípios.

O município e o marcador ficam cinza com a borda na cor da região quando todas as unidades visíveis na cidade estão inativas. Uma unidade regular ou em observação mantém a cor regional. Os municípios sem resultados ficam sem marcador. Os contornos são municipais e não delimitam a jurisdição completa de cada região. Os marcadores representam sedes municipais, sem endereços de reunião. Selecione um ponto colorido para consultar as unidades da cidade.

## Publicação

O site é estático e todos os recursos necessários para navegar ficam no próprio projeto. O GitHub Pages usa a raiz da branch `gh-pages`. A página está em [j0ao-s.github.io/mapa-demolay-pa](https://j0ao-s.github.io/mapa-demolay-pa/).

Para publicar uma atualização testada, envie a versão da branch `main` com `git push origin main main:gh-pages`. O GitHub recompila a página quando a branch `gh-pages` recebe a atualização.

Para testar localmente, execute `python3 -m http.server 3000` na raiz do projeto e abra [localhost](http://localhost:3000). Para validar os dados, execute `node testes/dados.cjs` com Node.js 18 ou posterior.

## Atualização

Edite [dados/unidades.json](dados/unidades.json). Cada cidade tem código IBGE, nome, número da região, coordenadas em latitude e longitude e listas de capítulos, priorados, castelos e clubes. Cada organização tem nome, número e status. A combinação do tipo com o número identifica a organização. Todo clube e castelo precisa do campo numérico `capitulo`, que aponta para o número de um capítulo cadastrado. O nome do capítulo é obtido dessa referência. Os filtros e contadores usam essas listas. Ajuste também os totais de referência nos testes, no HTML e na imagem de compartilhamento quando o cadastro mudar.

Os filtros de organização, status e região atuam juntos no mapa e no diretório. A busca por nome, número ou município restringe a lista do diretório. O nome e o número do capítulo também encontram seus clubes e castelos. Os totais do cabeçalho representam a base completa.

Os status seguem a coluna ATIVO e as correções do organizador, com 47 registros “Regular”, 19 “Inativo” e 2 “Em Observação”. O site agrupa “Em Observação” em “Regular” nos filtros, nas contagens e nos detalhes. Assim, exibe 49 organizações regulares e 19 inativas. A região é a do município. Guarde as planilhas de origem fora do repositório público.

## Fontes e créditos

- Cadastros e regiões conforme os dados fornecidos pelo organizador.
- [Malhas municipais do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/estados/15?formato=application/vnd.geo+json&intrarregiao=municipio&qualidade=intermediaria) simplificadas para a web e [limites estaduais do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&intrarregiao=UF&qualidade=minima).
- [Natural Earth](https://www.naturalearthdata.com/), terra e hidrografia na escala 1:10 milhões, domínio público.
- [Municípios Brasileiros](https://github.com/kelvins/municipios-brasileiros), Kelvin S. do Prado, licença MIT.
- [Leaflet 1.9.4](https://leafletjs.com/), licença BSD de 2 cláusulas. Fontes Manrope e Source Serif 4 sob SIL Open Font License. Os textos das licenças estão em [lib](lib/).
