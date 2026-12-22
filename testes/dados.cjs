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
assert.equal(cities.length,19);
assert.equal(new Set(cities.map(c=>c.ibge)).size,19);
const keys = new Map();
const totals = Array.from({length:6},()=>[0,0]);
for (const c of cities) {
  const geom=polygons.get(c.ibge);
  const shapes=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
  assert(shapes.some(([outer,...holes])=>inside(c.local,outer)&&!holes.some(hole=>inside(c.local,hole))),c.cidade);
  for(const [i,type] of ['capitulos','priorados'].entries()) {
    totals[c.regiao-1][i]+=c[type].length;
    for(const unit of c[type]){
      const key=type+unit.numero;
      assert(unit.nome && Number.isInteger(unit.numero) && !keys.has(key),key);
      keys.set(key,c.regiao);
    }
  }
}
assert.deepEqual(totals,[[6,1],[4,2],[5,0],[3,0],[3,2],[2,2]]);
assert.equal(keys.get('capitulos1255'),1);
assert.equal(keys.get('capitulos1232'),3);
assert.equal(keys.get('priorados278'),6);
console.log('OK · 144 municípios · 19 sedes · 6 regiões · 23 capítulos · 7 priorados');
