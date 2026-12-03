'use strict';
const LANGS=['ar','fr','en'];
// [label, field type, optional choices]. Media have a shared source and optional local overrides.
const sections={
 hero:['الواجهة الرئيسية',{location:['السطر العلوي','t'],title:['العنوان','t'],accent:['العنوان الملوّن','t'],body:['وصف الشركة','t'],trust:['السطر الختامي','t'],see:['زر أعمالنا','t'],seeLink:['رابط أعمالنا','link'],start:['زر بدء المشروع','t'],startLink:['رابط بدء المشروع','link'],featured:['المشروع المميز','project'],desktop:['صورة الكمبيوتر البديلة','image'],mobile:['صورة الجوال','image'],thumb1:['الصورة المصغرة الأولى','image'],thumb2:['الصورة المصغرة الثانية','image']}],
 header:['الهيدر',{mark:['رمز الشعار','image'],word:['اسم الشركة في الشعار','image'],contact:['زر التواصل','t'],href:['رابط التواصل','link'],menu:['وصف القائمة','t']}],
 nav:['روابط التنقّل',{name:['اسم الرابط','t'],kind:['نوع الرابط','select',['link','services','work']],href:['الوجهة','link'],visible:['ظاهر','bool']},true],
 logos:['شريط الشعارات',{brands:['عنوان الشريط','t']}],
 brands:['الشعارات والنماذج',{name:['اسم الشعار','t'],project:['المشروع المرتبط','project'],image:['شعار بديل','image'],href:['رابط بديل','link'],visible:['ظاهر','bool']},true],
 film:['خدماتنا في مشاهد',{reel:['العنوان','t'],play:['زر التشغيل','t'],video:['فيديو الخدمات','video'],poster:['غلاف المقطع','image']}],
 serviceHead:['عنوان الخدمات',{services:['عنوان القسم','t']}],
 services:['الخدمات',{name:['اسم الخدمة','t'],lead:['الوصف المختصر','t'],description:['التفاصيل','t'],image:['صورة الخدمة','image'],video:['فيديو الخدمة','video'],visible:['ظاهرة','bool'],menu:['ضمن الهيدر','bool'],rank:['ترتيب الهيدر','number']},true],
 portfolio:['قسم أعمالنا',{work:['العنوان','t'],allLink:['رابط عرض الكل','t'],all:['الكل','t'],web:['المواقع','t'],store:['المتاجر','t'],systems:['الأنظمة','t'],apps:['التطبيقات','t']}],
 projects:['المشاريع',{name:['اسم المشروع','t'],description:['وصف المشروع','t'],category:['التصنيف','select',['web','store','systems','apps']],image:['غلاف المشروع','image'],logo:['شعار المشروع','image'],video:['فيديو المشروع','video'],href:['رابط فتح المشروع','link'],visible:['المشروع مفعّل','bool'],gallery:['في المعرض','bool'],menu:['في الهيدر','bool'],rank:['ترتيب الهيدر','number']},true],
 voices:['قسم آراء العملاء',{voices:['عنوان القسم','t'],quoteLabel:['وسم الرأي التوضيحي','t']}],
 quotes:['آراء العملاء',{quote:['نص الرأي','t'],image:['صورة العميل','image'],video:['فيديو الرأي','video'],name:['اسم العميل','t'],role:['الصفة','t'],sample:['رأي توضيحي','bool'],visible:['ظاهر','bool']},true],
 ring:['المعرض الدائري',{ring:['العنوان','t'],button:['نص الزر','t'],href:['وجهة الزر','link']}],
 slides:['صور الدائرة',{project:['استخدام غلاف مشروع','project'],image:['صورة بديلة','image'],visible:['ظاهرة','bool']},true],
 about:['من نحن ولماذا camadex',{about:['عنوان من نحن','t'],aboutBody:['محتوى من نحن','t'],why:['عنوان لماذا camadex','t'],whyBody:['محتوى لماذا camadex','t']}],
 contact:['التواصل والفوتر',{talk:['عنوان التواصل','t'],pitch:['الوصف','t'],phone:['رقم الاتصال وواتساب','phone'],email:['البريد الإلكتروني','email'],TikTok:['TikTok','url'],Facebook:['Facebook','url'],Instagram:['Instagram','url'],LinkedIn:['LinkedIn','url'],rights:['حقوق النشر','t']}],
 intro:['الانترو والمؤثرات',{enabled:['تفعيل الانترو عند الدخول والتحديث','bool'],video:['فيديو الانترو','video'],skip:['نص زر التخطي','t'],sceneEnabled:['إظهار المشهد ثلاثي الأبعاد','bool'],effects:['تفعيل المؤثرات الزخرفية','bool'],scene:['إرشادات المشهد','t']}]
};
const translated=(fn)=>Object.fromEntries(LANGS.map(l=>[l,fn(l)]));
const media=(shared='')=>({shared,...translated(()=>''),alt:translated(()=>'')});
function blank(key,id=''){
 const row=sections[key][2]?{id}:{};for(const [field,[,type,choices]] of Object.entries(sections[key][1])){
  if(type==='t')row[field]=translated(()=>'');
  else if(['image','video'].includes(type))row[field]=media();
  else if(type==='bool')row[field]=['visible','gallery'].includes(field);
  else row[field]=type==='number'?10:choices?.[0]||'';
 }return row;
}
if(typeof module!=='undefined')module.exports={LANGS,sections,blank,media,translated};
