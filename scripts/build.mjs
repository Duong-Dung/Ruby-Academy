import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const catalog=read('catalog.mjs').replace(/^export /gm,'');
const moduleBody=p=>read(p).replace(/^import \{([^}]+)\} from '\.\/catalog\.mjs';\r?\n/,'const {$1}=catalogModule;\n').replace(/^export /gm,'');
const backend=moduleBody('backend.mjs'),supabase=moduleBody('supabase-backend.mjs');
const names={'/':['index.html','text/html; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/hero.svg':['hero.svg','image/svg+xml']};
const assets=Object.fromEntries(Object.entries(names).map(([path,[file,type]])=>[path,{type,body:read('public/'+file)}]));
const entry='const catalogModule=(()=>{\n'+catalog+'\nreturn {levels,programs,lessons,rewards,publicCatalog,publicQuiz,grade};})();\n'+
 'const legacyModule=(()=>{\n'+backend+'\nreturn {api};})();\n'+
 'const supabaseModule=(()=>{\n'+supabase+'\nreturn {supabaseApi};})();\nconst assets='+JSON.stringify(assets)+';\n'+
 'export default { async fetch(request,env){const path=new URL(request.url).pathname;if(path.startsWith("/api/"))return env.SUPABASE_URL?supabaseModule.supabaseApi(request,env):legacyModule.api(request,env);const f=assets[path];return f?new Response(f.body,{headers:{"content-type":f.type,"x-content-type-options":"nosniff"}}):new Response("Not found",{status:404});}};';
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js',entry);
writeFileSync('dist/.openai/hosting.json',read('.openai/hosting.json'));
cpSync('drizzle','dist/drizzle',{recursive:true});
console.log('Built dist/server/index.js');
