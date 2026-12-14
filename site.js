/* ════════════════════════════════════════════════════════════
   HOLOGRAMM — shared site code (used by Home, Presskit and Signals)
   · background, cursor, menu, language
   · music player + fixed bottom bar
   · page changes without reloading, so the set keeps playing
   Each page keeps only its own code inside <script data-page>.
════════════════════════════════════════════════════════════ */

/* Touch screens (phones/tablets): no custom cursor and no hover tricks */
const TOUCH = !window.matchMedia('(hover:hover) and (pointer:fine)').matches;
if(TOUCH) document.documentElement.classList.add('touch');

/* Language: browser language by default (Spanish, French, otherwise English); the choice is remembered.
   Menu and section titles stay in English. A text with no French version shows in English. */
const LANG_KEY = 'hologrammLang';
const LANG_LIST = ['es','en','fr'];
let lang = (function(){
  try { const s = localStorage.getItem(LANG_KEY); if(LANG_LIST.indexOf(s) > -1) return s; } catch(e){}
  const n = (navigator.language || 'en').toLowerCase();
  return n.indexOf('es') === 0 ? 'es' : (n.indexOf('fr') === 0 ? 'fr' : 'en');
})();
function t(en, es, fr){ return lang === 'es' ? es : (lang === 'fr' && fr != null ? fr : en); }
function applyLang(){ HOLO.applyLang(); }

