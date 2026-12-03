'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const defaults=require('./public/content.js'),validate=require('./validate.cjs');
const root=path.join(__dirname,'public'),data=path.resolve(process.env.CAMADEX_DATA||path.join(__dirname,'private-data')),uploads=path.join(data,'uploads');
fs.mkdirSync(uploads,{recursive:true,mode:0o700});
function write(name,value){const file=path.join(data,name),tmp=file+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value),{flag:'wx',mode:0o600});try{fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}}
function read(name,fallback){const file=path.join(data,name);return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fallback;}
let account=read('account.json',null);
if(!account||process.argv.includes('--reset-password')){
 const password=process.env.CAMADEX_INITIAL_PASSWORD||crypto.randomBytes(16).toString('base64url');if(password.length<12)throw Error('Use at least 12 characters.');
 const salt=crypto.randomBytes(16).toString('hex');account={salt,hash:crypto.scryptSync(password,salt,64).toString('hex')};write('account.json',account);
 if(!process.env.CAMADEX_INITIAL_PASSWORD)console.log('Admin password (save privately): '+password);
 if(process.argv.includes('--reset-password'))process.exit(0);
}
let state=read('content.json',{draft:defaults,published:defaults,revision:0,publishedAt:null});
let publicMedia=validate(state.published);
const sessions=new Map(),attempts=new Map(),token=r=>(r.headers.cookie||'').match(/(?:^|;\s*)camadex_session=([0-9a-f]{64})(?:;|$)/)?.[1];
const auth=r=>(sessions.get(token(r))||0)>Date.now(),ttl=8*3600;
const purge=setInterval(()=>{for(const [k,v] of sessions)if(v<=Date.now())sessions.delete(k);for(const [k,v] of attempts)if(v.until<=Date.now())attempts.delete(k);},60000);purge.unref();
function cookie(v,age){return 'camadex_session='+v+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(process.env.CAMADEX_HTTPS==='1'?'; Secure':'');}
function error(status,msg){return Object.assign(Error(msg),{status});}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function body(req){if(req.headers['content-type']?.split(';')[0]!=='application/json')throw error(415,'صيغة غير مدعومة.');
 const parts=[];let n=0;for await(const c of req){if((n+=c.length)>4000000)throw error(413,'الطلب كبير.');parts.push(c);}
 try{return JSON.parse(Buffer.concat(parts));}catch{throw error(400,'بيانات غير صالحة.');}}
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',webm:'video/webm',mp4:'video/mp4',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',ttf:'font/ttf'};
function sniff(b){if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'png';if(b.subarray(0,3).toString('hex')==='ffd8ff')return 'jpg';if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';if(b.toString('ascii',4,8)==='ftyp')return 'mp4';if(b.subarray(0,4).toString('hex')==='1a45dfa3')return 'webm';}
async function upload(req){
 const mime=req.headers['content-type'],video=['video/mp4','video/webm'].includes(mime);
 if(!video&&!['image/webp','image/jpeg','image/png'].includes(mime))throw error(415,'استخدم JPG أو PNG أو WebP أو MP4 أو WebM.');
 const limit=(video?100:12)*1024*1024;if(+req.headers['content-length']>limit)throw error(413,'حجم الملف أكبر من الحد.');
 const id=crypto.randomUUID(),temp=path.join(uploads,id+'.part'),f=await fs.promises.open(temp,'wx',0o600);
 let head=Buffer.alloc(0),n=0;
 try{for await(const chunk of req){if((n+=chunk.length)>limit)throw error(413,'حجم الملف أكبر من الحد.');if(head.length<16)head=Buffer.concat([head,chunk.subarray(0,16-head.length)]);await f.writeFile(chunk);}
 await f.close();const ext=sniff(head);if(!ext||types[ext]!==mime)throw error(415,'صيغة الملف لا تطابق محتواه.');
 const name=id+'.'+ext;await fs.promises.rename(temp,path.join(uploads,name));return '/media/'+name;
 }finally{await f.close().catch(()=>{});await fs.promises.rm(temp,{force:true});}
}
function send(req,res,file){
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw error(404,'الملف غير موجود.');
 const size=fs.statSync(file).size,headers={'Content-Type':types[path.extname(file).slice(1)]||'application/octet-stream','Cache-Control':'private, no-cache','Accept-Ranges':'bytes'};
 let start=0,end=size-1;
 if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(!m||!m[1]&&!m[2])throw error(416,'Invalid range');
  if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(end,+m[2]);}else start=Math.max(0,size-Number(m[2]));
  if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 headers['Content-Length']=end-start+1;res.writeHead(req.headers.range?206:200,headers);
 if(req.method==='HEAD'||size===0)return res.end();const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}
