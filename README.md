# DeMolay Pará

Mapa interativo e diretório das seis regiões administrativas do DeMolay Pará. Reúne 35 capítulos, 12 priorados, 9 castelos e 12 clubes em 28 municípios.

O município e o marcador ficam cinza com a borda na cor da região quando todas as unidades visíveis na cidade estão inativas. Uma unidade regular ou em observação mantém a cor regional. Os municípios sem resultados ficam sem marcador. Os contornos são municipais e não delimitam a jurisdição completa de cada região. Os marcadores representam sedes municipais, sem endereços de reunião. Selecione um ponto colorido para consultar as unidades da cidade.

## Mapa Maçonaria

A aba [Potências](https://j0ao-s.github.io/mapa-demolay-pa/maconaria.html) mostra 168 lojas em 71 localidades. Os filtros de potência incluem as localidades com mais de uma potência. A categoria Multi reúne essas localidades e não representa lojas adicionais. O filtro de uma potência exibe todas as localidades onde ela está presente. A ficha mantém a lista completa de lojas locais.

A aba [Expansão](https://j0ao-s.github.io/mapa-demolay-pa/maconaria.html#expansao) cruza [dados/expansao.json](dados/expansao.json) com os capítulos do cadastro DeMolay pelo código IBGE. Os indicadores municipais e o comparativo por região consideram 144 municípios. Os totais por classe incluem também os dois distritos. Cada município com capítulo regular ou em observação é contado uma única vez, inclusive Belém. O ranking reúne 51 oportunidades, com 40 possibilidades de fundação, 9 de reativação e 2 distritos. Outros 75 municípios não têm lojas identificadas nas fontes disponíveis. A região 0 significa que o município ainda não recebeu uma região na planilha.

O código em [indicadores.js](indicadores.js) recalcula as classes ao carregar os dados. A população de referência é a [estimativa municipal do IBGE para 1º de julho de 2026](https://sidra.ibge.gov.br/tabela/6579), variável 9324, associada a cada município pelo código IBGE. Os 144 municípios somam 8.756.324 habitantes. A tolerância de planejamento de 2% reduz os cortes de 50.000 e 100.000 para 49.000 e 98.000, mantendo as estimativas oficiais intactas. O IBGE não definiu essa tolerância.

Entre os locais sem capítulo aberto e com população informada, aplica-se a primeira regra atendida.

| Classe | Lojas identificadas | População de referência | Localidades |
| --- | --- | --- | ---: |
| 1 · Altamente recomendável | 2 ou mais | ≥ 49.000 | 8 |
| 2 · Recomendável | 1 | ≥ 98.000 | 5 |
| 3 · Possível | 2 ou mais, ou 1 | < 49.000 com duas ou mais lojas, ou 49.000 a 97.999 com uma | 15 |
| 4 · Não recomendável | 1 | < 49.000 | 23 |

O ranking ordena por classe, depois pelo número de homens de 10 a 19 anos do Censo 2022 em ordem decrescente e por nome em caso de empate. A referência demográfica não estima adesões. A distância até o capítulo regular mais próximo é calculada em linha reta entre as coordenadas das localidades.

### Atualização e conferência

- A base é uma cópia local dos cadastros. Atualize as listas de lojas de cada localidade usando potência, número e nome. A chave de uma loja é a combinação de potência e número. Uma nova versão dos dados recalcula automaticamente a classificação. Revise os totais dos testes, a documentação e a versão de cache a cada atualização.
- Os 95 registros da [GLEPA](https://glepa.org/site/lojas/gahoMVd3d4U-3/atr.aspx) foram transcritos das capturas enviadas. A sede administrativa, a linha de teste e as repetições entre imagens foram excluídas. Cavaleiros de Malta nº 10 foi associada a Belém pelo endereço e CEP, pois a cidade está em branco na imagem. Templários de Curuá nº 105 fica em Curuá por confirmação do organizador.
- Os 73 registros do [GOB-PA](https://gobpa.org.br/lojas) seguem os municípios do diretório, incluindo a loja nº 4911 em São Félix do Xingu. Castelo dos Sonhos (nº 3904, Altamira) e Crepurizão (nº 4868, Itaituba) entram na classe 2 com uma loja local cada. Sem estimativa distrital, a classificação usa a população de todo o município de vínculo, 140.450 em Altamira e 136.990 em Itaituba. A população municipal não é somada novamente. Os distritos não herdam as lojas, os capítulos ou a contagem de jovens das sedes. Sem o recorte etário local, aparecem em ordem alfabética após os municípios da mesma classe. A busca também reconhece a grafia Creporizão do IBGE. Não há cadastro individual do GOPARÁ disponível.
- O organizador confirmou os fechamentos de Alenquer e Santa Izabel do Pará. Alenquer usa o campo `fechado` enquanto faltam nome e número no cadastro. Santa Izabel já tem o capítulo nº 285 inativo.
- As regiões seguem a planilha de viabilidade. O campo `populacao2026` determina a classe. Os campos `populacao` e `jovens` mantêm os valores do Censo 2022 para calcular a proporção de jovens daquele ano. A variação percentual compara a estimativa de 2026 com o Censo 2022. A área foi substituída pelos valores do IBGE por divergências de escala. Fontes do IBGE em [população e área](https://sidra.ibge.gov.br/tabela/4714), [sexo e idade](https://sidra.ibge.gov.br/tabela/9514) e [localidades](https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/localidades/Localidades_do_Brasil/2022/).
- [dados/lojas.json](dados/lojas.json) mantém a referência histórica de 41 pontos do [Google My Maps](https://www.google.com/maps/d/viewer?mid=1RMdf6LKEprO3Ex6cYgW_k71YKEOFAS8). As duas abas consultam a base nova. Os pontos antigos não são somados às lojas individuais.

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
