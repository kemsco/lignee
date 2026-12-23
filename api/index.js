// Lignée : relais vers des sources ouvertes. Trois portes : /mcp (connecteur Claude), /api/call (version web), /api (état)
const UA='Lignee/2.0 (genealogy app; https://lignee.vercel.app)';
const VER='2.0.0';
const cache=new Map();
async function get(u,o={}){const k=u+(o.body||'');const c=cache.get(k);if(c&&Date.now()-c.t<36e5)return c.v;const r=await fetch(u,{...o,headers:{'User-Agent':UA,...(o.headers||{})},signal:AbortSignal.timeout(o.ms||20000)});if(!r.ok)throw Error('source '+new URL(u).hostname+' : '+r.status);const v=o.bin?r:await r.json();if(!o.bin){cache.set(k,{t:Date.now(),v});if(cache.size>600)cache.delete(cache.keys().next().value)}return v}
const q=o=>Object.entries(o).filter(([,v])=>v!==''&&v!=null).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
const S=(v,n=120)=>String(v??'').trim().slice(0,n);
const Y=v=>(String(v||'').match(/\d{4}/)||[])[0];
const wd=d=>{if(!d)return'';const[y,m,j]=String(d).split('-');if(!+y)return'';return y+(+m?'-'+m+(+j?'-'+j:''):'')};
const clean=o=>{for(const k in o)if(o[k]===''||o[k]==null||(typeof o[k]==='object'&&!Array.isArray(o[k])&&!Object.keys(o[k]).length))delete o[k];return o};

/* ---- INSEE, via matchID ---- */
async function insee(a){const j=await get('https://deces.matchid.io/deces/api/v1/search?'+q({lastName:S(a.nom),firstName:S(a.prenom),birthDate:Y(a.naissance),birthCity:S(a.commune),size:15}),{ms:25000});
  const D=s=>{const m=String(s||'').match(/^(\d{4})(\d\d)(\d\d)$/);return m?m[1]+(m[2]!=='00'?'-'+m[2]+(m[3]!=='00'?'-'+m[3]:''):''):''};
  const L=l=>{if(!l)return{};const c=[].concat(l.city||[])[0];return{p:c?c+(l.departmentCode?` (${l.departmentCode})`:'')+(l.countryCode&&l.countryCode!=='FRA'&&l.country?', '+l.country:''):'',dp:l.departmentCode||'',la:l.latitude,lo:l.longitude}};
  return{total:j.response?.total||0,personnes:(j.response?.persons||[]).map(p=>({g:[].concat(p.name?.first||[]).join(' '),s:p.name?.last||'',x:p.sex||'?',b:clean({d:D(p.birth?.date),...L(p.birth?.location)}),e:clean({d:D(p.death?.date),...L(p.death?.location)}),acte:p.death?.certificateId||'',u:'https://deces.matchid.io/search?'+q({advanced:'true',ln:p.name?.last,fn:[].concat(p.name?.first||[])[0],bd:Y(p.birth?.date)})}))}}

/* ---- WikiTree ---- */
const WT='https://api.wikitree.com/api.php?appId=lignee&',WF='Id,Name,FirstName,MiddleName,LastNameAtBirth,BirthDate,DeathDate,BirthLocation,DeathLocation,Gender,Father,Mother,Photo,PhotoData,Privacy,IsLiving,Spouses';
const wp=p=>clean({id:p.Id,g:[p.FirstName,p.MiddleName].filter(Boolean).join(' '),s:p.LastNameAtBirth||'',x:p.Gender==='Male'?'M':p.Gender==='Female'?'F':'?',b:clean({d:wd(p.BirthDate),p:p.BirthLocation||''}),e:clean({d:wd(p.DeathDate),p:p.DeathLocation||''}),f:p.Father>0?p.Father:null,m:p.Mother>0?p.Mother:null,u:'https://www.wikitree.com/wiki/'+encodeURIComponent(p.Name||''),photo:p.PhotoData?.url?'https://www.wikitree.com'+p.PhotoData.url:''});
async function wikitree_chercher(a){const j=await get(WT+q({action:'searchPerson',LastName:S(a.nom),FirstName:S(a.prenom),BirthDate:Y(a.naissance),BirthLocation:S(a.lieu),DeathDate:Y(a.deces),dateSpread:a.naissance?5:'',dateInclude:'both',limit:25,fields:WF}));const r=j[0]||{};return{total:r.total||0,personnes:(r.matches||[]).filter(p=>p.Name&&!p.IsLiving).map(wp)}}
async function wikitree_famille(a){const id=parseInt(a.id,10);if(!id)throw Error('identifiant manquant');const n=Math.min(8,Math.max(1,+a.generations||6));const j=await get(WT+q({action:'getPeople',keys:id,ancestors:n,siblings:1,limit:600,fields:WF}),{ms:25000});const P=Object.values(j[0]?.people||{}).filter(p=>p.Name&&!p.IsLiving&&!(p.Id<0));return{racine:id,personnes:P.map(wp)}}
async function wikitree_sources(a){const id=parseInt(a.id,10);const j=await get(WT+q({action:'getBio',key:id}));const b=String(j[0]?.bio||'');const i=b.search(/==\s*Sources/i);const src=(i>=0?b.slice(i):b).split('\n').map(l=>l.replace(/<[^>]+>/g,' ').trim()).filter(l=>/https?:|acte|registre|naissance|mariage|d[ée]c[èe]s|bapt|cote|vue/i.test(l)&&!/^==/.test(l)).slice(0,12).map(l=>{const u=(l.match(/https?:\/\/[^\s\]|]+/)||[])[0]||'';return{t:l.replace(/\[(https?:\/\/\S+)\s*([^\]]*)\]/g,'$2').replace(/\[\[[^|\]]*\|?([^\]]*)\]\]/g,'$1').replace(/^[*#\s]+|'{2,}/g,'').replace(/\s+/g,' ').slice(0,260),u}});
  return{texte:b.replace(/<ref[^>]*>[\s\S]*?<\/ref>|<[^>]+>|\{\{[^}]*\}\}|\[\[Category:[^\]]*\]\]/gi,'').replace(/\[\[[^|\]]*\|?([^\]]*)\]\]/g,'$1').split(/==\s*Sources/i)[0].replace(/==[^=]*==/g,'').trim().slice(0,1800),sources:src}}

