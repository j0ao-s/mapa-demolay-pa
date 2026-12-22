'use strict';

const $ = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 900px)');
const theme = document.documentElement;
const colors = ['', '#2876d1', '#d74546', '#14875d', '#dc691b', '#8954cb', '#c38a0a'];
const fills = ['', '#579dff', '#ff6766', '#4bc596', '#ff9b51', '#ac7bef', '#f8c743'];
const plain = str => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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
const dialog = $('detalhe');
let cities, units, map, state, markers, filtered, active, regions;
let region = 0;
const areas = new Map();
const yieldFrame = () => new Promise(resolve => requestAnimationFrame(()=>setTimeout(resolve,0)));
const measure = document.createElement('canvas').getContext('2d');

function themeIcon() {
  const dark = theme.dataset.theme === 'escuro';
  $('tema').innerHTML = icon(dark ? 'sun' : 'moon');
  $('tema').title = $('tema').ariaLabel = dark ? 'Ativar tema claro' : 'Ativar tema escuro';
}
themeIcon();
$('tema').onclick = () => {
  theme.dataset.theme = theme.dataset.theme === 'escuro' ? 'claro' : 'escuro';
  themeIcon();
  try {localStorage.setItem('tema', theme.dataset.theme)} catch {}
};
const links = document.querySelectorAll('nav a');
new IntersectionObserver(([entry]) => {
  links[Number(entry.isIntersecting)].setAttribute('aria-current','location');
  links[Number(!entry.isIntersecting)].removeAttribute('aria-current');
}, {rootMargin:'0px 0px -45%'}).observe($('diretorio'));
const reveal = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) {
    e.target.classList.add('reveal');
    reveal.unobserve(e.target);
  }
});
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

async function baseMap(geo, context) {
  map = L.map('cartografia', {
    attributionControl:false,zoomControl:false,scrollWheelZoom:false,
    zoomSnap:.05,zoomDelta:.75,maxZoom:12,zoomAnimation:!motion.matches,
    fadeAnimation:!motion.matches,markerZoomAnimation:!motion.matches,
    maxBounds:[[-20,-74],[12,-33]],maxBoundsViscosity:.85
  });
  L.control.scale({imperial:false,maxWidth:90}).addTo(map);
  function layer(geometry, style) {
    return L.geoJSON(geometry,{interactive:false,style:{weight:1,opacity:1,fillOpacity:1,...style}}).addTo(map);
  }
  await yieldFrame();
  const outline=L.geoJSON(context.estado,{interactive:false,style:{color:'var(--outline)',weight:1.25,fill:false}});
  state=outline;
  fit(false);
  await yieldFrame();
  layer(context.terra,{stroke:false,fillColor:'var(--land)'});
  layer(context.fronteiras,{color:'var(--edge)'});
  await yieldFrame();
  const municipalities=L.geoJSON(null,{
    style:{weight:.75,color:'var(--edge)',fillColor:'var(--pa)',fillOpacity:1},
    onEachFeature(f,poly) {
      const id=f.properties.ibge;
      poly.options.interactive = cities.some(c=>c.ibge===id);
      areas.set(id,poly);
    }
  }).addTo(map);
  for(let i=0;i<geo.features.length;i+=36){
    municipalities.addData(geo.features.slice(i,i+36));
    await yieldFrame();
  }
  layer(context.rios,{color:'var(--river)',weight:1.1,opacity:.88});
  outline.addTo(map);
  await yieldFrame();
  const labels = [
    ['AMAZONAS',-3.8,-59.9],['AMAPÁ',1.45,-51.6],['MATO GROSSO',-10.7,-55],
    ['MARANHÃO',-5.2,-45.3],['TOCANTINS',-9.6,-48.1],['RORAIMA',1.6,-60.9],
    ['SURINAME',4.2,-55.95],['GUIANA',4.2,-59.25],['GUIANA FRANCESA',4.8,-53.1],
    ['Oceano Atlântico',1.9,-47.85]
  ];
  for (const [label,lat,lng] of labels) {
    L.marker([lat,lng],{icon:L.divIcon({className:'context'+(label.includes('Oceano')?' ocean':''),html:label,iconSize:[140,18]}),interactive:false,keyboard:false}).addTo(map);
  }
  await yieldFrame();
  markers = L.layerGroup().addTo(map);
  for (const c of cities) {
    const poly = areas.get(c.ibge);
    poly.on('click',()=> {if (visible(c)) showCity(c)});
    poly.on('mouseover',()=>{if(visible(c)) poly.setStyle({fillOpacity:1,weight:2.2})});
    poly.on('mouseout',()=>paint(c));
  }
  let initialSize = map.getSize();
  new ResizeObserver(()=>{
    const size = L.point($('quadro').clientWidth,$('quadro').clientHeight);
    if(size.equals(initialSize))return;
    initialSize=size;
    map.invalidateSize({pan:false,animate:false});
    fit(false);
  }).observe($('quadro'));
  $('mais').onclick=()=>map.zoomIn();
  $('menos').onclick=()=>map.zoomOut();
  $('centrar').onclick=()=>reset();
  $('tela').onclick=()=>fullscreen(!document.body.classList.contains('full'));
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !dialog.open && document.body.classList.contains('full')) fullscreen(false);
  });
  document.querySelectorAll('button[aria-label]').forEach(b=>b.title=b.ariaLabel);
}
function fullscreen(on) {
  document.body.classList.toggle('full',on);
  $('tela').setAttribute('aria-pressed',on);
  $('tela').ariaLabel = $('tela').title = on?'Sair da tela cheia':'Tela cheia';
  $('tela').innerHTML = icon(on?'x':'expand');
  for (const el of document.querySelectorAll('header,.hero,aside,#diretorio,footer,.skip')) el.inert=on;
  if (on) map.scrollWheelZoom.enable();
  else map.scrollWheelZoom.disable();
}
const resultsByCity = new Map();
const visible = c => resultsByCity.has(c);
const inactive = c => visible(c) && resultsByCity.get(c).every(u=>u.status==='Inativo');
function paint(c) {
  const show = visible(c), gray = inactive(c);
  const el=areas.get(c.ibge).getElement();
  if(el){
    el.style.pointerEvents=show?'auto':'none';
    el.classList.toggle('inactive-area',gray);
    el.style.setProperty('--color',colors[c.regiao]);
  }
  areas.get(c.ibge).setStyle({
    color:show ? colors[c.regiao] : 'var(--edge)',
    weight:gray ? 2 : show ? 1.35 : .75,
    fillColor:gray ? 'var(--inactive-land)' : show ? fills[c.regiao] : 'var(--pa)',
    fillOpacity:gray ? .94 : show ? .82 : 1
  });
}
function fit(animate=true) {
  const bounds = state.getBounds();
  const padding = map.getSize().x<520 ? [12,26] : [34,26];
  map.setMinZoom(map.getBoundsZoom(bounds,false,L.point(padding).multiplyBy(2))-.05);
  const targets = region ? cities.filter(visible) : [];
  const focus = region && targets.length
    ? L.latLngBounds(targets.map(c=>areas.get(c.ibge).getBounds()).flatMap(b=>[b.getSouthWest(),b.getNorthEast()]))
    : bounds;
  map.fitBounds(focus,{padding,maxZoom:8.5,animate:animate&&!motion.matches,duration:.45});
  if(markers)scheduleMarkers();
}
let pending;
function scheduleMarkers(){
  cancelAnimationFrame(pending);
  pending=requestAnimationFrame(placeMarkers);
}

