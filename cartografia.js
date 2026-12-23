'use strict';

const $ = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 900px)');
const theme = document.documentElement;
const plain = str => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const dialog = $('detalhe');
let active;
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
const reveal = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) {
    e.target.classList.add('reveal');
    reveal.unobserve(e.target);
  }
});
async function loadData(dataset,...extra){
  return Promise.all([dataset,'para','contexto',...extra].map(async name=>{
    const response=await fetch('dados/'+name+'.json'+(name==='unidades'?'?v=5':name==='expansao'?'?v=8':''));
    if(!response.ok)throw new Error(response.statusText);
    return response.json();
  }));
}

function openDetails(c, html) {
  active=c;
  $('ficha').innerHTML=html;
  document.querySelector(`[data-id="${c.id??c.ibge}"]`)?.classList.add('selected');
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

async function createMap({
  geo, context, cities, visible, color, label, names, showCity, reset, focused,
  inactive=()=>false, areaStyle, showAreas=()=>!!areaStyle,
  showMarker=()=>true, markerClass=()=>''
}) {
  let map, state, markers, pending;
  const areas=new Map();
  const municipalitiesOnly=cities.filter(c=>!c.municipio);
  await baseMap();
  map.on('moveend',scheduleMarkers);
  function touchMode(){
    if (!L.Browser.touch || document.body.classList.contains('full') || map.getZoom()>map.getMinZoom()+.15) map.dragging.enable();
    else map.dragging.disable();
  }
  map.on('zoomend',touchMode);
  $('tela').addEventListener('click',touchMode);
  touchMode();

  return function refresh(animate) {
    if(areaStyle) for(const c of municipalitiesOnly) {
      paint(c);
      if(inactive(c)) areas.get(c.ibge).bringToFront();
    }
    if(animate)fit();
    else scheduleMarkers();
  };

  async function baseMap() {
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
        poly.options.interactive = !!areaStyle && cities.some(c=>c.ibge===id);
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
    if(areaStyle) for (const c of municipalitiesOnly) {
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
    for (const el of document.querySelectorAll('header,.hero,aside,#diretorio,footer,.skip,.mode-bar,#totais,#distritos')) el.inert=on;
    if (on) map.scrollWheelZoom.enable();
    else map.scrollWheelZoom.disable();
  }
  function paint(c) {
    const show = showAreas() && visible(c), gray = inactive(c);
    const el=areas.get(c.ibge).getElement();
    if(el){
      el.style.pointerEvents=show?'auto':'none';
      el.classList.toggle('inactive-area',gray);
      el.style.setProperty('--color',color(c));
    }
    areas.get(c.ibge).setStyle(areaStyle(c, show, gray));
  }
  function fit(animate=true) {
    const bounds = state.getBounds();
    const padding = map.getSize().x<520 ? [12,26] : [34,26];
    // getBoundsZoom clamps to the previous minimum, which may come from fullscreen.
    map.setMinZoom(0);
    map.setMinZoom(map.getBoundsZoom(bounds,false,L.point(padding).multiplyBy(2))-.05);
    const targets = focused() ? cities.filter(visible) : [];
    const focus = !targets.length ? bounds : showAreas()
      ? L.latLngBounds(targets.map(c=>c.municipio ? L.latLngBounds([c.local]) : areas.get(c.ibge).getBounds()).flatMap(b=>[b.getSouthWest(),b.getNorthEast()]))
      : L.latLngBounds(targets.map(c=>c.local));
    // Leave room for the zoom controls and compass when fitting individual points.
    const margins=targets.length && !showAreas()
      ? {paddingTopLeft:[map.getSize().x<520 ? 72 : 84,84],paddingBottomRight:[26,44]}
      : {padding};
    map.fitBounds(focus,{...margins,maxZoom:8.5,animate:animate&&!motion.matches,duration:.45});
    if(markers)scheduleMarkers();
  }
  function scheduleMarkers(){
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(placeMarkers);
  }

  // Keep separate city targets even when their geographic positions are very close.
  function placeMarkers() {
    if(!map.getZoom())return;

    const compact=map.getSize().x<520;
    const size=24;
    measure.font='800 '+(innerWidth<=680?'11':'12')+'px Manrope,Arial';
    const parent=$('cartografia').getBoundingClientRect();
    const frame=map.containerPointToLayerPoint([0,0]);
    const reserved=[];
    const contexts=Array.from(document.querySelectorAll('.context'),el=>[el,el.getBoundingClientRect()]);
    for(const [el,box] of contexts){
      const x=box.x-parent.x+70, y=box.y-parent.y;
      const margin=el.classList.contains('ocean')?68:el.textContent.length*4;
      el.style.visibility=x<margin+5 || x>parent.width-margin-5 || y<0 || y>parent.height-18 ||
        (y>parent.height-34 && x<margin+110) || (x<margin+58&&y<200) || (x>parent.width-margin-56&&y<75)?'hidden':'visible';
      if(el.style.visibility==='visible'){
        reserved.push([frame.x+x-margin,frame.y+y,frame.x+x+margin,frame.y+y+18]);
      }
    }
    markers.clearLayers();
    const points=cities.filter(c=>visible(c) && showMarker(c,map.getZoom())).map(city=>{
      const pos=map.latLngToLayerPoint(city.local);
      const x=pos.x-frame.x, y=pos.y-frame.y;
      const inside=x>=0 && x<=parent.width && y>=0 && y<=parent.height;
      return {city,pos,point:pos.clone(),inside};
    });
    for(let k=0;k<36;k++) {
      for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
        const a=points[i], b=points[j];
        const dist=a.point.distanceTo(b.point);
        if(dist>=size)continue;
        const delta = dist ? a.point.subtract(b.point).multiplyBy((size-dist)/dist/2) : L.point(1,1);
        a.point=a.point.add(delta);
        b.point=b.point.subtract(delta);
      }
      // Keep displaced markers inside the viewport and clear of the controls.
      for(const {inside,point:p} of points) {
        if(!inside)continue;
        const y=p.y-frame.y;
        const left=y<(compact?183:214)?(compact?59:72):13;
        const right=y<(compact?67:85)?(compact?56:70):13;
        p.x=frame.x+Math.min(parent.width-right,Math.max(left,p.x-frame.x));
        p.y=frame.y+Math.min(parent.height-30,Math.max(13,y));
      }
    }
    const taken=points.map(({point:p})=>[p.x-size/2,p.y-size/2,p.x+size/2,p.y+size/2]);
    const {x:width,y:height}=map.getSize();
    taken.push(...reserved,
      [frame.x,frame.y,frame.x+(compact?51:63),frame.y+(compact?172:202)],
      [frame.x+width-58,frame.y,frame.x+width,frame.y+75],
      [frame.x,frame.y+height-34,frame.x+110,frame.y+height],
      [frame.x+width-165,frame.y+height-21,frame.x+width,frame.y+height]
    );
    const priority=c=>names.includes(c.cidade)?names.indexOf(c.cidade):100;
    points.sort((a,b)=>priority(a.city)-priority(b.city));
    for (const {city:c,point:p,pos} of points) {
      const marker=L.marker(map.layerPointToLatLng(p),{
        icon:L.divIcon({className:'city',html:`<i aria-hidden="true"></i><span>${c.cidade}</span>`,iconSize:[size,size]})
      }).addTo(markers).on('click',()=>showCity(c));
      const el=marker.getElement();
      const gray=inactive(c);
      el.classList.toggle('inactive',gray);
      el.setAttribute('aria-label',label(c,gray));
      el.onkeydown=e=>{if(e.key===' '){e.preventDefault();showCity(c)}};
      el.dataset.id=c.id??c.ibge;
      const extra=markerClass(c);
      if(extra)el.classList.add(extra);
      if(active===c)el.classList.add('selected');
      el.style.setProperty('--color',color(c));
      el.style.setProperty('--length',p.distanceTo(pos)+'px');
      el.style.setProperty('--angle',Math.atan2(pos.y-p.y,pos.x-p.x)+'rad');
      const span=el.querySelector('span');
      const w=Math.ceil(measure.measureText(c.cidade).width), h=16, gap=size/2+4;
      const slots=[[gap,-8],[-gap-w,-8],[-w/2,-gap-h],[-w/2,gap],[gap-4,-gap-h],[-gap-w+4,gap],[gap-4,gap],[-gap-w+4,-gap-h]];
      const open=slots.find(([x,y])=>{
        const left=p.x+x,top=p.y+y;
        if(left<frame.x+6||left+w>frame.x+width-6||top<frame.y+4||top+h>frame.y+height-4)return false;
        return taken.every(([l,t,r,b])=>left+w+3<l||left-3>r||top+h+2<t||top-2>b);
      });
      const [x,y]=open||slots[p.x-frame.x>width/2?1:0];
      span.style.left=(x+size/2)+'px';
      span.style.top=(y+size/2)+'px';
      if(!open || (!focused() && map.getZoom()<6.45 && priority(c)>=(compact?7:10)))span.style.display='none';
      else taken.push([p.x+x,p.y+y,p.x+x+w,p.y+y+h]);
    }
    $('quadro').classList.add('pronto');
    $('menos').disabled=map.getZoom()<=map.getMinZoom()+.06;
    $('mais').disabled=map.getZoom()>=map.getMaxZoom();
  }
}
