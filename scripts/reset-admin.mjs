import {DatabaseSync} from 'node:sqlite';
import {randomBytes,pbkdf2Sync} from 'node:crypto';
import {resolve} from 'node:path';

const username='admin';
const name='Quản trị Ruby';
const password=process.env.RUBY_ADMIN_PASSWORD;
if(typeof password!=='string'||password.length<8||password.length>128){
 console.error('Set RUBY_ADMIN_PASSWORD (8–128 characters) before resetting accounts.');
 process.exit(1);
}

function passwordHash(value){
 const salt=randomBytes(24).toString('hex');
 return salt+':'+pbkdf2Sync(value,salt,100000,32,'sha256').toString('hex');
}

if(process.argv.includes('--supabase')){
 const base=String(process.env.SUPABASE_URL||'').replace(/\/$/,'');
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key){console.error('Supabase URL and service role key are required.');process.exit(1)}
 async function call(path,{method='GET',body,prefer}={}){
  const headers={apikey:key,...(key.startsWith('eyJ')?{authorization:'Bearer '+key}:{})};
  if(body!==undefined)headers['content-type']='application/json';
  if(prefer)headers.prefer=prefer;
  const response=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(!response.ok)throw Error('Supabase request failed ('+response.status+').');
  const text=await response.text();return text?JSON.parse(text):null;
 }
 const profiles=await call('/rest/v1/ruby_profiles?select=id');
 for(const profile of profiles){
  try{await call('/auth/v1/admin/users/'+profile.id,{method:'DELETE'})}
  catch{await call('/rest/v1/ruby_profiles?id=eq.'+profile.id,{method:'DELETE'})}
 }
 const existing=await call('/auth/v1/admin/users?page=1&per_page=1000');
 for(const user of existing.users||[]){
  if(user.email==='admin@accounts.ruby.example.com')await call('/auth/v1/admin/users/'+user.id,{method:'DELETE'});
 }
 const created=await call('/auth/v1/admin/users',{method:'POST',body:{email:'admin@accounts.ruby.example.com',password,email_confirm:true,user_metadata:{name,full_name:name}}});
 const id=created.id||created.user?.id;
 if(!id)throw Error('Supabase did not return the new admin account.');
 await call('/rest/v1/ruby_profiles',{method:'POST',body:{id,name,username,role:'teacher'},prefer:'return=minimal'});
 console.log('Reset complete: Ruby student/admin accounts and their learning records were cleared; course content and uploaded files were kept. Admin username: admin.');
}else{
 const dbPath=resolve('data/ruby.sqlite');
 const db=new DatabaseSync(dbPath);
 db.exec('PRAGMA foreign_keys=ON;');
 db.exec(await (await import('node:fs/promises')).readFile(resolve('schema.sql'),'utf8'));
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const table of ['sessions','attendance','completions','redemptions','attempts','login_attempts','account_archive','student_academic','users'])db.exec('DELETE FROM '+table);
  db.prepare('INSERT INTO users(id,name,username,password,role) VALUES(?,?,?,?,?)').run(randomBytes(24).toString('hex'),name,username,passwordHash(password),'teacher');
  db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error}finally{db.close()}
 console.log('Reset complete: Ruby student/admin accounts and their learning records were cleared; course content was kept. Admin username: admin.');
}
