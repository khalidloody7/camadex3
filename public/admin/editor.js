'use strict';
(()=>{
 const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const btn=(label,action,cls)=>{const n=el('button',label,cls);n.type='button';n.onclick=action;return n;};
 const langNames={ar:'العربية',fr:'الفرنسية',en:'الإنجليزية'}, choices={link:'رابط مباشر',services:'قائمة الخدمات',work:'قائمة الأعمال',web:'المواقع',store:'المتاجر',systems:'الأنظمة',apps:'التطبيقات'};
 let site,rev,publishedAt,section='hero',lang='ar',dirty=false,openId='',busy=false,id=0;
 async function api(route,body){
  const file=body instanceof File,options={cache:'no-store',headers:{'X-Camadex-Request':'editor'}};
  if(body!==undefined){options.method='POST';options.headers['Content-Type']=file?body.type:'application/json';options.body=file?body:JSON.stringify(body);}
  const r=await fetch('/api/'+route,options),data=await r.json();if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});return data;
 }
 function message(m,error=false){$('feedback').textContent=m;$('feedback').classList.toggle('error',error);}
 function status(){$('state').textContent=dirty?'تغييرات غير محفوظة':publishedAt?'آخر نشر • '+new Date(publishedAt).toLocaleString('ar'):'المسودة محفوظة';}
 function change(){dirty=true;message('');status();}
 async function run(fn){
  if(busy)return;busy=true;$('studio').inert=true;
  try{await fn();}catch(e){message(e.message,true);if(e.status===401){$('gate').hidden=false;$('studio').hidden=true;$('loginMsg').textContent='انتهت الجلسة. سجّل الدخول للمتابعة.';}}
  finally{busy=false;$('studio').inert=false;}
 }
 async function enter(){const data=await api('draft');if(!dirty){site=data.content;rev=data.revision;publishedAt=data.publishedAt;}$('gate').hidden=true;$('studio').hidden=false;$('pass').value='';render();}
 $('login').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await api('login',{password:$('pass').value});await enter();$('loginMsg').textContent='';}catch(err){$('loginMsg').textContent=err.message;}finally{b.disabled=false;}};
 $('logout').onclick=()=>run(async()=>{if(dirty&&!confirm('تجاهل التغييرات غير المحفوظة والخروج؟'))return;await api('logout',{});dirty=false;$('studio').hidden=true;$('gate').hidden=false;});
 const caption=(text,input)=>{const l=el('label',text);input.id='f'+(++id);l.htmlFor=input.id;return l;};
 function select(items,value,fn){const s=el('select');for(const [v,n] of items){const o=el('option',n);o.value=v;s.append(o);}s.value=value;s.onchange=()=>fn(s.value);return s;}
 const nameOf=r=>[r.name,r.quote,r.image?.alt].map(v=>v?.[lang]||v?.ar||v?.en||v?.fr).find(Boolean)||site.projects.find(p=>p.id===r.project)?.name?.[lang]||'عنصر جديد';
 function mediaInput(title,v,type){
  const box=el('div',null,'media field'),stage=el('div'),tools=el('div',null,'tools'),picker=el('input'),note=el('small');let scope='shared';
  const mode=select([['shared','ملف مشترك لكل اللغات'],[lang,'نسخة '+langNames[lang]]],'shared',x=>{scope=x;draw();});
  mode.ariaLabel='نطاق الملف';picker.type='file';picker.accept=type==='video'?'video/mp4,video/webm':'image/png,image/webp,image/jpeg';picker.ariaLabel='رفع '+title;
  const clear=btn('إزالة',()=>{v[scope]='';change();draw();});
  function draw(){stage.replaceChildren();clear.hidden=!v[scope];const url=v[scope]||v.shared;
   if(url){const m=el(type==='video'?'video':'img');m.src=url.startsWith('/')?url:'/'+url;if(type==='video'){m.controls=true;m.preload='metadata';}else m.alt=v.alt[lang];stage.append(m);}
   note.textContent=scope!=='shared'&&!v[scope]?'يُعرض الملف المشترك لهذه اللغة.':type==='video'?'MP4 / WebM · حتى 100 ميغابايت':'JPEG / PNG / WebP · حتى 12 ميغابايت';}
  picker.onchange=()=>{const file=picker.files[0];if(!file)return;run(async()=>{note.textContent='جارٍ رفع الملف…';try{const r=await api('upload',file);v[scope]=r.path;change();}finally{draw();picker.value='';}});};
  const alt=el('input');alt.dir='auto';alt.value=v.alt[lang];alt.oninput=()=>{v.alt[lang]=alt.value;change();};
  tools.append(mode,clear);box.append(el('strong',title),tools,stage,picker,note,caption('وصف '+title+' • '+langNames[lang],alt),alt);draw();return box;
 }
 function field(r,k,[label,type,opts]){
  if(type==='image'||type==='video')return mediaInput(label,r[k],type);
  const box=el('div',null,'field');let input;
  const update=x=>{r[k]=x;change();};
  if(type==='bool'){const l=el('label',null,'check');input=el('input');input.type='checkbox';input.checked=r[k];input.onchange=()=>update(input.checked);l.append(input,label);box.append(l);return box;}
  if(type==='project')input=select([['','بدون مشروع'],...site.projects.map(p=>[p.id,nameOf(p)])],r[k],update);
  else if(type==='select')input=select(opts.map(v=>[v,choices[v]||v]),r[k],update);
  else{
   const long=['description','quote','body','pitch','whyBody','aboutBody','lead'].includes(k);
   input=el(long?'textarea':'input');if(long)box.classList.add('full');if(type==='number'){input.type='number';input.min=0;input.max=9999;}
   input.dir=type==='t'?(lang==='ar'?'rtl':'ltr'):'ltr';input.value=type==='t'?r[k][lang]:r[k];if(type==='link')input.setAttribute('list','destinations');
   input.oninput=()=>{if(type==='t'){r[k][lang]=input.value;change();}else update(type==='number'?Number(input.value):input.value);};
  }
  box.append(caption(label,input),input);return box;
 }
 function panel(r){const p=el('div',null,'panel');for(const [k,def] of Object.entries(sections[section][1]))p.append(field(r,k,def));return p;}
 function remove(r){if(!confirm('حذف العنصر من المسودة؟'))return;
  if(section==='projects'){
   if(site.hero.featured===r.id)site.hero.featured='';for(const row of [...site.slides,...site.brands])if(row.project===r.id){row.project='';row.visible=false;}
  }site[section]=site[section].filter(x=>x.id!==r.id);openId='';change();render();}
 function list(rows){const top=el('div',null,'item-head');top.append(el('strong',rows.length+' عناصر'),btn('إضافة عنصر',()=>{
  const r=blank(section,crypto.randomUUID?.()||('item-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)));
  rows.push(r);openId=r.id;change();render();document.getElementById('row-'+r.id)?.scrollIntoView({block:'nearest'});}));
  return [top,...rows.map((r,i)=>{const item=el('details',null,'item');item.id='row-'+r.id;const summary=el('summary',nameOf(r)+(r.visible===false?' · مخفي':''));item.append(summary);item.open=openId===r.id;
   const move=d=>{[rows[i],rows[i+d]]=[rows[i+d],rows[i]];openId=r.id;change();render();};
   function mount(){if(item.children.length>1)return;const tools=el('div',null,'tools'),up=btn('تقديم',()=>move(-1)),down=btn('تأخير',()=>move(1));up.disabled=i===0;down.disabled=i===rows.length-1;tools.append(up,down,btn('حذف',()=>remove(r),'danger'));item.append(panel(r),tools);}
   if(item.open)mount();item.ontoggle=()=>{if(item.open){openId=r.id;mount();}else summary.textContent=nameOf(r)+(r.visible===false?' · مخفي':'');};return item;
  })];
 }
 function warnings(){
  const missing=[];
  function check(v,where){if(LANGS.some(l=>v[l].trim())){const absent=LANGS.filter(l=>!v[l].trim());if(absent.length)missing.push(where+' • '+absent.map(l=>langNames[l]).join('، '));}}
  for(const [key,[title,fields,isList]] of Object.entries(sections)){
   (isList?site[key]:[site[key]]).forEach((r,i)=>{for(const [f,[name,type]] of Object.entries(fields)){
    const where=title+(isList?' ('+(i+1)+')':'')+' / '+name;if(type==='t')check(r[f],where);else if(type==='image'||type==='video')check(r[f].alt,where);
   }});
  }
  $('warnings').hidden=!missing.length;$('warningTitle').textContent='ترجمات غير مكتملة ('+missing.length+')';$('warningList').replaceChildren(...missing.map(s=>el('li',s)));return missing.length;
 }
 function render(){
  const [title,,isList]=sections[section];$('title').textContent=title;$('crumb').textContent=title;
  $('menu').replaceChildren(...Object.entries(sections).map(([k,[name]])=>{const b=btn(name,()=>{section=k;openId='';$('studio').classList.remove('open');$('burger').setAttribute('aria-expanded','false');render();scrollTo(0,0);},k===section?'active':'');if(k===section)b.setAttribute('aria-current','page');return b;}));
  for(const b of $('languages').children){b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',String(b.dataset.lang===lang));}
  $('form').replaceChildren(...(isList?list(site[section]):[panel(site[section])]));status();warnings();
 }
 $('burger').onclick=()=>{$('burger').setAttribute('aria-expanded',String($('studio').classList.toggle('open')));};
 $('languages').onclick=e=>{if(e.target.dataset.lang){lang=e.target.dataset.lang;render();}};
 $('form').addEventListener('change',warnings);
 async function save(publish=false){const r=await api(publish?'publish':'draft',{revision:rev,content:site});rev=r.revision;publishedAt=r.publishedAt;dirty=false;status();warnings();message(publish?'تم النشر. يظهر المحتوى عند فتح الموقع أو تحديثه.':'حُفظت المسودة.');}
 $('save').onclick=()=>run(()=>save());
 $('publish').onclick=()=>run(async()=>{if(confirm((warnings()?'بعض الترجمات ناقصة. ستظهر ترجمة متاحة مكانها.\n':'')+'نشر هذه النسخة للزوار؟'))await save(true);});
 function preview(){$('frame').src='/?preview=1&lang='+$('previewLang').value+'&r='+rev;}
 $('preview').onclick=()=>run(async()=>{if(dirty)await save();$('previewLang').value=lang;preview();$('review').showModal();});
 $('size').onchange=()=>$('frame').classList.toggle('mobile',$('size').value==='mobile');
 $('previewLang').onchange=preview;$('close').onclick=()=>$('review').close();$('review').onclose=()=>$('frame').removeAttribute('src');
 const dest=el('datalist');dest.id='destinations';for(const v of ['@whatsapp','#work','#company','#about','#details','#talk','#reel','#voices']){const o=el('option');o.value=v;if(v==='@whatsapp')o.label='رقم واتساب الموحّد';dest.append(o);}document.body.append(dest);
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 enter().catch(e=>{if(e.status!==401)$('loginMsg').textContent='تعذّر الوصول للخادم. شغّل npm run dev من مجلد المشروع.';});
})();
