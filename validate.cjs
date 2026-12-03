const {sections,LANGS}=require('./public/model.js');
const local=/^(?:assets\/(?:[\w-]+\/)*[\w-]+\.(?:webp|mp4|png|jpg|webm)|\/media\/[a-f\d-]{36}\.(?:webp|mp4|png|jpg|webm))$/;
function external(v){try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.length<18000;
const trans=x=>obj(x)&&LANGS.every(l=>text(x[l]))&&Object.keys(x).length===3;
function validate(s,publish=false){
 const fail=m=>{throw Object.assign(Error(m),{status:422});},files=new Set();
 if(!obj(s)||Object.keys(s).length!==Object.keys(sections).length)fail('بنية المحتوى غير مكتملة.');
 for(const [k,[label,fields,list]] of Object.entries(sections)){
  const rows=list?s[k]:[s[k]],ids=new Set();
  if(!Array.isArray(rows)||rows.length>300)fail(label);
  for(const row of rows){
   if(!obj(row)||Object.keys(row).some(f=>!Object.hasOwn(fields,f)&&!(list&&f==='id')))fail(label);
   if(list){if(typeof row.id!=='string'||!/^[-\w]{1,90}$/.test(row.id)||ids.has(row.id))fail(label);ids.add(row.id);}
   for(const [f,[title,type,choices]] of Object.entries(fields)){
    const v=row[f];let ok=true;
    if(type==='t')ok=trans(v);
    else if(type==='image'||type==='video'){ok=obj(v)&&trans(v.alt)&&['shared',...LANGS].every(l=>typeof v[l]==='string'&&(!v[l]||local.test(v[l])&&(/\.(webm|mp4)$/.test(v[l])===(type==='video'))));if(ok)for(const l of ['shared',...LANGS])if(v[l])files.add(v[l]);}
    else if(type==='bool')ok=typeof v==='boolean';
    else if(type==='number')ok=Number.isInteger(v)&&v>=0&&v<=9999;
    else if(type==='select')ok=choices.includes(v);
    else if(!text(v))ok=false;
    else if(type==='link'){ok=!v||v==='@whatsapp'||/^#[a-z][\w-]*$/i.test(v)||external(v)||local.test(v);if(local.test(v))files.add(v);}
    else if(type==='url')ok=!v||external(v);
    else if(type==='phone')ok=/^\+[()\d -]+$/.test(v)&&/^\d{7,15}$/.test(v.replace(/\D/g,''));
    else if(type==='email')ok=/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(v);
    else if(type==='project')ok=!v||/^[-\w]{1,90}$/.test(v);
    if(!ok)fail(label+' • '+title+' غير صالح.');
   }
   if(publish&&row.visible&&['nav','projects','quotes','services'].includes(k)){
    const name=k==='quotes'?row.quote:row.name;if(!LANGS.some(l=>name[l].trim()))fail('أكمل محتوى عنصر ظاهر في '+label);
    if(['nav','projects'].includes(k)&&!row.href)fail('حدّد وجهة العنصر في '+label);
   }
  }
 }
 const menus=s.nav.filter(n=>n.visible&&n.kind!=='link').map(n=>n.kind);
 if(new Set(menus).size!==menus.length)fail('استخدم قائمة منسدلة واحدة لكل نوع.');
 const ids=new Set(s.projects.map(p=>p.id));
 for(const ref of [s.hero.featured,...s.brands.map(x=>x.project),...s.slides.map(x=>x.project)])if(ref&&!ids.has(ref))fail('توجد إحالة إلى مشروع محذوف.');
 return files;
}
module.exports=validate;