async function route(req,res){
 const p=new URL(req.url,'http://localhost').pathname,method=req.method;
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'self'");
 if(!['GET','HEAD'].includes(method)){
  let origin;try{origin=new URL(req.headers.origin);}catch{}
  if(origin?.host!==req.headers.host||req.headers['x-camadex-request']!=='editor')throw error(403,'مصدر الطلب غير معتمد.');
 }
 if(p==='/api/content'&&method==='GET')return json(res,200,state.published);
 if(p==='/api/login'&&method==='POST'){
  const ip=req.socket.remoteAddress,last=attempts.get(ip);
  if(last?.until>Date.now()&&last.count>=12)throw error(429,'كرّر المحاولة بعد عشر دقائق.');
  const {password}=await body(req);
  if(typeof password!=='string'||password.length>512||!crypto.timingSafeEqual(crypto.scryptSync(password,account.salt,64),Buffer.from(account.hash,'hex'))){
   const entry=last?.until>Date.now()?last:{count:0,until:Date.now()+600000};entry.count++;attempts.set(ip,entry);throw error(401,'كلمة المرور غير صحيحة.');
  }
  attempts.delete(ip);const key=crypto.randomBytes(32).toString('hex');sessions.set(key,Date.now()+1000*ttl);
  res.setHeader('Set-Cookie',cookie(key,ttl));return json(res,200,{ok:true});
 }
 if(p.startsWith('/api/')){
  if(!auth(req))throw error(401,'سجّل الدخول إلى لوحة التحكم.');
  if(p==='/api/logout'&&method==='POST'){sessions.delete(token(req));res.setHeader('Set-Cookie',cookie('',0));return json(res,200,{});}
  if(p==='/api/draft'&&method==='GET')return json(res,200,{content:state.draft,revision:state.revision,publishedAt:state.publishedAt});
  if(p==='/api/preview'&&method==='GET')return json(res,200,state.draft);
  if(p==='/api/upload'&&method==='POST')return json(res,201,{path:await upload(req)});
  if(['/api/draft','/api/publish'].includes(p)&&method==='POST'){
   const {content,revision}=await body(req),publish=p.endsWith('/publish');
   if(revision!==state.revision)throw error(409,'حُفظت نسخة أحدث. أعد تحميل اللوحة قبل المتابعة.');
   const refs=validate(content,publish);
   for(const r of refs)if(!fs.existsSync(r.startsWith('/media/')?path.join(uploads,path.basename(r)):path.join(root,r)))throw error(422,'ملف وسائط مفقود.');
   const next={...state,draft:content,revision:revision+1};
   if(publish){next.published=content;next.publishedAt=new Date().toISOString();}
   write('content.json',next);state=next;if(publish)publicMedia=refs;
   return json(res,200,{revision:next.revision,publishedAt:next.publishedAt});
  }
  throw error(404,'طلب غير معروف.');
 }
 if(!['GET','HEAD'].includes(method))throw error(405,'طلب غير متاح.');
 if(/^\/media\/[a-f\d-]{36}\.(?:webp|jpg|png|mp4|webm)$/.test(p)){
  if(!publicMedia.has(p)&&!auth(req))throw error(404,'الملف غير موجود.');return send(req,res,path.join(uploads,path.basename(p)));
 }
 const name=p==='/'?'index.html':p==='/admin'||p==='/admin/'?'admin/index.html':p.slice(1);
 if(!/^(?:[\w-]+\/)*[\w-]+\.(?:html|css|js|ttf|webp|mp4|png|jpg|webm)$/.test(name))throw error(404,'الصفحة غير موجودة.');
 return send(req,res,path.join(root,name));
}
const args=process.argv.slice(2);const arg=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
const host=arg('--host')||process.env.HOST||'127.0.0.1',port=Number(arg('--port')||process.env.PORT||4173);
const server=http.createServer((req,res)=>route(req,res).catch(e=>{if(!e.status)console.error(e.message);if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'تعذّر إكمال العملية.'});else res.end();}));
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
server.listen(port,host,()=>console.log('Camadex: http://'+host+':'+server.address().port+'/admin/'));
