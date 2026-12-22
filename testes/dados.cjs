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
assert.equal(belem.castelos.find(u=>u.numero===62).capitulo,85);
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
console.log('OK · 41 localidades maçônicas · 26 GLEPA · 8 GOB · 0 GOPARÁ · 7 Multi');