// Keep separate city targets even when their geographic positions are very close.
function placeMarkers() {
  if(!filtered || !map.getZoom())return;

  const compact=map.getSize().x<520;
  const size=24;
  measure.font='800 '+(innerWidth<=680?'11':'12')+'px Manrope,Arial';
  const parent=$('cartografia').getBoundingClientRect();
  const contexts=Array.from(document.querySelectorAll('.context'),el=>[el,el.getBoundingClientRect()]);
  for(const [el,box] of contexts){
    const x=box.x-parent.x+70, y=box.y-parent.y;
    const margin=el.classList.contains('ocean')?68:el.textContent.length*4;
    el.style.visibility=x<margin+5 || x>parent.width-margin-5 || y<0 || y>parent.height-18 ||
      (y>parent.height-34 && x<margin+110) || (x<margin+58&&y<200) || (x>parent.width-margin-56&&y<75)?'hidden':'visible';
  }
  markers.clearLayers();
  const points=cities.filter(visible).map(city=>{
    const pos=map.latLngToLayerPoint(city.local);
    return {city,pos,point:pos.clone()};
  });
  for(let k=0;k<24;k++) {
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
      const a=points[i], b=points[j];
      const dist=a.point.distanceTo(b.point);
      if(dist>=size)continue;
      const delta = dist ? a.point.subtract(b.point).multiplyBy((size-dist)/dist/2) : L.point(1,1);
      a.point=a.point.add(delta);
      b.point=b.point.subtract(delta);
    }
  }
  const taken=points.map(({point:p})=>[p.x-size/2,p.y-size/2,p.x+size/2,p.y+size/2]);
  const frame=map.containerPointToLayerPoint([0,0]);
  const width=map.getSize().x;
  const names = ['Belém','Santarém','Marabá','Altamira','Itaituba','Novo Progresso','São Félix do Xingu','Paragominas','Castanhal','Tucumã'];
  const priority=c=>names.includes(c.cidade)?names.indexOf(c.cidade):100;
  points.sort((a,b)=>priority(a.city)-priority(b.city));
  for (const {city:c,point:p,pos} of points) {
    const marker=L.marker(map.layerPointToLatLng(p),{
      icon:L.divIcon({className:'city',html:`<i aria-hidden="true"></i><span>${c.cidade}</span>`,iconSize:[size,size]})
    }).addTo(markers).on('click',()=>showCity(c));
    const el=marker.getElement();
    const gray=inactive(c);
    el.classList.toggle('inactive',gray);
    el.setAttribute('aria-label',c.cidade+', '+c.regiao+'ª Região'+(gray?', somente inativas':''));
    el.onkeydown=e=>{if(e.key===' '){e.preventDefault();showCity(c)}};
    el.dataset.id=c.ibge;
    if(active===c)el.classList.add('selected');
    el.style.setProperty('--color',colors[c.regiao]);
    el.style.setProperty('--length',p.distanceTo(pos)+'px');
    el.style.setProperty('--angle',Math.atan2(pos.y-p.y,pos.x-p.x)+'rad');
    const span=el.querySelector('span');
    const w=Math.ceil(measure.measureText(c.cidade).width), h=16, gap=size/2+4;
    const slots=[[gap,-8],[-gap-w,-8],[-w/2,-gap-h],[-w/2,gap],[gap-4,-gap-h],[-gap-w+4,gap],[gap-4,gap],[-gap-w+4,-gap-h]];
    const open=slots.find(([x,y])=>{
      const left=p.x+x,top=p.y+y;
      if(left<frame.x+6||left+w>frame.x+width-6)return false;
      return taken.every(([l,t,r,b])=>left+w+3<l||left-3>r||top+h+2<t||top-2>b);
    });
    const [x,y]=open||slots[p.x-frame.x>width/2?1:0];
    span.style.left=(x+size/2)+'px';
    span.style.top=(y+size/2)+'px';
    if(!open || (!region && map.getZoom()<6.45 && priority(c)>=(compact?7:10)))span.style.display='none';
    else taken.push([p.x+x,p.y+y,p.x+x+w,p.y+y+h]);
  }
  $('quadro').classList.add('pronto');
  $('menos').disabled=map.getZoom()<=map.getMinZoom()+.06;
  $('mais').disabled=map.getZoom()>=map.getMaxZoom();
}

