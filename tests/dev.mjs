import http from 'http';import fs from 'fs';import h from '../api/index.js';
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg'};
http.createServer(async(q,r)=>{const p=new URL(q.url,'http://x').pathname;if(p.startsWith('/api')||p==='/mcp'){let b='';for await(const c of q)b+=c;q.body=b;r.status=c=>{r.statusCode=c;return r};r.json=o=>{r.setHeader('content-type','application/json');r.end(JSON.stringify(o))};const sh=r.setHeader.bind(r);r.setHeader=(a,b)=>{sh(a,b);return r};return h(q,r)}
const f='../public'+(p==='/'?'/index.html':p);if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',(T[f.split('.').pop()]||'text/plain')+';charset=utf-8');r.end(fs.readFileSync(f))}).listen(8124);
