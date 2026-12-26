import {readFileSync,writeFileSync,mkdirSync,cpSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const openListening=read('open-listening.mjs').replace(/^export /gm,'');
const generatedVocabulary=read('data/vocabulary.generated.mjs').replace(/^export /gm,'');
const catalog=read('catalog.mjs')
 .replace("import {openListening} from './open-listening.mjs';",()=>openListening)
 .replace("import {generatedVocabulary} from './data/vocabulary.generated.mjs';",()=>generatedVocabulary)
 .replace("import {courseLessons} from './curriculum.mjs';",()=>read('curriculum.mjs'))
 .replace(/^export /gm,'');
const moduleBody=p=>read(p).replace(/^import \{([^}]+)\} from '\.\/catalog\.mjs';\r?\n/,'const {$1}=catalogModule;\n').replace(/^import \{openListening\} from '\.\/open-listening\.mjs';\r?\n/m,'const {openListening}=catalogModule;\n').replace(/^export /gm,'');
const backend=moduleBody('backend.mjs'),supabase=moduleBody('supabase-backend.mjs');
import {assets as names} from '../assets.mjs';
const assets=Object.fromEntries(Object.entries(names).map(([path,[file,type]])=>{
 const binary=type==='image/webp'||type==='font/woff2';
 return [path,{type,encoding:binary?'base64':'utf8',body:readFileSync('public/'+file,binary?'base64':'utf8')}];
}));
for(const file of readdirSync('public/audio').filter(x=>/^tatoeba-\d+\.mp3$/.test(x))){assets['/audio/'+file]={type:'audio/mpeg',encoding:'base64',body:readFileSync('public/audio/'+file).toString('base64')}}
const entry='const catalogModule=(()=>{\n'+catalog+'\nreturn {levels,programs,lessons,retiredLesson,lessonGrade,validLessonAnswers,vocabulary,rewards,openListening,listeningTest,publicCatalog,publicQuiz,grade};})();\n'+
 'const legacyModule=(()=>{\n'+backend+'\nreturn {api};})();\n'+
 'const supabaseModule=(()=>{\n'+supabase+'\nreturn {supabaseApi};})();\nconst assets='+JSON.stringify(assets)+';\n'+
 'export default { async fetch(request,env){const path=new URL(request.url).pathname;if(path.startsWith("/api/"))return env.SUPABASE_URL?supabaseModule.supabaseApi(request,env):legacyModule.api(request,env);const f=assets[path];const body=f?.encoding==="base64"?Uint8Array.from(atob(f.body),c=>c.charCodeAt(0)):f?.body;return f?new Response(body,{headers:{"content-type":f.type,"x-content-type-options":"nosniff"}}):new Response("Not found",{status:404});}};';
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js',entry);
writeFileSync('dist/.openai/hosting.json',read('.openai/hosting.json'));
cpSync('drizzle','dist/drizzle',{recursive:true});
console.log('Built dist/server/index.js');