const HOLO = (function(){
  /* ── styles for the parts that live on every page (bottom bar, hidden audio) ── */
  const css = document.createElement('style');
  css.setAttribute('data-keep','');
  css.textContent = `
/* Fixed bottom bar: keeps the set under control while browsing the page */
#fbar{position:fixed;left:0;right:0;bottom:0;z-index:150;background:rgba(3,10,13,.96);border-top:1px solid var(--border);box-shadow:0 -8px 30px rgba(0,0,0,.6);transform:translateY(110%);visibility:hidden;transition:transform .35s ease,visibility 0s linear .35s}
#fbar.show{transform:none;visibility:visible;transition:transform .35s ease}
html.has-fbar body{padding-bottom:72px}
#fbar .fb-in{display:flex;align-items:center;gap:16px;max-width:1100px;margin:0 auto;padding:10px 16px;height:68px;box-sizing:border-box}
#fbar .fb-cover{width:46px;height:46px;flex:0 0 46px;object-fit:cover;display:block;background:#07151a}
#fbar .fb-info{min-width:0;flex:0 1 230px}
#fbar .fb-artist{font-size:11px;color:rgba(238,245,247,.55)}
#fbar .fb-title{font-size:14px;color:#eef5f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
#fbar .fb-time{display:none;font-size:10px;color:rgba(238,245,247,.6);margin-top:3px}
#fbar .fb-play{flex:0 0 40px;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:#00c8e6;box-shadow:0 0 12px rgba(0,229,255,.35);position:relative;cursor:none}
#fbar .fb-play::before{content:"";position:absolute;left:16px;top:11px;border-left:13px solid #031014;border-top:9px solid transparent;border-bottom:9px solid transparent}
#fbar.playing .fb-play::before{left:14px;top:11px;width:4px;height:18px;border:0;background:#031014;box-shadow:8px 0 0 #031014}
#fbar .fb-wave canvas{touch-action:pan-y}
#fbar .fb-wavebox{flex:1;display:flex;align-items:center;gap:10px;font-size:11px;color:rgba(238,245,247,.7);min-width:0}
#fbar .fb-wave{flex:1;height:40px;min-width:0}
#fbar .fb-wave canvas{width:100%;height:100%;display:block;cursor:none}
#fbar .fb-sc{font-size:10px;letter-spacing:.12em;color:rgba(238,245,247,.6);text-decoration:none;white-space:nowrap;cursor:none}
#fbar .fb-sc:hover{color:var(--cyan)}
#fbar .fb-x{flex:0 0 32px;height:32px;padding:0;border:1px solid var(--border);background:transparent;color:#bfeaf2;font-size:16px;line-height:1;cursor:none}
#fbar .fb-x:hover{background:var(--cyan);color:var(--bg)}
#fbar .fb-line{display:none;position:absolute;left:0;right:0;top:-1px;height:14px}
#fbar .fb-line::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:rgba(238,245,247,.18)}
#fbar .fb-line i{position:absolute;left:0;top:0;height:3px;width:0;background:var(--cyan)}
@media(max-width:768px){
  html.has-fbar body{padding-bottom:110px}
  #fbar .fb-in{height:auto;min-height:100px;padding:14px 10px 10px;gap:8px 10px;flex-wrap:wrap}
  #fbar .fb-cover{width:40px;height:40px;flex-basis:40px}
  #fbar .fb-info{flex:1 1 0}
  #fbar .fb-artist,#fbar .fb-sc{display:none}
  #fbar .fb-wavebox{order:5;flex:0 0 100%;gap:8px;font-size:10px}
  #fbar .fb-wave{height:30px}
  #fbar .fb-title{font-size:13px;margin-top:0}
  #fbar .fb-time{display:none}
  #fbar .fb-play{flex-basis:32px;width:32px;height:32px}
  #fbar .fb-play::before{left:11px;top:7px}
  #fbar.playing .fb-play::before{left:10px;top:8px;height:16px}
  #fbar .fb-x{flex-basis:32px;width:32px;height:32px}
  #fbar .fb-line{display:block;top:-14px;height:30px;touch-action:pan-y}
  #fbar .fb-line::before{top:14px;height:6px}
  #fbar .fb-line i{top:14px;height:6px}
}

/* hidden SoundCloud players (they stay here so the music never stops) */
#sc-engine{position:fixed;left:0;top:0;width:0;height:0;z-index:60}
/* kept inside the screen (1px, invisible): phones delay players that are off screen, which made the first play need two taps */
#sc-engine iframe{position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none}
#sc-engine iframe.show{opacity:1;pointer-events:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.18s}
`;
  document.head.appendChild(css);
  const langCss = document.createElement('style');
  langCss.setAttribute('data-keep','');
  langCss.textContent = `
.lang-wrap{position:relative;display:inline-flex}
.lang-btn{display:inline-flex;align-items:center;gap:6px}
.lang-chev{width:8px;height:5px;flex:0 0 auto;transition:transform .2s}
.lang-wrap.open .lang-chev{transform:rotate(180deg)}
.lang-menu{display:none;position:absolute;right:0;top:calc(100% + 6px);min-width:100%;background:rgba(2,6,8,.98);border:1px solid var(--border);z-index:300}
.lang-wrap.open .lang-menu{display:block}
.lang-opt{display:block;width:100%;background:transparent;border:0;color:#d8e8ec;font-family:var(--font-mono,monospace);font-size:.55rem;letter-spacing:.2em;padding:9px 14px;text-align:center;cursor:none}
.lang-opt:hover,.lang-opt:focus-visible{background:rgba(0,229,255,.14);color:var(--cyan);outline:none}
@media(max-width:768px){nav .nav-logo{position:relative;top:9px;left:0;right:auto;transform:none}.lang-menu{left:0;right:0;min-width:0;box-sizing:border-box}.lang-opt{padding:9px 0;letter-spacing:.1em}}`;
  document.head.appendChild(langCss);

  /* elements that stay on screen while pages change */
  const KEEP = 'canvas#field,#cursor,#cursor-ring,#cursor-glow,nav,script,noscript,#fbar,#sc-engine';
  function markKeep(){ Array.prototype.forEach.call(document.body.children, function(el){ if(el.matches(KEEP)) el.setAttribute('data-keep',''); }); }

  /* ════════ PARTICLE FIELD ════════ */
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  let W, H;
  const mouse = { x:-9999, y:-9999 };
  const CDIST = 145, MREP = 130;
  const PUSH = TOUCH ? 3 : 1; /* phones: a finger pushes the dots harder (the screen is small) */
  /* Phones: the dots follow the finger the whole time it is on the screen, also while scrolling
     (touch events keep arriving during a scroll; mouse/pointer events do not) */
  if(TOUCH){
    let down = false, sx = 0, sy = 0, s0 = 0, lastMove = 0;
    const fin = e=>{ const t = e.touches && e.touches[0]; if(t){ mouse.x = t.clientX; mouse.y = t.clientY; lastMove = performance.now(); } };
    const off = ()=>{ down = false; mouse.x = -9999; mouse.y = -9999; };
    window.addEventListener('touchstart', e=>{ const t = e.touches[0]; if(t){ down = true; sx = t.clientX; sy = t.clientY; s0 = window.scrollY; } fin(e); }, { passive:true });
    window.addEventListener('touchmove', fin, { passive:true });
    window.addEventListener('touchend', off, { passive:true });
    window.addEventListener('touchcancel', off, { passive:true });
    /* some phones stop sending finger moves once the page starts scrolling: then the finger is
       placed from how far the page has moved (the page follows the finger 1:1 while dragging) */
    window.addEventListener('scroll', ()=>{
      if(down && performance.now() - lastMove > 60){ mouse.x = sx; mouse.y = sy - (window.scrollY - s0); }
    }, { passive:true });
  }
  const pts = [];
  /* 210 dots on phones (as before); more on big screens so the field is as dense there (max 600) */
  function targetN(){ return Math.max(210, Math.min(600, Math.round(W*H/3600))); }
  function resize(){
    W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight;
    const n = targetN();
    while(pts.length < n) pts.push(mkPt());
    if(pts.length > n) pts.length = n;
  }
  function mkPt(){ return { x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35, r:Math.random()*1.3+.4, o:Math.random()*.5+.28 }; }
  resize();
  function loop(){
    ctx.clearRect(0,0,W,H);
    for(let i=0;i<pts.length;i++){
      for(let j=i+1;j<pts.length;j++){
        const a=pts[i],b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d=Math.sqrt(dx*dx+dy*dy);
        if(d<CDIST){ ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.strokeStyle=`rgba(0,229,255,${(1-d/CDIST)*.14})`; ctx.lineWidth=.45; ctx.stroke(); }
      }
    }
    pts.forEach(p=>{
      const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.sqrt(dx*dx+dy*dy);
      if(d<MREP){ const f=(1-d/MREP)*.022*PUSH; p.vx+=(dx/d)*f*W*.006; p.vy+=(dy/d)*f*H*.006; }
      p.vx*=.982; p.vy*=.982;
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0||p.x>W) p.vx*=-1;
      if(p.y<0||p.y>H) p.vy*=-1;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(0,229,255,${p.o})`; ctx.fill();
    });
    requestAnimationFrame(loop);
  }
  loop();
  window.addEventListener('resize', resize);

  /* ════════ CUSTOM CURSOR ════════ */
  const cur=document.getElementById('cursor'), ring=document.getElementById('cursor-ring'), glow=document.getElementById('cursor-glow');
  let cx=0,cy=0,rx=0,ry=0;
  window.addEventListener('mousemove',e=>{
    cx=e.clientX; cy=e.clientY; if(!TOUCH){ mouse.x=cx; mouse.y=cy; } /* on phones the finger events above drive the dots; the fake mouse move after a tap would leave them pushed away */
    cur.style.left=cx+'px'; cur.style.top=cy+'px';
    glow.style.left=cx+'px'; glow.style.top=cy+'px';
  });
  (function trackRing(){ rx+=(cx-rx)*.11; ry+=(cy-ry)*.11; ring.style.left=rx+'px'; ring.style.top=ry+'px'; requestAnimationFrame(trackRing); })();
  /* bigger cursor over anything clickable (works for content added later too) */
  const HOVER = 'button,a,.signal-card,.shop-card,.connect-item,.play-circle,.signal-play,.carousel-arrow,.join-consent,.rider-download,.social-item,.sig-arrow,.bio-pdf';
  if(!TOUCH) document.addEventListener('mouseover', e=>{
    document.body.classList.toggle('hovering', !!(e.target.closest && e.target.closest(HOVER)));
  });

  /* ════════ NAV: hide on scroll down / show on scroll up ════════ */
  const navEl = document.querySelector('nav');
  let lastScroll = window.scrollY;
  function setNavH(){ document.documentElement.style.setProperty('--nav-h', navEl.offsetHeight+'px'); }
  setNavH(); window.addEventListener('resize', setNavH); window.addEventListener('load', setNavH);
  window.addEventListener('scroll', ()=>{
    const c = window.scrollY;
    if(c > lastScroll && c > 120) navEl.classList.add('nav-hidden');
    else if(c < lastScroll) navEl.classList.remove('nav-hidden');
    lastScroll = c;
  }, { passive:true });

  /* ════════ MOBILE MENU ════════ */
  const burger = document.getElementById('hamburger');
  const navLinks = document.querySelector('.nav-links');
  let menuOpen = false;
  function closeMenu(){ if(menuOpen){ menuOpen=false; navLinks.style.display='none'; } }
  burger.addEventListener('click',()=>{
    menuOpen=!menuOpen;
    if(menuOpen){
      navLinks.style.display='flex';
      navLinks.style.flexDirection='column';
      navLinks.style.position='absolute';
      navLinks.style.top='58px';
      navLinks.style.left='0';
      navLinks.style.right='0';
      navLinks.style.background='rgba(2,6,8,0.98)';
      navLinks.style.borderBottom='1px solid rgba(0,229,255,0.12)';
      navLinks.style.padding='20px 24px';
      navLinks.style.gap='18px';
      navLinks.style.zIndex='200';
    } else navLinks.style.display='none';
  });
  navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{ if(window.innerWidth <= 768) closeMenu(); }));

  /* ════════ LANGUAGE BUTTON ════════ */
  const langBtn = document.getElementById('langBtn');
  const langWrap = document.createElement('div'); langWrap.className = 'lang-wrap';
  const langMenu = document.createElement('div'); langMenu.className = 'lang-menu'; langMenu.setAttribute('role','menu');
  langBtn.parentNode.insertBefore(langWrap, langBtn);
  langWrap.appendChild(langBtn); langWrap.appendChild(langMenu);
  langBtn.setAttribute('aria-haspopup','true'); langBtn.setAttribute('aria-expanded','false');
  langBtn.innerHTML = '<span class="lang-cur"></span><svg class="lang-chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  function langOpen(on){ langWrap.classList.toggle('open', on); langBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  langBtn.addEventListener('click', e=>{ e.stopPropagation(); langOpen(!langWrap.classList.contains('open')); });
  langMenu.addEventListener('click', e=>{
    const o = e.target.closest('.lang-opt'); if(!o) return;
    lang = o.dataset.l;
    try { localStorage.setItem(LANG_KEY, lang); } catch(x){}
    langOpen(false); doLang();
  });
  document.addEventListener('click', e=>{ if(!langWrap.contains(e.target)) langOpen(false); });
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape') langOpen(false); });
  function drawLangMenu(){
    langBtn.querySelector('.lang-cur').textContent = lang.toUpperCase();
    langMenu.innerHTML = LANG_LIST.filter(l=>l !== lang).map(l=>'<button type="button" class="lang-opt" role="menuitem" data-l="'+l+'" lang="'+l+'">'+l.toUpperCase()+'</button>').join('');
  }
  function doLang(){
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en][data-es]').forEach(el=>{
      if(el.closest('nav, .sec-title, .presskit-title, .section-index')) return;
      el.textContent = el.dataset[lang] || el.dataset.en;
    });
    drawLangMenu();
    if(page) page.langs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } });
    Player.lang();
  }

  /* ════════ LINKS TO A SECTION OF THE SAME PAGE (#...) ════════ */
  document.addEventListener('click', e=>{
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if(!a) return;
    const href = a.getAttribute('href');
    e.preventDefault();
    if(href.length < 2) return;
    let el = null; try { el = document.querySelector(href); } catch(x){}
    navEl.classList.remove('nav-hidden');
    if(el){ el.scrollIntoView({behavior:'smooth'}); setTimeout(()=>{ lastScroll = window.scrollY; }, 700); }
  });

  /* ════════ PAGE LIFE: each page registers its own code; it is cleaned up when leaving ════════ */
  let page = null;
  function makePage(){
    const p = { alive:true, offs:[], langs:[] };
    p.on = function(target, type, fn, opt){ target.addEventListener(type, fn, opt); p.offs.push(()=>target.removeEventListener(type, fn, opt)); };
    p.later = function(fn){ p.offs.push(fn); };
    p.lang = function(fn){ p.langs.push(fn); };
    p.loop = function(fn){ (function f(){ if(!p.alive) return; fn(); requestAnimationFrame(f); })(); };
    return p;
  }
  function leavePage(){
    if(!page) return;
    page.alive = false;
    page.offs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } });
    page = null;
  }
  function footerBars(){
    const fb = document.getElementById('footerBars');
    if(!fb || fb.children.length) return;
    [10,14,8,12,16,10,14,8].forEach(h=>{
      const b=document.createElement('div'); b.className='fb';
      b.style.setProperty('--h',h+'px');
      b.style.setProperty('--d',(0.4+Math.random()*.5)+'s');
      b.style.setProperty('--dl',(Math.random()*.4)+'s');
      fb.appendChild(b);
    });
  }
  function reveal(p){
    const obs = new IntersectionObserver(entries=>{
      entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visible'); obs.unobserve(e.target); } });
    },{threshold:.12});
    p.later(()=>obs.disconnect());
    /* what is already on screen appears in place (no slide-up "bounce"); the animation stays for what appears while scrolling */
    document.querySelectorAll('.reveal').forEach(el=>{
      if(el.getBoundingClientRect().top < window.innerHeight){
        el.style.transition = 'none';
        el.classList.add('visible');
        requestAnimationFrame(()=>requestAnimationFrame(()=>{ el.style.transition = ''; }));
      }
    });
    document.querySelectorAll('.reveal').forEach(el=>obs.observe(el));
  }
  function setActive(){
    navLinks.querySelectorAll('a').forEach(a=>{
      let p = null; try { p = norm(new URL(a.href, location.href).pathname); } catch(e){}
      a.classList.toggle('active', p === here);
    });
  }
  function enterPage(fn){
    leavePage();
    page = makePage();
    try { fn(page); } catch(e){ console.error(e); }
    footerBars();
    reveal(page);
    doLang();
    setActive();
  }

  /* ════════ PAGE CHANGES WITHOUT RELOADING ════════ */
  const ROUTES = ['/', '/presskit', '/signals', '/shop'];
  function norm(p){
    p = (p || '/').replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    if(p.length > 1) p = p.replace(/\/+$/, '');
    return ROUTES.indexOf(p) >= 0 ? p : null;
  }
  let here = norm(location.pathname);
  const cache = {};
  function getPage(path){
    if(!cache[path]) cache[path] = fetch(path, { credentials:'same-origin' })
      .then(r=>{ if(!r.ok) throw new Error(r.status); return r.text(); })
      .catch(e=>{ delete cache[path]; throw e; });
    return cache[path];
  }
  function swapHead(doc){
    document.title = doc.title;
    [['meta[name="description"]','content'],['link[rel="canonical"]','href']].forEach(([sel,attr])=>{
      const a = document.head.querySelector(sel), b = doc.head.querySelector(sel);
      if(a && b) a.setAttribute(attr, b.getAttribute(attr));
    });
    doc.head.querySelectorAll('link[rel="stylesheet"]').forEach(l=>{
      const href = l.getAttribute('href');
      if(!document.head.querySelector('link[rel="stylesheet"][href="'+href+'"]')){
        const n = document.createElement('link'); n.rel='stylesheet'; n.href=href; document.head.appendChild(n);
      }
    });
    const fresh = Array.prototype.map.call(doc.head.querySelectorAll('style'), s=>{ const n=document.createElement('style'); n.textContent=s.textContent; return n; });
    document.head.querySelectorAll('style:not([data-keep])').forEach(s=>s.remove());
    fresh.forEach(n=>document.head.insertBefore(n, css));
  }
  function swapBody(doc){
    Array.prototype.slice.call(document.body.children).forEach(el=>{
      if(!el.hasAttribute('data-keep') || el.hasAttribute('data-page')) el.remove();
    });
    const before = [], after = [];
    let pastNav = false;
    Array.prototype.forEach.call(doc.body.children, el=>{
      if(el.tagName === 'NAV'){ pastNav = true; return; }
      if(el.matches(KEEP)) return;
      (pastNav ? after : before).push(document.importNode(el, true));
    });
    canvas.after.apply(canvas, before);
    navEl.after.apply(navEl, after);
    document.body.style.overflow = '';
    document.body.classList.remove('hovering');
  }
  function go(path, push, y, hash){
    const tok = ++go.tok;
    getPage(path).then(html=>{
      if(tok !== go.tok) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const scripts = doc.querySelectorAll('script[data-page]');
      if(!scripts.length || !doc.querySelector('.page-wrap')) throw new Error('page');
      if(push){
        try { history.replaceState(Object.assign({}, history.state, {y:window.scrollY}), ''); } catch(e){}
        history.pushState({y:0}, '', path + (hash || ''));
      }
      const swap = ()=>{ try {
        leavePage();
        swapHead(doc);
        swapBody(doc);
        here = path;
        closeMenu();
        navEl.classList.remove('nav-hidden');
        window.scrollTo({ top: y || 0, left: 0, behavior: 'instant' });
        lastScroll = window.scrollY;
        scripts.forEach(s=>{ const n=document.createElement('script'); n.setAttribute('data-page',''); n.setAttribute('data-keep',''); n.textContent=s.textContent; document.body.appendChild(n); });
        if(hash){ let el=null; try{ el=document.querySelector(hash); }catch(e){} if(el) setTimeout(()=>el.scrollIntoView({behavior:'smooth'}), 60); }
      } catch(err){ console.error(err); location.href = path + (hash || ''); } };
      if(document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
      else swap();
      if(window.fbq) try { fbq('track', 'PageView'); } catch(e){}
    }).catch(()=>{ location.href = path + (hash || ''); });
  }
  go.tok = 0;

  if(here){
    if('scrollRestoration' in history) history.scrollRestoration = 'manual';
    /* page reloaded: go back to where the visitor was */
    const y0 = history.state && history.state.y;
    if(y0) window.addEventListener('load', ()=>window.scrollTo(0, y0));
    try { history.replaceState(Object.assign({}, history.state, {y:window.scrollY}), ''); } catch(e){}
    document.addEventListener('click', e=>{
      if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if(!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      if(a.getAttribute('href').charAt(0) === '#') return;
      let u; try { u = new URL(a.href, location.href); } catch(x){ return; }
      if(u.origin !== location.origin) return;
      const path = norm(u.pathname);
      if(!path) return;
      e.preventDefault();
      if(path === here){
        if(u.hash){ let el=null; try{ el=document.querySelector(u.hash); }catch(x){} if(el){ el.scrollIntoView({behavior:'smooth'}); return; } }
        navEl.classList.remove('nav-hidden');
        window.scrollTo({ top:0, behavior:'smooth' });
        return;
      }
      go(path, true, 0, u.hash);
    });
    window.addEventListener('popstate', e=>{
      const path = norm(location.pathname);
      if(!path){ location.reload(); return; }
      const y = e.state && e.state.y || 0;
      if(path === here){ window.scrollTo({ top:y, behavior:'instant' }); return; }
      go(path, false, y);
    });
    /* keep the scroll position of this page for the back button */
    let sT = 0;
    window.addEventListener('scroll', ()=>{ clearTimeout(sT); sT = setTimeout(()=>{ try { history.replaceState(Object.assign({}, history.state, {y:window.scrollY}), ''); } catch(e){} }, 150); }, { passive:true });
    /* load the other pages in the background so changing page is instant */
    window.addEventListener('load', ()=>setTimeout(()=>{ ROUTES.forEach(p=>{ if(p !== here) getPage(p).catch(()=>{}); }); }, 1200));
  }

  /* ════════ MUSIC PLAYER ════════
     Our own dark interface; the audio comes from the official SoundCloud widget, kept hidden in #sc-engine
     so it keeps playing while the visitor moves between pages. */
  const Player = (function(){
    const CYAN='#00e5ff', IDLE='#d9e6e9';
    const pad=n=>(n<10?'0':'')+n;
    const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+':'+pad(m)+':'+pad(x):m+':'+pad(x);};
    const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const tracks=[];
    let current=null, apiState=0;

    const engine=document.createElement('div');
    engine.id='sc-engine'; engine.setAttribute('data-keep','');
    document.body.appendChild(engine);

    const bar=document.createElement('div');
    bar.id='fbar'; bar.setAttribute('aria-label','Player'); bar.setAttribute('data-keep','');
    bar.innerHTML='<div class="fb-line"><i></i></div><div class="fb-in">'+
      '<img class="fb-cover" alt="" onerror="this.style.visibility=\'hidden\'">'+
      '<div class="fb-info"><div class="fb-artist">Hologramm</div><div class="fb-title"></div><div class="fb-time"></div></div>'+
      '<button type="button" class="fb-play" aria-label="Play"></button>'+
      '<div class="fb-wavebox"><span class="fb-cur">0:00</span><div class="fb-wave"><canvas></canvas></div><span class="fb-tot">--:--</span></div>'+
      '<a class="fb-sc" href="https://soundcloud.com/hologrammlive" target="_blank" rel="noopener">&#9729; SOUNDCLOUD &#8599;</a>'+
      '<button type="button" class="fb-x" aria-label="Close">&times;</button></div>';
    document.body.appendChild(bar);
    const fb={cover:bar.querySelector('.fb-cover'),title:bar.querySelector('.fb-title'),time:bar.querySelector('.fb-time'),
      play:bar.querySelector('.fb-play'),cur:bar.querySelector('.fb-cur'),tot:bar.querySelector('.fb-tot'),
      canvas:bar.querySelector('canvas'),line:bar.querySelector('.fb-line'),lineFill:bar.querySelector('.fb-line i'),x:bar.querySelector('.fb-x')};

    function seeded(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return function(){h+=0x6D2B79F5;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
    function fakeSamples(title){const r=seeded(title),n=400,a=[];let v=.5;for(let i=0;i<n;i++){v+=(r()-.5)*.35;v=Math.min(1,Math.max(.18,v));a.push(Math.min(1,v*(.75+.25*Math.abs(Math.sin(i/37)))+r()*.08));}return a;}

    function paint(c,st,topK){
      const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return false;
      const dpr=window.devicePixelRatio||1;
      if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
      const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
      const step=3,bw=2,n=Math.max(10,Math.floor((w+1)/step)),topH=Math.round(h*topK),S=st.samples.length;
      for(let i=0;i<n;i++){
        const a=Math.floor(i*S/n),b=Math.max(a+1,Math.floor((i+1)*S/n));
        let sum=0;for(let k=a;k<b;k++)sum+=st.samples[k];
        const bh=Math.max(2,Math.round(Math.min(1,sum/(b-a))*topH)),x=i*step;
        g.fillStyle=((i+.5)/n<=st.progress)?CYAN:IDLE;
        g.globalAlpha=1;g.fillRect(x,topH-bh,bw,bh);
        g.globalAlpha=.38;g.fillRect(x,topH+1,bw,Math.min(h-topH-1,Math.round(bh*.58)));
      }
      g.globalAlpha=1;
      return true;
    }
    function draw(st){
      const u=st.ui;
      if(u&&paint(u.canvas,st,.64)){
        const w=u.canvas.clientWidth;
        if(st.progress>0){
          u.cur.style.display='block';
          u.cur.textContent=fmt(st.progress*st.duration);
          const bwid=u.cur.offsetWidth||40;
          u.cur.style.left=Math.max(bwid,Math.min(w-u.tot.offsetWidth-2,st.progress*w))+'px';
        } else u.cur.style.display='none';
      }
      if(st===current)drawBar();
    }
    function drawBar(){
      if(!current||!bar.classList.contains('show'))return;
      const st=current;
      bar.classList.toggle('playing',st.playing);
      const c=fmt(st.progress*st.duration),tot=st.duration?fmt(st.duration):'--:--';
      fb.cur.textContent=c;fb.tot.textContent=tot;fb.time.textContent=c+' / '+tot;
      fb.lineFill.style.width=(st.progress*100)+'%';
      paint(fb.canvas,st,.62);
    }
    function redraw(){tracks.forEach(draw);drawBar();}
    window.addEventListener('resize',redraw);

    function showBar(st){
      current=st;
      fb.cover.style.visibility='visible';fb.cover.src=st.cover||'';
      fb.title.textContent=st.title;
      bar.classList.add('show');document.documentElement.classList.add('has-fbar');
      drawBar();
    }
    function hideBar(){bar.classList.remove('show');document.documentElement.classList.remove('has-fbar');}
    function cardClass(st){ if(st.ui) st.ui.card.classList.toggle('playing',st.playing); }
    function setLabel(st){
      const pause=t('Pause','Pausar','Mettre en pause'), play=t('Play','Reproducir','Lire');
      if(st&&st.ui) st.ui.play.setAttribute('aria-label',st.playing?pause:play);
      fb.play.setAttribute('aria-label',(current&&current.playing)?pause:play);
      fb.x.setAttribute('aria-label',t('Close','Cerrar','Fermer'));
    }

    /* If Safari refuses to start the hidden player, the original SoundCloud player is shown under the card.
       The player itself never moves (moving it would stop the music): it is only placed over the card's slot. */
    let placing=false;
    function placeLoop(){
      const any=tracks.some(st=>st.fallback&&st.ui);
      if(!any){placing=false;return;}
      tracks.forEach(st=>{
        const f=st.frame;
        if(st.fallback&&st.ui){
          const r=st.ui.slot.getBoundingClientRect();
          f.classList.add('show');
          f.style.left=r.left+'px';f.style.top=r.top+'px';
          f.style.width=r.width+'px';f.style.height=r.height+'px';
        }
      });
      requestAnimationFrame(placeLoop);
    }
    function setFallback(st,on){
      st.fallback=on;
      if(st.ui) st.ui.card.classList.toggle('fallback',on);
      if(!on||!st.ui){const f=st.frame;f.classList.remove('show');f.style.left=f.style.top=f.style.width=f.style.height='';}
      if(on&&st.ui&&!placing){placing=true;requestAnimationFrame(placeLoop);}
    }

    function toggle(st){
      load();
      if(!st.ready){st.want=true;return;}
      if(st.playing){st.userPaused=true;st.widget.pause();return;}
      st.warming=false;st.userPaused=false;st.retries=0;st.startedAt=Date.now();
      try{document.dispatchEvent(new CustomEvent('holo:play'));}catch(e){}
      st.widget.play();
      clearTimeout(st.timer);clearTimeout(st.retryT1);clearTimeout(st.retryT2);
      /* iPhone: Safari sometimes ignores the very first play after opening the page (a second tap always works).
         If nothing has started after 1 s, we "tap again" by ourselves, twice at most. */
      if(IOS){
        const again=function(){if(!st.playing&&!st.userPaused)st.widget.play();};
        st.retryT1=setTimeout(again,1000);st.retryT2=setTimeout(again,2000);
      }
      st.timer=setTimeout(function(){if(!st.playing)setFallback(st,true);},IOS?3000:1500);
    }

    function loadWaveform(st,sound){
      try{
        if(!sound||!sound.waveform_url) return;
        const url=String(sound.waveform_url).replace(/\.png(\?.*)?$/,'.json');
        fetch(url).then(r=>r.json()).then(j=>{
          if(j&&j.samples&&j.samples.length){const m=j.height||Math.max.apply(null,j.samples);st.samples=j.samples.map(v=>Math.min(1,v/m));draw(st);}
        }).catch(()=>{});
      }catch(e){}
    }
    function bind(st){
      if(st.widget) return;
      const W=window.SC.Widget(st.frame);
      st.widget=W;
      W.bind(SC.Widget.Events.READY,function(){
        st.ready=true;
        /* iPhone/iPad: Safari refuses the first play after loading; a silent first attempt now prepares the track so the visitor's first tap works */
        if(IOS&&!st.want){st.warming=true;W.play();setTimeout(function(){if(st.warming)W.play();},1500);setTimeout(function(){st.warming=false;},4000);}
        W.getDuration(function(d){st.duration=d;if(st.ui)st.ui.tot.textContent=fmt(d);draw(st);});
        W.getCurrentSound(function(s){loadWaveform(st,s);});
        if(st.want){st.want=false;toggle(st);}
      });
      W.bind(SC.Widget.Events.PLAY,function(){
        if(st.warming){W.pause();return;}
        clearTimeout(st.timer);
        tracks.forEach(function(o){if(o!==st&&o.playing&&o.widget){o.userPaused=true;o.widget.pause();}});
        clearTimeout(st.retryT1);clearTimeout(st.retryT2);
        st.playing=true;cardClass(st);setFallback(st,false);setLabel(st);showBar(st);
        /* tell the page the set started (a video playing with sound gets muted) */
        try{document.dispatchEvent(new CustomEvent('holo:play'));}catch(e){}
      });
      W.bind(SC.Widget.Events.PAUSE,function(){
        if(st.warming) return;
        st.playing=false;cardClass(st);setLabel(st);if(st===current)drawBar();
        /* the player stopped by itself just after starting (first play after loading, or on phones when a video
           still had the sound): try again, up to 2 times, only if we did not ask for the pause */
        if(!st.userPaused&&(st.retries||0)<2&&st.startedAt&&Date.now()-st.startedAt<4000){st.retries=(st.retries||0)+1;setTimeout(function(){if(!st.userPaused&&!st.playing)st.widget.play();},st.retries===1?300:800);}
      });
      W.bind(SC.Widget.Events.FINISH,function(){st.playing=false;st.progress=0;cardClass(st);setLabel(st);draw(st);});
      W.bind(SC.Widget.Events.PLAY_PROGRESS,function(e){if(st.warming)return;st.progress=e.relativePosition;draw(st);});
    }
    function load(){
      tracks.forEach(st=>{if(!st.frame.getAttribute('src'))st.frame.src=st.frame.dataset.src;});
      if(apiState===2){tracks.forEach(bind);return;}
      if(apiState===1)return;
      apiState=1;
      if(window.SC&&window.SC.Widget){apiState=2;tracks.forEach(bind);return;}
      const sc=document.createElement('script');
      sc.src='https://w.soundcloud.com/player/api.js';
      sc.onload=function(){apiState=2;tracks.forEach(bind);};
      document.head.appendChild(sc);
    }

    /* seek: mouse on press; touch only on a tap or a clearly sideways drag (never while scrolling) */
    function seekArea(el,getSt,drag){
      let down=false,scrub=false,sx=0,sy=0,st0=0,last=0;
      function pos(e){
        const st=getSt();
        if(!st||!st.ready||!st.duration)return null;
        const r=el.getBoundingClientRect();return Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
      }
      function goTo(p,force){
        const st=getSt();
        st.progress=p;draw(st);
        if(force||Date.now()-last>120){st.widget.seekTo(p*st.duration);last=Date.now();}
      }
      el.addEventListener('pointerdown',function(e){
        if(pos(e)===null)return;
        down=true;scrub=false;sx=e.clientX;sy=e.clientY;st0=Date.now();
        if(e.pointerType!=='touch'){scrub=drag;if(drag){try{el.setPointerCapture(e.pointerId);}catch(_){}}goTo(pos(e),true);if(!drag)down=false;}
      });
      el.addEventListener('pointermove',function(e){
        if(!down)return;
        if(!scrub){
          const dx=Math.abs(e.clientX-sx),dy=Math.abs(e.clientY-sy);
          if(drag&&dx>8&&dx>dy*1.5){scrub=true;try{el.setPointerCapture(e.pointerId);}catch(_){}}
          else{if(dx>8||dy>8)down=false;return;}
        }
        const p=pos(e);if(p!==null)goTo(p,false);
      });
      el.addEventListener('pointerup',function(e){
        if(!down)return;down=false;
        const p=pos(e);if(p===null)return;
        if(scrub){goTo(p,true);return;}
        if(Math.abs(e.clientX-sx)<=8&&Math.abs(e.clientY-sy)<=8&&Date.now()-st0<600)goTo(p,true);
      });
      el.addEventListener('pointercancel',function(){down=false;scrub=false;});
    }

    /* bottom bar controls */
    fb.play.addEventListener('click',function(){if(current)toggle(current);});
    seekArea(fb.canvas,()=>current,true);
    seekArea(fb.line,()=>current,true);
    fb.x.addEventListener('click',function(){
      if(current&&current.playing&&current.widget){current.userPaused=true;current.widget.pause();}
      hideBar();
    });

    /* a SOUND card on the page: connects its buttons and waveform to the track (the music keeps its place) */
    function attach(card,p){
      const url=card.dataset.url;
      let st=tracks.find(x=>x.url===url);
      const own=card.querySelector('iframe.scp-frame');
      if(!st){
        if(!own) return;
        const img=card.querySelector('.scp-art img');
        st={url:url,title:card.dataset.title,cover:img?img.src:'',frame:own,samples:fakeSamples(card.dataset.title),
          progress:0,duration:0,playing:false,ready:false,widget:null,want:false,timer:null,fallback:false,ui:null};
        tracks.push(st);
        engine.appendChild(own);
      } else if(own) own.remove();
      const slot=document.createElement('div');slot.className='scp-slot';card.appendChild(slot);
      const u={card:card,slot:slot,canvas:card.querySelector('.scp-wave canvas'),cur:card.querySelector('.scp-cur'),tot:card.querySelector('.scp-tot'),play:card.querySelector('.scp-play')};
      st.ui=u;
      if(st.duration)u.tot.textContent=fmt(st.duration);
      cardClass(st);setLabel(st);draw(st);
      if(st.fallback)setFallback(st,true);
      u.play.addEventListener('click',function(){toggle(st);});
      seekArea(u.canvas,()=>st,false);
      p.later(function(){if(st.ui===u){st.ui=null;if(st.fallback){const f=st.frame;f.classList.remove('show');f.style.left=f.style.top=f.style.width=f.style.height='';}}});
    }
    /* start loading SoundCloud when the visitor gets near the SOUND section */
    function watch(sec,p){
      if(apiState||!sec){ if(apiState) load(); return; }
      /* iPhone/iPad: prepare the players as soon as the page has loaded, so the first tap on play is enough */
      if(IOS){
        const early=function(){setTimeout(function(){if(page===p&&p.alive)load();},500);};
        if(document.readyState==='complete') early(); else p.on(window,'load',early);
      }
      if('IntersectionObserver' in window){
        const io=new IntersectionObserver(function(en){if(en[0].isIntersecting){io.disconnect();load();}},{rootMargin:'600px 0px'});
        io.observe(sec);p.later(()=>io.disconnect());
      } else load();
    }
    function pauseAll(){tracks.forEach(function(o){if(o.playing&&o.widget){o.userPaused=true;o.widget.pause();}});}
    window.scPauseAll=pauseAll;
    return {attach:attach,watch:watch,pauseAll:pauseAll,lang:function(){tracks.forEach(setLabel);setLabel(null);},
      isPlaying:function(){return tracks.some(o=>o.playing);}};
  })();

  markKeep();

  return {
    page: enterPage,
    player: Player,
    applyLang: function(){ doLang(); }
  };
})();
