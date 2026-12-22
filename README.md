# DeMolay Pará

Mapa interativo e diretório das seis regiões administrativas do DeMolay Pará. Reúne 35 capítulos, 12 priorados, 9 castelos e 12 clubes em 28 municípios.

O município e o marcador ficam cinza com a borda na cor da região quando todas as unidades visíveis na cidade estão inativas. Uma unidade regular ou em observação mantém a cor regional. Os municípios sem resultados ficam sem marcador. Os contornos são municipais e não delimitam a jurisdição completa de cada região. Os marcadores representam sedes municipais, sem endereços de reunião. Selecione um ponto colorido para consultar as unidades da cidade.

## Mapa Maçonaria

A [página de lojas maçônicas](https://j0ao-s.github.io/mapa-demolay-pa/maconaria.html) carrega [dados/lojas.json](dados/lojas.json) separadamente. A busca por localidade ou município e os filtros de potência atuam no mapa e na lista. Cada ponto corresponde a uma localidade. A fonte não fornece o nome, o endereço ou a quantidade de lojas em cada localidade.

A base é uma cópia da [exportação KML do Google My Maps](https://www.google.com/maps/d/kml?mid=1RMdf6LKEprO3Ex6cYgW_k71YKEOFAS8&forcekml=1). Dos 70 pontos, 29 de capítulos foram excluídos. Os 41 restantes foram classificados conforme a legenda do mapa.

| Potência | Código no KML | Cor exibida | Localidades |
| --- | --- | --- | ---: |
| GLEPA | 0288D1 | Azul | 26 |
| GOB | FFEA00 | Amarelo | 8 |
| GOPARÁ | Sem ponto próprio | Verde | 0 |
| Multi | E65100 | Vermelho | 7 |

Multi indica mais de uma potência. A fonte não especifica quais. O zero de GOPARÁ indica a ausência de marcadores verdes individuais na exportação.

Para atualizar a base, revise os estilos da nova exportação, mantenha somente as categorias maçônicas e converta as coordenadas do KML para a ordem latitude e longitude. Em seguida, confira os códigos IBGE e os totais nos testes. Castelo dos Sonhos e Crepurizão pertencem a Altamira e Itaituba, respectivamente. A coordenada original de Novo Repartimento (−5.1600908, −49.9195297) caía em Itupiranga e foi substituída pela sede municipal de Novo Repartimento (−4.24749, −49.9499), conforme Municípios Brasileiros. A grafia de Rurópolis e Ulianópolis foi acentuada.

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
