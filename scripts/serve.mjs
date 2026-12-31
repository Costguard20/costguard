import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const types={html:'text/html; charset=utf-8',js:'application/javascript',mjs:'application/javascript',css:'text/css'};
createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[a-zA-Z0-9_.-]+$/.test(name)||!Object.hasOwn(types,name.split('.').at(-1))){res.writeHead(404).end();return}
 try{res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(readFileSync(new URL('../dist/'+name,import.meta.url)))}catch{res.writeHead(404).end()}
}).listen(8080,'127.0.0.1',()=>console.log('CostGuard: http://127.0.0.1:8080'));
