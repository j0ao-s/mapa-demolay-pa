'use strict';

const powers={GLEPA:'#1876d8',GOB:'#ffcf05','GOPARÁ':'#12a064',Multi:'#e33c43'};
const classes={
  '1':['Altamente recomendável','#097853'],
  '2':['Recomendável','#84c95e'],
  '3':['Possível','#f2c43e'],
  '4':['Não recomendável','#ef893d'],
  aberto:['Capítulo aberto','#4087df'],
  pendente:['Sem classificação','#bdc6d0']
};
const dot=color=>`<i class="dot" style="--color:${color}"></i>`;
const fmt=(n,digits=0)=>n.toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const regionName=n=>n?n+'ª Região':'Região não atribuída';
const className=c=>Number(c.classe)?'Classe '+c.classe:classes[c.classe][0];
const unitName=u=>u.nome+' nº '+u.numero;
const locationName=c=>c.cidade+(c.municipio?', distrito de '+c.municipio:'');
const count=(n,s,p)=>fmt(n)+' '+(n===1?s:p);
let expansion=false, selected='', results=[], cities, refresh;
const isVisible=c=>results.includes(c);
const powerKey=c=>selected && selected!=='Multi' ? selected : c.potencia;
const color=c=>expansion?classes[c.classe][1]:powers[powerKey(c)];
const label=c=>locationName(c)+', '+(expansion?className(c)+', '+c.tipo:c.potencia);
const isFocused=()=>!!(selected||$('busca').value.trim()||$('regiao').value||$('tipo').value);
const byPower=(c,key)=>key==='Multi'?c.potencia==='Multi':c.potencias.includes(key);
const getLodges=pool=>pool.flatMap(c=>c.lojas);

function lodgeList(c){
  if(!c.lojas.length)return '<p>Nenhuma loja identificada nos cadastros consultados.</p>';
  return c.potencias.map(key=>{
    const list=c.lojas.filter(l=>l.potencia===key).sort((a,b)=>a.numero-b.numero);
    return `<h3 class="unit">${dot(powers[key])}${key} · ${list.length}</h3>
      <ul>${list.map(l=>`<li>${unitName(l)}</li>`).join('')}</ul>`;
  }).join('');
}

