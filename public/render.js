function renderSite(state,lang,filter){
 const $=s=>document.querySelector(s),t=v=>v?.[lang]||v?.ar||v?.fr||v?.en||'',src=v=>v?.[lang]||v?.shared||'';
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const phone=state.contact.phone.replace(/\D/g,''), wa='https://wa.me/'+phone;
 const link=(e,v)=>{e.hidden=!v;if(v)e.href=v==='@whatsapp'?wa:v;else e.removeAttribute('href');return e;};
 const setMedia=(e,v)=>{const u=src(v);e.hidden=!u;if(u&&e.getAttribute('src')!==u)e.src=u;else if(!u)e.removeAttribute('src');if(e.tagName==='IMG')e.alt=t(v?.alt);return e;};
 const image=v=>setMedia(new Image(),v);
 function addVideo(parent,v){if(!src(v))return;const movie=setMedia(node('video'),v);movie.controls=true;movie.playsInline=true;movie.preload='metadata';movie.ariaLabel=t(v.alt);movie.className='cms-clip';parent.append(movie);}
 document.documentElement.classList.toggle('effects-off',!state.intro.effects);
 const texts={};
 for(const group of Object.values(state))if(!Array.isArray(group))for(const [k,v] of Object.entries(group))if(v&&typeof v==='object'&&'ar' in v&&!('shared' in v))texts[k]=t(v);
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';$('#lang').value=lang;
 document.querySelectorAll('[data-text]').forEach(e=>e.textContent=texts[e.dataset.text]||'');document.title='Camadex | '+texts.title;
 $('#burger').ariaLabel=texts.menu;$('#nav').ariaLabel=texts.menu;$('#scene').ariaLabel=texts.scene;$('#film').ariaLabel=texts.reel;
 document.querySelectorAll('.logo').forEach(e=>{setMedia(e.children[0],state.header.mark);setMedia(e.children[1],state.header.word);});
 const projects=state.projects.filter(p=>p.visible),get=id=>projects.find(p=>p.id===id),menu=list=>list.filter(x=>x.menu).sort((a,b)=>a.rank-b.rank);
 const cta=$('.nav-mobile-contact'),menus={work:$('#works'),services:$('#services')},nav=[];
 for(const item of state.nav.filter(x=>x.visible)){
  if(item.kind==='link')nav.push(link(node('a',t(item.name)),item.href));else{
   const m=menus[item.kind];m.hidden=false;m.querySelector('summary').textContent=t(item.name);nav.push(m);
   if(item.kind==='work'){link(m.querySelector('.view-all'),item.href).textContent=texts.allLink;}
  }
 }
 for(const m of Object.values(menus))if(!nav.includes(m)){m.hidden=true;nav.push(m);}
 $('#nav').replaceChildren(...nav,cta);link(cta,state.header.href);link($('header .contact'),state.header.href);
 link($('.buttons .primary'),state.hero.seeLink);link($('.buttons .outline'),state.hero.startLink);
 const featured=get(state.hero.featured);$('.hero figure').hidden=!featured;
 if(featured){link($('.device'),featured.href).ariaLabel=t(featured.name);$('.hero figcaption b').textContent=t(featured.name);$('.hero figcaption span').textContent=t(featured.description);
  for(const [s,v] of [['.wide',src(state.hero.desktop)?state.hero.desktop:featured.image],['.phone img+img',src(state.hero.mobile)?state.hero.mobile:featured.image],['.screenbar img',featured.logo],['.phone img:first-child',featured.logo],['.thumbs img:first-child',state.hero.thumb1],['.thumbs img+img',state.hero.thumb2]])setMedia($(s),v);
 }
 const group=node('div');for(const b of state.brands.filter(b=>b.visible)){const p=get(b.project);if(b.project&&!p)continue;
  const m=src(b.image)?b.image:p?.logo,name=t(b.name)||t(p?.name),mark=src(m)?image(m):node('b',name);if(mark.tagName==='IMG')mark.alt=t(m.alt)||name;
  const url=b.href||p?.href;if(url){const a=link(node('a'),url);a.append(mark);group.append(a);}else group.append(mark);
 }
 const repeat=group.cloneNode(true);repeat.inert=true;repeat.setAttribute('aria-hidden','true');$('#brandTrack').replaceChildren(group,repeat);$('.brand-strip').hidden=!group.childElementCount;
 setMedia($('#film'),state.film.video);$('#film').poster=src(state.film.poster);$('#reel').hidden=!src(state.film.video);
 const services=state.services.filter(s=>s.visible);
 $('#menu').replaceChildren(...menu(services).map(s=>{const a=link(node('a'),'#service-'+s.id);a.append(image(s.image),node('span',t(s.name)));return a;}));
 const serviceNav=state.nav.find(n=>n.visible&&n.kind==='services');if(serviceNav?.href)$('#menu').append(link(node('a',t(serviceNav.name)),serviceNav.href));
 $('#cards').replaceChildren(...services.map((s,i)=>{const e=node('article'),body=node('div');e.className='service-card';e.id='service-'+s.id;e.style.setProperty('--level',i);body.append(node('h3',t(s.name)),node('p',t(s.lead)),node('p',t(s.description)));addVideo(body,s.video);e.append(image(s.image),body);return e;}));
 const categories=['all','web','store','systems','apps'];
 function card(p,compact){const a=link(node('a'),p.href);a.className=compact?'preview-card':'case';a.target='_blank';a.rel='noopener';
 const name=node(compact?'b':'h3',t(p.name));name.dir='auto';a.append(image(p.image),node('small',compact?texts[p.category]:t(p.description)),name);if(!compact&&src(p.video)){const group=node('div');group.append(a);addVideo(group,p.video);return group;}return a;}
 $('#workPreview').replaceChildren(...menu(projects).map(p=>card(p,true)));
 const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M2 4h20v13H2z M12 17v4 M8 21h8','M4 8h16l1 13H3z M8 9V6a4 4 0 0 1 8 0v3','m12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5','M7 2h10v20H7z M10 18h4'];
 const buttons=categories.map((key,i)=>{const b=node('button');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';b.append(texts[key]);return b;});
 $('#filters').replaceChildren(...buttons);$('#filters').ariaLabel=texts.work;
 function draw(i){buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));$('#gallery').replaceChildren(...projects.filter(p=>p.gallery&&(!i||p.category===categories[i])).map(p=>card(p,false)));}
 draw(filter);
 $('#quotes').replaceChildren(...state.quotes.filter(q=>q.visible).map(q=>{const e=node('blockquote');if(src(q.image)){const avatar=image(q.image);avatar.className='review-avatar';e.append(avatar);}addVideo(e,q.video);e.append(node('p',t(q.quote)),node('cite',[t(q.name),t(q.role),q.sample?texts.quoteLabel:''].filter(Boolean).join(' · ')));return e;}));
 const slides=state.slides.filter(x=>x.visible&&(!x.project||get(x.project))).map(x=>src(x.image)?x.image:get(x.project)?.image).filter(m=>src(m));
 const n=slides.length*Math.ceil(16/Math.max(1,slides.length));$('.wheel').replaceChildren(...Array.from({length:n},(_,i)=>{const d=node('div');d.style.setProperty('--angle',360*i/n+'deg');d.append(image(slides[i%slides.length]));return d;}));
 link($('#orbitGallery .primary'),state.ring.href).textContent=texts.button;
 const email=state.contact.email;for(const a of document.querySelectorAll('.channels>a,.footer-contact>a')){
  if(a.matches('.channels>a:first-child')){link(a,wa);a.querySelector('bdi').textContent=state.contact.phone;}
  else if(a.matches('.footer-contact>a:first-of-type')){link(a,'tel:+'+phone);a.querySelector('bdi').textContent=state.contact.phone;}
  else{link(a,'mailto:'+email);(a.querySelector('bdi')||a).textContent=email;}
 }
 $('.channels div a:first-child').href='https://mail.google.com/mail/?view=cm&to='+encodeURIComponent(email);
 $('.channels div a:last-child').href='https://outlook.live.com/mail/0/deeplink/compose?to='+encodeURIComponent(email);
 document.querySelectorAll('.footer-social a').forEach(a=>link(a,a.ariaLabel==='WhatsApp'?wa:state.contact[a.ariaLabel]));
 $('.scene-wrap').hidden=!state.intro.sceneEnabled;
 if(state.intro.enabled)setMedia($('#intro video'),state.intro.video);
 return draw;
}
