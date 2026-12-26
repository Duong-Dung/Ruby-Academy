import assert from 'node:assert/strict';
import {supabaseApi} from '../supabase-backend.mjs';
import {retiredLesson} from '../catalog.mjs';
import {testCourseApi} from './test-course-api.mjs';
const tables=Object.fromEntries(['profiles','sessions','attendance','completions','attempts','redemptions','lessons','tests','files','account_archive','reward_overrides','announcements','site_settings','student_academic'].map(x=>['ruby_'+x,[]]));
const auth=[],objects=new Map(),realFetch=globalThis.fetch;
const response=(v,status=200)=>new Response(v===null?null:JSON.stringify(v),{status,headers:{'content-type':'application/json'}});
globalThis.fetch=async(url,opt={})=>{
 const u=new URL(url),h=new Headers(opt.headers),method=opt.method||'GET';
 const b=typeof opt.body==='string'?JSON.parse(opt.body):opt.body;
 if(u.pathname==='/auth/v1/admin/users'&&method==='POST'){
  assert.equal(h.get('apikey'),'test-secret');const user={id:crypto.randomUUID(),...b};auth.push(user);return response({id:user.id});
 }
 if(u.pathname==='/auth/v1/token'){
  assert.equal(h.get('apikey'),'test-public');return response({},auth.some(a=>a.email===b.email&&a.password===b.password)?200:401);
 }
 if(u.pathname.startsWith('/auth/v1/admin/users/')&&method==='PUT'){auth.find(a=>a.id===u.pathname.split('/').pop()).password=b.password;return response({})}
 if(u.pathname.startsWith('/storage/v1/object/sign/'))return response({signedURL:'/object/sign/ruby-materials/test?token=temporary'});
 if(u.pathname.startsWith('/storage/v1/object/')&&method==='POST'){objects.set(u.pathname,opt.body);return response({})}
 if(u.pathname.startsWith('/rest/v1/rpc/')){
  const n=u.pathname.split('/').pop(),t=tables;
  const complete=(uid,item,score)=>{if(!t.ruby_completions.some(c=>c.user_id===uid&&c.item===item)){t.ruby_completions.push({user_id:uid,item,score,created:new Date().toISOString()});t.ruby_profiles.find(p=>p.id===uid).points+=10}};
  if(n==='ruby_checkin'){if(!t.ruby_attendance.some(a=>a.user_id===b.p_user&&a.day===b.p_day)){t.ruby_attendance.push({user_id:b.p_user,day:b.p_day});t.ruby_profiles.find(p=>p.id===b.p_user).points+=5}return response(null)}
  if(n==='ruby_complete'){complete(b.p_user,b.p_item,b.p_score);return response(null)}
  if(n==='ruby_submit_attempt'){
   let a=t.ruby_attempts.find(x=>x.id===b.p_id);
   if(!a){a={id:b.p_id,user_id:b.p_user,test_id:b.p_test,answers:b.p_answers,score:b.p_score,total:b.p_total,created:new Date().toISOString()};t.ruby_attempts.push(a)}
   complete(b.p_user,'quiz:'+b.p_test,a.score);return response(a);
  }
  if(n==='ruby_backup_snapshot')return response({version:1,...Object.fromEntries(Object.entries(t).map(([k,v])=>[k.slice(5),v]))});
  throw Error('Unexpected RPC '+n);
 }
 if(u.pathname.startsWith('/rest/v1/')){
  assert.equal(h.get('apikey'),'test-secret');
  const t=tables[u.pathname.split('/').pop()];if(!t)throw Error('Unknown table');
  if(method==='POST'){
   const row={...b};if(u.pathname.endsWith('ruby_profiles'))row.points??=0;if(u.pathname.endsWith('ruby_files'))row.id??=crypto.randomUUID();
   const conflict=u.searchParams.get('on_conflict');
   if(conflict){const keys=conflict.split(',');const idx=t.findIndex(r=>keys.every(k=>String(r[k])===String(row[k])));if(idx>=0){t[idx]={...t[idx],...row};return response([t[idx]])}}
   t.push(row);return response([row]);
  }
  if(method==='PATCH'){
   const filters=[...u.searchParams];
   for(const row of t)if(filters.every(([k,v])=>v.startsWith('eq.')?String(row[k])===v.slice(3):v.startsWith('neq.')?String(row[k])!==v.slice(4):true))Object.assign(row,b);
   return response(null);
  }
  if(method==='DELETE'){const filters=[...u.searchParams];for(let i=t.length-1;i>=0;i--)if(filters.every(([k,v])=>v.startsWith('eq.')&&String(t[i][k])===v.slice(3)))t.splice(i,1);return response(null)}
  let rows=t.filter(row=>[...u.searchParams].every(([k,v])=>v.startsWith('eq.')?String(row[k])===v.slice(3):v.startsWith('gt.')?String(row[k])>v.slice(3):true));
  const offset=Number(u.searchParams.get('offset')||0),limit=Number(u.searchParams.get('limit')||1000);
  return response(rows.slice(offset,offset+limit));
 }
 throw Error('Unexpected request '+u.pathname);
};
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'test-public',SUPABASE_SERVICE_ROLE_KEY:'test-secret',RUBY_SETUP_CODE:'test-code'};
async function call(path,data,cookie){
 const headers={...(cookie?{cookie}:{}),...(data&&!(data instanceof FormData)?{'content-type':'application/json'}:{})};
 const r=await supabaseApi(new Request('https://ruby.test/api/'+path,{method:data?'POST':'GET',headers,...(data?{body:data instanceof FormData?data:JSON.stringify(data)}:{})}),env);
 const text=await r.text();return {status:r.status,body:text&&r.headers.get('content-type')?.includes('json')?JSON.parse(text):text,cookie:r.headers.get('set-cookie')?.split(';')[0],location:r.headers.get('location')};
}
try{
 const newStudent=await call('signup',{name:'New Student',username:'newstudent',password:'password123'});
 assert.equal(newStudent.status,201);assert.equal(newStudent.body.user.role,'student');assert.ok(newStudent.cookie);
 tables.ruby_lessons.push({id:retiredLesson,title:'test',level:'primary',content:'{}'});
 tables.ruby_files.push({id:crypto.randomUUID(),lesson_id:retiredLesson,title:'test.pdf'});
 await testCourseApi(call, newStudent.cookie);
 const welcome=(await call('catalog?view=welcome')).body;
 assert.equal(welcome.levels.length,5);
 assert.deepEqual(Object.keys(welcome.settings),['schoolYears']);
 assert.ok(!('vocabulary' in welcome));
 const imported=(await call('catalog')).body.tests.find(t=>t.audioCount);
 assert.ok(imported&&imported.size>=1);
 const importedQuestions=(await call('quiz/'+imported.id)).body;
 assert.equal(importedQuestions.length,imported.size);
 assert.ok(importedQuestions.every(q=>q.audioUrl&&Array.isArray(q.options)));
 assert.equal((await call('setup',{code:'test-code',name:'Teacher',username:'teacher',password:'password123'})).status,200);
 const teacher=await call('login',{username:'teacher',password:'password123'});assert.ok(teacher.cookie);
 assert.equal((await call('students',{name:'Student',username:'student',password:'password123'},teacher.cookie)).status,200);
 const student=await call('login',{username:'student',password:'password123'});assert.ok(student.cookie);
 assert.equal((await call('manage',undefined,student.cookie)).status,403);
 assert.equal((await call('attendance',{},student.cookie)).body.user.points,5);
 assert.equal((await call('attendance',{},student.cookie)).body.user.points,5);
 const attemptId=crypto.randomUUID(),submission={level:'starters',answers:[1,0,0,1,1,0,2,1,0,0],attemptId};
 let a=await call('grade',submission,student.cookie);assert.equal(a.body.result.score,10);assert.equal(a.body.result.total,10);assert.equal(a.body.user.points,15);
 a=await call('grade',submission,student.cookie);assert.equal(a.body.user.attempts.length,1);assert.equal(a.body.user.points,15);
 const createdLesson=await call('lessons',{level:'starters',grade:'2',title:'Hello Lesson',slides:'',hasFiles:true},teacher.cookie);
 assert.equal(createdLesson.status,200);assert.ok(createdLesson.body.id);
 const lessonId=createdLesson.body.id;
 assert.equal((await call('catalog')).body.lessons.find(l=>l.id===lessonId).grade,2);
 const form=new FormData();form.set('lessonId',lessonId);form.set('title','Lesson PDF');form.set('file',new Blob(['%PDF-test'],{type:'application/pdf'}),'lesson.pdf');
 assert.equal((await call('files',form,student.cookie)).status,403);
 assert.equal((await call('files',form,teacher.cookie)).status,200);assert.equal(objects.size,1);
 const pptxForm=new FormData();pptxForm.set('lessonId',lessonId);pptxForm.set('title','Lesson Deck.pptx');pptxForm.set('file',new Blob(['PK-pptx'],{type:'application/octet-stream'}),'deck.pptx');
 assert.equal((await call('files',pptxForm,teacher.cookie)).status,200);
 const docxForm=new FormData();docxForm.set('lessonId',lessonId);docxForm.set('title','Handout.docx');docxForm.set('file',new Blob(['PK-docx'],{type:''}),'handout.docx');
 assert.equal((await call('files',docxForm,teacher.cookie)).status,200);
 assert.equal((await call('catalog')).body.files.length,3);
 const file=(await call('catalog')).body.files[0];assert.equal((await call('files/'+file.id,undefined,student.cookie)).status,302);
 const dlFile=await call('files/'+file.id+'?download=1',undefined,student.cookie);assert.equal(dlFile.status,302);assert.match(dlFile.location,/download=Lesson%20PDF/);
 assert.equal((await call('backup?format=json',undefined,student.cookie)).status,403);
 assert.equal((await call('backup?format=json',undefined,teacher.cookie)).body.attempts.length,1);
 assert.match((await call('backup?format=csv',undefined,teacher.cookie)).body,/Tên học viên/);
 assert.equal((await call('password',{current:'password123',password:'newpassword123'},student.cookie)).status,200);
 assert.equal((await call('me',undefined,student.cookie)).body.user,null);
 assert.ok((await call('login',{username:'student',password:'newpassword123'})).cookie);
 console.log('PASS: Supabase API adapter with mocked Auth, Database, Storage and backup');
}finally{globalThis.fetch=realFetch}
