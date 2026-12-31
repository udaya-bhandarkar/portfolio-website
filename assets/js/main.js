const days=['Mon','Tue','Wed','Thu','Fri'];
const totals=[74,81,79,96,82];
const highest=Math.max(...totals);
document.querySelector('#peak').textContent=days[totals.indexOf(highest)];
const points=totals.map((n,i)=>(4+i*58)+' '+(69-n/highest*62));
const lineData='M'+points.join(' L');
document.querySelector('.trace').setAttribute('d',lineData);
document.querySelector('.area').setAttribute('d',lineData+' V72 H4 Z');
document.querySelector('.trend').setAttribute('aria-label',days.map((day,i)=>day+' '+totals[i]+' orders').join(', '));
days.forEach(day=>{const tick=document.createElement('span');tick.textContent=day;document.querySelector('.ticks').append(tick)});
const query=document.querySelector('.model pre');
const fullQuery=query.textContent;
query.setAttribute('aria-label',fullQuery);
const tokens=[...query.childNodes].map(node=>({node,text:node.textContent}));
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let timer;
let visible=false;
function syncTyping(){
 clearTimeout(timer);
 const animate=visible && !document.hidden && !reduced.matches;
 let length=animate ? 0 : fullQuery.length;
 function render(){
  let remaining=length;
  for(const {node,text} of tokens){
   node.textContent=text.slice(0,Math.max(0,remaining));
   remaining-=text.length;
  }
  const finished=length===fullQuery.length;
  query.classList.toggle('typing',animate && !finished);
  if(animate){
   length=finished ? 0 : length+1;
   timer=setTimeout(render,finished ? 2200 : 48);
  }
 }
 render();
}
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 syncTyping();
}).observe(query);
reduced.addEventListener('change',syncTyping);
document.addEventListener('visibilitychange',syncTyping);
const board=document.querySelector('main');
const model=document.querySelector('.model .card');
const cards=[...document.querySelectorAll('.source .card,.result .card')];
const tools=document.querySelector('.tools');
const stacked=matchMedia('(max-width:800px)');
const group=document.querySelector('.wires g');
const line=group.querySelector('#input');
const pulse=group.querySelector('.gleam');
const links=cards.map(card=>({card,line:line.cloneNode(false),pulse:pulse.cloneNode(true)}));
group.replaceChildren();
links.forEach(link=>{
 link.line.removeAttribute('id');
 group.append(link.line,link.pulse);
});
function connect(){
 const origin=board.getBoundingClientRect();
 const center=model.getBoundingClientRect();
 links.forEach(({card,line,pulse})=>{
  const target=card.getBoundingClientRect();
  line.style.display=pulse.style.display=target.width?'':'none';
  if(!target.width)return;
  if(stacked.matches){
   const above=target.top<center.top;
   const middle=center.left+center.width/2-origin.left;
   const x1=above?target.left+target.width/2-origin.left:middle;
   const y1=(above?target.bottom:center.bottom)+9-origin.top;
   const y2=(above?tools.getBoundingClientRect().top:card.parentElement.getBoundingClientRect().top)-9-origin.top;
   const half=(y1+y2)/2;
   const curve='M'+x1+' '+y1+' C'+x1+' '+half+' '+middle+' '+half+' '+middle+' '+y2;
   line.setAttribute('d',curve);
   pulse.querySelector('animateMotion').setAttribute('path',curve);
   return;
  }
  const left=target.left<center.left;
  const x=(left?center.left-6:center.right+6)-origin.left;
  const y=center.top+center.height/2-origin.top;
  const end=(left?target.right+6:target.left-6)-origin.left;
  const bottom=target.top+target.height/2-origin.top;
  const mid=(x+end)/2;
  const curve='M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+bottom+' '+end+' '+bottom;
  line.setAttribute('d',curve);
  pulse.querySelector('animateMotion').setAttribute('path',curve);
 });
}
const observer=new ResizeObserver(connect);
[board,model,...cards].forEach(element=>observer.observe(element));

const projectBoard=document.querySelector('.project-board');
new IntersectionObserver(([entry])=>{
 projectBoard.classList.toggle('in-view',entry.isIntersecting);
},{threshold:0.25}).observe(document.querySelector('.project-flow'));
const roadBoard=document.querySelector('.road-board');
new IntersectionObserver(([entry])=>{
 roadBoard.classList.toggle('in-view',entry.isIntersecting);
},{threshold:0.3}).observe(document.querySelector('.road'));

