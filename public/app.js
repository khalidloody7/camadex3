(async () => {
  const params=new URLSearchParams(location.search);
  let site=siteDefaults;
  if(location.protocol!=='file:'){
    try{const r=await fetch(params.has('preview')?'/api/preview':'/api/content',{cache:'no-store'});if(!r.ok)throw Error(); site=await r.json();}
    catch{if(params.has('preview')){document.body.textContent='تعذّر تحميل المسودة. افتح المعاينة من لوحة التحكم.';return;}}
  }
  const byId = id => document.getElementById(id);
  const nav = byId('nav'), lang = byId('lang'), burger = byId('burger');
  const disclosures = [byId('services'), byId('works')];
  const finePointer = matchMedia('(min-width:851px) and (hover:hover) and (pointer:fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let filter=0,locale='ar',drawGallery;
  try{locale=localStorage.getItem('camadex-language')||navigator.language.split('-')[0];}catch{}
  if(params.has('preview')&&params.has('lang'))locale=params.get('lang');
  if(!['ar','fr','en'].includes(locale))locale='ar';
  function render(){drawGallery=renderSite(site,locale,filter);}
  byId('filters').addEventListener('click', event=>{
    const button = event.target.closest('button');
    if (!button) return;
    filter = Array.from(button.parentNode.children).indexOf(button);
    drawGallery(filter);
  });
  lang.addEventListener('change', ()=>{
    locale = lang.value;
    if(!params.has('preview'))try { localStorage.setItem('camadex-language', locale); } catch {}
    render();
  });
  function closeNav() {
    disclosures.forEach(menu=>menu.open=false);
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded','false');
  }
  burger.onclick = ()=>{
    const open = !nav.classList.contains('open');
    closeNav();
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  for (const menu of disclosures) {
    let closeTimer;
    menu.addEventListener('toggle', ()=>{
      if(menu.open) disclosures.filter(other=>other!==menu).forEach(other=>other.open=false);
    });
    menu.addEventListener('pointerenter', event=>{
      clearTimeout(closeTimer);
      if(finePointer.matches && event.pointerType==='mouse') menu.open=true;
    });
    menu.addEventListener('pointerleave', ()=>{
      if(finePointer.matches) closeTimer=setTimeout(()=>{if(!menu.contains(document.activeElement)) menu.open=false},150);
    });
    menu.addEventListener('focusout', event=>{if(!menu.contains(event.relatedTarget)) menu.open=false;});
  }
  nav.addEventListener('click', event=>{if(event.target.closest('a')) closeNav();});
  document.addEventListener('pointerdown', event=>{if(!event.target.closest('header')) closeNav();});
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape') return;
    const openMenu=disclosures.find(menu=>menu.open);
    if(openMenu){openMenu.open=false;openMenu.querySelector('summary').focus();}
    else if(nav.classList.contains('open')){closeNav();burger.focus();}
  });
  const film=byId('film'), play=byId('playFilm');
  play.onclick=()=>film.play().catch(()=>{play.hidden=true;film.controls=true});
  film.addEventListener('play',()=>play.hidden=true);
  film.addEventListener('ended',()=>play.hidden=false);
  render();

  const intro=byId('intro'), video=intro.querySelector('video');
  function startIntro(){
    document.body.classList.add('intro-active');
    intro.showModal();
    let timer;
    function armTimeout(){clearTimeout(timer);timer=setTimeout(finish,6500);}
    function finish(){
      clearTimeout(timer);
      video.pause();
      if(intro.open) intro.close();
      document.body.classList.remove('intro-active');
      document.body.classList.add('page-ready');
    }
    intro.addEventListener('cancel',event=>{event.preventDefault();finish()});
    byId('skip').onclick=finish;
    video.addEventListener('error', finish,{once:true});
    video.addEventListener('ended', finish,{once:true});
    video.addEventListener('playing',()=>clearTimeout(timer));
    video.addEventListener('waiting',armTimeout);
    video.addEventListener('stalled',()=>{if(video.readyState<3)armTimeout()});
    armTimeout();
    video.currentTime=0;
    video.play().catch(finish);
  }
  if(site.intro.enabled && video.getAttribute('src')) startIntro(); else document.body.classList.add('page-ready');
  if(site.intro.effects && !reduced.matches && 'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('heading-in');
        observer.unobserve(entry.target);
      }
    },{threshold:.25});
    document.querySelectorAll('main h2').forEach(el=>observer.observe(el));
    let lastRipple = 0;
    document.addEventListener('pointermove', event=>{
      if(event.pointerType!=='mouse' || intro.open || performance.now()-lastRipple<145) return;
      lastRipple=performance.now();
      const ripple=document.createElement('i');
      ripple.className='pointer-ripple';
      ripple.setAttribute('aria-hidden','true');
      ripple.style.left=event.clientX+'px';
      ripple.style.top=event.clientY+'px';
      document.body.append(ripple);
      ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
    },{passive:true});
  }
})();
