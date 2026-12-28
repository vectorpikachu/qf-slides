(() => {
  'use strict';
  const one = (s, within=document) => within.querySelector(s);
  const all = (s, within=document) => [...within.querySelectorAll(s)];
  const { index, root } = document.body.dataset;
  const catalog = window.QF_CATALOG;
  const page = Number(index);
  const memory = new Map();
  const read = (key,fallback) => {
    try { return JSON.parse(localStorage.getItem('qf-'+key)) ?? fallback; }
    catch { return memory.get(key) ?? fallback; }
  };
  const persist = (key,value) => {
    memory.set(key,value);
    try { localStorage.setItem('qf-'+key,JSON.stringify(value)); } catch {}
  };
  let timer;
  function notice(message){
    const el=one('#toast');
    el.textContent=message;
    el.classList.add('on');
    clearTimeout(timer);
    timer=setTimeout(()=>el.classList.remove('on'),1800);
  }
  const theme=one('.theme');
  function applyTheme(dark) {
    const mode = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme=mode;
    theme.title='Switch to '+(dark?'light':'dark')+' mode';
    theme.setAttribute('aria-label',theme.title);
    try{localStorage.setItem('qf-theme',mode);}catch{}
  }
  applyTheme(document.documentElement.dataset.theme==='dark');
  theme.onclick=()=>applyTheme(document.documentElement.dataset.theme!=='dark');

  let saved=new Set(read('saved',[]));
  const filter=one('.filter');
  let filtering=false;
  function refreshSaved(){
    all('.save').forEach(btn=>{
      const n=Number(btn.dataset.save);
      const selected=saved.has(n);
      btn.setAttribute('aria-pressed',selected);
      btn.title=selected?'Remove from saved':'Save lecture';
      btn.setAttribute('aria-label',(selected?'Unsave ':'Save ')+catalog[n].title);
    });
    if(!filter)return;
    filter.setAttribute('aria-pressed',filtering);
    filter.title=filtering?'Show all lectures':'Show saved lectures';
    all('.lecture').forEach(card=>card.hidden=filtering&&!saved.has(Number(card.dataset.index)));
    one('.empty').hidden=!filtering||saved.size>0;
    one('.cards').hidden=!one('.lecture:not([hidden])');
  }
  all('.save').forEach(btn=>btn.addEventListener('click',()=>{
    const id=Number(btn.dataset.save);
    if(saved.has(id)){saved.delete(id);notice('Removed from saved');}
    else{saved.add(id);notice('Lecture saved');}
    persist('saved',[...saved]);
    refreshSaved();
  }));
  if(filter){
    filter.onclick=()=>{ filtering=!filtering; refreshSaved(); };
    one('#show-all').onclick=()=>{ filtering=false;refreshSaved();filter.focus(); };
    function layout(type){
      one('.cards').classList.toggle('list',type==='list');
      all('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===type));
    }
    all('[data-layout]').forEach(btn=>btn.onclick=()=>{
      persist('layout',btn.dataset.layout);layout(btn.dataset.layout);
    });
    layout(read('layout','grid'));
  }
  function refreshHome(){
    saved=new Set(read('saved',[]));refreshSaved();
    const recent=read('recent',null);
    if(!one('#start')||!recent||!catalog[recent.id])return;
    const start=one('#start'), item=catalog[recent.id];
    start.href=root+item.path+(recent.anchor?'#'+encodeURIComponent(recent.anchor):'');
    one('span',start).textContent='Continue reading';
    start.title=item.label+' · '+item.title;
  }
  refreshHome();
  window.addEventListener('pageshow',refreshHome);
  window.addEventListener('storage',refreshHome);

  // The index ships as JavaScript to keep local file:// use independent of fetch.
  const search=one('#search'), input=one('input',search), results=one('.results',search);
  const node=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;return el;};
  function highlight(el,text,term){
    const start=text.toLocaleLowerCase().indexOf(term);
    if(start<0||!term){el.textContent=text;return;}
    el.append(text.substring(0,start),node('mark',text.slice(start,start+term.length)),text.slice(start+term.length));
  }
  function showResults(){
    results.replaceChildren();
    const term=input.value.trim().toLocaleLowerCase();
    const matches=[];
    catalog.forEach(lec=>{
      const match=(lec.label+' '+lec.title).toLowerCase().includes(term);
      if(match)matches.push({lec,title:lec.title,slug:'',rank:0});
      if(!term)return;
      for(const [title,slug,text] of lec.sections){
        const position=text.toLocaleLowerCase().indexOf(term);
        const heading=title.toLocaleLowerCase().includes(term);
        if(!heading&&position===-1)continue;
        if(match&&slug===lec.sections[0][1])continue;
        const snippet=position<0?'':(position>42?'…':'')+text.slice(Math.max(0,position-42),position+term.length+75)+(text.length>position+term.length+75?'…':'');
        matches.push({lec,title,slug,snippet,rank:heading?1:2});
      }
    });
    matches.sort((a,b)=>a.rank-b.rank);
    for(const {lec,title,slug,snippet} of matches.slice(0,80)){
      const link=document.createElement('a');
      link.href=root+lec.path+(slug?'#'+encodeURIComponent(slug):'');
      link.append(node('small',lec.label+(slug?' · '+lec.title:'')));
      const label=node('span','');highlight(label,title,term);link.append(label);
      if(snippet){const p=node('p','');highlight(p,snippet,term);link.append(p);}
      link.onclick=()=>search.close();
      results.append(link);
    }
    results.scrollTop=0;
    if(!matches.length){const none=node('p','No matching lectures. Try another topic.');none.className='noresult';results.append(none);}
  }
  if(!/Mac|iPhone|iPad/.test(navigator.platform))one('.search-trigger kbd').textContent='Ctrl K';
  one('.search-trigger').onclick=()=>{
    input.value='';showResults();search.showModal();input.focus();
  };
  input.oninput=showResults;
  search.onclick=e=>{if(e.target===search)search.close();};
  one('form',search).onsubmit=e=>{if(e.submitter&&e.submitter.matches('button'))return;e.preventDefault();};
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(search.open)search.close();else if(!one('dialog[open]'))one('.search-trigger').click();
    }
    if(!search.open)return;
    if(e.key==='Enter'&&document.activeElement===input){e.preventDefault();one('a',results)?.click();}
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const list=[input,...all('a',results)];
      list[(list.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+list.length)%list.length].focus();
    }
  });

  if(page<0)return;
  const toc=one('#toc'), toggle=one('.toc-toggle');
  function drawer(open){
    document.body.classList.toggle('drawer',open);
    toggle.setAttribute('aria-expanded',open);
    if(open)one('.close-toc').focus({preventScroll:true});
  }
  toggle.onclick=()=>drawer(!document.body.classList.contains('drawer'));
  one('.veil').onclick=one('.close-toc').onclick=()=>drawer(false);
  toc.addEventListener('click',e=>{if(e.target.closest('a'))drawer(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!search.open)drawer(false);});
  async function copyCode(btn){
    const value=one('pre code',btn.closest('.sourceCode')).textContent;
    try{
      await navigator.clipboard.writeText(value);
    }catch{
      const aux=document.createElement('textarea');
      aux.value=value;aux.style.cssText='position:fixed;left:-100vw;top:0';
      document.body.append(aux);aux.select();
      const success=document.execCommand('copy');aux.remove();btn.focus({preventScroll:true});
      if(!success){notice('Select the code to copy it');return;}
    }
    btn.classList.add('copied');one('span',btn).textContent='Copied';
    setTimeout(()=>{btn.classList.remove('copied');one('span',btn).textContent='Copy';},1600);
  }
  all('.copy').forEach(btn=>btn.onclick=()=>copyCode(btn));
  const zoom=one('.zoom');
  all('.prose img').forEach(img=>{
    img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-haspopup','dialog');
    img.onclick=()=>{one('img',zoom).src=img.src;one('img',zoom).alt=img.alt;zoom.showModal();};
    img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click();}};
  });
  zoom.onclick=()=>zoom.close();

  const sections=all('#toc nav a').map(link=>({link,node:document.getElementById(decodeURIComponent(link.hash.slice(1)))})).filter(x=>x.node);
  const progress=one('.progress');
  let current,queued=false;
  function updateReading(){
    queued=false;
    const range=document.documentElement.scrollHeight-window.innerHeight;
    const pct=Math.min(1,Math.max(0,window.scrollY/Math.max(1,range)));
    progress.style.transform='scaleX('+pct+')';
    let active=null;
    for(const item of sections){if(item.node.getBoundingClientRect().top>152)break;active=item;}
    if(pct>.999&&sections.length)active=sections.at(-1);
    if(current===active)return;
    current?.link.removeAttribute('aria-current');current=active;
    if(active){
      active.link.setAttribute('aria-current','location');
      const list=one('nav',toc), rect=active.link.getBoundingClientRect(),panel=list.getBoundingClientRect();
      if(rect.top<panel.top||rect.bottom>panel.bottom)list.scrollTop+=rect.top-panel.top-panel.height*.4;
    }
    persist('recent',{id:page,anchor:active?.node.id||''});
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(updateReading);}}
  function jump(){
    if(location.hash){
      let slug;try{slug=decodeURIComponent(location.hash.slice(1));}catch{return;}
      document.getElementById(slug)?.scrollIntoView({block:'start'});
    }
    schedule();
  }
  async function typeset(){
    try {
      await MathJax.startup.promise;
      await MathJax.typesetPromise([one('.prose')]);
      await document.fonts.ready;
    } catch(e){console.warn('Math rendering unavailable',e);}
    document.body.classList.add('ready');
    jump();
    window.addEventListener('pageshow',event=>{if(event.persisted){current=undefined;schedule();}});
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    window.addEventListener('hashchange',jump);
    window.addEventListener('load',jump,{once:true});
  }
  typeset();
})();