function viability(c) {
  const [desc,tint]=classes[c.classe];
  const stats=c.populacao ? [
    ['Estimativa 2026',fmt(c.populacao2026)],['Variação 2022–2026',(c.variacao>0?'+':'')+fmt(c.variacao,2)+'%'],
    ['População em 2022',fmt(c.populacao)],['Área em 2022',fmt(c.area,3)+' km²'],
    ['Homens de 10 a 19 anos em 2022',fmt(c.jovens)],['Parcela da população em 2022',fmt(100*c.jovens/c.populacao,2)+'%']
  ] : [];
  const criteria=c.usaPopulacaoMunicipal && c.populacaoReferencia
    ? `${count(c.lojas.length,'loja','lojas')} no distrito e ${fmt(c.populacaoReferencia)} habitantes em todo o município de ${c.municipio} (IBGE 2026).`
    : !c.populacaoReferencia?'População de referência indisponível. A classe fica pendente.':
    c.regulares.length?'Há capítulo em funcionamento na cidade.':
    !c.lojas.length?'A classificação exige ao menos uma loja identificada.':
    count(c.lojas.length,'loja','lojas')+' e '+fmt(c.populacao2026)+' habitantes na estimativa de 2026.';
  const referencia=c.classe==='2'?100000:50000;
  const ajuste=c.classe!==c.classeSemMargem
    ? `Com a tolerância de ${tolerancia}%, o corte cai de ${fmt(referencia)} para ${fmt(corte(referencia))} habitantes. Sem o ajuste, seria classe ${c.classeSemMargem}.`
    : c.usaPopulacaoMunicipal ? 'A estimativa é municipal. A população e o número de jovens do distrito estão indisponíveis.'
    : c.classe!==c.classeAnterior ? `Passou da classe ${c.classeAnterior} para a ${c.classe} pela estimativa de 2026, mesmo sem a tolerância.` : '';
  const nearby=c.proximo;
  return `<div class="veredito" style="--color:${tint}"><strong>${Number(c.classe)?className(c)+' · ':''}${desc}</strong>
    <small>${criteria}</small>${ajuste?`<small class="ajuste">${ajuste}</small>`:''}</div>
    ${stats.length?`<h3>População e território · IBGE</h3><dl class="metrics">${stats.map(([name,value])=>
      `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`:''}
    ${c.capitulos.length?`<h3>Histórico de capítulos</h3><ul>${c.capitulos.map(cap=>
      `<li>${unitName(cap)} · ${cap.status==='Inativo'?'Fechado':'Regular'}</li>`).join('')}</ul>`:
        c.fechado?'<h3>Histórico de capítulos</h3><p>Capítulo fechado. Nome e número a confirmar.</p>':''}
    ${nearby?`<h3>${nearby.capitulos.length>1?'Capítulos regulares mais próximos':'Capítulo regular mais próximo'}</h3><p>${nearby.cidade} · cerca de ${fmt(nearby.km)} km em linha reta</p>
      <ul>${nearby.capitulos.map(cap=>`<li>${unitName(cap)}</li>`).join('')}</ul>`:''}`;
}

function showCity(c) {
  const heading=expansion?c.tipo+' · '+regionName(c.regiao):c.potencias.join(' + ');
  openDetails(c,`<div class="unit">${dot(color(c))}${heading}</div>
    <h2 id="cidade">${c.cidade}</h2>
    ${c.municipio?`<small>Localidade de ${c.municipio}${c.alias?' · '+c.alias+' no IBGE':''}</small>`:''}
    ${expansion?viability(c):''}
    <h3 class="lodges-title">${count(c.lojas.length,'loja identificada','lojas identificadas')}</h3>
    ${lodgeList(c)}
    ${c.lojas.some(l=>l.potencia==='GLEPA'&&l.numero===10)?'<small>Para a loja nº 10 da GLEPA, a cidade foi identificada pelo endereço e CEP.</small>':''}
    <a class="jump" href="https://www.google.com/maps/search/?api=1&query=${c.local.join(',')}" target="_blank" rel="noopener noreferrer">${icon('pin')}Ver localidade no Google Maps</a>`);
}

function totals(){
  const towns=cities.filter(c=>!c.municipio);
  const districts=cities.filter(c=>c.municipio && Number(c.classe));
  const group=key=>towns.filter(c=>c.tipo===key).length;
  $('totais').innerHTML=[
    ['Municípios',towns.length],['Com capítulo aberto',group('Aberto')],['Fundações possíveis',group('Fundação')],
    ['Reativações possíveis',group('Reativação')],['Distritos avaliados',districts.length],['Classes 1 e 2',cities.filter(c=>['1','2'].includes(c.classe)).length]
  ].map(([text,value])=>`<div><strong>${value}</strong><span>${text}</span></div>`).join('');
  $('distritos').innerHTML=`<span>Distritos · população do município em 2026</span>
    ${districts.filter(c=>c.usaPopulacaoMunicipal).map(c=>`<button data-city="${c.id}">
      <b>${c.cidade}</b><span>${c.municipio} · ${fmt(c.populacaoReferencia)}</span>
      <strong style="--color:${classes[c.classe][1]}">${dot(classes[c.classe][1])}${className(c)} · ${count(c.lojas.length,'loja','lojas')}</strong>
    </button>`).join('')}`;
  const groups=[1,2,3,4,5,6,0];
  $('comparativo').innerHTML=`<table><thead><tr><th>Região</th><th>Fundação</th><th>Reativação</th><th>Classes 1 e 2</th><th>Com capítulo</th></tr></thead><tbody>
    ${groups.map(n=>{
      const group=towns.filter(c=>c.regiao===n);
      const total=key=>group.filter(c=>c.tipo===key).length;
      const priority=group.filter(c=>['1','2'].includes(c.classe)).length;
      return `<tr><th><button data-region="${n}">${n?n+'ª Região':'Não atribuída'}</button></th>
        <td>${total('Fundação')}</td><td>${total('Reativação')}</td><td><b>${priority}</b></td><td>${total('Aberto')}</td></tr>`;
    }).join('')}</tbody></table>`;
}

function renderLegend(){
  const items=expansion?classes:powers;
  $('legenda').innerHTML=['',...Object.keys(items)].map(key=>{
    const title=!key?'Todas as localidades':expansion?items[key][0]:key;
    const symbol=!key?icon('layers'):dot(expansion?items[key][1]:items[key]);
    const number=expansion&&Number(key)?`<span class="class-num"><span>Classe </span>${key}</span>`:'';
    const shortLabel=expansion&&key==='pendente'?'Pendente':expansion&&key==='aberto'?'Aberto':'';
    const caption=shortLabel?`<span class="short-label">${shortLabel}</span><span class="caption">${title}</span>`:number?`<span class="caption">${title}</span>`:title;
    return `<button class="region" data-filter="${key}" title="${title}">${symbol}${number}${caption}<span class="qty"></span></button>`;
  }).join('');
}

function renderList(){
  let html='';
  if(expansion){
    const ranked=results.filter(c=>Number(c.classe)).sort(prioridade);
    const others=results.filter(c=>!Number(c.classe));
    const row=c=>`<button class="rank-row" data-city="${c.id}">
      <span class="place"><strong>${c.cidade}</strong><small>${c.municipio?'Distrito de '+c.municipio:regionName(c.regiao)}</small></span>
      <span class="class-pill" style="--color:${color(c)}">${dot(color(c))}<span>${className(c)}${c.classe!==c.classeSemMargem?`<small>Margem de ${tolerancia}%</small>`:c.usaPopulacaoMunicipal?'<small>Base municipal</small>':c.classe!==c.classeAnterior?'<small>Reclassificada</small>':''}</span></span>
      <span class="purpose">${c.tipo}</span><span class="value">${c.lojas.length}<small> ${c.lojas.length===1?'loja':'lojas'}</small></span>
      <span class="value population"><small>População 2026 · </small>${c.populacaoReferencia==null?'—':fmt(c.populacaoReferencia)}${c.usaPopulacaoMunicipal?`<span class="municipal">${c.municipio}</span>`:''}</span>
      <span class="value youth">${c.jovens==null?'Sem dados<small> de jovens</small>':fmt(c.jovens)+'<small> jovens em 2022</small>'}</span>${icon('right')}</button>`;
    const head=`<div class="rank-row rank-head"><span>Localidade</span><span>Classe</span><span>Situação</span><span>Lojas</span><span>População<br>2026</span><span>Homens 10–19<br>2022</span></div>`;
    if(ranked.length)html=`<section class="rank">${head}${ranked.map(row).join('')}</section>`;
    for(const [type,title] of [['Distrito','Distritos pendentes'],['Aberto','Com capítulo aberto'],['Sem loja identificada','Sem loja identificada']]){
      const subset=others.filter(c=>c.tipo===type);
      if(subset.length)html+=`<details class="more" ${ranked.length?'':'open'}><summary>${title} · ${subset.length}</summary><div class="rank">${head}${subset.map(row).join('')}</div></details>`;
    }
  }else{
    html=Object.keys(powers).map(key=>{
      const group=results.filter(c=>powerKey(c)===key);
      if(!group.length)return '';
      return `<section><h3 class="group-title">${dot(powers[key])}${key}</h3>
        <div class="cards">${group.map(c=>`<button class="card" data-city="${c.id}">
          <strong>${c.cidade}</strong>${icon('right')}
          <span class="unit">${count(c.lojas.length,'loja','lojas')} · ${c.potencias.join(' + ')}</span>
          ${c.municipio?`<span class="unit">Distrito de ${c.municipio}</span>`:''}
        </button>`).join('')}</div></section>`;
    }).join('');
  }
  $('lista').innerHTML=html||'<p>Nenhuma localidade encontrada. Experimente limpar os filtros.</p>';
}

function filter(animate=true){
  const query=plain($('busca').value.trim());
  const reg=$('regiao').value, type=$('tipo').value;
  const pool=cities.filter(c=>(expansion||c.lojas.length) && c.key.includes(query) &&
    (!reg||c.regiao===Number(reg)) && (!type||c.tipo===type));
  const match=(c,k)=>!k || (expansion?c.classe===k:byPower(c,k));
  results=pool.filter(c=>match(c,selected));
  for(const btn of $('legenda').children){
    const k=btn.dataset.filter;
    const n=pool.filter(c=>match(c,k)).length;
    btn.setAttribute('aria-pressed',k===selected);
    btn.querySelector('.qty').textContent=n;
    btn.ariaLabel=(expansion&&Number(k)?'Classe '+k+' · ':'')+btn.title+', '+count(n,'localidade','localidades');
  }
  $('nota').hidden=!!results.length;
  $('nota').textContent=results.length?'':selected==='GOPARÁ'?'Sem cadastro do GOPARÁ nesta base.':'Nenhum resultado com esses filtros.';
  $('limpar').hidden=!isFocused();
  const total=count(results.length,'localidade','localidades');
  $('resultado').textContent=expansion?count(results.filter(c=>Number(c.classe)).length,'oportunidade','oportunidades')+' · '+total:
    total+' · '+count(getLodges(results).filter(l=>!selected||selected==='Multi'||l.potencia===selected).length,'loja','lojas');
  renderList();
  refresh(animate);
}

function reset(animate=true){
  selected='';
  $('tipo').value=$('regiao').value=$('busca').value='';
  filter(animate);
}

function changeMode(animate=true){
  expansion=location.hash==='#expansao';
  document.body.classList.toggle('expansion',expansion);
  for(const button of document.querySelectorAll('[data-mode]')){
    button.setAttribute('aria-pressed',expansion===(button.dataset.mode==='expansao'));
  }
  for(const id of ['totais','distritos','recorte','metodo','regional'])$(id).hidden=!expansion;
  $('titulo').textContent=expansion?'Expansão DeMolay':'Lojas Maçônicas';
  $('total').textContent=expansion?`${cities.filter(c=>!c.municipio).length} municípios e ${cities.filter(c=>c.municipio).length} distritos do Pará`:
    getLodges(cities).length+' lojas em '+cities.filter(c=>c.lojas.length).length+' localidades';
  $('atalho').textContent=expansion?'Ver ranking ↓':'Ver localidades ↓';
  $('dir').textContent=expansion?'Ranking de oportunidades':'Localidades por potência';
  $('rotulo').textContent=expansion?'IBGE 2026 · Tolerância de 2%':'Maçonaria no Pará';
  $('filtros').textContent=expansion?'Viabilidade':'Potências';
  $('guia').innerHTML=expansion?
    '<span class="ring"></span> Reativação · ◇ Distrito · <a href="#metodo">Ver critérios</a>':
    'Os totais contam localidades. <strong>Multi</strong> reúne as que têm mais de uma potência. Os filtros de cada potência também incluem essas localidades.';
  renderLegend();
  reset(animate);
}

async function start(){
  const [data,geo,context,units]=await loadData('expansao','unidades');
  cities=indicadores(data,units);
  for(const c of cities)c.key=plain([locationName(c),c.alias||'',...c.lojas.map(l=>l.nome+' '+l.numero)].join(' '));
  totals();
  refresh=await createMap({
    geo,context,cities,visible:isVisible,color,label,showCity,reset,focused:isFocused,
    names:['Salinópolis','Ananindeua','Bragança','Barcarena','Tucuruí','Redenção','Marituba','Breves','Abaetetuba','Santa Izabel do Pará','São Miguel do Guamá','Belém','Santarém','Itaituba','Marabá','Altamira','Castelo dos Sonhos','Crepurizão'],
    showAreas:()=>expansion,
    showMarker:(c,z)=>!expansion || c.municipio || c.tipo==='Reativação' || ['1','2'].includes(c.classe) ||
      (isFocused() && results.length<=30) || (z>=7 && c.lojas.length),
    markerClass:c=>c.municipio?'district':expansion&&c.tipo==='Reativação'?'restart':'',
    areaStyle:(c,show)=>({
      fillColor:show?color(c):'var(--pa)',color:show?'var(--paper)':'var(--edge)',
      weight:show?1.2:.75,fillOpacity:!show?1:c.classe==='pendente'?.5:.88
    })
  });
  $('legenda').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    selected=btn.dataset.filter===selected?'':btn.dataset.filter;
    filter();
  };
  $('busca').oninput=$('regiao').onchange=$('tipo').onchange=()=>filter();
  $('limpar').onclick=()=>reset();
  $('distritos').onclick=$('lista').onclick=e=>{
    const card=e.target.closest('[data-city]');
    if(card)showCity(cities.find(c=>c.id===card.dataset.city));
  };
  $('comparativo').onclick=e=>{
    const btn=e.target.closest('[data-region]');
    if(!btn)return;
    selected='';
    $('tipo').value=$('busca').value='';
    $('regiao').value=btn.dataset.region;
    filter();
    $('mapa').scrollIntoView();
  };
  $('guia').onclick=e=>{
    if(e.target.closest('a')){
      e.preventDefault();
      $('metodo').open=true;
      $('metodo').scrollIntoView();
    }
  };
  document.querySelector('.mode').onclick=e=>{
    const b=e.target.closest('[data-mode]');
    if(!b||b.getAttribute('aria-pressed')==='true')return;
    location.hash=b.dataset.mode;
  };
  // Preserve the selected tab in the URL while scrolling to sections.
  for(const link of document.querySelectorAll('a[href^="#"]')){
    link.onclick=e=>{
      e.preventDefault();
      $(link.hash.slice(1))?.scrollIntoView();
    };
  }
  window.addEventListener('hashchange',()=>changeMode());
  changeMode(false);
}
start().catch(error=>{console.error(error);$('erro').hidden=false});
