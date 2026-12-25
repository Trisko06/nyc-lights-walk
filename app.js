const $=i=>document.getElementById(i),store={get(k,d){try{return JSON.parse(localStorage[k])??d}catch{return d}},set(k,v){try{localStorage[k]=JSON.stringify(v)}catch{}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let st,map,order,legs=[],total=0;                       // the walk
let k=store.get('k',0),rev=store.get('rev',false),done=new Set(store.get('done',[]));
let mode='intro',follow=false,pos=null,raw=null,acc=0,head=0,compass=null,R=null,arrived=false,me=null,watch=null,lock=null,flying=0,off=0,hits=0,showWay=true,city=null,cityFail=false;
const pins=[],fmt=m=>m<950?`${Math.max(10,Math.round(m/10)*10)} m`:`${(m/1000).toFixed(1)} km`,mins=m=>Math.max(1,Math.round(m/75));
const stop=()=>STOPS[order[k]];
const line=c=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}}),FC=f=>({type:'FeatureCollection',features:f});

/* ---------- the walk ---------- */
function plan(){order=STOPS.map((_,i)=>i);if(rev)order.reverse();legs=[];total=0;for(let i=1;i<15;i++){const l=st.path(STOPS[order[i-1]].p,STOPS[order[i]].p);l.start=total;legs.push(l);total+=l.len}
  $('sum').innerHTML=`${(total/1609.34).toFixed(1)} miles · 15 stops · 2.5 hours<small>${rev?'Columbus Circle to Herald Square':'Herald Square to Columbus Circle'}${done.size?` · ${done.size} already seen`:''}</small>`;
  $('go').textContent=done.size&&done.size<15?'Continue our walk':'Start walking';$('fwd').setAttribute('aria-pressed',!rev);$('rev').setAttribute('aria-pressed',rev);
  if(map?.getSource('all'))map.getSource('all').setData(FC(legs.map(l=>line(l.line))))}
// little sleigh-bell chime on arrival (made on the phone, no file)
let ac;function chime(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}}
function bells(){if(!voice||!ac)return;try{ac.resume();[784,988,1175,1568].forEach((f,i)=>[1,2.76,5.4].forEach((m,j)=>{const t=ac.currentTime+i*.17,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime([.16,.05,.02][j],t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+1.5/(j+1));o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.6)}))}catch{}}
// voice guidance
let voice=store.get('voice',true),said={};const PACE=75;
function speak(t){if(!voice||!('speechSynthesis'in window))return;try{const u=new SpeechSynthesisUtterance(t.replace(/\bNY\b/,'New York').replace(/&/g,'and'));u.lang='en-US';u.rate=1;speechSynthesis.speak(u)}catch{}}
function voiceBtn(){$('voice').classList.toggle('on',voice);$('voice').setAttribute('aria-pressed',voice)}
// keep the whole neighbourhood available without signal
async function offline(){try{const j=await(await fetch('https://tiles.openfreemap.org/planet')).json(),u=j.tiles[0];for(let z=11;z<=14;z++){const n=2**z,X=l=>Math.floor((l+180)/360*n),Y=a=>{const q=a*Math.PI/180;return Math.floor((1-Math.asinh(Math.tan(q))/Math.PI)/2*n)};
  for(let x=X(-74.0);x<=X(-73.96);x++)for(let y=Y(40.775);y<=Y(40.742);y++)await fetch(u.replace('{z}',z).replace('{x}',x).replace('{y}',y))}}catch{}}
const save=()=>{store.set('k',k);store.set('rev',rev);store.set('done',[...done])};

