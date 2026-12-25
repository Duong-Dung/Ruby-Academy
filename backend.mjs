import {levels,programs,lessons,rewards,publicCatalog,publicQuiz,grade} from './catalog.mjs';
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function passwordHash(password,salt=random()) {
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256);
 return salt+':'+hex(bits);
}
function equal(a,b) { if(a.length!==b.length)return false; let n=0; for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i); return n===0; }
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const now=()=>new Date().toISOString();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const all=async(db,sql,...args)=>(await stmt(db,sql,...args).all()).results??[];
const one=async(db,sql,...args)=>await stmt(db,sql,...args).first();
const run=async(db,sql,...args)=>await stmt(db,sql,...args).run();
function streak(days) {
 const set=new Set(days); let d=new Date(day()+'T12:00:00Z'), n=0;
 if(!set.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);
 while(set.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1);}
 return n;
}
async function profile(db,u) {
 const attendance=(await all(db,'SELECT day FROM attendance WHERE user_id=? ORDER BY day DESC',u.id)).map(x=>x.day);
 const completions=await all(db,'SELECT item,score,created FROM completions WHERE user_id=? ORDER BY created DESC',u.id);
 const redemptions=await all(db,'SELECT id,reward,cost,status,created FROM redemptions WHERE user_id=? ORDER BY created DESC',u.id);
 const attempts=await all(db,'SELECT id,test_id,score,total,created FROM attempts WHERE user_id=? ORDER BY created DESC',u.id);
 return {id:u.id,name:u.name,role:u.role,points:u.points,attendance,streak:streak(attendance),completions,redemptions,attempts,today:day()};
}
async function identity(db,request) {
 const cookie=request.headers.get('cookie')??'';
 const token=cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('ruby_session='))?.slice(13);
 if(!token)return null;
 return await one(db,'SELECT users.* FROM users JOIN sessions ON users.id=sessions.user_id WHERE sessions.token=? AND sessions.expires>?',await digest(token),Date.now());
}
function requireUser(u,role) {if(!u)fail('Vui lòng đăng nhập.',401); if(role&&u.role!==role)fail('Bạn không có quyền thực hiện thao tác này.',403);}
function textField(v,min,max,label) {if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(label+' không hợp lệ.');return v.trim();}
async function createUser(db,b,role) {
 const name=textField(b.name,2,80,'Họ tên'), username=textField(b.username,3,40,'Tên đăng nhập').toLowerCase();
 if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');
 const password=textField(b.password,8,128,'Mật khẩu');
 if(await one(db,'SELECT id FROM users WHERE username=?',username))fail('Tên đăng nhập đã tồn tại.');
 const id=random();
 await run(db,'INSERT INTO users(id,name,username,password,role) VALUES(?,?,?,?,?)',id,name,username,await passwordHash(password),role);
 return id;
}
async function testRecord(db,id) {return await one(db,'SELECT * FROM practice_tests WHERE id=?',String(id));}
async function gradeFor(db,id,answers) {
 const test=await testRecord(db,id);
 if(!test)return grade(id,answers);
 const q=JSON.parse(test.questions);
 if(!Array.isArray(answers)||answers.length!==q.length||answers.some(a=>!Number.isInteger(a)||a<0||a>2))throw Error('Câu trả lời chưa hợp lệ.');
 return {score:q.filter((v,i)=>v[2]===answers[i]).length,total:q.length,details:q.map((v,i)=>({correct:v[2],chosen:answers[i]}))};
}
function parseQuestions(value) {
 if(typeof value!=='string')fail('Nội dung đề không hợp lệ.');
 const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length||lines.length>100)fail('Mỗi đề cần từ 1 đến 100 câu.');
 return lines.map((line,i)=>{
  const parts=line.split('|').map(s=>s.trim());
  if(parts.length!==5||parts.slice(0,4).some(s=>!s||s.length>500)||!/^[ABC]$/.test(parts[4]))fail('Câu '+(i+1)+' cần đủ câu hỏi, 3 lựa chọn và đáp án A, B hoặc C.');
  return [parts[0],parts.slice(1,4),'ABC'.indexOf(parts[4])];
 });
}
export async function api(request,env) {
 const url=new URL(request.url), db=env.DB;
 try {
  if(!db)fail('Cơ sở dữ liệu chưa được cấu hình.',503);
  if(request.method==='POST') {
   const origin=request.headers.get('origin');
   if(origin && origin!==url.origin)fail('Nguồn yêu cầu không hợp lệ.',403);
   if(!(request.headers.get('content-type')??'').includes('application/json'))fail('Yêu cầu không hợp lệ.',415);
  }
  let u=await identity(db,request);
  const path=url.pathname;
  if(request.method==='GET') {
   if(path==='/api/catalog') {
    const catalog=publicCatalog(await all(db,'SELECT * FROM lessons ORDER BY rowid'));
    catalog.tests=(await all(db,'SELECT * FROM practice_tests ORDER BY rowid DESC')).map(t=>({id:t.id,title:t.title,level:t.level,size:JSON.parse(t.questions).length}));
    return json({...catalog,storage:'d1'});
   }
   if(path==='/api/me') {
    const siteSetup=env.RUBY_SITE_BOOTSTRAP==='true' && !!request.headers.get('oai-authenticated-user-id');
    return json({user:u?await profile(db,u):null,setupMode:siteSetup?'site':'code',setupAvailable:(!!env.RUBY_SETUP_CODE||siteSetup) && !(await one(db,"SELECT id FROM users WHERE role='teacher' LIMIT 1"))});
   }
   if(path.startsWith('/api/quiz/')) {
    const id=path.split('/').pop(),q=publicQuiz(id);if(q)return json(q);
    const test=await testRecord(db,id);if(!test)fail('Không tìm thấy đề.',404);
    return json(JSON.parse(test.questions).map(([question,options])=>({question,options})));
   }
   if(path==='/api/manage') {
    requireUser(u,'teacher');
    const users=await all(db,"SELECT id,name,username,points FROM users WHERE role='student' ORDER BY name");
    const attendance=await all(db,'SELECT user_id,day FROM attendance ORDER BY day DESC');
    const redemptions=await all(db,'SELECT redemptions.*,users.name FROM redemptions JOIN users ON users.id=redemptions.user_id ORDER BY created DESC');
    const attempts=await all(db,'SELECT id,user_id,test_id,score,total,created FROM attempts ORDER BY created DESC');
    return json({users,attendance,redemptions,attempts});
   }
   if(path==='/api/backup') {
    requireUser(u,'teacher');
    const [profiles,attendance,completions,attempts,redemptions,ls,ts]=await Promise.all([
     all(db,'SELECT id,name,username,role,points FROM users'),all(db,'SELECT * FROM attendance'),
     all(db,'SELECT * FROM completions'),all(db,'SELECT * FROM attempts'),all(db,'SELECT * FROM redemptions'),
     all(db,'SELECT * FROM lessons'),all(db,'SELECT * FROM practice_tests')]);
    const snap={version:1,exported_at:now(),profiles,attendance,completions,attempts:attempts.map(a=>({...a,answers:JSON.parse(a.answers)})),redemptions,lessons:ls,tests:ts.map(t=>({...t,questions:JSON.parse(t.questions)})),files:[]};
    return json(snap,200,{'content-disposition':'attachment; filename="ruby-backup-'+day()+'.json"'});
   }
   return json({error:'Không tìm thấy.'},404);
  }
  if(request.method!=='POST')fail('Phương thức không được hỗ trợ.',405);
  const raw=await request.text(); if(raw.length>100000)fail('Yêu cầu quá lớn.',413);
  let b; try{b=JSON.parse(raw);}catch{fail('Dữ liệu không hợp lệ.');}
  if(!b||typeof b!=='object')fail('Dữ liệu không hợp lệ.');
  if(path==='/api/setup') {
   const siteSetup=env.RUBY_SITE_BOOTSTRAP==='true' && !!request.headers.get('oai-authenticated-user-id');
   if(!siteSetup && (!env.RUBY_SETUP_CODE || !equal(String(b.code??''),env.RUBY_SETUP_CODE)))fail('Mã thiết lập không đúng.',403);
   if(await one(db,"SELECT id FROM users WHERE role='teacher' LIMIT 1"))fail('Đã có tài khoản giáo viên.');
   await createUser(db,b,'teacher'); return json({ok:true});
  }
  if(path==='/api/login') {
   const username=String(b.username??'').trim().toLowerCase().slice(0,40);
   const rateKey=await digest((request.headers.get('cf-connecting-ip')||'local')+'|'+username);
   const time=Date.now();
   await run(db,'INSERT INTO login_attempts(key,count,reset) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset<=? THEN 1 ELSE count+1 END, reset=CASE WHEN reset<=? THEN excluded.reset ELSE reset END',rateKey,time+900000,time,time);
   const attempts=await one(db,'SELECT count FROM login_attempts WHERE key=?',rateKey);
   if(attempts.count>10)fail('Đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.',429);
   const found=await one(db,'SELECT * FROM users WHERE username=?',username);
   const pwd=String(b.password??'').slice(0,128);
   if(!found || !equal(await passwordHash(pwd,found.password.split(':')[0]),found.password))fail('Tên đăng nhập hoặc mật khẩu không đúng.',401);
   await run(db,'DELETE FROM login_attempts WHERE key=?',rateKey);
   const token=random(); await run(db,'INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)',await digest(token),found.id,Date.now()+7*86400000);
   return json({user:await profile(db,found)},200,{'set-cookie':'ruby_session='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/logout') {
   const token=(request.headers.get('cookie')??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ruby_session='))?.slice(13);
   if(token)await run(db,'DELETE FROM sessions WHERE token=?',await digest(token));
   return json({ok:true},200,{'set-cookie':'ruby_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/check') {
   if(!publicQuiz(b.level))fail('Đăng nhập để nộp đề của giáo viên.',401);
   try{return json({result:await gradeFor(db,b.level,b.answers)});}catch(e){fail(e.message);}
  }
  requireUser(u);
  if(path==='/api/password'){
   if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail('Mật khẩu mới cần từ 8 đến 128 ký tự.');
   if(!equal(await passwordHash(String(b.current||''),u.password.split(':')[0]),u.password))fail('Mật khẩu hiện tại không đúng.',401);
   await db.batch([stmt(db,'UPDATE users SET password=? WHERE id=?',await passwordHash(b.password),u.id),stmt(db,'DELETE FROM sessions WHERE user_id=?',u.id)]);
   return json({ok:true},200,{'set-cookie':'ruby_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/students') {requireUser(u,'teacher'); await createUser(db,b,'student'); return json({ok:true});}
  if(path==='/api/lessons') {
   requireUser(u,'teacher'); if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');
   await run(db,'INSERT INTO lessons(id,level,title,content) VALUES(?,?,?,?)',random(),b.level,textField(b.title,3,100,'Tiêu đề'),textField(b.content,10,10000,'Nội dung'));
   return json({ok:true});
  }
  if(path==='/api/tests') {
   requireUser(u,'teacher');if(!levels.some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');
   const questions=parseQuestions(b.questions);
   await run(db,'INSERT INTO practice_tests(id,title,level,questions) VALUES(?,?,?,?)',random(),textField(b.title,3,100,'Tên đề'),b.level,JSON.stringify(questions));
   return json({ok:true});
  }
  if(path==='/api/review') {
   requireUser(u,'teacher'); if(!['approved','rejected'].includes(b.status))fail('Trạng thái không hợp lệ.');
   const r=await one(db,"SELECT * FROM redemptions WHERE id=? AND status='pending'",String(b.id));
   if(!r)fail('Yêu cầu đã được xử lý.');
   if(b.status==='rejected')await db.batch([
    stmt(db,"UPDATE redemptions SET status='rejected' WHERE id=? AND status='pending'",r.id),
    stmt(db,'UPDATE users SET points=points+? WHERE id=? AND changes()=1',r.cost,r.user_id)]);
   else await run(db,"UPDATE redemptions SET status='approved' WHERE id=? AND status='pending'",r.id);
   return json({ok:true});
  }
  requireUser(u,'student');
  if(path==='/api/attendance') {
   await db.batch([stmt(db,'INSERT OR IGNORE INTO attendance(user_id,day) VALUES(?,?)',u.id,day()),
    stmt(db,'UPDATE users SET points=points+5 WHERE id=? AND changes()=1',u.id)]);
  } else if(path==='/api/complete' || path==='/api/grade') {
   let item,score;
   if(path==='/api/complete') {
    const custom=await one(db,'SELECT id FROM lessons WHERE id=?',String(b.id));
    if(!lessons.some(x=>x.id===b.id)&&!custom)fail('Không tìm thấy bài học.');
    item='lesson:'+b.id;score=1;
   } else {
    let result;try{result=await gradeFor(db,b.level,b.answers);}catch(e){fail(e.message);}
    const attemptId=typeof b.attemptId==='string'&&/^[0-9a-f-]{36}$/i.test(b.attemptId)?b.attemptId:crypto.randomUUID();
    await run(db,'INSERT OR IGNORE INTO attempts(id,user_id,test_id,answers,score,total,created) VALUES(?,?,?,?,?,?,?)',attemptId,u.id,b.level,JSON.stringify(b.answers),result.score,result.total,now());
    const saved=await one(db,'SELECT * FROM attempts WHERE id=?',attemptId);
    if(saved.user_id!==u.id||saved.test_id!==b.level)fail('Mã bài làm không hợp lệ.');
    result=await gradeFor(db,b.level,JSON.parse(saved.answers));
    item='quiz:'+b.level;score=result.score;
    await db.batch([stmt(db,'INSERT OR IGNORE INTO completions(user_id,item,score,created) VALUES(?,?,?,?)',u.id,item,score,now()),
      stmt(db,'UPDATE users SET points=points+10 WHERE id=? AND changes()=1',u.id)]);
    u=await one(db,'SELECT * FROM users WHERE id=?',u.id);
    return json({result,user:await profile(db,u)});
   }
   await db.batch([stmt(db,'INSERT OR IGNORE INTO completions(user_id,item,score,created) VALUES(?,?,?,?)',u.id,item,score,now()),
    stmt(db,'UPDATE users SET points=points+10 WHERE id=? AND changes()=1',u.id)]);
  } else if(path==='/api/redeem') {
   const reward=rewards.find(x=>x.id===b.id); if(!reward)fail('Không tìm thấy quà.');
   const id=random();
   const result=await db.batch([stmt(db,'UPDATE users SET points=points-? WHERE id=? AND points>=?',reward.cost,u.id,reward.cost),
    stmt(db,"INSERT INTO redemptions(id,user_id,reward,cost,status,created) SELECT ?,?,?,?,'pending',? WHERE changes()=1",id,u.id,reward.id,reward.cost,now())]);
   if(!result[0].meta?.changes)fail('Bạn chưa đủ điểm Ruby.');
  } else fail('Không tìm thấy thao tác.',404);
  u=await one(db,'SELECT * FROM users WHERE id=?',u.id); return json({user:await profile(db,u)});
 } catch(e) {return json({error:e.status?e.message:'Có lỗi khi xử lý yêu cầu.'},e.status??500);}
}
