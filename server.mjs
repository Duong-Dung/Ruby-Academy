import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {api} from './router.mjs';
const root=dirname(fileURLToPath(import.meta.url));
mkdirSync(join(root,'data'),{recursive:true});
const sqlite=new DatabaseSync(join(root,'data','ruby.sqlite'));
sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
sqlite.exec(readFileSync(join(root,'schema.sql'),'utf8'));
class Statement {
 constructor(sql,args=[]){this.sql=sql;this.args=args}
 bind(...args){return new Statement(this.sql,args)}
 async first(){return sqlite.prepare(this.sql).get(...this.args)??null}
 async all(){return {results:sqlite.prepare(this.sql).all(...this.args)}}
 async run(){let r=sqlite.prepare(this.sql).run(...this.args);return {meta:{changes:Number(r.changes)}}}
}
const DB={prepare:sql=>new Statement(sql),async batch(statements){
 sqlite.exec('BEGIN IMMEDIATE');
 try {let out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out}
 catch(e){sqlite.exec('ROLLBACK');throw e}
}};
const code=process.env.RUBY_SETUP_CODE||randomBytes(18).toString('hex');
const env={...process.env,DB,RUBY_SETUP_CODE:code};
const files={'/':['index.html','text/html; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/hero.svg':['hero.svg','image/svg+xml']};
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1';
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://'+(req.headers.host||'localhost:'+port));
  if(url.pathname.startsWith('/api/')){
   let chunks=[],size=0;
   for await(const chunk of req){size+=chunk.length;if(size>11000000){res.writeHead(413);res.end();return}chunks.push(chunk)}
   const body=Buffer.concat(chunks);
   const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='GET'||req.method==='HEAD'?{}:{body})});
   const response=await api(request,env);
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const f=files[url.pathname];if(!f){res.writeHead(404);res.end('Not found');return}
  res.writeHead(200,{'content-type':f[1],'x-content-type-options':'nosniff'});res.end(readFileSync(join(root,'public',f[0])));
 }catch(e){res.writeHead(500);res.end('Server error')}
}).listen(port,host,()=>{
 console.log('Ruby Academy: http://'+host+':'+port);
 if(!sqlite.prepare("SELECT id FROM users WHERE role='teacher' LIMIT 1").get())console.log('Mã thiết lập giáo viên: '+code);
});
