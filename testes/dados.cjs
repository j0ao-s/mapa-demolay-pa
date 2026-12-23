const assert = require('node:assert/strict');
const cities = require('../dados/unidades.json');
const polygons = new Map(require('../dados/para.json').features.map(f=>[f.properties.ibge, f.geometry]));

function inside([y,x], ring) {
  let result=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [x1,y1]=ring[i], [x2,y2]=ring[j];
    if((y1>y)!==(y2>y) && x<(x2-x1)*(y-y1)/(y2-y1)+x1)result=!result;
  }
  return result;
}
assert.equal(polygons.size,144);
assert.equal(cities.length,28);
assert.equal(new Set(cities.map(c=>c.ibge)).size,28);
assert.equal(new Set(cities.map(c=>c.cidade)).size,28);
const keys = new Map();
const types = ['capitulos','priorados','castelos','clubes'];
const statuses = ['Regular','Inativo','Em Observação'];
const chapterIds = new Set(cities.flatMap(c=>c.capitulos.map(u=>u.numero)));
const regional = Array.from({length:6},()=>types.map(()=>0));
const byStatus = types.map(()=>statuses.map(()=>0));
for (const c of cities) {
  assert.deepEqual(Object.keys(c).sort(),['ibge','cidade','regiao','local',...types].sort());
  assert(c.cidade && Number.isInteger(c.regiao) && c.regiao>=1 && c.regiao<=6);
  assert(c.local.length===2 && c.local.every(Number.isFinite));
  const geom=polygons.get(c.ibge);
  const shapes=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
  assert(shapes.some(([outer,...holes])=>inside(c.local,outer)&&!holes.some(hole=>inside(c.local,hole))),c.cidade);
  for(const [i,type] of types.entries()) {
    regional[c.regiao-1][i]+=c[type].length;
    for(const unit of c[type]){
      const key=type+unit.numero;
      const fields=['nome','numero','status'];
      if(type==='castelos'||type==='clubes'){
        fields.unshift('capitulo');
        assert(Number.isInteger(unit.capitulo) && chapterIds.has(unit.capitulo),key+' sem capítulo válido');
      }
      assert.deepEqual(Object.keys(unit).sort(),fields);
      assert(unit.nome && Number.isInteger(unit.numero) && !keys.has(key),key);
      assert(statuses.includes(unit.status),key);
      byStatus[i][statuses.indexOf(unit.status)]++;
      keys.set(key,[c.cidade,c.regiao]);
    }
  }
}
assert.equal(keys.size,68);
const belem=cities.find(c=>c.cidade==='Belém');
assert.equal(belem.castelos.find(u=>u.numero===62).capitulo,829);
assert.equal(belem.clubes.find(u=>u.numero===382).capitulo,142);
const groups=cities.map(c=>types.flatMap(type=>c[type]));
assert.equal(groups.filter(g=>g.some(u=>u.status==='Inativo')).length,13);
assert.equal(groups.filter(g=>g.length && g.every(u=>u.status==='Inativo')).length,8);
assert.deepEqual(regional,[[10,1,4,4],[6,3,1,2],[5,2,1,0],[5,1,1,1],[5,2,1,3],[4,3,1,2]]);
assert.deepEqual(byStatus,[[23,10,2],[7,5,0],[6,3,0],[11,1,0]]);
for(const [id,cidade,region] of [
  ['capitulos1255','Cametá',1],['capitulos1232','Novo Progresso',3],['priorados278','Dom Eliseu',6],
  ['castelos6','Belém',1],['clubes346','Santa Izabel do Pará',5],['priorados122','Rondon do Pará',6],
  ['priorados173','Tucuruí',2],['clubes8','São Félix do Xingu',4]
]) assert.deepEqual(keys.get(id),[cidade,region],id);
console.log('OK · 144 municípios · 28 sedes · 6 regiões · 68 organizações · 47 regulares · 19 inativas · 2 em observação');

