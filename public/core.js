/* Lignée, moteur : dates, arbre, sources, contrôles, GEDCOM, courriers, stockage */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https?:\/\//i.test(String(u||''))?String(u):'';
const uid=(p='p')=>p+Math.random().toString(36).slice(2,9);
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[œ]/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
const NOW=new Date(),YEAR=NOW.getFullYear();
const nf=n=>Number(n).toLocaleString('fr-FR');

/* ---------- Dates ---------- */
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MKEY=MOIS.map(fold);
const REP=['vendemiaire','brumaire','frimaire','nivose','pluviose','ventose','germinal','floreal','prairial','messidor','thermidor','fructidor','complementaire'];
const REP0=['1792-09-22','1793-09-22','1794-09-22','1795-09-23','1796-09-22','1797-09-22','1798-09-22','1799-09-23','1800-09-23','1801-09-23','1802-09-23','1803-09-24','1804-09-23','1805-09-23'];
const ROM={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12,xiii:13,xiv:14};
const p2=n=>String(n).padStart(2,'0');
function okDay(y,m,d){const t=new Date(Date.UTC(2000,m-1,d));t.setUTCFullYear(y);return m>=1&&m<=12&&d>=1&&t.getUTCMonth()===m-1&&t.getUTCDate()===d}
function parseDate(s){
  s=String(s||'').trim();if(!s)return'';
  let m;
  if(/^~?\d{4}(-\d\d){0,2}$/.test(s)){const[y,mo,d]=s.replace('~','').split('-').map(Number);return mo&&(mo>12||mo<1)||d&&!okDay(y,mo,d)?null:s}
  const f=fold(s);
  m=f.match(/^(\d{1,2})(?:er)?\s+(?:jour\s+)?([a-z]+)\s+an\s+(\d{1,2}|[ivx]+)$/);
  if(m){const k=REP.findIndex(r=>r.startsWith(m[2].slice(0,5))),an=+m[3]||ROM[m[3]];
    if(k>=0&&an>=1&&an<=14&&+m[1]>=1&&+m[1]<=30){const t=new Date(REP0[an-1]+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+k*30+ +m[1]-1);return t.toISOString().slice(0,10)}return null}
  m=s.match(/^(\d{1,2})[\/.\-\s](\d{1,2})[\/.\-\s](\d{4})$/);
  if(m)return okDay(+m[3],+m[2],+m[1])?`${m[3]}-${p2(m[2])}-${p2(m[1])}`:null;
  m=f.match(/^(?:(\d{1,2})(?:er)?\s+)?([a-z]{3,})\s+(\d{4})$/);
  if(m){const k=MKEY.findIndex(x=>x===m[2]||x.startsWith(m[2])&&m[2].length>2);if(k>=0){if(m[1])return okDay(+m[3],k+1,+m[1])?`${m[3]}-${p2(k+1)}-${p2(m[1])}`:null;return`${m[3]}-${p2(k+1)}`}}
  m=f.match(/^(\d{1,2})\s+(\d{4})$/);if(m&&+m[1]>=1&&+m[1]<=12)return`${m[2]}-${p2(m[1])}`;
  m=f.match(/(\d{4})/);if(m)return(/vers|env|circa|avant|apres|~|abt|bef|aft|about|before|after|entre|\bca?\b/.test(f)?'~':'')+m[1];
  return null}
const yr=d=>{const m=String(d||'').match(/\d{4}/);return m?+m[0]:null};
const approx=d=>String(d||'').startsWith('~');
function fmtDate(d){if(!d)return'';const a=approx(d);const[y,m,j]=d.replace('~','').split('-');
  const t=m?(j?(+j===1?'1er':+j)+' ':'')+MOIS[m-1]+' '+(+y):String(+y);return a?'vers '+t:t}
const inputDate=d=>{if(!d)return'';const[y,m,j]=d.replace('~','').split('-');return approx(d)?'vers '+y:j?`${j}/${m}/${y}`:m?`${m}/${y}`:y};