/* ---------- the night map ---------- */
function windows(wall,lit,p,warm){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=wall;x.fillRect(0,0,64,64);let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=3;i<64;i+=8)for(let j=3;j<64;j+=8){x.fillStyle=rnd()<p?warm[Math.floor(rnd()*warm.length)]:lit;x.fillRect(i,j,3,4)}return x.getImageData(0,0,64,64)}
const real=['all',['!=',['coalesce',['get','hide_3d'],false],true],['!',['all',['in',['coalesce',['get','colour'],''],['literal',['beige','#d5d5d5','#d7dbde']]],['in',['get','render_height'],['literal',[310,320,330,390,444]]]]]];
const ht=['coalesce',['get','render_height'],12];
function style(){const src='omt',road=(id,f,w,c)=>({id,type:'line',source:src,'source-layer':'transportation',filter:['in',['get','class'],['literal',f]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c,'line-width':['interpolate',['exponential',1.6],['zoom'],12,w*.12,15,w*.6,18,w*3.4]}});
  return{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{omt:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>'},
    marks:{type:'geojson',data:'data/landmarks.json'},acc:{type:'geojson',data:FC([])},direct:{type:'geojson',data:FC([])},all:{type:'geojson',data:FC(legs.map(l=>line(l.line)))},now:{type:'geojson',data:FC([])},trail:{type:'geojson',data:FC([])},bulbs:{type:'geojson',data:FC(bulbs())}},
  sky:{'sky-color':'#0a0e20','horizon-color':'#1a2145','fog-color':'#141a36','sky-horizon-blend':.7,'horizon-fog-blend':.7,'fog-ground-blend':.55},
  light:{anchor:'viewport',color:'#fff',intensity:.3,position:[1.2,210,40]},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#171d39'}},
    {id:'park',type:'fill',source:src,'source-layer':'park',paint:{'fill-color':'#0f3226'}},
    {id:'grass',type:'fill',source:src,'source-layer':'landcover',filter:['in',['get','class'],['literal',['grass','wood']]],paint:{'fill-color':'#12382a'}},
    {id:'water',type:'fill',source:src,'source-layer':'water',paint:{'fill-color':'#0a1230'}},
    road('r1',['path','service','minor','tertiary'],3,'#2c3560'),road('r2',['primary','secondary','trunk','motorway'],5.5,'#38427a'),
    {id:'allglow',type:'line',source:'all',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffb62e','line-width':14,'line-blur':12,'line-opacity':.3}},
    {id:'all',type:'line',source:'all',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d9a640','line-width':3.5,'line-opacity':.7}},
    {id:'trail',type:'line',source:'trail',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffe6a0','line-width':5}},
    {id:'nowglow',type:'line',source:'now',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffb325','line-width':30,'line-blur':24,'line-opacity':.75}},
    {id:'now',type:'line',source:'now',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffd15c','line-width':['interpolate',['linear'],['zoom'],13,4,18,11]}},
    {id:'bulbs',type:'circle',source:'bulbs',minzoom:14,paint:{'circle-color':'#ffd98a','circle-blur':.7,'circle-radius':['interpolate',['linear'],['zoom'],14,1.2,18,6],'circle-opacity':.9}},
    {id:'names',type:'symbol',source:src,'source-layer':'transportation_name',minzoom:15,layout:{'symbol-placement':'line','text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':13,'symbol-spacing':260},paint:{'text-color':'#dfe5ff','text-halo-color':'#10162f','text-halo-width':1.8}},
    {id:'b',type:'fill-extrusion',source:src,'source-layer':'building',minzoom:12.5,filter:real,paint:{'fill-extrusion-pattern':['case',['in',['coalesce',['get','colour'],''],['literal',['beige','#cac3a9']]],'cream',['step',ht,'w1',45,'w2',120,'w3']],'fill-extrusion-height':ht,'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.93}},
    {id:'roof',type:'fill-extrusion',source:src,'source-layer':'building',minzoom:12.5,filter:real,paint:{'fill-extrusion-color':['interpolate',['linear'],ht,0,'#3a415c',80,'#454a66',250,'#575d7c'],'fill-extrusion-height':['+',ht,.6],'fill-extrusion-base':ht,'fill-extrusion-opacity':1}},
    {id:'mw',type:'fill-extrusion',source:'marks',filter:['==',['get','k'],'w'],paint:{'fill-extrusion-pattern':'cream','fill-extrusion-height':['get','h'],'fill-extrusion-base':['get','b']}},
    {id:'mr',type:'fill-extrusion',source:'marks',filter:['==',['get','k'],'w'],paint:{'fill-extrusion-color':'#7d765f','fill-extrusion-height':['+',['get','h'],.8],'fill-extrusion-base':['get','h']}},
    {id:'mx',type:'fill-extrusion',source:'marks',filter:['!=',['get','k'],'w'],paint:{'fill-extrusion-color':['get','c'],'fill-extrusion-height':['get','h'],'fill-extrusion-base':['get','b'],'fill-extrusion-vertical-gradient':false}},
    {id:'acc',type:'fill',source:'acc',paint:{'fill-color':'#1f7bff','fill-opacity':.16,'fill-outline-color':'#8fbaff'}},
    {id:'direct',type:'line',source:'direct',paint:{'line-color':'#ffd15c','line-width':3,'line-dasharray':[2,2]}},
    {id:'ghost',type:'line',source:'now',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffd15c','line-width':7,'line-opacity':.72}}]}}
function bulbs(){const o=[];for(const l of legs)for(let i=1;i<l.line.length;i++){const a=l.line[i-1],b=l.line[i],d=dist(a,b),r=brg(a,b)*Math.PI/180;for(let m=12;m<d-6;m+=24)for(const s of[-9,9])o.push({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[a[0]+(b[0]-a[0])*m/d+s*Math.cos(r)/KX,a[1]+(b[1]-a[1])*m/d-s*Math.sin(r)/KY]}})}return o}
function setup(){
  map=new maplibregl.Map({container:'map',style:style(),center:[-73.9842,40.7502],zoom:15.1,pitch:66,bearing:20,maxPitch:75,minZoom:9,attributionControl:false,canvasContextAttributes:{antialias:devicePixelRatio<2,powerPreference:'high-performance'},pixelRatio:Math.min(devicePixelRatio,2),fadeDuration:120});
  window.__map=map;map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-left');
  const pat={w1:['#2a2e47','#343952',.15],w2:['#2f314c','#3b3f5b',.2],w3:['#34344f','#434562',.24],cream:['#8d846f','#6d6553',.62]};
  map.on('styleimagemissing',e=>{const p=pat[e.id];if(p&&!map.hasImage(e.id))map.addImage(e.id,windows(p[0],p[1],p[2],['#ffdf94','#ffc865','#fff0c4']),{pixelRatio:2})});
  STOPS.forEach((s,i)=>{const b=document.createElement('button');b.className='pin';b.textContent=i+1;b.setAttribute('aria-label',s.n);b.onclick=e=>{e.stopPropagation();if(mode!='fly')card(i)};pins[i]=b;new maplibregl.Marker({element:b,anchor:'center'}).setLngLat(s.p).addTo(map)});
  // a finger on the map pauses the camera; moving the map releases it, then it comes back by itself
  const cv=map.getCanvasContainer();for(const e of['touchstart','mousedown'])cv.addEventListener(e,()=>{touching=true},{passive:true,capture:true});for(const e of['touchend','touchcancel','mouseup'])addEventListener(e,x=>{if(!x.touches?.length)touching=false},{passive:true,capture:true});
  for(const e of['dragstart','zoomstart','rotatestart','pitchstart'])map.on(e,x=>{if(x.originalEvent&&mode=='walk'){setFollow(false);clearTimeout(backT);backT=setTimeout(()=>{if(mode=='walk'&&!touching&&$('card').hidden&&!document.querySelector('dialog[open]'))setFollow(true)},15000)}});
  requestAnimationFrame(frame);
  let a=20,t=performance.now();const spin=n=>{if(mode!='intro')return;a+=(n-t)*.0042;t=n;map.setBearing(a);requestAnimationFrame(spin)};if(!calm)map.once('load',()=>requestAnimationFrame(n=>{t=n;spin(n)}));
  paint()}
function paint(){pins.forEach((p,i)=>{p.classList.toggle('done',done.has(i));p.classList.toggle('next',mode=='walk'&&i==order[k])})}

/* ---------- position ---------- */
function arrow(){if(me)return;const e=document.createElement('div');e.className='me';e.innerHTML='<i></i><svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="21" fill="#1f7bff" stroke="#fff" stroke-width="4"/><path fill="#fff" d="M29 13l11 27-11-6-11 6z"/></svg>';
  me=new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'viewport'}).setLngLat(pos).addTo(map);
  const t=document.createElement('div');t.className='you';t.textContent='You';you=new maplibregl.Marker({element:t,anchor:'bottom',offset:[0,-30]}).setLngLat(pos).addTo(map);if(follow)setTimeout(()=>follow&&glide(),0)}
function setFollow(v){follow=v;clearTimeout(backT);cam=null;$('center').classList.toggle('on',v);if(v)glide()}
// fly to the arrow in one second whatever the distance or the speed of the phone, then track it
function glide(){if(!pos||mode!='walk')return;const d=calm?0:1100;glideT=performance.now()+d+60;map.easeTo({center:pos,zoom:17.1,pitch:56,bearing:head,padding:{top:innerHeight*.34,bottom:0,left:0,right:0},duration:d})}
/* One loop moves the arrow and the camera a little on every frame, so one GPS fix per second still looks fluid. */
let glideT=0,you=null,cam=null,shown=null,hs=0,lastF=0,touching=false,backT,slow=0,ratio=Math.min(devicePixelRatio,2);
const ease=(dt,tau)=>calm?1:1-Math.exp(-dt/tau);
function frame(n){requestAnimationFrame(frame);const dt=Math.min(120,n-lastF);lastF=n;if(mode!='walk'||!pos||document.hidden)return;
  let jump=false;if(!shown||dist(shown,pos)>120){shown=[...pos];hs=head;jump=true;if(follow&&n>=glideT)glide()}
  const a=ease(dt,800),dh=angle(hs,head),moving=jump||dist(shown,pos)>.05||Math.abs(dh)>.15;
  if(moving){shown=[shown[0]+(pos[0]-shown[0])*a,shown[1]+(pos[1]-shown[1])*a];hs=(hs+dh*ease(dt,240)+360)%360;me.setLngLat(shown).setRotation(hs);you.setLngLat(shown)}
  if(!follow||touching||n<glideT)return;
  if(!cam){const c=map.getCenter();cam={c:[c.lng,c.lat],z:map.getZoom(),p:map.getPitch(),b:map.getBearing(),t:map.getPadding().top||0}}
  const top=innerHeight*.34,f=ease(dt,420),db=angle(cam.b,hs),off=dist(cam.c,shown);
  if(!moving&&off<.05&&Math.abs(cam.z-17.1)<.002&&Math.abs(cam.p-56)<.05&&Math.abs(db)<.1&&Math.abs(cam.t-top)<.5)return;
  const near=off<40?ease(dt,160):f;cam.c=[cam.c[0]+(shown[0]-cam.c[0])*near,cam.c[1]+(shown[1]-cam.c[1])*near];cam.z+=(17.1-cam.z)*f;cam.p+=(56-cam.p)*f;cam.b=(cam.b+db*ease(dt,300)+360)%360;cam.t+=(top-cam.t)*f;
  map.jumpTo({center:cam.c,zoom:cam.z,pitch:cam.p,bearing:cam.b,padding:{top:cam.t,bottom:0,left:0,right:0}});
  // older phone: draw fewer pixels rather than stutter
  slow+=(dt>36?1:-.5);if(slow<0)slow=0;if(slow>45&&ratio>1.1){slow=0;ratio=Math.max(1.1,ratio-.4);map.setPixelRatio(ratio)}}

let back={},raw_t=0,skipped=0,anchor=null,way=null,wayT=0;
function here(p,a=10,gps=null,ts=Date.now()){if(mode=='fly')return;
  // drop an isolated wild jump between tall buildings
  if(raw){const v=dist(raw,p)/Math.max(.5,(ts-raw_t)/1000);if((v>12&&a>acc*1.3||a>150&&a>acc*1.5)&&skipped<4){skipped++;return}}skipped=0;
  raw=p;raw_t=ts;acc=a;let q=p;if(R&&mode=='walk'){const s=onLine(p,R.line);if(s.d<Math.max(22,Math.min(a,35)))q=s.q}
  if(!anchor)anchor=p;if(gps==null&&dist(anchor,p)>Math.max(12,Math.min(a,25))){gps=brg(anchor,p);anchor=p}else if(gps!=null)anchor=p;
  if(gps!=null){way=gps;wayT=ts;if(compass==null)head=gps}
  pos=q;arrow();ring(p,a);if(mode=='walk')guide()}
// how sure the phone is about the position
function ring(p,a){map.getSource('acc')?.setData(FC(a<45?[]:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[Array.from({length:49},(_,i)=>[p[0]+Math.cos(i/24*Math.PI)*a/KX,p[1]+Math.sin(i/24*Math.PI)*a/KY])]}}]))}
const subway=(d,s)=>`<a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${s.p[1]},${s.p[0]}&travelmode=transit">Take the subway instead</a>`;
const vague=()=>acc>400?'Your phone only gives a rough position. Turn on Precise Location for a better one.<br>':'';
function guide(){const s=stop();let near=st.near(raw).d;
  // away from the lights: use the streets of the whole city
  if(near>120&&city&&st!=city){st=city;R=null;near=st.near(raw).d}
  if(near>120&&!city&&!cityFail){$('turn').hidden=true;say('Working out the way…');return}
  if(near>900){const d=dist(raw,s.p);R=null;head=compass??way??brg(raw,s.p);map.getSource('now').setData(FC([]));map.getSource('direct').setData(line([raw,s.p]));$('turn').hidden=arrived;$('tmain').textContent=`${fmt(d)} to ${s.n}`;$('tsub').textContent='In a straight line, too far to walk';$('tico').innerHTML='<path d="M12 21V4M5 11l7-7 7 7"/>';
    say(vague()+subway(d,s).replace(' instead',''));hud(null);if(showWay){showWay=false;preview([raw,s.p])}return}
  map.getSource('direct').setData(FC([]));
  let o=R&&onLine(raw,R.line);if(o&&o.d<=38)off=0;if(!R||R.to!=order[k]||(o.d>Math.max(38,Math.min(acc,60),near+25)&&++off>1)){R=st.path(raw,s.p);R.to=order[k];off=0;o=onLine(raw,R.line)}
  if(compass==null&&way==null)head=brg(o.q,R.line[Math.min(R.line.length-1,o.i+1)]);const left=R.len-o.at,t=nextTurn(R,o.at),straight=dist(raw,s.p);map.getSource('now').setData(line([...(o.d>12?[raw]:[]),o.q,...R.line.slice(o.i+1)]));
  say(vague()+(left>2200?`Long walk. ${subway(left,s)}`:''));if(showWay){showWay=false;if(left>600)preview(R.line)}
  $('turn').hidden=arrived;$('tico').style.transform='';
  if(t&&t.in<left-15){$('tmain').textContent=`${t.in<25?'Now turn':'In '+fmt(t.in)+', turn'} ${t.dir}${t.on?' on '+t.on.replace(/Avenue/,'Ave').replace(/Street/,'St'):''}`;$('tico').innerHTML=t.dir=='left'?'<path d="M19 21v-8a4 4 0 0 0-4-4H4M9 4L4 9l5 5"/>':'<path d="M5 21v-8a4 4 0 0 1 4-4h11M15 4l5 5-5 5"/>'}
  else if(compass==null&&left<30){$('tmain').textContent=`Almost there, ${fmt(left)}`}
  else{$('tmain').textContent=`Straight ahead, ${fmt(left)}`;$('tico').innerHTML='<path d="M12 21V4M5 11l7-7 7 7"/>'}
  const want=brg(o.q,R.line[Math.min(R.line.length-1,o.i+1)]);
  // "turn around" only after really losing ground, not on one shaky heading
  if(back.to!=order[k])back={to:order[k],low:left,hi:0,on:false};
  if(back.on){back.hi=Math.max(back.hi,left);if(left<back.hi-12)back={to:order[k],low:left,hi:0,on:false}}else{back.low=Math.min(back.low,left);if(left>back.low+Math.max(30,Math.min(acc*1.5,50))){back.on=true;back.hi=left}}
  if(back.on&&left>30&&way!=null&&raw_t-wayT<15000&&Math.abs(angle(way,want))>100){$('tmain').textContent='Turn around';$('tico').innerHTML='<path d="M7 21V9a5 5 0 0 1 10 0v7M13 12l4 4 4-4"/>'}
  const eta=new Date(Date.now()+left/PACE*6e4).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(/ ?[AP]M/,'');
  $('tsub').textContent=`${hm(left)} · ${fmt(left)} · arrive ${eta} · ${s.n}`;hud(left);
  if(!arrived){const key=order[k]+':'+(t?t.dir+t.on:'end');
    if(!said['s'+order[k]]){said['s'+order[k]]=1;speak(`Next stop, ${s.n}. ${mins(left)} minute${mins(left)>1?'s':''} on foot.`)}
    if(!said[key+'a']&&t&&t.in<left-15&&t.in<75&&t.in>25){said[key+'a']=1;speak(`In ${Math.round(t.in/10)*10} meters, turn ${t.dir}${t.on?' on '+t.on:''}`)}
    if(!said[key+'b']&&t&&t.in<left-15&&t.in<=20){said[key+'b']=1;speak(`Turn ${t.dir}${t.on?' on '+t.on:''}`)}}
  if(!arrived){hits=((straight<40&&left<55)||left<18)&&acc<90?hits+1:0;if(hits>1||straight<15&&acc<60)arrive()}}
const hm=m=>{const n=mins(m);return n<60?n+' min':Math.floor(n/60)+' h '+String(n%60).padStart(2,'0')};
// show the whole way from us to the stop, then drop back behind the arrow
function preview(L){setFollow(false);const b=new maplibregl.LngLatBounds();L.forEach(p=>b.extend(p));map.setPadding({top:0,bottom:0,left:0,right:0});const c=map.cameraForBounds(b,{padding:{top:290,bottom:170,left:45,right:80},bearing:0});
  map.easeTo({...c,zoom:Math.min(16.5,c.zoom),pitch:0,duration:calm?0:1500});backT=setTimeout(()=>{if(mode=='walk'&&$('card').hidden&&!document.querySelector('dialog[open]'))setFollow(true)},6500)}
function hud(left){const at=k?legs[k-1].start+legs[k-1].len:0,w=Math.max(k?legs[k-1].start:0,at-(left??1e9));$('km').textContent=`${(w/1000).toFixed(1)} km`;const togo=Math.max(0,(left??(k?legs[k-1].len:0))+total-at);$('cnt').textContent=`Stop ${k+1} of 15 · ${fmt(togo)}, ${hm(togo)} left`;$('fill').style.width=Math.min(100,w/total*100)+'%';
  const T=legs.slice(0,Math.max(0,arrived?k:k-1)).map(l=>line(l.line));map.getSource('trail').setData(FC(T))}
const under=()=>{const t=$('turn');$('msg').style.top=t.hidden?'':t.offsetTop+t.offsetHeight+10+'px'};new ResizeObserver(under).observe($('turn'));
function say(h){if($('msg').dataset.h!==h){$('msg').dataset.h=h;$('msg').innerHTML=h}$('msg').hidden=!h;under()}
function arrive(){arrived=true;done.add(order[k]);save();paint();try{navigator.vibrate?.([90,60,90])}catch{}const txt=`You have arrived. ${stop().n}. ${stop().s}.`;setTimeout(()=>speak(txt),1300);$('turn').hidden=true;$('here').hidden=true;hud(0);card(order[k],true);bells();burst(k>=14?170:80)}
function next(){if(k>=14){closeCard();return finish()}way=null;anchor=raw;back={};arrived=false;closeCard();k++;R=null;$('here').hidden=false;save();paint();setFollow(true);showWay=true;if(raw)guide();else hud(null)}
function goTo(i){way=null;anchor=raw;back={};k=order.indexOf(i);arrived=false;R=null;$('here').hidden=false;closeCard();$('sheet').close();save();paint();if(mode!='walk')walk();else{setFollow(true);showWay=true;if(raw)guide();else{hud(null);say('Finding you…');locate()}}}

/* ---------- card ---------- */
async function card(i,here){const s=STOPS[i],ours=await photo(i),foot=here||mode!='walk'?null:onFoot(i),walkBtn=here?`<button class="gold" data-a="next">${k>=14?'See our walk':'Next stop'}</button>`:mode=='fly'?'':`<button class="gold" data-a="goto">Take us here</button>`;
  $('card').innerHTML=`<div class="pic"><img alt="${esc(s.n)}" src="${ours||`img/${s.img}.jpg`}"><span class="tag">${ours?'Our photo':"What you'll see"}</span>${ours?'':`<a class="cred" target="_blank" rel="noopener" href="${esc(s.link||'#')}">Photo: ${esc(s.by||'')}</a>`}${mode=='fly'?'':'<button class="x" data-a="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'}</div>
  <div class="txt"><h2><span class="num">${i+1}</span>${esc(s.n)}</h2><p>${esc(s.s)}<br>${esc(s.a)}${foot?`<br><b>${fmt(foot)}, ${hm(foot)} on foot from here</b>`:''}</p><div class="know"><small>Good to know</small>${esc(s.tip)}</div>${mode=='fly'?'':`<div class="acts"><button class="ghost" data-a="photo">${ours?'New photo':'Our photo'}</button>${walkBtn}</div>`}</div>`;
  $('card').hidden=false;$('tools').hidden=true;$('card').onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a=='close')closeCard();if(a=='next')next();if(a=='goto')goTo(i);if(a=='photo'){picking={i,here};$('pick').value='';$('pick').click()}}}
function closeCard(){$('card').hidden=true;$('tools').hidden=mode!='walk';if(arrived&&mode=='walk'){$('here').hidden=false;$('here').textContent=k>=14?'Finish':'Next stop'}else $('here').textContent="We're here"}

/* ---------- our photos stay on this phone ---------- */
let picking=null,dbp;const mem={};
const db=()=>dbp??=new Promise((y,n)=>{const r=indexedDB.open('walk',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
async function photo(i){if(mem[i])return mem[i];try{const d=await db(),b=await new Promise(y=>{const r=d.transaction('p').objectStore('p').get(i);r.onsuccess=()=>y(r.result);r.onerror=()=>y()});return b?mem[i]=URL.createObjectURL(new Blob([b],{type:'image/jpeg'})):null}catch{return null}}
$('pick').onchange=async e=>{const f=e.target.files[0];if(!f||!picking)return;const{i,here}=picking;try{const m=await createImageBitmap(f),z=Math.min(1,1400/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=m.width*z;c.height=m.height*z;c.getContext('2d').drawImage(m,0,0,c.width,c.height);
  const b=await new Promise(y=>c.toBlob(y,'image/jpeg',.86));mem[i]=URL.createObjectURL(b);const d=await db(),buf=await b.arrayBuffer();await new Promise((y,n)=>{const t=d.transaction('p','readwrite');t.objectStore('p').put(buf,i);t.oncomplete=y;t.onerror=n})}catch{say('That photo could not be saved on this phone.');setTimeout(()=>say(''),4000)}
  card(i,here)};

/* ---------- screens ---------- */
function overview(){setFollow(false);const b=new maplibregl.LngLatBounds();STOPS.forEach(s=>b.extend(s.p));if(raw&&dist(raw,STOPS[7].p)<40000)b.extend(raw);map.setPadding({top:0,bottom:0,left:0,right:0});const c=map.cameraForBounds(b,{padding:{top:110,bottom:130,left:20,right:50},bearing:29});map.easeTo({...c,zoom:c.zoom+(raw&&dist(raw,STOPS[7].p)>2500?0:.4),pitch:32,duration:calm?0:1400})}
// metres on foot from us to a stop (null when no street network reaches us)
function onFoot(i){if(!raw)return null;const g=st.near(raw).d<=120?st:city;return g&&g.near(raw).d<=900?g.path(raw,STOPS[i].p).len:null}
function sheet(){const far=STOPS.map((s,i)=>raw?onFoot(i)??dist(raw,s.p):0),near=raw?STOPS.map((s,i)=>[far[i],i]).sort((a,b)=>a[0]-b[0])[0][1]:-1;
  $('sheet').innerHTML=`<h2 tabindex="-1" autofocus>Our 15 stops</h2><ol>${order.map(i=>{const s=STOPS[i];return`<li><button class="stop" data-i="${i}"><img alt="" src="${mem[i]||`img/${s.img}.jpg`}"><span><b>${s.i}. ${esc(s.n)}</b><small>${i==near?'Closest to you. ':''}${esc(s.s)}</small></span><em>${done.has(i)?'Seen':raw?fmt(far[i]):''}</em></button></li>`}).join('')}</ol>
  <p class="fine">Your position and photos stay on this phone. Opening times come from public listings checked on 24 December 2026.</p><button class="ghost" data-r>Reset the walk</button><button class="ghost" data-c>Close</button>`;$('sheet').showModal()}
$('sheet').onclick=e=>{if(e.target==$('sheet')||e.target.closest('[data-c]'))return $('sheet').close();const b=e.target.closest('[data-i]');if(b){$('sheet').close();return card(+b.dataset.i)}const r=e.target.closest('[data-r]');if(r){if(!r.dataset.ok){r.dataset.ok=1;r.textContent='Tap again to reset (photos are kept)';return}done.clear();k=0;arrived=false;R=null;save();location.reload()}};
async function finish(){save();const c=document.createElement('canvas'),W=1080,H=1920;c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#0b1024';x.fillRect(0,0,W,H);await document.fonts.ready;
  x.fillStyle='#fff';x.font='700 74px Poppins';x.fillText('The NYC Christmas',60,140);x.fillStyle='#ffc94d';x.fillText('Lights Walk',60,226);
  const g=20,w=(W-120-2*g)/3,h=276;for(let i=0;i<15;i++){const im=new Image();im.src=await photo(i)||`img/${STOPS[i].img}.jpg`;try{await im.decode()}catch{continue}const X=60+(i%3)*(w+g),Y=285+Math.floor(i/3)*(h+g),z=Math.max(w/im.width,h/im.height);x.save();x.beginPath();x.roundRect(X,Y,w,h,20);x.clip();x.globalAlpha=done.has(i)?1:.3;x.drawImage(im,X+(w-im.width*z)/2,Y+(h-im.height*z)/2,im.width*z,im.height*z);x.restore()}
  x.fillStyle='#fff';x.font='700 44px Poppins';x.fillText(done.size>=15?`${(total/1609.34).toFixed(1)} miles · 15 stops`:`${done.size} of 15 stops`,60,1838);x.fillStyle='#ffe3a1';x.font='400 32px Poppins';x.fillText(new Date().toLocaleDateString('en-US',{day:'numeric',month:'long',year:'numeric'})+' · New York',60,1886);
  $('end').innerHTML=`<h2 tabindex="-1" autofocus>What a walk${forWho?', '+esc(forWho):''}</h2>`;$('end').append(c);$('end').insertAdjacentHTML('beforeend','<button class="gold" data-s>Save our postcard</button><button class="ghost" data-c>Back to the map</button>');$('end').showModal();overview();
  $('end').onclick=async e=>{if(e.target.closest('[data-c]'))$('end').close();if(e.target.closest('[data-s]')){const b=await new Promise(y=>c.toBlob(y,'image/jpeg',.9)),f=new File([b],'lights-walk.jpg',{type:'image/jpeg'});if(navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click()}}}}

/* ---------- walking ---------- */
const awake=async()=>{try{if(mode=='walk'&&document.visibilityState=='visible')lock=await navigator.wakeLock?.request('screen')}catch{}};document.addEventListener('visibilitychange',()=>{awake();if(!document.hidden&&mode=='walk'){cam=null;if(Date.now()-raw_t>8000)locate()}});
function turnTo(v){compass=(v+(screen.orientation?.angle??window.orientation??0)+360)%360;if(Math.abs(angle(head,compass))>2)head=compass}
async function sensors(){try{const D=window.DeviceOrientationEvent;if(D?.requestPermission&&await D.requestPermission()!='granted')return;
  if(D&&'ondeviceorientationabsolute'in window)addEventListener('deviceorientationabsolute',e=>e.alpha!=null&&turnTo((360-e.alpha)%360));else addEventListener('deviceorientation',e=>e.webkitCompassHeading!=null&&e.webkitCompassAccuracy>=0&&turnTo(e.webkitCompassHeading))}catch{}}
function walk(){mode='walk';document.body.classList.add('walk');$('intro').hidden=true;$('hud').hidden=$('tools').hidden=false;$('here').textContent="We're here";setFollow(true);showWay=true;paint();hud(null);awake();
  if(watch==null){say('Finding you…');locate()}}
function locate(){if(!navigator.geolocation)return say('This browser cannot share your position.');if(watch!=null)navigator.geolocation.clearWatch(watch);
  const got=p=>{const c=p.coords;here([c.longitude,c.latitude],c.accuracy,c.speed>.7&&c.heading!=null&&!isNaN(c.heading)?c.heading:null,Date.now())};if(!raw)navigator.geolocation.getCurrentPosition(p=>{if(!raw)got(p)},()=>{},{enableHighAccuracy:false,maximumAge:120000,timeout:9000});
  watch=navigator.geolocation.watchPosition(got,e=>{if(raw&&e.code!=1)return;
    if(e.code==1){say('<b>Your location is blocked.</b> Close Safari completely, open our link again and tap Allow.<br>Still blocked? iPhone Settings, Privacy &amp; Security, Location Services, Safari Websites: choose While Using the App.<br><button data-retry>Try again</button>');overview()}else say('No GPS signal yet. Step into the open for a moment.')},{enableHighAccuracy:true,maximumAge:1000,timeout:20000})}
$('msg').onclick=e=>{if(e.target.closest('[data-retry]'))location.reload()};
let going=0;$('go').onclick=()=>{if(going||!st)return;going=1;if(done.size>=15){done.clear();k=0;save()}said={};if(k<14&&done.has(order[k])){k++;save()}chime();sensors();speak("Let's go");offline();$('go').textContent='Loading the city…';const w=setInterval(()=>{if(map?.getSource('now')){clearInterval(w);walk()}},60)};
$('fwd').onclick=$('rev').onclick=e=>{const v=e.currentTarget.id=='rev';if(v!=rev){rev=v;k=0;const o=rev?[...STOPS.keys()].reverse():[...STOPS.keys()];while(k<14&&done.has(o[k]))k++;save();plan()}};
$('here').onclick=()=>arrived?next():arrive();$('center').onclick=()=>{setFollow(true);if(!raw){say('Finding you…');locate()}};$('over').onclick=overview;$('list').onclick=sheet;$('voice').onclick=()=>{voice=!voice;store.set('voice',voice);voiceBtn();if(voice)speak('Voice on');else window.speechSynthesis?.cancel()};voiceBtn();

/* ---------- the flyover, like the video ---------- */
$('fly').onclick=()=>{if(!map.getSource('trail'))return;mode='fly';flying=1;document.body.classList.add('walk','fly');$('intro').hidden=true;$('hud').hidden=false;$('here').textContent='Stop';$('here').onclick=()=>location.reload();
  pos=STOPS[order[0]].p;arrow();let i=0,at=0,hold=calm?0:2300,t=performance.now(),b=brg(legs[0].line[0],legs[0].line.at(-1));card(order[0]);
  const f=n=>{const dt=Math.min(60,n-t);t=n;if(hold>0){hold-=dt;if(hold<=0){$('card').hidden=true;if(i>=14){mode='end';$('hud').hidden=true;overview();setTimeout(()=>location.reload(),6500);return}}}
    else{const l=legs[i],v=l.len/Math.max(1500,Math.min(3600,l.len*7));at+=dt*v;let m=at,j=0;while(j<l.line.length-2&&m>dist(l.line[j],l.line[j+1])){m-=dist(l.line[j],l.line[j+1]);j++}const A=l.line[j],B=l.line[j+1],q=Math.min(1,m/(dist(A,B)||1));pos=[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q];
      const h=brg(A,B);b=(b+angle(b,h)*Math.min(1,dt*.0042)+360)%360;me.setLngLat(pos).setRotation(h);you.setLngLat(pos);map.getSource('trail').setData(FC([...legs.slice(0,i).map(x=>line(x.line)),line([...l.line.slice(0,j+1),pos])]));
      if(at>=l.len){at=0;i++;hold=2000;card(order[i])}
      const w=(i>=14?total:legs[i].start+at);$('km').textContent=(w/1000).toFixed(1)+' km';$('fill').style.width=w/total*100+'%'}
    $('cnt').textContent=`Stop ${Math.min(15,i+1)} of 15`;map.jumpTo({center:pos,bearing:b,pitch:58,zoom:16,padding:{top:innerHeight*.3,bottom:0,left:0,right:0}});requestAnimationFrame(f)};requestAnimationFrame(f)};

/* ---------- light snow ---------- */
let sparks=[];function burst(n){if(calm)return;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=2+Math.random()*9;sparks.push({x:innerWidth/2,y:innerHeight*.42,u:Math.cos(a)*v,v:Math.sin(a)*v-4,l:1,c:['#ffc94d','#fff0c4','#ff4a4a','#2ee06a'][i%4],r:1.5+Math.random()*3})}}
if(!calm){const c=$('snow'),x=c.getContext('2d');let F=[],q=0,w=0,h=0;const z=()=>{w=innerWidth;h=innerHeight;const d=Math.min(2,devicePixelRatio);c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);F=Array.from({length:46},()=>[Math.random()*w,Math.random()*h,.6+Math.random()*1.5])};z();addEventListener('resize',z);
  const s=n=>{requestAnimationFrame(s);const dt=n-q;if(dt<(sparks.length?14:32))return;q=n;const m=Math.min(3,dt/33);x.clearRect(0,0,w,h);x.fillStyle='#ffffff8c';x.beginPath();for(const f of F){f[1]+=f[2]*.7*m;f[0]+=Math.sin(f[1]/45+f[2]*9)*.3*m;if(f[1]>h){f[1]=-4;f[0]=Math.random()*w}x.moveTo(f[0]+f[2],f[1]);x.arc(f[0],f[1],f[2],0,7)}x.fill();
    if(sparks.length){for(const p of sparks){p.x+=p.u*2*m;p.y+=p.v*2*m;p.v+=.42*m;p.u*=.985;p.l-=.022*m;x.globalAlpha=Math.max(0,p.l);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}x.globalAlpha=1;sparks=sparks.filter(p=>p.l>0)}};requestAnimationFrame(s)}
// Optional dedication kept in the link only (#Name): it is never sent to the server
const forWho=(()=>{try{const h=decodeURIComponent(location.hash.slice(1)).trim().slice(0,24);if(h)store.set('who',h);return h||store.get('who','')}catch{return''}})();
addEventListener('hashchange',()=>location.reload());
if(forWho){document.querySelector('link[rel=manifest]')?.remove();if(!location.hash)history.replaceState(null,'','#'+encodeURIComponent(forWho));const e=document.querySelector('#title p');e.lastChild.textContent=` New York, for ${forWho}`}

const again=(u,n=5)=>fetch(u).then(r=>{if(!r.ok)throw r;return r.json()}).catch(e=>n?new Promise(r=>setTimeout(r,1200)).then(()=>again(u,n-1)):Promise.reject(e));
again('data/streets.json').then(j=>{st=new Streets(j);plan();setup();again('data/city.json').then(c=>{city=new Streets(c)}).catch(()=>cityFail=true).finally(()=>{if(raw&&mode=='walk')guide()})}).catch(()=>{$('sum').textContent='The map could not load. Check your connection and reload.'});
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
