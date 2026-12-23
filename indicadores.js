'use strict';

// A tolerância é uma regra de planejamento. A estimativa do IBGE permanece intacta.
const tolerancia=2;
const corte=(referencia,percentual=tolerancia)=>Math.ceil(referencia*(100-percentual)/100);

function classificar(populacao, lojas, aberto=false, percentual=tolerancia) {
  if (aberto) return 'aberto';
  if (!lojas || !populacao) return 'pendente';
  if (lojas>=2) return populacao>=corte(50000,percentual)?'1':'3';
  if (populacao>=corte(100000,percentual)) return '2';
  return populacao>=corte(50000,percentual)?'3':'4';
}

function distancia([lat,lon],[lat2,lon2]) {
  const rad=Math.PI/180;
  const h=Math.sin((lat2-lat)*rad/2)**2+
    Math.cos(lat*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
}

function indicadores(localidades,unidades) {
  const cadastro=new Map(unidades.map(c=>[c.ibge,c]));
  const municipios=new Map(localidades.filter(c=>!c.municipio).map(c=>[c.ibge,c]));
  const dados=localidades.map(c=>{
    const capitulos=c.municipio ? [] : cadastro.get(c.ibge)?.capitulos || [];
    const regulares=capitulos.filter(u=>u.status==='Regular'||u.status==='Em Observação');
    const aberto=regulares.length>0;
    // O distrito usa apenas a população de referência. Lojas e capítulos são locais.
    const usaPopulacaoMunicipal=!!c.municipio && c.populacao2026==null;
    const populacaoReferencia=usaPopulacaoMunicipal ? municipios.get(c.ibge)?.populacao2026 : c.populacao2026;
    const classe=classificar(populacaoReferencia,c.lojas.length,aberto);
    const classeSemMargem=classificar(populacaoReferencia,c.lojas.length,aberto,0);
    const classeAnterior=classificar(c.populacao,c.lojas.length,aberto,0);
    const variacao=c.populacao && c.populacao2026 ? 100*(c.populacao2026-c.populacao)/c.populacao : null;
    const tipo=regulares.length ? 'Aberto' : capitulos.length || c.fechado ? 'Reativação'
      : c.municipio ? 'Distrito' : classe==='pendente' ? 'Sem loja identificada' : 'Fundação';
    const potencias=[...new Set(c.lojas.map(l=>l.potencia))];
    const potencia=potencias.length>1 ? 'Multi' : potencias[0];
    const id=c.municipio ? c.ibge+'-distrito-'+c.cidade.replaceAll(' ','-') : String(c.ibge);
    return {...c,id,capitulos,regulares,populacaoReferencia,usaPopulacaoMunicipal,classe,classeSemMargem,classeAnterior,variacao,tipo,potencias,potencia};
  });
  const abertos=dados.filter(c=>c.regulares.length);
  for(const c of dados) {
    if(!c.regulares.length && abertos.length){
      c.proximo=abertos.map(a=>({cidade:a.cidade,capitulos:a.regulares,km:distancia(c.local,a.local)}))
        .sort((a,b)=>a.km-b.km)[0];
    }
  }
  return dados;
}

function prioridade(a,b) {
  return (Number(a.classe)||5)-(Number(b.classe)||5) ||
    (b.jovens??-1)-(a.jovens??-1) || a.cidade.localeCompare(b.cidade,'pt-BR');
}

if(typeof module!=='undefined')module.exports={classificar,indicadores,prioridade,distancia};