const roadStops=[...roadBoard.querySelectorAll('.stop')];
// One drawing for wide screens, one for phones; only the visible one has a moving car.
const roads=[...roadBoard.querySelectorAll('.scene,.vroad')].map(svg=>({svg,path:svg.querySelector('.car-path'),car:svg.querySelector('.car'),flags:[...svg.querySelectorAll('.cp')]}));
let current,t0;
function park(){
 roadBoard.classList.remove('live');
 current.car.setAttribute('opacity',0);
 [...current.flags,...roadStops].forEach(item=>item.classList.remove('reached'));
 current=null;
}
function drive(now){
 const road=roadBoard.classList.contains('in-view')&&!reduced.matches&&roads.find(({svg})=>svg.getClientRects().length);
 if(current&&current!==road)park();
 if(road){
  if(!road.marks){
   road.length=road.path.getTotalLength();
   road.marks=road.flags.map(flag=>{
    let best=0,nearest=Infinity;
    for(let l=0;l<=road.length;l+=2){
     const q=road.path.getPointAtLength(l),d=Math.hypot(q.x-flag.dataset.x,q.y-flag.dataset.y);
     if(d<nearest){nearest=d;best=l}
    }
    return best/road.length;
   });
  }
  if(!current){current=road;t0=now;roadBoard.classList.add('live')}
  const p=((now-t0)%16000)/16000,a=road.path.getPointAtLength(p*road.length),b=road.path.getPointAtLength(p*road.length+1);
  road.car.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')');
  road.car.setAttribute('opacity',1);
  road.flags.forEach((flag,i)=>{const on=p>=road.marks[i];flag.classList.toggle('reached',on);roadStops[i].classList.toggle('reached',on)});
 }
 requestAnimationFrame(drive);
}
requestAnimationFrame(drive);

// The current project always sits in the middle, so there is one to scroll to on both sides.
const track=document.querySelector('.track');
const slides=track.children;
const width=()=>track.clientWidth;
let touching=false,moving=false,goal=1,frame,settling;
function turn(forward){
 if(forward)track.append(slides[0]);else track.prepend(slides[slides.length-1]);
}
function settle(){
 clearTimeout(settling);
 if(touching||moving)return;
 const at=Math.round(track.scrollLeft/width());
 track.style.scrollSnapType='none';
 if(at!==1)turn(at>1);
 track.scrollLeft=width();
 track.style.scrollSnapType='';
 goal=1;
 [...slides].forEach((slide,i)=>{slide.inert=i!==1});
}
function slide(step){
 cancelAnimationFrame(frame);
 track.style.scrollSnapType='none';
 moving=true;
 let from=track.scrollLeft;
 goal+=step;
 if(goal<0||goal>2){ // pressed again before the last move finished
  turn(step>0);
  from-=step*width();
  goal-=step;
 }
 const to=goal*width(),began=performance.now(),time=reduced.matches?1:650;
 (function step(now){
  const t=Math.min(1,Math.max(0,(now-began)/time));
  track.scrollLeft=from+(to-from)*(1-(1-t)**3);
  if(t<1)frame=requestAnimationFrame(step);
  else{moving=false;settle()}
 })(began);
}
document.querySelector('.slide-btn.next').addEventListener('click',()=>slide(1));
document.querySelector('.slide-btn.prev').addEventListener('click',()=>slide(-1));
track.addEventListener('scroll',()=>{clearTimeout(settling);settling=setTimeout(settle,140)},{passive:true});
track.addEventListener('touchstart',()=>{touching=true},{passive:true});
['touchend','touchcancel'].forEach(type=>track.addEventListener(type,()=>{touching=false;clearTimeout(settling);settling=setTimeout(settle,140)},{passive:true}));
turn(false);
track.scrollLeft=width();
settle();
new ResizeObserver(()=>{
 if(!moving)track.scrollLeft=width();
 const board=slides[1].querySelector('.project-board').getBoundingClientRect();
 track.parentElement.style.setProperty('--middle',board.top+board.height/2-track.getBoundingClientRect().top+'px');
}).observe(track);

const menu=document.querySelector('.menu');
document.addEventListener('click',e=>{if(!e.target.closest('.menu summary'))menu.open=false});

const launchDialog=document.querySelector('#launch-dialog');
const launchVideo=launchDialog.querySelector('video');
document.querySelector('#launch-open').addEventListener('click',()=>{launchDialog.showModal();launchVideo.play()});
launchDialog.querySelector('.launch-close').addEventListener('click',()=>launchDialog.close());
launchDialog.addEventListener('click',e=>{if(e.target===launchDialog)launchDialog.close()});
launchDialog.addEventListener('close',()=>launchVideo.pause());
const form=document.querySelector('#contact-form');
const status=form.querySelector('#form-status');
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const d=new FormData(form);
  const endpoint=form.dataset.endpoint;
  if(!endpoint){
    const body=`${d.get('message')}\n\n${d.get('name')}\n${d.get('email')}`;
    location.href=`mailto:${form.dataset.email}?subject=${encodeURIComponent('Message from '+d.get('name'))}&body=${encodeURIComponent(body)}`;
    return;
  }
  const btn=form.querySelector('button');
  btn.disabled=true;status.textContent='Sending...';
  try{
    const r=await fetch(endpoint,{method:'POST',body:d,headers:{Accept:'application/json'}});
    if(!r.ok)throw new Error();
    form.reset();status.textContent="Thanks, I'll get back to you soon.";
  }catch{
    status.textContent='Something went wrong. Please try again.';
  }finally{btn.disabled=false}
});
