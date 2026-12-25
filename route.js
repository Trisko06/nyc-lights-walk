// Walking directions computed on the phone, on the real street network (OpenStreetMap). No position leaves the device.
const KX=111320*Math.cos(40.758*Math.PI/180),KY=110950;
const dist=(a,b)=>Math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY);
const brg=(a,b)=>(Math.atan2((b[0]-a[0])*KX,(b[1]-a[1])*KY)*180/Math.PI+360)%360;
const angle=(a,b)=>((b-a+540)%360)-180;
function onSeg(p,a,b){const x=(b[0]-a[0])*KX,y=(b[1]-a[1])*KY,l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*KX*x+(p[1]-a[1])*KY*y)/l)):0,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return{q,t,d:dist(p,q)}}
function onLine(p,L){let best={d:1/0},run=0;for(let i=0;i<L.length-1;i++){const s=onSeg(p,L[i],L[i+1]),l=dist(L[i],L[i+1]);if(s.d<best.d)best={...s,i,at:run+l*s.t};run+=l}best.len=run;return best}
class Streets{
  constructor(j){this.P=[];
    if(j.delta){let x=0,y=0,a=0;const e=[];for(let i=0;i<j.n.length;i+=2){x+=j.n[i];y+=j.n[i+1];this.P.push([x/1e5,y/1e5])}for(let i=0;i<j.e.length;i+=3){a+=j.e[i];e.push(a,a+j.e[i+1],j.e[i+2])}j={n:[],e,s:j.s}}
    for(let i=0;i<j.n.length;i+=2)this.P.push([j.n[i],j.n[i+1]]);this.E=[];this.A=this.P.map(()=>[]);this.S=j.s;
    for(let i=0;i<j.e.length;i+=3){const[a,b,s]=j.e.slice(i,i+3),d=dist(this.P[a],this.P[b]),w=d*(/Central Park South|Channel/.test(j.s[s])?.8:1);this.E.push([a,b,s]);this.A[a].push([b,w,s]);this.A[b].push([a,w,s])}}
  near(p){let r={d:1/0};for(const[a,b,s]of this.E){const A=this.P[a];if(Math.abs(A[0]-p[0])>.02||Math.abs(A[1]-p[1])>.016)continue;const q=onSeg(p,A,this.P[b]);if(q.d<r.d)r={...q,a,b,s}}return r}
  // returns {line,len,names}: names[i] is the street of segment i
  path(from,to){const S=this.near(from),T=this.near(to);
    if(S.a===T.a&&S.b===T.b)return this.pack([S.q,T.q],[S.s]);
    const D=new Map(),prev=new Map(),H=[],push=(c,n)=>{H.push([c,n]);let i=H.length-1;while(i){const k=(i-1)>>1;if(H[k][0]<=H[i][0])break;[H[k],H[i]]=[H[i],H[k]];i=k}},
    pop=()=>{const r=H[0],e=H.pop();if(H.length){H[0]=e;let i=0;for(;;){let k=2*i+1;if(k>=H.length)break;if(k+1<H.length&&H[k+1][0]<H[k][0])k++;if(H[i][0]<=H[k][0])break;[H[k],H[i]]=[H[i],H[k]];i=k}}return r};
    for(const n of[S.a,S.b]){const c=dist(S.q,this.P[n]);D.set(n,c);push(c,n)}
    const end=new Map([T.a,T.b].map(n=>[n,dist(T.q,this.P[n])]));let best=1/0,last=null;
    while(H.length){const[c,u]=pop();if(c>=best)break;if(c>D.get(u))continue;if(end.has(u)&&c+end.get(u)<best){best=c+end.get(u);last=u}
      for(const[v,w,s]of this.A[u])if(c+w<(D.get(v)??1/0)){D.set(v,c+w);prev.set(v,[u,s]);push(c+w,v)}}
    const L=[T.q],N=[T.s];let u=last;while(u!=null){L.push(this.P[u]);const p=prev.get(u);N.push(p?p[1]:S.s);u=p?p[0]:null}L.push(S.q);return this.pack(L.reverse(),N.reverse())}
  pack(L,N){const l=[L[0]],n=[];for(let i=1;i<L.length;i++)if(dist(L[i],l.at(-1))>.3){l.push(L[i]);n.push(this.S[N[i-1]]||'')}if(l.length<2){l.push(L.at(-1));n.push('')}
    let len=0;for(let i=1;i<l.length;i++)len+=dist(l[i-1],l[i]);return{line:l,names:n,len}}
}
// Next real turn from a position "at" metres along the path (small bends in the street are ignored)
function nextTurn(R,at){let run=0;const L=R.line,ahead=(i,m)=>{let k=i;while(k<L.length-1&&dist(L[i],L[k])<m)k++;return L[k]},back=(i,m)=>{let k=i;while(k>0&&dist(L[i],L[k])<m)k--;return L[k]};
  for(let i=1;i<L.length-1;i++){run+=dist(L[i-1],L[i]);if(run<at+4)continue;const d=angle(brg(back(i,14),L[i]),brg(L[i],ahead(i,14)));if(Math.abs(d)>48){let k=i,m=0;for(let q;k<R.names.length-1&&(m+(q=dist(L[k],L[k+1]))<16||!R.names[k]);k++)m+=q;const on=R.names[k];let j=i-1,b=0,same=false;while(on&&j>=0&&b<32&&!same){same=R.names[j]===on;b+=dist(L[j],L[j+1]);j--}if(same)continue;return{in:run-at,dir:d<0?'left':'right',on}}}return null}
if(typeof module!='undefined')module.exports={Streets,nextTurn,dist,brg,onLine,angle};
