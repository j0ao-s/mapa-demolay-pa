'use strict';

const colors = ['', '#2876d1', '#d74546', '#14875d', '#dc691b', '#8954cb', '#c38a0a'];
const fills = ['', '#579dff', '#ff6766', '#4bc596', '#ff9b51', '#ac7bef', '#f8c743'];
const byType = {
  capitulos: {title:'Capítulo',symbol:'temple'},
  priorados: {title:'Priorado',symbol:'shield'},
  castelos: {title:'Castelo',symbol:'castle'},
  clubes: {title:'Clube',symbol:'club'}
};
const statusClass = {'Regular':'regular', 'Inativo':'inativo'};
const badge = status => `<span class="badge ${statusClass[status]}">${status}</span>`;
const chapterLine = u => u.chapter
  ? `<span class="chapter-link">${icon('temple')}<span>Capítulo ${u.chapter.nome} nº ${u.chapter.numero}</span></span>`
  : '';
let cities, units, filtered, regions, refreshMap;
let region = 0;
const links = document.querySelectorAll('nav a');
new IntersectionObserver(([entry]) => {
  links[Number(entry.isIntersecting)].setAttribute('aria-current','location');
  links[Number(!entry.isIntersecting)].removeAttribute('aria-current');
}, {rootMargin:'0px 0px -45%'}).observe($('diretorio'));
function counters(totals) {
  const elements = document.querySelectorAll('.stats strong');
  const start = performance.now();
  function tick(now) {
    const fraction = motion.matches ? 1 : Math.min(1, Math.max(0, (now-start)/780));
    elements.forEach((el,i) => {
      const number=String(Math.round(totals[i]*(1-(1-fraction)**3)));
      if(el.textContent!==number)el.textContent=number;
    });
    if (fraction < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const resultsByCity = new Map();
const visible = c => resultsByCity.has(c);
const inactive = c => visible(c) && resultsByCity.get(c).every(u=>u.status==='Inativo');
function areaStyle(c, show, gray) {
  return {
    color:show ? colors[c.regiao] : 'var(--edge)',
    weight:gray ? 2 : show ? 1.35 : .75,
    fillColor:gray ? 'var(--inactive-land)' : show ? fills[c.regiao] : 'var(--pa)',
    fillOpacity:gray ? .94 : show ? .82 : 1
  };
}

function showCity(c, selectedKey) {
  const items=resultsByCity.get(c);
  let html=`<div class="unit"><i class="dot" style="--color:${colors[c.regiao]}"></i>${c.regiao}ª Região</div><h2 id="cidade">${c.cidade}</h2>`;
  html+='<div class="city-units">';
  for(const [type,{title,symbol}] of Object.entries(byType)) {
    const group=items.filter(u=>u.type===type);
    if(group.length)html+=`<h3 class="unit">${icon(symbol)}${title}${group.length>1?'s':''}</h3>`+
      group.map(u=>`<p class="${u.id===selectedKey?'highlight':''}"><span>${u.nome} <b>nº ${u.numero}</b>${chapterLine(u)}</span>${badge(u.status)}</p>`).join('');
  }
  openDetails(c,html+'</div>');
}

function list() {
  const query=plain($('busca').value.trim());
  const results=filtered.filter(u=>u.key.includes(query));
  $('limpar').hidden=!query&&!region&&!$('categorias').value&&!$('situacao').value;
  $('resultado').textContent=results.length===1?'1 unidade encontrada':results.length+' unidades encontradas';
  $('lista').innerHTML=regions.map(r=>{
    const group=results.filter(u=>u.city.regiao===r);
    if(!group.length)return '';
    return `<section><h3 class="group-title"><i class="dot" style="--color:${colors[r]}"></i>${r}ª Região</h3>
      <div class="cards">${group.map(u=>`<button class="card" data-city="${u.city.ibge}" data-unit="${u.id}">
      <span class="unit">${icon(byType[u.type].symbol)}${byType[u.type].title} nº ${u.numero}</span>
      ${icon('right')}<strong>${u.nome}</strong>${chapterLine(u)}
      <span class="card-bottom"><span class="unit">${icon('pin')}${u.city.cidade}</span>${badge(u.status)}</span>
      </button>`).join('')}</div></section>`;
  }).join('')||'<p>Nenhuma unidade encontrada. Tente outro nome ou limpe os filtros.</p>';
  reveal.disconnect();
  for(const el of $('lista').children)reveal.observe(el);
}
function filter(animate=true) {
  const category=$('categorias').value;
  const status=$('situacao').value;
  const pool=units.filter(u=>(!category||u.type===category) && (!status||u.status===status));
  filtered=pool.filter(u=>!region||u.city.regiao===region);
  for (const btn of $('regioes').children) {
    const r=Number(btn.dataset.region);
    const total=r?pool.filter(u=>u.city.regiao===r).length:pool.length;
    btn.setAttribute('aria-pressed',r===region);
    btn.querySelector('.qty').textContent=total;
  }
  $('nota').hidden=!!filtered.length;
  $('nota').textContent=filtered.length ? '' : 'Nenhuma organização com estes filtros.';
  resultsByCity.clear();
  for(const unit of filtered){
    if(!visible(unit.city))resultsByCity.set(unit.city,[]);
    resultsByCity.get(unit.city).push(unit);
  }
  refreshMap(animate);
  list();
}
function reset(){
  $('categorias').value='';
  $('situacao').value='';
  region=0;
  $('busca').value='';
  $('regioes').scrollLeft=0;
  filter();
}

async function start(){
  const [data,geo,context]=await loadData('unidades');
  cities=data;
  regions=[...new Set(cities.map(c=>c.regiao))].sort();
  const chapters=new Map(cities.flatMap(c=>c.capitulos.map(chapter=>[chapter.numero,chapter])));
  units=cities.flatMap(city=>Object.keys(byType).flatMap(type=>city[type].map(u=>{
    const chapter=chapters.get(u.capitulo);
    if((type==='clubes'||type==='castelos') && !chapter){
      throw new Error(`Capítulo ausente ou inválido em ${type} nº ${u.numero}`);
    }
    const parent=chapter ? `Capítulo ${chapter.nome} ${chapter.numero}` : '';
    return {
      ...u,city,type,chapter,id:type+u.numero,
      status:u.status==='Em Observação' ? 'Regular' : u.status,
      key:plain(`${u.nome} ${u.numero} ${city.cidade} ${parent}`)
    };
  })));
  counters([regions.length,...Object.keys(byType).map(type=>units.filter(u=>u.type===type).length),cities.length]);
  $('regioes').innerHTML=[0,...regions].map(r=>`<button class="region" data-region="${r}">
    ${r?`<i class="dot" style="--color:${colors[r]}"></i>${r}ª Região`:icon('layers')+'Todas as regiões'}
    <span class="qty"></span>${icon('right')}</button>`).join('');
  await yieldFrame();
  refreshMap=await createMap({
    geo, context, cities, visible, inactive, areaStyle, showCity, reset,
    color:c=>colors[c.regiao], focused:()=>!!region,
    label:(c,gray)=>c.cidade+', '+c.regiao+'ª Região'+(gray?', somente inativas':''),
    names:['Belém','Santarém','Marabá','Altamira','Itaituba','Novo Progresso','São Félix do Xingu','Paragominas','Castanhal','Tucumã']
  });
  filter(false);
  $('categorias').onchange=()=>filter();
  $('situacao').onchange=()=>filter();
  $('regioes').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    region=+b.dataset.region;
    if(mobile.matches)$('regioes').scrollTo({left:b.offsetLeft-$('regioes').offsetLeft-18,behavior:motion.matches?'instant':'smooth'});
    filter();
  };
  $('busca').oninput=list;
  $('limpar').onclick=reset;
  $('lista').onclick=e=>{
    const card=e.target.closest('button');
    if(card)showCity(cities.find(c=>c.ibge===+card.dataset.city),card.dataset.unit);
  };
}
start().catch(error=>{console.error(error);$('erro').hidden=false});
