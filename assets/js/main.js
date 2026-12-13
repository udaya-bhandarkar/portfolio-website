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

const scene=roadBoard.querySelector('.scene'),carPath=scene.querySelector('#car-path'),car=scene.querySelector('.car'),cps=[...scene.querySelectorAll('.cp')],roadStops=[...roadBoard.querySelectorAll('.stop')],still=matchMedia('(prefers-reduced-motion:reduce)');
let marks,roadLen,t0,prev=0,live=false;
function drive(now){
 const show=scene.getClientRects().length&&roadBoard.classList.contains('in-view')&&!still.matches;
 if(show){
  if(!marks){roadLen=carPath.getTotalLength();marks=cps.map(c=>{let best=0,bd=1e9;for(let l=0;l<=roadLen;l+=2){const q=carPath.getPointAtLength(l),d=Math.hypot(q.x-c.dataset.x,q.y-c.dataset.y);if(d<bd){bd=d;best=l}}return best/roadLen})}
  if(!live){live=true;t0=now;prev=0;roadBoard.classList.add('live')}
  const p=((now-t0)%16000)/16000,l=p*roadLen,a=carPath.getPointAtLength(l),b=carPath.getPointAtLength(l+1);
  car.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')');
  car.setAttribute('opacity',1);
  cps.forEach((c,i)=>{const on=p>=marks[i];c.classList.toggle('reached',on);roadStops[i].classList.toggle('reached',on)});
  prev=p;
 }else if(live){
  live=false;roadBoard.classList.remove('live');car.setAttribute('opacity',0);
  cps.forEach((c,i)=>{c.classList.remove('reached');roadStops[i].classList.remove('reached')});
 }
 requestAnimationFrame(drive);
}
requestAnimationFrame(drive);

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