/* ---------- Arbre ---------- */
function newTree(title){const id=uid('t');return{id,v:1,title:title||'Mon arbre',root:null,people:{},mar:{},docs:[],stories:[],nar:null,cands:[],log:[],steps:{},done:{},no:[],vu:{},created:Date.now(),updated:Date.now()}}
const sosaGen=s=>Math.floor(Math.log2(s));
class Model{
  constructor(t){this.t=t;this.build()}
  build(){const t=this.t,P=t.people;this.kids={};
    for(const id in P)for(const k of['f','m']){const q=P[id][k];if(q&&!P[q])delete P[id][k];else if(q)(this.kids[q]??=[]).push(id)}
    this.by=new Map;this.occ={};this.maxG=0;
    let lv=t.root&&P[t.root]?[[1,t.root]]:[],g=0;
    while(lv.length&&g<24&&this.by.size<16000){const nx=[];for(const[s,id]of lv){this.by.set(s,id);(this.occ[id]??=[]).push(s);if(P[id].f)nx.push([2*s,P[id].f]);if(P[id].m)nx.push([2*s+1,P[id].m])}this.maxG=g;lv=nx;g++}
    this._e={};this.docsOf={};for(const d of t.docs)for(const w of d.who||[])(this.docsOf[w]??=[]).push(d)}
  p(id){return this.t.people[id]}
  name(id){const p=this.p(id);if(!p)return'Inconnu';return((p.g||'')+' '+(p.s||'')).trim()||(p.x==='F'?'Inconnue':'Inconnu')}
  short(id){const p=this.p(id);return(p?.g||p?.s||'?').split(/[\s-]/)[0]}
  ini(id){const p=this.p(id);const s=(p.s||'').replace(/^((du|de la|de|des|d'|la|le)\s*)+/i,'');return((p.g||'?')[0]+(s[0]||'')).toUpperCase()}
  estY(id,dep=0){if(id in this._e)return this._e[id];this._e[id]=null;const p=this.p(id);let y=yr(p.b?.d);if(!y&&yr(p.e?.d))y=yr(p.e.d)-60;
    if(!y&&dep<30)for(const k of this.kids[id]||[]){const c=this.estY(k,dep+1);if(c){y=y?Math.min(y,c-28):c-28}}
    return this._e[id]=y}
  living(id){const p=this.p(id);if(p.e)return false;const b=yr(p.b?.d);if(b)return YEAR-b<105;let y=this.estY(id);if(!y){const k=this.sibs(id).map(s=>yr(this.p(s).b?.d)).filter(Boolean);y=k.length?Math.max(...k):[p.f,p.m].filter(Boolean).map(q=>(this.estY(q)||9999)+30).sort((a,b)=>b-a)[0]}if(y&&YEAR-y>=115)return false;return true}
  life(id){const p=this.p(id),b=p.b?.d,e=p.e?.d;const f=d=>d?(approx(d)?'v. ':'')+yr(d):'';
    if(b&&e)return f(b)+' – '+f(e);if(b)return(p.x==='F'?'Née ':p.x==='M'?'Né ':'Naissance ')+(approx(b)?f(b).replace('v. ','vers '):'en '+f(b));if(e)return(p.x==='F'?'Morte ':p.x==='M'?'Mort ':'Décès ')+(approx(e)?f(e).replace('v. ','vers '):'en '+f(e));return''}
  rel(id){const o=this.occ[id];if(!o){const pr=(this.kids[id]||[]).length?'Parent':'Famille';return pr}const g=sosaGen(Math.min(...o)),F=this.p(id).x==='F';
    if(g===0)return'Point de départ';if(g===1)return F?'Mère':'Père';if(g===2)return F?'Grand-mère':'Grand-père';if(g===3)return F?'Arrière-grand-mère':'Arrière-grand-père';
    return(F?'Aïeule':'Aïeul')+', '+g+'e génération'}
  side(id){const o=this.occ[id];if(!o||o[0]<2)return'';let s=o[0];while(s>3)s>>=1;return s===2?'branche paternelle':'branche maternelle'}
  marKey(a,b){return[a,b].sort().join('|')}
  spouses(id){const S=new Set;for(const k of this.kids[id]||[]){const p=this.p(k);const o=p.f===id?p.m:p.f;if(o)S.add(o)}for(const k in this.t.mar){const[a,b]=k.split('|');if(a===id&&this.p(b))S.add(b);if(b===id&&this.p(a))S.add(a)}return[...S]}
  sibs(id){const p=this.p(id),S=new Set;for(const q of[p.f,p.m])for(const k of this.kids[q]||[])if(k!==id)S.add(k);return[...S]}
  events(id){const p=this.p(id),F=p.x==='F',E=[];
    if(p.b&&(p.b.d||p.b.p))E.push({...p.b,h:'Naissance',k:'n'});
    for(const w of this.spouses(id)){const m=this.t.mar[this.marKey(id,w)];if(m)E.push({...m,h:'Mariage avec '+this.name(w),k:'m',w})}
    for(const k of this.kids[id]||[]){const c=this.p(k);if(c.b?.d)E.push({d:c.b.d,p:c.b.p,la:c.b.la,lo:c.b.lo,h:'Naissance de '+(c.g||'son enfant'),k:'c',w:k})}
    for(const e of p.ev||[])E.push({...e,k:'x'});
    if(p.e&&(p.e.d||p.e.p||p.e.x))E.push({...p.e,x:undefined,h:p.e.d||p.e.p?'Décès':'Décès, date inconnue',k:'d'});
    const o={n:0,m:2,c:2,x:2,d:3};
    return E.map((e,i)=>({...e,i})).sort((a,b)=>(yr(a.d)??(a.k==='n'?0:9999))-(yr(b.d)??(b.k==='n'?0:9999))||String(a.d||'').replace('~','').localeCompare(String(b.d||'').replace('~',''))||o[a.k]-o[b.k])}
  places(yf){const M={};for(const id in this.t.people){const p=this.p(id);const E=[];if(p.b?.la!=null)E.push({...p.b,h:'Naissance'});if(p.e?.la!=null)E.push({...p.e,h:'Décès',x:0});for(const e of p.ev||[])if(e.la!=null)E.push(e);
      for(const w of this.spouses(id)){const m=this.t.mar[this.marKey(id,w)];if(m?.la!=null)E.push({...m,h:'Mariage avec '+this.name(w)})}
      for(const e of E){const y=yr(e.d);if(yf&&(!y||y<yf[0]||y>yf[1]))continue;const k=e.la.toFixed(2)+','+e.lo.toFixed(2);const q=M[k]??={k,la:e.la,lo:e.lo,n:e.p,ev:[],who:new Set};q.ev.push({...e,id});q.who.add(id)}}
    return Object.values(M)}
}
const TIER={a:{n:'Preuve solide',c:'a',d:"Un acte d'époque lu, ou deux sources indépendantes qui concordent."},b:{n:'Indice sérieux',c:'b',d:"Une source fiable, mais l'acte d'origine n'a pas été lu."},c:{n:'Piste',c:'c',d:"Arbre en ligne, base participative ou souvenir de famille. À confirmer avant de bâtir dessus."},m:{n:'Dit par la famille',c:'m',d:"Donnée fournie au départ. Un acte la fera passer en preuve solide."}};
const KIND={1:"Acte d'époque",2:'Source publiée',3:'Arbre ou base participative',4:'Témoignage'};

/* ---------- Pays et sources ---------- */
const PAYS={FR:'France',IT:'Italie',PT:'Portugal',ES:'Espagne',BE:'Belgique',CH:'Suisse',LU:'Luxembourg',DE:'Allemagne',NL:'Pays-Bas',GB:'Royaume-Uni',IE:'Irlande',AT:'Autriche',PL:'Pologne',CZ:'Tchéquie',HU:'Hongrie',HR:'Croatie',SI:'Slovénie',GR:'Grèce',RO:'Roumanie',DK:'Danemark',SE:'Suède',NO:'Norvège',MC:'Monaco',SM:'Saint-Marin',MT:'Malte',DZ:'Algérie',MA:'Maroc',TN:'Tunisie'};
const PAYSF=Object.fromEntries(Object.entries(PAYS).map(([k,v])=>[fold(v),k]));
function ccOf(o){if(!o)return null;if(o.c)return o.c;const a=String(o.p||'').split(',');const l=fold(a.at(-1).replace(/\(.*\)/,''));if(a.length>1&&PAYSF[l])return PAYSF[l];if(a.length===1&&PAYSF[l])return PAYSF[l];return o.p?'FR':null}
const dptOf=o=>o?.dp||(String(o?.p||'').match(/\((\d{2,3}|2[AB])\)/)||[])[1]||null;
const town=o=>String(o?.p||'').split(',')[0].replace(/\(.*?\)/g,'').trim();
const enc=encodeURIComponent,qs=o=>Object.entries(o).filter(([,v])=>v).map(([k,v])=>k+'='+enc(v)).join('&');
const g1=p=>(p.g||'').split(/[\s,]+/)[0]||'';
/* chaque source : quand elle vaut la peine, où cliquer, ce qu'elle apporte */
const SRC=[
 {id:'insee',n:'Fichier des décès INSEE',o:'État, matchID',cc:'FR',free:1,k:1,g:"Date et commune de naissance et de décès exactes",
  on:(p,c)=>c.dead&&(!c.e||c.e>=1970)&&(!c.b||c.b>1865),why:()=>'Tous les décès enregistrés en France depuis 1970',
  url:p=>'https://deces.matchid.io/search?'+qs({advanced:'true',ln:p.s,fn:g1(p),bd:p.b?.d&&!approx(p.b.d)?p.b.d.split('-').reverse().join('/'):yr(p.b?.d)}),
  api:p=>'https://deces.matchid.io/deces/api/v1/search?'+qs({lastName:p.s,firstName:g1(p),birthDate:yr(p.b?.d),size:20})},
 {id:'recens',n:'Recensements 1836 à 1936',o:'FranceArchives, projet Socface',cc:'FR',free:1,k:1,g:"Le foyer entier : conjoint, enfants, âges, métier, adresse",
  on:(p,c)=>c.b?c.b<1936&&(c.e||c.b+80)>1836:c.y&&c.y<1936&&c.y>1756,why:()=>'Recherche par nom dans 20 recensements, lus par une IA. Essayez les variantes',
  url:p=>'https://francearchives.gouv.fr/fr/basedenoms?'+qs({es_names:p.s,es_forenames:g1(p),es_locations:town(p.b)})},
 {id:'ad',n:"Registres d'état civil et paroissiaux",o:'Archives départementales',cc:'FR',free:1,k:1,g:"L'acte lui-même, avec le nom des parents",
  on:(p,c)=>c.y&&c.y<YEAR-75,why:(p,c)=>c.y<1793?'Avant 1793, cherchez les baptêmes, mariages et sépultures de la paroisse':'Commencez par les tables décennales de la commune, puis ouvrez le registre',
  url:p=>{const d=dptOf(p.b)||dptOf(p.e);return(d&&AD[d])||'https://francearchives.gouv.fr/map/223682'},lab:p=>{const d=dptOf(p.b)||dptOf(p.e);return d?'Département '+d:null}},
 {id:'mairie',n:"Copie intégrale de l'acte",o:'Mairie de naissance',cc:'FR',free:1,k:1,g:"Noms, dates et lieux de naissance des deux parents",letter:1,
  on:(p,c)=>c.b&&c.b>=YEAR-130&&town(p.b),why:(p,c)=>c.b<YEAR-75?'Plus de 75 ans : communicable à tous':'Moins de 75 ans : réservée au titulaire, à ses descendants, ascendants ou conjoint',url:()=>'https://www.service-public.gouv.fr/particuliers/vosdroits/R1406'},
 {id:'matri',n:'Registres matricules militaires',o:'FranceArchives et archives départementales',cc:'FR',free:1,k:1,g:'Parents, métier, taille, visage, adresses successives',
  on:(p,c)=>p.x==='M'&&c.y>=1847&&c.y<=1921,why:(p,c)=>'Classe '+(c.y+20)+', bureau du lieu de résidence à 20 ans',url:p=>'https://francearchives.gouv.fr/fr/basedenoms?'+qs({es_names:p.s,es_forenames:g1(p)})},
 {id:'mdh',n:'Mémoire des hommes',o:'Ministère des Armées',cc:'FR',free:1,k:1,g:'Mort pour la France : date, lieu, unité',on:(p,c)=>p.x==='M'&&c.y>=1865&&c.y<=1928&&c.dead,why:()=>'Morts pour la France, déportés, résistants, fusillés',url:()=>'https://www.memoiredeshommes.defense.gouv.fr/'},
 {id:'leonore',n:'Base Léonore',o:'Archives nationales',cc:'FR',free:1,k:1,g:'Dossier avec acte de naissance et carrière',on:(p,c)=>c.dead&&c.y&&c.y>1740&&(c.e||c.y+60)<1977,why:()=>"Légion d'honneur, décédés avant 1977",url:()=>'https://www.leonore.archives-nationales.culture.gouv.fr/ui/'},
 {id:'geneanet',n:'Geneanet',o:'Site collaboratif',cc:'*',k:3,g:"Arbres déjà faits par des cousins, relevés d'associations",on:(p,c)=>c.dead,why:()=>"Excellent pour trouver une piste, jamais suffisant comme preuve",url:p=>'https://www.geneanet.org/fonds/individus/?'+qs({nom:p.s,prenom:g1(p),go:1})},
 {id:'fs',n:'FamilySearch',o:'Compte gratuit',cc:'*',free:1,k:2,g:'Registres numérisés du monde entier, dont Italie et Portugal',on:(p,c)=>c.dead,why:()=>"Index par nom, puis image de l'acte",url:p=>'https://www.familysearch.org/search/record/results?'+qs({'q.surname':p.s,'q.givenName':g1(p),'q.birthLikeDate.from':yr(p.b?.d)?yr(p.b.d)-2:'','q.birthLikeDate.to':yr(p.b?.d)?yr(p.b.d)+2:'','q.birthLikePlace':town(p.b)})},
 {id:'gallica',n:'Gallica et presse ancienne',o:'BnF',cc:'FR',free:1,k:2,g:'Avis de décès, mariages, faits divers, promotions',on:(p,c)=>c.dead&&c.y&&c.y<1930&&c.y>1700,why:()=>'La presse locale cite les gens ordinaires',url:p=>'https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&query='+enc(`(gallica all "${g1(p)} ${p.s}")`)},
 {id:'antenati',n:'Portale Antenati',o:"Ministère de la Culture italien",cc:'IT',free:1,k:1,g:"L'acte numérisé, avec le nom des parents",on:(p,c)=>c.y&&c.y<YEAR-70,why:(p,c)=>"Recherche par nom, ou par commune si le nom n'est pas indexé",url:p=>'https://antenati.cultura.gov.it/search-nominative/?'+qs({cognome:p.s,nome:g1(p)})},
 {id:'an_it',n:'Portale Archivi Nazionali',o:'Archives nationales italiennes',cc:'IT',free:1,k:1,g:"Antenati, soldats et partisans réunis",on:(p,c)=>c.dead,why:()=>'Ouvert en octobre 2026, recherche par nom, lieu et année',url:()=>'https://archivinazionali.cultura.gov.it/it/'},
 {id:'comune',n:"Estratto per copia integrale",o:'Comune de naissance',cc:'IT',free:1,k:1,letter:1,g:'Acte complet avec les parents',on:(p,c)=>c.y>1866&&town(p.b),why:()=>"Pour les actes trop récents pour Antenati, écrivez à l'Ufficio di Stato Civile",url:()=>'https://antenati.cultura.gov.it/'},
 {id:'tombo',n:'tombo.pt',o:'Index des archives portugaises',cc:'PT',free:1,k:1,g:'Le livre paroissial exact de la freguesia',on:(p,c)=>c.y&&c.y<1925,why:()=>'Choisissez la freguesia : baptêmes, mariages, décès jusque vers 1911',url:()=>'https://tombo.pt/'},
 {id:'digitarq',n:'Digitarq',o:'Archives nationales portugaises',cc:'PT',free:1,k:1,g:'Registres et passeports numérisés',on:(p,c)=>c.dead,why:()=>"Un seul moteur pour la Torre do Tombo et 15 archives de district",url:()=>'https://digitarq.arquivos.pt/'},
 {id:'conserv',n:'Certidão de nascimento',o:'Conservatória do Registo Civil',cc:'PT',k:1,letter:1,g:'Acte complet avec parents et grands-parents',on:(p,c)=>c.y>=1911&&town(p.b),why:()=>"L'état civil portugais commence en 1911",url:()=>'https://digitarq.arquivos.pt/'},
 {id:'pares',n:'PARES',o:'Archives espagnoles',cc:'ES',free:1,k:1,g:'Exilés, militaires, fonds historiques',on:(p,c)=>c.dead,why:()=>"Utile pour les réfugiés de la guerre d'Espagne",url:()=>'https://pares.mcu.es/ParesBusquedas20/catalogo/search'},
 {id:'rcivil',n:'Certificado literal',o:'Registro Civil',cc:'ES',free:1,k:1,letter:1,g:'Parents et grands-parents',on:(p,c)=>c.y>=1871&&town(p.b),why:()=>"L'état civil espagnol commence en 1871, et cite les grands-parents",url:()=>'https://pares.mcu.es/ParesBusquedas20/catalogo/search'},
 {id:'agatha',n:'AGATHA',o:"Archives de l'État belge",cc:'BE',free:1,k:1,g:'État civil et registres paroissiaux',on:(p,c)=>c.y&&c.y<YEAR-75,why:()=>'Recherche par nom et par commune',url:()=>'https://agatha.arch.be/fr/'},
 {id:'openarch',n:'Open Archives',o:'Archives néerlandaises et belges',cc:'NL,BE',free:1,k:1,g:'Index par nom avec lien vers l’acte',on:(p,c)=>c.dead,why:()=>'Recherche directe par nom',url:p=>'https://www.openarchieven.nl/search.php?name='+enc(((g1(p)+' '+(p.s||'')).trim()))},
 {id:'matric',n:'Matricula',o:'Archives diocésaines',cc:'DE,AT,LU,PL,SI,HR,IT,CH',free:1,k:1,g:'Registres paroissiaux numérisés',on:(p,c)=>c.y&&c.y<1930,why:()=>'Naviguez par diocèse puis par paroisse',url:()=>'https://data.matricula-online.eu/'},
 {id:'gedbas',n:'GEDBAS',o:'Association CompGen',cc:'DE',free:1,k:3,g:'Arbres et relevés allemands',on:(p,c)=>c.dead,why:()=>'Bon point d’entrée pour un nom allemand ou alsacien',url:()=>'https://gedbas.genealogy.net/'},
 {id:'hls',n:'Répertoire des noms de famille suisses',o:'Dictionnaire historique de la Suisse',cc:'CH',free:1,k:2,g:"La commune d'origine, clé de toute recherche suisse",on:p=>!!p.s,why:()=>"Les actes suisses suivent la commune d'origine, pas le lieu de naissance",url:()=>'https://familiennamenbuch.ch/'},
 {id:'freebmd',n:'FreeBMD',o:'Bénévoles britanniques',cc:'GB',free:1,k:2,g:'Index des naissances, mariages et décès',on:(p,c)=>c.y>1780&&c.y<1975,why:()=>'État civil anglais et gallois depuis 1837',url:()=>'https://www.freebmd.org.uk/'},
 {id:'geneteka',n:'Geneteka',o:'Société généalogique polonaise',cc:'PL',free:1,k:2,g:'Index par nom et paroisse',on:(p,c)=>c.dead,why:()=>'Des millions d’actes indexés par des bénévoles',url:()=>'https://geneteka.genealodzy.pl/'},
 {id:'anom',n:"État civil d'outre-mer",o:'ANOM',cc:'DZ,MA,TN',free:1,k:1,g:'Actes français d’Algérie et des colonies',on:(p,c)=>c.y&&c.y<YEAR-75,why:()=>'Pour les Français nés en Algérie avant l’indépendance',url:()=>'https://recherche-anom.culture.gouv.fr/'},
 {id:'arolsen',n:'Arolsen Archives',o:'Centre international sur les persécutions nazies',cc:'*',free:1,k:1,g:'Déportés, travailleurs forcés, personnes déplacées',on:(p,c)=>c.y>=1870&&c.y<=1945&&c.dead&&(!c.e||c.e>=1933),why:()=>'Vaut la peine si la famille a connu la déportation ou le STO',low:1,url:p=>'https://collections.arolsen-archives.org/en/search?s='+enc(((p.s||'')+' '+g1(p)).trim())}
];
function ctxOf(M,id){const p=M.p(id);return{b:yr(p.b?.d),e:yr(p.e?.d),y:M.estY(id),dead:!M.living(id),cc:ccOf(p.b)||ccOf(p.e)||null}}
function sourcesFor(M,id){const p=M.p(id),c=ctxOf(M,id);if(!p.s)return[];const cc=c.cc||'FR';
  return SRC.filter(s=>(s.cc==='*'||s.cc.split(',').includes(cc))&&s.on(p,c)).map(s=>({s,why:s.why(p,c),url:s.url(p),lab:s.lab?.(p),st:M.t.steps[id+':'+s.id]})).sort((a,b)=>(a.s.cc==='*')-(b.s.cc==='*')||(a.s.low||0)-(b.s.low||0))}
/* plan : d'abord les branches les plus courtes, puis la qualité */
function planFor(M){const out=[];for(const[s,id]of M.by){const p=M.p(id),g=sosaGen(s);if(out.some(x=>x.id===id))continue;const miss=[];if(!p.f)miss.push('père');if(!p.m)miss.push('mère');
    const prec=[p.b?.d,p.b?.p,p.e?.d,p.e?.p].filter(Boolean).length;if(!miss.length&&(g>4||prec>2))continue;if(!p.s)continue;
    const S=sourcesFor(M,id);if(!S.length)continue;
    out.push({id,g,miss,prec,S,score:(miss.length?100:30)+(M.living(id)?-200:0)+(M.t.done?.[id]&&miss.length?40:0)+g*4+prec*4})}
  return out.sort((a,b)=>b.score-a.score)}

/* ---------- Contrôles ---------- */
function audit(M){const A=[],P=M.t.people,add=(l,id,h,x)=>A.push({l,id,h,x});
  for(const id in P){const p=P[id],b=yr(p.b?.d),e=yr(p.e?.d),ap=approx(p.b?.d)||approx(p.e?.d),n=M.name(id);
    if(b&&e&&e<b)add(3,id,`${n} meurt avant de naître`,`Né en ${b}, mort en ${e}. L'une des deux dates est fausse.`);
    if(b&&e&&e-b>105&&!ap)add(2,id,`${n} aurait vécu ${e-b} ans`,'Possible mais rare. Vérifiez qu’il ne s’agit pas de deux homonymes.');
    for(const[k,l,lo,hi]of[['f','père',14,75],['m','mère',13,52]]){const q=p[k]&&P[p[k]];if(!q)continue;const qb=yr(q.b?.d),qe=yr(q.e?.d),fz=approx(q.b?.d)||approx(p.b?.d);
      if(b&&qb&&(b-qb<lo||b-qb>hi)&&!(fz&&b-qb>5&&b-qb<90))add(b-qb<lo?3:2,id,`Âge impossible pour ${k==='f'?'le':'la'} ${l} de ${n}`,`${M.name(p[k])} aurait eu ${b-qb} ans à sa naissance.`);
      if(b&&qe&&!fz&&b>qe+(k==='f'?1:0))add(3,id,`${n} naît après la mort de ${k==='f'?'son père':'sa mère'}`,`${M.name(p[k])} meurt en ${qe}, la naissance est de ${b}.`)}
    if(p.f&&p.f===p.m)add(3,id,`${n} a deux fois le même parent`,'Corrigez la fiche.');
    if(p.note&&/contest|vérifier|diff[èe]re|contradic/i.test(p.note))add(1,id,`Question ouverte sur ${n}`,p.note)}
  const seen={};for(const id in P){const p=P[id];if(!p.s||!p.g||!yr(p.b?.d))continue;const k=fold(p.g+' '+p.s)+yr(p.b.d);if(seen[k])add(2,id,`${M.name(id)} figure peut-être deux fois`,'Même nom et même année de naissance sur deux fiches.');seen[k]=id}
  if(!M.t.demo)for(const[s,id]of M.by){const p=P[id];if(sosaGen(s)>4)continue;if(!p.b?.p&&p.s&&s>1)add(1,id,`Commune de naissance manquante : ${M.name(id)}`,'C’est la donnée qui débloque le plus de registres.')}
  return A.sort((a,b)=>b.l-a.l)}

/* ---------- GEDCOM ---------- */
const GM=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const gDate=d=>{if(!d)return'';const[y,m,j]=d.replace('~','').split('-');return(approx(d)?'ABT ':'')+(j?+j+' ':'')+(m?GM[m-1]+' ':'')+y};
function pgDate(s){s=String(s||'').toUpperCase().replace(/@#D[A-Z ]+@\s*/g,'').trim();const m=s.match(/(?:(\d{1,2})\s+)?(?:([A-Z]{3})\s+)?(\d{3,4})/);if(!m)return'';const a=/ABT|EST|CAL|BEF|AFT|BET|ENV|VERS/.test(s),y=m[3].padStart(4,'0'),k=GM.indexOf(m[2]);return a?'~'+y:k>=0?y+'-'+p2(k+1)+(m[1]?'-'+p2(m[1]):''):y}
function toGed(M,mask){const t=M.t,L=['0 HEAD','1 SOUR LIGNEE','2 NAME Lignée','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8','1 LANG French'];const I={},ids=Object.keys(t.people);ids.forEach((id,i)=>I[id]='@I'+(i+1)+'@');const F={};
  for(const id of ids){const p=t.people[id];if(p.f||p.m){const k=(p.f||'')+'|'+(p.m||'');(F[k]??={f:p.f,m:p.m,c:[]}).c.push(id)}}
  for(const k in t.mar){const[a,b]=k.split('|');if(!t.people[a]||!t.people[b])continue;const[h,w]=t.people[a].x==='F'?[b,a]:[a,b];F[h+'|'+w]??={f:h,m:w,c:[]}}
  const FK=Object.keys(F);const one=s=>String(s||'').replace(/[\r\n]+/g,' ').replace(/@/g,'@@');
  for(const id of ids){const p=t.people[id],hid=mask&&M.living(id);L.push(`0 ${I[id]} INDI`);
    L.push(hid?'1 NAME Vivant //':`1 NAME ${one(p.g)} /${one(p.s)}/`);if(p.x==='M'||p.x==='F')L.push('1 SEX '+p.x);
    if(!hid){for(const[k,g]of[['b','BIRT'],['e','DEAT']])if(p[k]){L.push(`1 ${g}${k==='e'&&!p[k].d&&!p[k].p?' Y':''}`);if(p[k].d)L.push('2 DATE '+gDate(p[k].d));if(p[k].p){L.push('2 PLAC '+one(p[k].p));if(p[k].la!=null)L.push('3 MAP','4 LATI '+(p[k].la<0?'S':'N')+Math.abs(p[k].la),'4 LONG '+(p[k].lo<0?'W':'E')+Math.abs(p[k].lo))}}
      if(p.o)L.push('1 OCCU '+one(p.o));for(const e of p.ev||[]){L.push('1 EVEN '+one(e.x).slice(0,200),'2 TYPE '+one(e.h));if(e.d)L.push('2 DATE '+gDate(e.d));if(e.p)L.push('2 PLAC '+one(e.p))}
      if(p.note)L.push('1 NOTE '+one(p.note).slice(0,240));for(const s of p.src||[])L.push('1 NOTE Source : '+one(s.t+(s.u?' '+s.u:'')).slice(0,240))}
    FK.forEach((k,i)=>{if(F[k].c.includes(id))L.push(`1 FAMC @F${i+1}@`);if(F[k].f===id||F[k].m===id)L.push(`1 FAMS @F${i+1}@`)})}
  FK.forEach((k,i)=>{const f=F[k];L.push(`0 @F${i+1}@ FAM`);if(f.f)L.push('1 HUSB '+I[f.f]);if(f.m)L.push('1 WIFE '+I[f.m]);f.c.forEach(c=>L.push('1 CHIL '+I[c]));const m=f.f&&f.m&&t.mar[M.marKey(f.f,f.m)];if(m&&!(mask&&(M.living(f.f)||M.living(f.m)))){L.push('1 MARR');if(m.d)L.push('2 DATE '+gDate(m.d));if(m.p)L.push('2 PLAC '+one(m.p))}});
  L.push('0 TRLR');return L.join('\r\n')}
function fromGed(txt){const R=[];const st=[];for(const l of txt.replace(/^\ufeff/,'').split(/\r\n|\n|\r/)){const m=l.match(/^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?:\s(.*))?$/);if(!m)continue;const n={l:+m[1],id:m[2],t:m[3].toUpperCase(),v:(m[4]||'').replace(/@@/g,'@'),c:[]};if(n.l===0)R.push(n);else st[n.l-1]?.c.push(n);st[n.l]=n;st.length=n.l+1}
  const t=newTree('Arbre importé'),I={};const kid=(n,k)=>n.c.find(x=>x.t===k);const ev=n=>{if(!n)return;const d=pgDate(kid(n,'DATE')?.v),pl=kid(n,'PLAC')?.v,o={};if(d)o.d=d;if(pl)o.p=pl.split(',').map(s=>s.trim()).filter(Boolean).filter((s,i,a)=>i===0||PAYSF[fold(s)]&&fold(s)!=='france').join(', ');const dp=(pl||'').match(/\b(\d{2}|2[AB]|97\d)\d{0,3}\b/);if(dp&&pl.length<200&&AD[dp[1]]!==undefined)o.dp=dp[1];const mp=kid(kid(n,'PLAC')||{c:[]},'MAP');if(mp){const f=s=>{const v=parseFloat(String(s||'').replace(/^[NSEW]/i,''));return/^[SW]/i.test(s||'')?-v:v};const la=f(kid(mp,'LATI')?.v),lo=f(kid(mp,'LONG')?.v);if(isFinite(la)&&isFinite(lo)){o.la=la;o.lo=lo}}return o};
  for(const n of R)if(n.t==='INDI'){const id=uid();I[n.id]=id;const nm=kid(n,'NAME'),m=(nm?.v||'').match(/^([^/]*)\/?([^/]*)\/?/);const p={g:(kid(nm||{c:[]},'GIVN')?.v||m?.[1]||'').trim().replace(/,/g,' ').replace(/\s+/g,' '),s:(kid(nm||{c:[]},'SURN')?.v||m?.[2]||'').trim(),x:kid(n,'SEX')?.v||'?',t:'c',src:[{t:'Import GEDCOM',k:3}]};const b=ev(kid(n,'BIRT')||kid(n,'BAPM')||kid(n,'CHR')),e=ev(kid(n,'DEAT')||kid(n,'BURI'));if(b&&(b.d||b.p))p.b=b;if(e)p.e=Object.keys(e).length?e:{x:1};const o=kid(n,'OCCU');if(o?.v)p.o=o.v;t.people[id]=p}
  for(const n of R)if(n.t==='FAM'){const h=I[kid(n,'HUSB')?.v],w=I[kid(n,'WIFE')?.v];if(h&&t.people[h].x==='?')t.people[h].x='M';if(w&&t.people[w].x==='?')t.people[w].x='F';for(const c of n.c)if(c.t==='CHIL'&&I[c.v]){if(h)t.people[I[c.v]].f=h;if(w)t.people[I[c.v]].m=w}const m=ev(kid(n,'MARR'));if(m&&h&&w)t.mar[[h,w].sort().join('|')]=m}
  const ids=Object.keys(t.people);if(!ids.length)throw Error('Aucune personne dans ce fichier.');
  const par=new Set;ids.forEach(i=>{par.add(t.people[i].f);par.add(t.people[i].m)});
  const depth=(i,s=new Set)=>{let d=0,lv=[i];while(lv.length&&d<40){const nx=[];for(const q of lv)for(const k of['f','m']){const r=t.people[q][k];if(r&&!s.has(r)){s.add(r);nx.push(r)}}if(nx.length)d++;lv=nx}return d*1000+s.size};
  const c=ids.filter(i=>!par.has(i));t.root=(c.length?c:ids).slice(0,400).map(i=>[depth(i),i]).sort((a,b)=>b[0]-a[0])[0][1];t.title=t.people[t.root].s||'Arbre importé';return t}

/* résultats matchID collés : JSON de l'API ou export CSV */
function parseInsee(txt){txt=txt.trim();let L=[];const D=s=>{s=String(s||'');const m=s.match(/^(\d{4})(\d\d)(\d\d)$/);if(m)return m[2]==='00'?m[1]:m[3]==='00'?m[1]+'-'+m[2]:`${m[1]}-${m[2]}-${m[3]}`;return parseDate(s)||''};
  const pl=l=>{if(!l)return{};const ci=Array.isArray(l.city)?l.city[0]:l.city;const o={};if(ci)o.p=ci+(l.departmentCode?` (${l.departmentCode})`:'')+(l.country&&l.countryCode!=='FRA'?', '+l.country[0]+l.country.slice(1).toLowerCase():'');if(l.departmentCode)o.dp=l.departmentCode;if(l.latitude){o.la=l.latitude;o.lo=l.longitude}return o};
  if(/^[\[{]/.test(txt)){const j=JSON.parse(txt);const a=j.response?.persons||j.persons||(Array.isArray(j)?j:[]);L=a.filter(q=>q?.name).map(q=>({g:[].concat(q.name.first||[]).join(' '),s:q.name.last||'',x:q.sex||'?',b:{d:D(q.birth?.date),...pl(q.birth?.location)},e:{d:D(q.death?.date),...pl(q.death?.location)},act:q.death?.certificateId}))}
  return L}

/* ---------- Courriers ---------- */
const LET={
 FR:{q:t=>`Mairie de ${t}, service de l'état civil`,o:"Demande de copie intégrale d'acte",b:(x,o)=>`Madame, Monsieur,

Je reconstitue l'histoire de ma famille et je vous serais reconnaissant(e) de bien vouloir m'adresser la copie intégrale avec filiation de l'acte de ${o.fr} suivant :

Nom de naissance : ${x.s}
Prénoms : ${x.g}
Date : ${x.d}
Commune : ${x.p}

${o.free?(o.k==='e'?"S'agissant d'un acte de décès, il est communicable à toute personne qui en fait la demande.":"Cet acte a plus de 75 ans. Il est librement communicable en application de l'article L. 213-2 du code du patrimoine."):"Je suis descendant(e) en ligne directe de cette personne. Je joins la copie de ma pièce d'identité et les actes qui établissent la filiation (décret n° 2017-890 du 6 mai 2017)."}

Une photographie ou un scan envoyé par courriel me conviendrait parfaitement.

Avec mes remerciements,

[Prénom et nom]
[Adresse]
[Courriel]`},
 IT:{q:t=>`Comune di ${t}, Ufficio di Stato Civile`,o:'Richiesta di estratto per copia integrale',b:(x,o)=>`Gentile Ufficio di Stato Civile,

sto ricostruendo la storia della mia famiglia e Vi sarei grato/a se poteste inviarmi l'estratto per copia integrale dell'atto di ${o.it} seguente:

Cognome: ${x.s}
Nome: ${x.g}
Data: ${x.d}
Comune: ${x.p}

Chiedo cortesemente che siano riportate la paternità e la maternità. Sono un/una discendente diretto/a. Allego copia del mio documento d'identità.

Una scansione inviata per e-mail sarebbe perfetta.

Con i migliori saluti,

[Nome e cognome]
[Indirizzo]
[E-mail]`},
 PT:{q:t=>`Conservatória do Registo Civil de ${t}`,o:'Pedido de certidão',b:(x,o)=>`Exmos. Senhores,

Estou a reconstituir a história da minha família e agradecia que me enviassem a certidão de narrativa completa do registo de ${o.pt} seguinte:

Apelido: ${x.s}
Nome próprio: ${x.g}
Data: ${x.d}
Localidade: ${x.p}

Agradeço que a certidão indique a filiação. Sou descendente em linha direta e junto cópia do meu documento de identificação.

Com os melhores cumprimentos,

[Nome completo]
[Morada]
[E-mail]`},
 ES:{q:t=>`Registro Civil de ${t}`,o:'Solicitud de certificado literal',b:(x,o)=>`Estimados señores:

Estoy reconstruyendo la historia de mi familia y les agradecería que me enviaran el certificado literal de ${o.es} siguiente:

Apellidos: ${x.s}
Nombre: ${x.g}
Fecha: ${x.d}
Municipio: ${x.p}

Soy descendiente directo/a. Adjunto copia de mi documento de identidad.

Reciban un cordial saludo,

[Nombre y apellidos]
[Dirección]
[Correo electrónico]`},
 DE:{q:t=>`Standesamt ${t}`,o:'Bitte um eine Registerabschrift',b:(x,o)=>`Sehr geehrte Damen und Herren,

ich erforsche die Geschichte meiner Familie und bitte um eine vollständige Abschrift des folgenden ${o.de}:

Geburtsname: ${x.s}
Vornamen: ${x.g}
Datum: ${x.d}
Ort: ${x.p}

Ich bin ein direkter Nachkomme und füge eine Kopie meines Ausweises bei. Sollte das Register bereits im Archiv liegen, wäre ich für einen Hinweis dankbar.

Mit freundlichen Grüßen

[Name]
[Anschrift]
[E-Mail]`},
 GB:{q:t=>`Register Office, ${t}`,o:'Request for a full certificate',b:(x,o)=>`Dear Sir or Madam,

I am researching my family history and would be grateful for a full copy of the following ${o.en} record:

Surname at birth: ${x.s}
Given names: ${x.g}
Date: ${x.d}
Place: ${x.p}

I am a direct descendant and enclose a copy of my identity document. Please let me know the fee.

Yours faithfully,

[Full name]
[Address]
[Email]`}};
const LK={BE:'FR',CH:'FR',LU:'FR',MC:'FR',SM:'IT',AT:'DE',IE:'GB'},LN={FR:'français',IT:'italien',PT:'portugais',ES:'espagnol',DE:'allemand',GB:'anglais'};
const ACT={b:{k:'b',fr:'naissance',it:'nascita',pt:'nascimento',es:'nacimiento',de:'Geburtseintrags',en:'birth'},m:{k:'m',fr:'mariage',it:'matrimonio',pt:'casamento',es:'matrimonio',de:'Heiratseintrags',en:'marriage'},e:{k:'e',fr:'décès',it:'morte',pt:'óbito',es:'defunción',de:'Sterbeeintrags',en:'death'}};
function letter(M,id,k,lang){const p=M.p(id);let e=k==='m'?null:p[k];let nm=p.s,gv=p.g;if(k==='m')for(const w of M.spouses(id)){const m=M.t.mar[M.marKey(id,w)];if(m||!e){e=m||{};nm=p.s+' / '+(M.p(w).s||'?');gv=p.g+' / '+(M.p(w).g||'?')}}e=e||{};
  const cc=ccOf(e)||'FR',lg=lang||(LET[cc]?cc:LK[cc]||'GB'),T=LET[lg],y=yr(e.d);const num=e.d?(approx(e.d)?'~ '+y:e.d.split('-').reverse().join('/')):'';
  const free=k==='e'||(y&&y<YEAR-75);const x={s:nm||'?',g:gv||'?',d:(lg==='FR'?fmtDate(e.d):num)||'[date]',p:town(e)||'[commune]'};
  return{to:T.q(town(e)||'[commune]'),o:T.o,body:T.b(x,{...ACT[k],free}),lg,free}}

/* ---------- Partage ---------- */
function masked(M){const t=structuredClone(M.t);let n=0;for(const id in t.people)if(M.living(id)){n++;const p=t.people[id];t.people[id]={g:'Vivant',s:'',x:p.x,f:p.f,m:p.m,t:'m',src:[],hid:1}}
  const hid=id=>t.people[id]?.hid;for(const k in t.mar){const[a,b]=k.split('|');if(hid(a)||hid(b))delete t.mar[k]}
  t.docs=t.docs.filter(d=>!(d.who||[]).some(hid));t.stories=t.stories.filter(s=>!(s.who||[]).some(hid));if(n){t.nar=null}t.cands=[];t.log=[];t.steps={};t.done={};t.no=[];t.auto=0;return{t,n}}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
async function pack(o){const s=new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'));return'LIGNEE1.'+b64(new Uint8Array(await new Response(s).arrayBuffer()))}
async function unpack(s){s=s.replace(/\s+/g,'');if(!s.startsWith('LIGNEE1.'))throw Error('Ce texte n’est pas un code Lignée.');const u=Uint8Array.from(atob(s.slice(8)),c=>c.charCodeAt(0));return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text())}
/* tout arbre venu de l'extérieur est remis en forme avant usage */
function sanitize(t){if(!t||typeof t!=='object'||!t.people||typeof t.people!=='object')throw Error('Arbre illisible.');const S=(v,n=400)=>v==null?undefined:String(v).slice(0,n);
  const EV=e=>{if(!e||typeof e!=='object')return;const o={};if(e.d){const d=parseDate(S(e.d,30));if(d)o.d=d}if(e.p)o.p=S(e.p,120);if(e.dp)o.dp=S(e.dp,3);if(e.c&&PAYS[e.c])o.c=e.c;if(isFinite(e.la)&&isFinite(e.lo)&&e.la!==null&&e.la!==''&&Math.abs(e.la)<=90){o.la=+e.la;o.lo=+e.lo}if(e.h)o.h=S(e.h,140);if(e.x)o.x=e.h?S(e.x,1500):1;if(isFinite(e.s)&&e.s!==null)o.s=+e.s;return o};
  const o=newTree(S(t.title,80));o.people={};const ok=k=>/^[\w-]{1,40}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k);
  for(const k in t.people){if(!ok(k))continue;const p=t.people[k],q={g:S(p.g,120)||'',s:S(p.s,120)||'',x:['M','F'].includes(p.x)?p.x:'?',t:TIER[p.t]?p.t:'c'};for(const f of['f','m'])if(p[f]&&ok(p[f])&&t.people[p[f]])q[f]=p[f];for(const f of['b','e']){const e=EV(p[f]);if(e)q[f]=e}if(p.o)q.o=S(p.o,200);if(p.d)q.d=S(p.d,600);if(p.note)q.note=S(p.note,6000);if(p.hint)q.hint=S(p.hint,1500);if(p.hid)q.hid=1;if(p.pv){q.pv=1;q.tp=TIER[p.tp]?p.tp:'c'}if(isFinite(p.sc)&&p.sc!=null)q.sc=+p.sc;if(Array.isArray(p.wy))q.wy=p.wy.slice(0,12).map(w=>[+w?.[0]||0,S(w?.[1],120)||'']);if(+p.at)q.at=+p.at;q.src=(Array.isArray(p.src)?p.src:[]).slice(0,40).map(s=>({t:S(s.t,240)||'Source',u:safeUrl(s.u)||undefined,k:KIND[s.k]?+s.k:3}));if(Array.isArray(p.ev))q.ev=p.ev.slice(0,80).map(EV).filter(Boolean);o.people[k]=q}
  o.root=o.people[t.root]?t.root:Object.keys(o.people)[0];for(const k in t.mar||{}){const[a,b]=k.split('|');if(o.people[a]&&o.people[b]){const e=EV(t.mar[k]);if(e)o.mar[k]=e}}
  const W=a=>(Array.isArray(a)?a:[]).filter(x=>o.people[x]);const im=s=>/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s||'')||/^img\/[\w-]+\.jpg$/.test(s||'')?s:undefined;
  o.docs=(t.docs||[]).slice(0,500).map(d=>({id:ok(d.id)?d.id:uid('d'),t:S(d.t,160)||'Document',img:im(d.img),k:S(d.k,60),d:parseDate(S(d.d,30)||'')||undefined,p:S(d.p,120),desc:S(d.desc,3000),text:S(d.text,20000),tr:S(d.tr,20000),who:W(d.who),marks:(d.marks||[]).slice(0,40).map(m=>({l:S(m.l,120),x:+m.x||0,y:+m.y||0,w:+m.w||0,h:+m.h||0})),iu:safeUrl(d.iu)||undefined,card:d.card?{h:S(d.card.h,160),s:S(d.card.s,200),r:(Array.isArray(d.card.r)?d.card.r:[]).slice(0,40).map(r=>[S(r?.[0],120)||'',S(r?.[1],160)||''])}:undefined,src:d.src?{t:S(d.src.t,200),u:safeUrl(d.src.u)||undefined}:undefined})).filter(d=>d.img||d.text||d.desc);
  o.stories=(t.stories||[]).slice(0,200).map(s=>({y:S(s.y,12),h:S(s.h,160),x:S(s.x,1500),who:W(s.who),doc:s.doc}));
  if(t.nar?.body)o.nar={title:S(t.nar.title,200),body:t.nar.body.slice(0,200).map(b=>({h:S(b.h,200),p:S(b.p,4000),img:S(b.img,40),c:S(b.c,300)})),notes:(t.nar.notes||[]).slice(0,200).map(n=>({t:S(n.t,300),u:safeUrl(n.u)||undefined}))};
  if(t.demo)o.demo=1;return o}

/* ---------- Stockage : navigateur, puis espace privé du compte ---------- */
const Store={db:null,mem:{},cloud:null,uid:null,
  async open(){try{this.db=await new Promise((ok,no)=>{const r=indexedDB.open('lignee',1);r.onupgradeneeded=()=>r.result.createObjectStore('trees',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);setTimeout(()=>no(Error('délai')),4000)})}catch{this.db=null}},
  tx(m,f){return new Promise((ok,no)=>{if(!this.db)return no();const x=this.db.transaction('trees',m),r=f(x.objectStore('trees'));x.oncomplete=()=>ok(r.result);x.onerror=()=>no(x.error)})},
  async all(){try{return await this.tx('readonly',s=>s.getAll())}catch{return Object.values(this.mem)}},
  async put(t){this.mem[t.id]=t;try{await this.tx('readwrite',s=>s.put(t));return true}catch{return false}},
  async del(id){delete this.mem[id];try{await this.tx('readwrite',s=>s.delete(id))}catch{}if(this.cloud&&this.uid)try{await this.cloud.doc(`data/users/${this.uid}/m-${id}`).delete()}catch{}},
  async initCloud(){try{const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db)return;this.cloud=db;this.uid=u&&await u.id?.()}catch{}},
  chunks(s,n=60000){const o=[];for(let i=0;i<s.length;i+=n)o.push(s.slice(i,i+n));return o},
  /* les photos restent dans le navigateur : seul le texte de l'arbre part dans l'espace privé */
  async push(t){if(!this.cloud||!this.uid)return false;const c={...t,docs:t.docs.map(d=>({...d,img:/^data:/.test(d.img||'')&&!(d.iu&&d.img.length<120000)?'local':d.img}))};const C=this.chunks(await pack(c)),r=t.updated%2;const b=`data/users/${this.uid}/`;for(let i=0;i<C.length;i++)await this.cloud.doc(b+`c-${t.id}-${r}-${i}`).set({s:C[i]});await this.cloud.doc(b+'m-'+t.id).set({kind:'arbre',id:t.id,title:t.title,updated:t.updated,n:C.length,r});return true},
  async pull(have){if(!this.cloud||!this.uid)return[];const q=await this.cloud.collection('data/users/'+this.uid).where('kind','==','arbre').get();const out=[];for(const d of q.docs){const m=d.data();const L=have.find(t=>t.id===m.id);if(L&&L.updated>=m.updated)continue;let s='';for(let i=0;i<m.n;i++){const c=await this.cloud.doc(`data/users/${this.uid}/c-${m.id}-${m.r}-${i}`).get();if(!c.exists){s='';break}s+=c.data().s}if(!s)continue;const t=await unpack(s);if(t.id!==m.id)continue;if(L)for(const x of t.docs)if(x.img==='local')x.img=L.docs.find(y=>y.id===x.id)?.img;for(const x of t.docs)if(x.img==='local')delete x.img;out.push(t)}return out},
  async publish(t){const id=uid('s');const c={...t,docs:t.docs.map(d=>({...d,img:/^data:/.test(d.img||'')?undefined:d.img}))};const C=this.chunks(await pack(c));for(let i=0;i<C.length;i++)await this.cloud.doc(`morceaux/${id}-${i}`).set({s:C[i]});await this.cloud.doc('partages/'+id).set({n:C.length,at:Date.now()});return id},
  async fetchShared(id){const m=await this.cloud.doc('partages/'+id).get();if(!m.exists)throw Error('Ce partage n’existe plus.');let s='';for(let i=0;i<m.data().n;i++)s+=(await this.cloud.doc(`morceaux/${id}-${i}`).get()).data().s;return sanitize(await unpack(s))}
};