function showCity(c, selectedKey) {
  active=c;
  const items=resultsByCity.get(c);
  let html=`<div class="unit"><i class="dot" style="--color:${colors[c.regiao]}"></i>${c.regiao}ª Região</div><h2 id="cidade">${c.cidade}</h2>`;
  html+='<div class="city-units">';
  for(const [type,{title,symbol}] of Object.entries(byType)) {
    const group=items.filter(u=>u.type===type);
    if(group.length)html+=`<h3 class="unit">${icon(symbol)}${title}${group.length>1?'s':''}</h3>`+
      group.map(u=>`<p class="${u.id===selectedKey?'highlight':''}"><span>${u.nome} <b>nº ${u.numero}</b>${chapterLine(u)}</span>${badge(u.status)}</p>`).join('');
  }
  $('ficha').innerHTML=html+'</div>';
  document.querySelector(`[data-id="${c.ibge}"]`)?.classList.add('selected');
  dialog.showModal();
  dialog.scrollTop=0;
  $('ficha').querySelector('.highlight')?.scrollIntoView({block:'nearest',behavior:'instant'});
}
$('fechar').onclick=()=>dialog.close();
dialog.onclose=()=>{
  active=null;
  document.querySelector('.selected')?.classList.remove('selected');
};
dialog.onclick=e=>{
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
};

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
  for(const c of cities) {
    paint(c);
    if(inactive(c)) areas.get(c.ibge).bringToFront();
  }
  if(animate)fit();
  else scheduleMarkers();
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
  const [data,geo,context]=await Promise.all(['unidades','para','contexto'].map(async name=>{
    const response=await fetch('dados/'+name+'.json'+(name==='unidades'?'?v=5':''));
    if(!response.ok)throw new Error(response.statusText);
    return response.json();
  }));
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
  await baseMap(geo,context);
  await yieldFrame();
  filter(false);
  map.on('moveend',scheduleMarkers);
  function touchMode(){
    if (!L.Browser.touch || document.body.classList.contains('full') || map.getZoom()>map.getMinZoom()+.15) map.dragging.enable();
    else map.dragging.disable();
  }
  map.on('zoomend',touchMode);
  $('tela').addEventListener('click',touchMode);
  touchMode();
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
