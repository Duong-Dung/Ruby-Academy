// Import a teacher's JSON export from the previous Ruby database.
// Dry-run by default. Never import password hashes.
import {readFile,appendFile,open} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const file=process.argv[2],apply=process.argv.includes('--apply');
if(!file)throw Error('Usage: node scripts/import-legacy.mjs backup.json [--apply]');
const data=JSON.parse(await readFile(file,'utf8'));
if(data.version!==1||!Array.isArray(data.profiles)||!Array.isArray(data.completions))throw Error('Invalid Ruby backup.');
console.log('Profiles:',data.profiles.length,'Attempts:',(data.attempts||[]).length);
if(!apply){console.log('Dry run. Add --apply to import into the configured Supabase project.');process.exit(0)}
const base=process.env.SUPABASE_URL?.replace(/\/$/,''),key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!base||!key)throw Error('Set Supabase server environment variables first.');
const headers={apikey:key,'content-type':'application/json',...(key.startsWith('eyJ')?{authorization:'Bearer '+key}:{})};
async function call(path,method='GET',body,extra={}) {
 const r=await fetch(base+path,{method,headers:{...headers,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok)throw Error('Supabase request failed: '+r.status);
 const t=await r.text();return t?JSON.parse(t):null;
}
const existing=await call('/rest/v1/ruby_profiles?select=id,username');
if(existing.length&&!process.argv.includes('--resume'))throw Error('Target has profiles. Use --resume only to continue an interrupted import.');
const ids=new Map(),credentials='ruby-migration.credentials.csv';
let handle;try{handle=await open(credentials,'wx',0o600);await handle.writeFile('username,temporary_password,role\r\n');await handle.close()}catch(e){if(!process.argv.includes('--resume')||e.code!=='EEXIST')throw e}
for(const p of data.profiles) {
 if(!/^[a-z0-9._-]{3,40}$/.test(p.username)||!['teacher','student'].includes(p.role))throw Error('Invalid profile.');
 const found=existing.find(x=>x.username===p.username);
 if(found){ids.set(p.id,found.id);continue}
 const password=randomBytes(24).toString('base64url');
 const auth=await call('/auth/v1/admin/users','POST',{email:p.username+'@accounts.ruby.example.com',password,email_confirm:true});
 const id=auth.id||auth.user?.id;if(!id)throw Error('No auth user ID.');
 try{await call('/rest/v1/ruby_profiles','POST',{id,name:p.name,username:p.username,role:p.role,points:p.points})}
 catch(e){try{await call('/auth/v1/admin/users/'+id,'DELETE')}catch{}throw e}
 ids.set(p.id,id);
 await appendFile(credentials,[p.username,password,p.role].join(',')+'\r\n',{mode:0o600});
}
async function insert(table,items) {
 for(let i=0;i<items.length;i+=100)await call('/rest/v1/'+table,'POST',items.slice(i,i+100),{prefer:'resolution=ignore-duplicates,return=minimal'});
}
function mapped(rows){return (rows||[]).map(r=>{const id=ids.get(r.user_id);if(!id)throw Error('Unknown legacy user.');return {...r,user_id:id}})}
await insert('ruby_lessons',data.lessons||[]);
await insert('ruby_tests',data.tests||[]);
await insert('ruby_attendance',mapped(data.attendance));
await insert('ruby_completions',mapped(data.completions));
await insert('ruby_redemptions',mapped(data.redemptions));
await insert('ruby_attempts',mapped(data.attempts));
console.log('Import finished. Transfer temporary passwords securely from '+credentials+' and remove the file after distribution.');