/* ---- Open Archives : Pays-Bas, Belgique ---- */
const OA='https://api.openarchieven.nl/1.1/records/';
async function archives_chercher(a){const nm=[S(a.prenom),S(a.nom)].filter(Boolean).join(' '),y=+Y(a.naissance);const j=await get(OA+'search.json?'+q({name:nm+(y?` ${y-2}-${y+90}`:''),eventplace:S(a.lieu),number:12,sort:4,lang:'fr'}));const r=j.response||{};return{total:r.number_found||0,actes:(r.docs||[]).slice(0,12).map(d=>({id:d.identifier,a:d.archive_code,nom:d.personname,role:d.relationtype,type:d.eventtype,d:[d.eventdate?.year,d.eventdate?.month&&String(d.eventdate.month).padStart(2,'0'),d.eventdate?.day&&String(d.eventdate.day).padStart(2,'0')].filter(Boolean).join('-'),p:[].concat(d.eventplace||[])[0]||'',org:d.archive_org||d.archive,u:d.url}))}}
async function archives_acte(a){if(!/^[a-z0-9]{2,5}$/i.test(a.a||'')||!/^[\w-]{6,60}$/.test(a.id||''))throw Error('référence invalide');const j=await get(OA+'show.json?'+q({archive:a.a,identifier:a.id}));const P=[].concat(j.Person||[]),R=[].concat(j.RelationEP||[]);const E=[].concat(j.Event||[])[0]||{};return{type:E.EventType||'',d:[E.EventDate?.Year,E.EventDate?.Month&&String(E.EventDate.Month).padStart(2,'0'),E.EventDate?.Day&&String(E.EventDate.Day).padStart(2,'0')].filter(Boolean).join('-'),p:E.EventPlace?.Place||'',collection:j.Source?.SourceReference?.Collection||j.Source?.SourceReference?.InstitutionName||'',u:`https://www.openarchieven.nl/${a.a}:${a.id}`,personnes:P.map(p=>({g:[p.PersonName?.PersonNameFirstName].filter(Boolean).join(' '),s:[p.PersonName?.PersonNamePrefixLastName,p.PersonName?.PersonNameLastName].filter(Boolean).join(' '),x:/Man/i.test(p.Gender||'')?'M':/Vrouw/i.test(p.Gender||'')?'F':'?',role:R.find(r=>r.PersonKeyRef===p['@pid'])?.RelationType||''}))}}