const locations = require('../dados/lojas.json');
assert.equal(locations.length,41);
assert.equal(new Set(locations.map(c=>c.cidade)).size,locations.length);
assert.equal(new Set(locations.map(c=>c.ibge)).size,locations.length);
const powers = {GLEPA:0,GOB:0,'GOPARÁ':0,Multi:0};
for(const c of locations){
  assert(Object.hasOwn(powers,c.potencia),c.cidade);
  powers[c.potencia]++;
  assert(c.cidade && c.local.length===2 && c.local.every(Number.isFinite));
  const geom=polygons.get(c.ibge);
  const shapes=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
  assert(shapes.some(([outer,...holes])=>inside(c.local,outer)&&!holes.some(hole=>inside(c.local,hole))),c.cidade);
}
assert.deepEqual(powers,{GLEPA:26,GOB:8,'GOPARÁ':0,Multi:7});
assert.equal(locations.find(c=>c.cidade==='Crepurizão').municipio,'Itaituba');
assert.equal(locations.find(c=>c.cidade==='Castelo dos Sonhos').municipio,'Altamira');
console.log('OK · Referência histórica do My Maps · 41 localidades maçônicas · 26 GLEPA · 8 GOB · 0 GOPARÁ · 7 Multi');

const {classificar,indicadores,prioridade}=require('../indicadores.js');
const base=require('../dados/expansao.json');
const expansion=indicadores(base,cities);
const towns=expansion.filter(c=>!c.municipio);
const districts=expansion.filter(c=>c.municipio);
const lodges=expansion.flatMap(c=>c.lojas);
assert.equal(expansion.length,146);
assert.equal(new Set(expansion.map(c=>c.id)).size,146);
assert.equal(towns.length,144);
assert.equal(new Set(towns.map(c=>c.ibge)).size,144);
assert.equal(lodges.length,168);
assert.equal(new Set(lodges.map(l=>l.potencia+'-'+l.numero)).size,168);
assert.equal(lodges.filter(l=>l.potencia==='GLEPA').length,95);
assert.equal(lodges.filter(l=>l.potencia==='GOB').length,73);
assert(lodges.every(l=>l.nome && l.nome!=='Teste' && Number.isInteger(l.numero)));
assert.equal(towns.reduce((n,c)=>n+c.populacao,0),8120131);
assert.equal(towns.reduce((n,c)=>n+c.jovens,0),722693);
assert.equal(towns.reduce((n,c)=>n+c.populacao2026,0),8756324);
assert(towns.every(c=>Number.isInteger(c.populacao2026)&&c.populacao2026>0));
assert(districts.every(c=>c.populacao2026===null&&c.variacao===null));
assert(Math.abs(towns.reduce((n,c)=>n+c.area,0)-1246000)<2000);
for(const c of expansion){
  const geom=polygons.get(c.ibge);
  const shapes=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
  assert(shapes.some(([outer,...holes])=>inside(c.local,outer)&&!holes.some(hole=>inside(c.local,hole))),c.cidade);
  assert(c.regiao>=0&&c.regiao<=6);
  if(c.municipio){
    assert(!c.populacao && !c.jovens && !c.capitulos.length && c.classe==='2');
    assert(c.usaPopulacaoMunicipal);
    assert.equal(c.populacaoReferencia,towns.find(m=>m.ibge===c.ibge).populacao2026);
    assert.equal(c.lojas.length,1);
    assert.equal(c.tipo,'Distrito');
  }else{
    assert(!c.usaPopulacaoMunicipal);
    assert.equal(c.populacaoReferencia,c.populacao2026);
    assert(c.populacao>c.jovens && c.jovens>0 && c.area>0 && c.area<160000);
  }
  if(c.tipo!=='Aberto')assert(c.proximo.km>0 && c.proximo.capitulos.every(u=>u.status!=='Inativo'));
}
assert.deepEqual(districts.map(c=>c.lojas[0].numero).sort(),[3904,4868]);
assert.deepEqual(districts.map(c=>[c.cidade,c.municipio,c.populacaoReferencia]),[
  ['Castelo dos Sonhos','Altamira',140450],['Crepurizão','Itaituba',136990]
]);
assert.deepEqual(['1','2','3','4','aberto','pendente'].map(k=>expansion.filter(c=>c.classe===k).length),[8,5,15,23,20,75]);
const ranking=expansion.filter(c=>Number(c.classe)).sort(prioridade);
assert.equal(ranking.length,51);
assert.deepEqual(ranking.slice(11,13).map(c=>c.cidade),['Castelo dos Sonhos','Crepurizão']);
assert.equal(ranking[23].cidade,'Itupiranga');
// Uma estimativa local futura substitui a municipal sem alterar os dados da sede.
const local=base.find(c=>c.municipio);
const sede=base.find(c=>c.ibge===local.ibge && !c.municipio);
const simular=patch=>indicadores([sede,{...local,...patch}],cities)[1];
assert.equal(simular({lojas:[]}).classe,'pendente');
const comEstimativa=simular({populacao2026:25000});
assert.equal(comEstimativa.populacaoReferencia,25000);
assert.equal(comEstimativa.usaPopulacaoMunicipal,false);
assert.equal(comEstimativa.classe,'4');
assert.equal(indicadores([local],cities)[0].classe,'pendente');
assert.equal(expansion.filter(c=>c.lojas.length).length,71);
assert.deepEqual(['1','2','3','4','aberto','pendente'].map(k=>towns.filter(c=>c.classe===k).length),[8,3,15,23,20,75]);
assert.deepEqual(['Fundação','Reativação'].map(k=>towns.filter(c=>c.tipo===k).length),[40,9]);
assert.deepEqual([48999,49000,97999,98000].map(p=>classificar(p,1)),['4','3','3','2']);
assert.deepEqual([48999,49000,97999,98000].map(p=>classificar(p,2)),['3','1','1','1']);
// Simula os dois cortes para todos os municípios, sem capítulos abertos.
for(const [populacao2026,quantidade,classe] of [[49000,2,'1'],[49000,1,'3'],[98000,1,'2']]){
  const amostra=base.filter(c=>!c.municipio).map(c=>({...c,populacao2026,lojas:lodges.slice(0,quantidade)}));
  for(const c of indicadores(amostra,[]))assert.equal(c.classe,classe,c.cidade);
}
assert.equal(classificar(200000,0),'pendente');
assert.equal(classificar(null,3),'pendente');
assert.equal(classificar(1000,0,true),'aberto');
const find=name=>towns.find(c=>c.cidade===name);
assert.deepEqual(towns.filter(c=>c.classe!==c.classeSemMargem).map(c=>c.cidade),['Salinópolis']);
assert.deepEqual(towns.filter(c=>c.classe!==c.classeAnterior).map(c=>c.cidade),['Itupiranga','Salinópolis']);
const salinas=find('Salinópolis');
assert.equal(salinas.populacao2026,49140);
assert.equal(salinas.variacao.toFixed(2),'9.76');
assert.equal(salinas.classe,'1');
assert.equal(salinas.classeSemMargem,'3');
assert.equal(find('Itupiranga').classe,'3');
assert.equal(find('Itupiranga').classeAnterior,'4');
assert.equal(find('Itupiranga').classeSemMargem,'3');
assert.equal(find('Alenquer').tipo,'Reativação');
assert.equal(find('Santa Izabel do Pará').classe,'1');
assert.equal(find('Curuá').lojas[0].numero,105);
assert.equal(find('Óbidos').classe,'3');
assert(find('São Félix do Xingu').lojas.some(l=>l.numero===4911));
assert.equal(find('Marituba').classe,'2');
assert.equal(find('Bragança').classe,'1');
assert.equal(find('Rondon do Pará').tipo,'Aberto');
assert.deepEqual(towns.sort(prioridade).slice(0,3).map(c=>c.cidade),['Ananindeua','Bragança','Barcarena']);
assert.equal(towns[7].cidade,'Salinópolis');
assert.equal(towns[21].cidade,'Itupiranga');
console.log('OK · IBGE 2026 · 8.756.324 habitantes · 8 na classe 1 · 5 na classe 2 · 15 na classe 3 · 23 na classe 4');
console.log('OK · 168 lojas · 144 municípios · 51 oportunidades · 40 fundações possíveis · 9 reativações possíveis · 2 distritos');
