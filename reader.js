/* Original artwork remains unchanged; image and dialogue controls share one transform. */
(() => {
 const image=document.getElementById('pageImage'), frame=image.parentElement;
 const sheet=document.createElement('div');sheet.className='comic-sheet';image.replaceWith(sheet);sheet.append(image);
 const status=document.createElement('p');status.id='voiceStatus';status.setAttribute('role','status');document.getElementById('reader').append(status);
 const open=document.createElement('button');open.className='viewer-open';open.textContent='🔍 点击漫画放大阅读';frame.after(open);
 const viewer=document.createElement('section');viewer.id='comicViewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','漫画大图阅读');
 viewer.innerHTML='<div class="viewer-toolbar"><button data-action="close">✕ 关闭大图</button><button data-action="in" aria-label="放大">＋</button><button data-action="out" aria-label="缩小">－</button><button data-action="reset">恢复原始比例</button></div><p class="viewer-help">双指缩放 · 双击放大 · 拖动查看 · Esc 关闭</p><div class="viewer-viewport"></div>';
 document.body.append(viewer);const viewport=viewer.querySelector('.viewer-viewport');
 let stage=null,scale=1,x=0,y=0,baseW=0,baseH=0,previousFocus,scrollY=0,oldOverflow='',lastTap=0,active=null,serial=0;
 const synth=window.speechSynthesis;
 function stop(){serial++;if(synth)synth.cancel();document.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed','false'));active=null;status.textContent='';}
 function chooseVoice(lang){
  const voices=synth.getVoices();const family=lang.split('-')[0];
  return voices.filter(v=>v.lang.toLowerCase().startsWith(family)).sort((a,b)=>score(b)-score(a))[0];
  function score(v){return (/xiaoxiao|xiaoyi|xiaohan|xiaomeng|ting.?ting|sin.?ji|mei.?jia|huihui|yaoyao|lili|samantha|karen|moira|tessa|zira|aria|jenny|susan|female|女/i.test(v.name)?100:0)+(v.lang.toLowerCase()===lang.toLowerCase()?20:0)+(v.localService?5:0);}
 }
 function speak(text,button){
  stop();if(!synth||!window.SpeechSynthesisUtterance){status.textContent='当前浏览器不支持朗读，请在 Safari、Chrome 或 Edge 中打开；仍可正常阅读漫画。';return;}
  const token=serial;let lang=/[\u3400-\u9fff]/.test(text)?'zh-CN':'en-US';
  try{const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.85;u.pitch=1;const voice=chooseVoice(lang);if(voice)u.voice=voice;
   active=u;utterance=u;if(button)button.setAttribute('aria-pressed','true');status.textContent='正在朗读…';
   u.onend=()=>{if(token===serial){if(button)button.setAttribute('aria-pressed','false');active=null;status.textContent='朗读结束';}};
   u.onerror=()=>{if(token===serial){if(button)button.setAttribute('aria-pressed','false');active=null;status.textContent='当前设备暂时无法播放语音，请尝试系统浏览器。';}};
   synth.speak(u);
  }catch(e){stop();status.textContent='当前设备暂时无法播放语音，请尝试系统浏览器。';}
 }
 stopVoice=stop;
 document.getElementById('readAloud').onclick=()=>speak(summaries[current].voice||summaries[current].story,document.getElementById('readAloud'));
 document.getElementById('stopAloud').onclick=stop;
 if(synth)synth.addEventListener('voiceschanged',()=>synth.getVoices());
 function buttons(target){target.querySelectorAll('.comic-speaker').forEach(b=>b.remove());(comicDialogues[current]||[]).forEach(([left,top,text],i)=>{const b=document.createElement('button');b.className='comic-speaker';b.style.left=`clamp(12px, ${left}%, calc(100% - 12px))`;b.style.top=top+'%';b.textContent='🔊';b.title=text;b.setAttribute('aria-label','朗读：'+text);b.setAttribute('aria-pressed','false');b.onclick=e=>{e.stopPropagation();speak(text,b)};target.append(b);});}
 const oldRender=render;render=function(){oldRender();buttons(sheet)};buttons(sheet);
 function apply(){x=Math.max(-baseW*scale/2,Math.min(baseW*scale/2,x));y=Math.max(-baseH*scale/2,Math.min(baseH*scale/2,y));stage.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) scale(${scale})`;}
 function fit(){if(!stage)return;baseW=Math.min(viewport.clientWidth-16,(viewport.clientHeight-16)*image.naturalWidth/image.naturalHeight);baseH=baseW*image.naturalHeight/image.naturalWidth;stage.style.width=baseW+'px';scale=1;x=y=0;apply();}
 function zoom(next,cx=0,cy=0){let n=Math.max(1,Math.min(6,next)),ratio=n/scale;x=cx-(cx-x)*ratio;y=cy-(cy-y)*ratio;scale=n;apply();}
 function show(){if(!viewer.hidden)return;previousFocus=document.activeElement;scrollY=window.scrollY;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';viewer.hidden=false;stage=sheet.cloneNode(true);const copy=stage.querySelector('img');copy.removeAttribute('id');copy.removeAttribute('role');copy.removeAttribute('tabindex');copy.removeAttribute('aria-label');buttons(stage);viewport.append(stage);fit();viewer.querySelector('button').focus();}
 function close(){if(viewer.hidden)return;stop();viewer.hidden=true;stage.remove();stage=null;pointers.clear();document.body.style.overflow=oldOverflow;window.scrollTo({top:scrollY,behavior:'instant'});previousFocus?.focus({preventScroll:true});}
 image.style.cursor='zoom-in';image.onclick=show;image.tabIndex=0;image.setAttribute('role','button');image.setAttribute('aria-label','打开漫画大图阅读');image.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}};open.onclick=show;
 viewer.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='close')close();else if(a==='reset')fit();else zoom(scale*(a==='in'?1.5:1/1.5));});
 const pointers=new Map();let gesture=null,moved=false;
 function baseline(){let p=[...pointers.values()];gesture={x,y,scale,p,dist:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};}
 viewport.onpointerdown=e=>{if(e.target.closest('button'))return;viewport.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;baseline();};
 viewport.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});let p=[...pointers.values()];if(Math.hypot(p[0].x-gesture.p[0].x,p[0].y-gesture.p[0].y)>5)moved=true;
  if(p.length>1&&gesture.dist){moved=true;let ratio=Math.max(1,Math.min(6,gesture.scale*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/gesture.dist))/gesture.scale;scale=gesture.scale*ratio;const r=viewport.getBoundingClientRect();let ox=(gesture.p[0].x+gesture.p[1].x)/2-r.left-r.width/2,oy=(gesture.p[0].y+gesture.p[1].y)/2-r.top-r.height/2;x=(p[0].x+p[1].x)/2-r.left-r.width/2-(ox-gesture.x)*ratio;y=(p[0].y+p[1].y)/2-r.top-r.height/2-(oy-gesture.y)*ratio;
  }else{x=gesture.x+p[0].x-gesture.p[0].x;y=gesture.y+p[0].y-gesture.p[0].y;}apply();};
 function release(e){if(!pointers.has(e.pointerId))return;const wasSingle=pointers.size===1;pointers.delete(e.pointerId);if(e.type==='pointerup'&&!moved&&wasSingle){let now=Date.now();if(now-lastTap<320){let r=viewport.getBoundingClientRect();zoom(scale>1?1:2.5,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);lastTap=0;}else lastTap=now;}if(pointers.size)baseline();}
 viewport.onpointerup=release;viewport.onpointercancel=release;viewport.addEventListener('wheel',e=>{e.preventDefault();const r=viewport.getBoundingClientRect();zoom(scale*(e.deltaY<0?1.15:1/1.15),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false});
 window.addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 document.addEventListener('keydown',e=>{if(viewer.hidden)return;if(e.key==='Escape')close();if(e.key==='Tab'){const a=[...viewer.querySelectorAll('button')];let i=a.indexOf(document.activeElement),n=(i+(e.shiftKey?-1:1)+a.length)%a.length;e.preventDefault();a[n].focus();}},true);
 // Prevent the original page navigation shortcuts while the large reader is open.
 window.addEventListener('keydown',e=>{if(!viewer.hidden&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))e.stopImmediatePropagation()},true);
})();
