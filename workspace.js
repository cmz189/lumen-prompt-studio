/* The parent never sees account credentials or session cookies. The three server views
   share one persistent frame, so switching views does not reload a running job. */
(() => {
  'use strict';
  const names = {prompt:'提示词工坊',gen:'视频生成',an:'对标拆解',lab:'拆解研究所'};
  const $ = id => document.getElementById(id), frame = $('workspaceFrame'), status = $('workspaceStatus'), retry = $('retryConnection');
  let active = 'prompt', origin = '', stage = '', inStudioPrompt = false, pendingPrompt = null, connecting = false, timeout;
  const valid = v => Object.hasOwn(names,v);
  function allowedOrigin(text) {
    const u = new URL(text.trim());
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.pathname !== '/' || u.search || u.hash || !/^[a-z0-9-]+\.(?:serveousercontent\.com|trycloudflare\.com)$/.test(u.hostname)) throw Error('Invalid published route');
    return u.origin;
  }
  function postView(){ if(!origin || !stage || active==='prompt' && !inStudioPrompt) return;
    const packet = {type:'lumen:view',view:active}; if (stage==='app' && active==='gen' && pendingPrompt!==null) packet.prompt=pendingPrompt;
    frame.contentWindow.postMessage(packet,origin);
  }
  function noConnection(){status.textContent='暂时连不上工作台。请确认运行 8899 的电脑和公网连接在线，再点重新连接。';retry.hidden=false;}
  async function get(url,opts={}){const r=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000),...opts});if(!r.ok)throw Error('HTTP '+r.status);return r;}
  async function connect(){
    if(connecting)return; connecting=true; stage='';origin='';clearTimeout(timeout); frame.hidden=true; frame.removeAttribute('src'); retry.hidden=true; status.textContent='正在连接工作台…';
    const routes=['/my-website/h3/target.txt?t='+Date.now(),'https://api.github.com/repos/cmz189/my-website/contents/h3/target.txt?ref=gh-pages'];
    try {
      for(const route of routes){
        try{
          const base=allowedOrigin(await (await get(route,{headers:{Accept:'application/vnd.github.raw+json'}})).text());
          const pong=await (await get(base+'/api/ping')).json(); if(pong.app!=='H3-Studio'||pong.embedded!==1) continue;
          origin=base; frame.src=base+'/login?embedded=1&view='+encodeURIComponent(active)+'#'+active; frame.hidden=false;
          const viaServeo=new URL(base).hostname.endsWith('.serveousercontent.com');
          status.textContent=viaServeo?'首次连接可能出现 Serveo 确认页。确认这是你的工作台后，在下方点 Continue to Site。':'正在打开本页工作区…';
          timeout=setTimeout(()=>{if(stage)return; if(viaServeo){status.textContent='如果一直停在 Serveo 确认页，当前公网线路未能在内嵌页面保留确认状态。可重新连接；提示词工坊仍可使用。';retry.hidden=false;}else noConnection();},18000);return;
        }catch(_){ /* Try the owner's latest route if Pages has a stale copy. */ }
      }
      noConnection();
    }finally{connecting=false;}
  }
  function show(name, backendPrompt=false){
    active=valid(name)?name:'prompt'; inStudioPrompt=active==='prompt' && backendPrompt;
    const online=active!=='prompt'||inStudioPrompt;
    $('view-prompt').hidden=online; $('serverWorkspace').hidden=!online;
    document.body.classList.toggle('backendView',online); $('modeBadge').textContent=online?'在线工作区':'浏览器本地编译';
    $('workspaceTitle').textContent=names[active]; frame.title=names[active]+' · 在线工作区';
    document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('on',b.dataset.view===active);b.setAttribute('aria-current',b.dataset.view===active?'page':'false');});
    if(online){if(!origin&&!connecting)connect();else postView();} window.scrollTo({top:0,behavior:'instant'});
  }
  function select(name,prompt,backendPrompt=false){if(!valid(name))return; if(typeof prompt==='string')pendingPrompt=prompt;
    if(location.hash!=='#'+name)history.pushState(null,'','#'+name);show(name,backendPrompt);
  }
  window.addEventListener('message',e=>{
    if(!origin || e.origin!==origin || e.source!==frame.contentWindow || !e.data)return;
    const m=e.data;
    if(m.type==='lumen:screen' && ['login','app'].includes(m.screen)){ clearTimeout(timeout); retry.hidden=true; stage=m.screen;
      status.textContent=stage==='login'?'请在下方登录。登录后，三个在线模块共用这个会话。':'已连接 · 切换模块不会离开本页。'; postView();
    }else if(m.type==='lumen:shown' && stage==='app' && m.view==='gen' && active==='gen'){pendingPrompt=null;}
    else if(m.type==='lumen:childview' && stage==='app' && valid(m.view)){select(m.view,undefined,m.view==='prompt');}
  });
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.view)));
  retry.onclick=connect;
  window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
  window.lumenWorkspace={select};show(location.hash.slice(1)||'prompt');
})();