/* ---- Wikidata ---- */
async function wikidata(a){const nom=S(a.nom+' '+'',60).trim(),pre=S(a.prenom,60),y=Y(a.naissance);if(!nom||!pre||!y)return{personnes:[]};const s=await get('https://www.wikidata.org/w/api.php?'+q({action:'wbsearchentities',search:pre.split(' ')[0]+' '+nom,language:'fr',uselang:'fr',type:'item',limit:8,format:'json'}));const ids=(s.search||[]).map(x=>x.id);if(!ids.length)return{personnes:[]};const j=await get('https://www.wikidata.org/w/api.php?'+q({action:'wbgetentities',ids:ids.join('|'),props:'labels|claims|descriptions',languages:'fr|en|mul',format:'json'}));const val=(e,p)=>e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;const L=Object.values(j.entities||{}).filter(e=>val(e,'P31')?.id==='Q5'&&Y(val(e,'P569')?.time)===y);const rel=[...new Set(L.flatMap(e=>['P22','P25'].map(p=>val(e,p)?.id)).filter(Boolean))];const R=rel.length?(await get('https://www.wikidata.org/w/api.php?'+q({action:'wbgetentities',ids:rel.join('|'),props:'labels|claims',languages:'fr|en|mul',format:'json'}))).entities:{};const lab=e=>e?.labels?.fr?.value||e?.labels?.mul?.value||e?.labels?.en?.value||'';const pack=e=>e&&clean({nom:lab(e),x:val(e,'P21')?.id==='Q6581072'?'F':'M',b:clean({d:wd((val(e,'P569')?.time||'').slice(1,11))}),e:clean({d:wd((val(e,'P570')?.time||'').slice(1,11))}),u:'https://www.wikidata.org/wiki/'+e.id});return{personnes:L.map(e=>({...pack(e),desc:e.descriptions?.fr?.value||'',pere:pack(R[val(e,'P22')?.id]),mere:pack(R[val(e,'P25')?.id])}))}}

/* ---- Images : communes et presse d'époque ---- */
async function images_lieu(a){const v=S(a.commune,60).replace(/\(.*\)/,'').trim();if(!v)return{images:[]};const out=[];
  try{const j=await get('https://commons.wikimedia.org/w/api.php?'+q({action:'query',generator:'search',gsrnamespace:6,gsrlimit:12,gsrsearch:`"${v}" (carte postale OR CPA OR "18" OR gravure) filetype:bitmap`,prop:'imageinfo',iiprop:'url|extmetadata|mime',iiurlwidth:960,format:'json'}));for(const p of Object.values(j.query?.pages||{}).sort((x,y)=>x.index-y.index)){const i=p.imageinfo?.[0],m=i?.extmetadata||{};if(!i?.thumburl||!/jpeg|png/.test(i.mime))continue;const t=p.title.slice(5).replace(/\.\w+$/,'').replace(/_/g,' ');if(!t.toLowerCase().includes(v.toLowerCase().split(/[\s-]/)[0]))continue;const lic=m.LicenseShortName?.value||'';if(!/public domain|cc|pdm|no restrictions/i.test(lic))continue;out.push({t:t.slice(0,140),img:i.thumburl,u:i.descriptionurl,an:Y(m.DateTimeOriginal?.value)||'',src:'Wikimedia Commons'+(lic?', '+lic:''),old:/carte postale|cpa|gravure|18\d\d|19[0-4]\d/i.test(t)?1:0})}}catch(e){}
  if(out.length<4)try{const j=await get('https://api.europeana.eu/record/v2/search.json?'+q({wskey:process.env.EUROPEANA_KEY||'api2demo',query:`"${v}"`,rows:12,media:'true',thumbnail:'true',profile:'standard',qf:'TYPE:IMAGE'})+'&reusability=open');for(const i of j.items||[]){const t=[].concat(i.title||[])[0]||'';if(!t.toLowerCase().includes(v.toLowerCase())||!i.edmPreview?.[0])continue;out.push({t:t.slice(0,140),img:i.edmPreview[0].replace(/&size=.*/,'')+'&size=w400',u:(i.guid||'').split('?')[0],an:(i.year||[])[0]||'',src:'Europeana, '+([].concat(i.dataProvider||[])[0]||''),old:1})}}catch(e){}
  return{images:out.sort((x,y)=>y.old-x.old).slice(0,6)}}
const IMG=/(^|\.)(wikimedia\.org|europeana\.eu|wikitree\.com)$/;
async function image(a){let u;try{u=new URL(String(a.url))}catch{throw Error('adresse invalide')}for(let i=0;i<4;i++){if(u.protocol!=='https:'||!IMG.test(u.hostname))throw Error('source non autorisée');const r=await fetch(u,{headers:{'User-Agent':UA},redirect:'manual',signal:AbortSignal.timeout(20000)});if(r.status>=300&&r.status<400){u=new URL(r.headers.get('location'),u);continue}if(!r.ok)throw Error('image '+r.status);const t=(r.headers.get('content-type')||'').split(';')[0];if(!/^image\/(jpeg|png|webp|gif)$/.test(t))throw Error('format inattendu');const b=Buffer.from(await r.arrayBuffer());if(b.length>2.2e6)throw Error('image trop lourde');return{data:`data:${t};base64,${b.toString('base64')}`}}throw Error('trop de redirections')}
const etat=async()=>({ok:true,version:VER});

