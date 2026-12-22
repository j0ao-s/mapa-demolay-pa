'use strict';

const powers = {
  GLEPA: {color:'#1876d8', title:'Grande Loja Maçônica do Estado do Pará'},
  GOB: {color:'#ffcf05', title:'Grande Oriente do Brasil'},
  'GOPARÁ': {color:'#12a064', title:'Grande Oriente do Pará'},
  Multi: {color:'#e33c43', title:'Mais de uma potência'}
};
const dot = power => `<i class="dot" style="--color:${powers[power].color}"></i>`;
const placeLabel = c => c.cidade + (c.municipio ? ', município de '+c.municipio : '');

function showCity(c) {
  const url='https://www.google.com/maps/search/?api=1&query='+c.local.join(',');
  openDetails(c,`<div class="unit">${dot(c.potencia)}${c.potencia}</div>
    <h2 id="cidade">${placeLabel(c)}</h2>
    <p>${powers[c.potencia].title}</p>
    <small>${c.potencia==='Multi'?'A fonte não especifica quais potências estão presentes. ':''}O ponto indica a localidade, sem endereço de loja.</small>
    <a class="jump" href="${url}" target="_blank" rel="noopener noreferrer">${icon('pin')}Ver localidade no Google Maps</a>`);
}

async function start() {
  const [cities,geo,context]=await loadData('lojas');
  let power='', results=cities;
  const refreshMap=await createMap({
    geo, context, cities, showCity, reset,
    visible:c=>results.includes(c), focused:()=>!!power || results.length!==cities.length,
    label:c=>placeLabel(c)+', '+c.potencia, color:c=>powers[c.potencia].color,
    names:['Soure','Oriximiná','Rurópolis','Breves','Jacundá','Santana do Araguaia','Castelo dos Sonhos','Crepurizão','Bragança','Rio Maria']
  });
  $('total').textContent=cities.length+' localidades mapeadas';
  $('potencias').innerHTML=['',...Object.keys(powers)].map(key=>
    `<button class="region" data-power="${key}">
      ${key?dot(key)+key:icon('layers')+'Todas as localidades'}
      <span class="qty"></span>${icon('right')}</button>`
  ).join('');

  function filter(animate=true) {
    const query=plain($('busca').value.trim());
    const pool=cities.filter(c=>plain(placeLabel(c)).includes(query));
    results=pool.filter(c=>!power || c.potencia===power);
    for(const btn of $('potencias').children){
      const key=btn.dataset.power;
      const total=key?pool.filter(c=>c.potencia===key).length:pool.length;
      btn.setAttribute('aria-pressed',key===power);
      btn.querySelector('.qty').textContent=total;
    }
    const empty=power && !cities.some(c=>c.potencia===power)
      ? 'Nenhum ponto de '+power+' na fonte.'
      : 'Nenhuma localidade encontrada.';
    $('nota').hidden=!!results.length;
    $('nota').textContent=results.length?'':empty;
    $('limpar').hidden=!query&&!power;
    $('resultado').textContent=results.length===1?'1 localidade encontrada':results.length+' localidades encontradas';
    $('lista').innerHTML=Object.keys(powers).map(key=>{
      const group=results.filter(c=>c.potencia===key);
      if(!group.length)return '';
      return `<section><h3 class="group-title">${dot(key)}${key}</h3>
        <div class="cards">${group.map(c=>`<button class="card" data-city="${c.ibge}">
          <strong>${c.cidade}</strong>${icon('right')}
          ${c.municipio?`<span class="unit">Município de ${c.municipio}</span>`:''}
        </button>`).join('')}</div></section>`;
    }).join('')||`<p>${empty}</p>`;
    reveal.disconnect();
    for(const el of $('lista').children)reveal.observe(el);
    refreshMap(animate);
  }

  function reset() {
    power='';
    $('busca').value='';
    filter();
  }
  $('potencias').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    power=btn.dataset.power===power?'':btn.dataset.power;
    filter();
  };
  $('busca').oninput=()=>filter();
  $('limpar').onclick=reset;
  $('lista').onclick=e=>{
    const card=e.target.closest('button');
    if(card)showCity(cities.find(c=>c.ibge===+card.dataset.city));
  };
  filter(false);
}
start().catch(error=>{console.error(error);$('erro').hidden=false});