const str=d=>({type:'string',description:d});
const T={
 insee:[insee,"Cherche une personne décédée en France depuis 1970 dans le fichier INSEE. Renvoie dates et communes exactes de naissance et de décès.",{nom:str('Nom de naissance'),prenom:str('Premier prénom'),naissance:str('Année ou date'),commune:str('Commune de naissance')},['nom']],
 wikitree_chercher:[wikitree_chercher,"Cherche une personne décédée dans WikiTree, l'arbre mondial collaboratif.",{nom:str('Nom de naissance'),prenom:str('Prénom'),naissance:str('Année'),deces:str('Année'),lieu:str('Commune ou pays')},['nom']],
 wikitree_famille:[wikitree_famille,"Renvoie les ancêtres et leurs frères et sœurs d'un profil WikiTree, jusqu'à 8 générations.",{id:{type:'number',description:'Identifiant WikiTree'},generations:{type:'number'}},['id']],
 wikitree_sources:[wikitree_sources,"Renvoie la biographie et les actes cités d'un profil WikiTree.",{id:{type:'number'}},['id']],
 archives_chercher:[archives_chercher,"Cherche des actes dans Open Archives (Pays-Bas, Belgique).",{nom:str('Nom'),prenom:str('Prénom'),naissance:str('Année'),lieu:str('Commune')},['nom']],
 archives_acte:[archives_acte,"Ouvre un acte Open Archives avec toutes les personnes citées et leur rôle.",{a:str("Code de l'archive"),id:str("Identifiant de l'acte")},['a','id']],
 wikidata:[wikidata,"Cherche une personnalité dans Wikidata avec ses parents.",{nom:str('Nom'),prenom:str('Prénom'),naissance:str('Année')},['nom','prenom','naissance']],
 images_lieu:[images_lieu,"Trouve des images libres et anciennes d'une commune.",{commune:str('Commune')},['commune']],
 image:[image,"Télécharge une image de Wikimedia, Europeana ou WikiTree.",{url:str("Adresse https de l'image")},['url']],
 etat:[etat,"Vérifie que le service répond.",{},[]]};
const hits=new Map;
function limited(ip){const n=Date.now(),h=(hits.get(ip)||[]).filter(t=>n-t<6e4);h.push(n);hits.set(ip,h);if(hits.size>2000)hits.clear();return h.length>240}
async function run(n,a){const t=Object.hasOwn(T,n)&&T[n];if(!t)throw Error('outil inconnu');for(const k of t[3])if(a?.[k]==null||a[k]==='')throw Error('paramètre manquant : '+k);return t[0](a||{})}
async function rpc(m){const id=m.id,ok=result=>({jsonrpc:'2.0',id,result}),no=(c,s)=>({jsonrpc:'2.0',id,error:{code:c,message:s}});
  if(id===undefined)return null;
  if(m.method==='initialize')return ok({protocolVersion:m.params?.protocolVersion||'2025-06-18',capabilities:{tools:{listChanged:false}},serverInfo:{name:'Lignee',version:VER},instructions:"Sources généalogiques ouvertes : INSEE, WikiTree, Open Archives, Wikidata, images de communes. Ne chercher que des personnes décédées."});
  if(m.method==='ping')return ok({});
  if(m.method==='tools/list')return ok({tools:Object.entries(T).map(([name,[,description,properties,required]])=>({name,description,inputSchema:{type:'object',properties,required},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:true}}))});
  if(m.method==='tools/call'){try{const r=await run(m.params?.name,m.params?.arguments);return ok({content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r})}catch(e){return ok({content:[{type:'text',text:String(e.message||e).slice(0,300)}],isError:true})}}
  return no(-32601,'méthode inconnue')}
export default async function handler(req,res){const p=new URL(req.url,'http://x').pathname;res.setHeader('Cache-Control','no-store');
  const ip=String(req.headers['x-forwarded-for']||'').split(',')[0];
  if(req.method==='GET'&&p.startsWith('/api'))return res.status(200).json(await etat());
  if(req.method!=='POST')return res.status(405).setHeader('Allow','POST').json({error:'POST attendu'});
  if(limited(ip))return res.status(429).json({error:'Trop de requêtes, patientez une minute.'});
  let b=req.body;try{if(typeof b==='string')b=JSON.parse(b)}catch{return res.status(400).json({error:'JSON illisible'})}
  if(p.startsWith('/api/call')){try{return res.status(200).json(await run(b?.tool,b?.args))}catch(e){return res.status(502).json({error:String(e.message||e).slice(0,300)})}}
  const L=Array.isArray(b)?b:[b||{}],R=(await Promise.all(L.map(rpc))).filter(Boolean);if(!R.length)return res.status(202).end();return res.status(200).json(Array.isArray(b)?R:R[0])}
export{run};
