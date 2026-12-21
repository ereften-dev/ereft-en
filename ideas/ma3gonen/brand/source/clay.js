// Small clay renderer: turns flat shapes into soft lit clay on a 2D canvas.
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
function vnoise(seed){const r=new Float32Array(65536);let s=seed*7919+13;for(let i=0;i<65536;i++){s=(s*1103515245+12345)&0x7fffffff;r[i]=s/0x7fffffff*2-1}
 return (x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),a=(i,j)=>r[((X+i)&255)+(((Y+j)&255)<<8)];return (a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v}}
function blur(a,w,h,r){r=Math.max(1,Math.round(r));const t=new Float32Array(a.length),n=2*r+1;for(let p=0;p<2;p++){
 for(let y=0;y<h;y++){let s=0,o=y*w;for(let i=-r;i<=r;i++)s+=a[o+Math.min(w-1,Math.max(0,i))];for(let x=0;x<w;x++){t[o+x]=s/n;s+=a[o+Math.min(w-1,x+r+1)]-a[o+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=t[Math.min(h-1,Math.max(0,i))*w+x];for(let y=0;y<h;y++){a[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}}return a}
function edt(m,w,h){const I=1e12,g=new Float64Array(w*h),n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
 for(let i=0;i<w*h;i++)g[i]=m[i]>.5?I:0;
 const go=(o,st,N)=>{for(let i=0;i<N;i++)f[i]=g[o+i*st];let k=0;v[0]=0;z[0]=-I;z[1]=I;for(let q=1;q<N;q++){let s;do{s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=I}k=0;for(let q=0;q<N;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+f[v[k]]}for(let i=0;i<N;i++)g[o+i*st]=d[i]};
 for(let x=0;x<w;x++)go(x,w,h);for(let y=0;y<h;y++)go(y*w,1,w);const r=new Float32Array(w*h);for(let i=0;i<w*h;i++)r[i]=Math.sqrt(g[i]);return r}
// draw(c): fills the shape in white on c. o: {color,R,seed,rough,prints,shadow,gloss,box}
function clay(ctx,draw,o){const [bx,by,w,h]=o.box.map(Math.round),R=o.R,N=vnoise(o.seed||1),rough=o.rough??1;
 const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.translate(-bx,-by);x.fillStyle=x.strokeStyle='#fff';draw(x);const src=x.getImageData(0,0,w,h).data,A=new Float32Array(w*h),wob=(o.wobble??.05)*R,sc=1/(R*1.1);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=i+N(i*sc,j*sc)*wob,Y=j+N(i*sc+50,j*sc+90)*wob,x0=Math.floor(X),y0=Math.floor(Y),f=X-x0,g=Y-y0,s=(a,b)=>a<0||b<0||a>=w||b>=h?0:src[(b*w+a)*4+3]/255;A[j*w+i]=(s(x0,y0)*(1-f)+s(x0+1,y0)*f)*(1-g)+(s(x0,y0+1)*(1-f)+s(x0+1,y0+1)*f)*g}
 const D=edt(A,w,h),H=new Float32Array(w*h);for(let i=0;i<w*h;i++){const t=1-Math.min(D[i]/R,1);H[i]=R*Math.sqrt(Math.max(0,1-t*t))*(o.puff??.8)}blur(H,w,h,R*.09);
 const pr=o.prints||[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;if(!A[k])continue;let b=N(i/R*1.3,j/R*1.3)*R*.05+N(i/R*4+9,j/R*4)*R*.012+N(i/R*14,j/R*14+5)*R*.003;
  for(const [px,py,pr_,an] of pr){let u=i+bx-px,v=j+by-py;const C=Math.cos(an),S=Math.sin(an),a=(u*C+v*S)/pr_,q=(-u*S+v*C)/(pr_*1.35),r2=a*a+q*q;if(r2<1){const e=(1-r2),rr=Math.hypot(a*1.1,(q+.25)*.8+.12*Math.sin(a*3));b+=-R*.05*e*Math.min(1,pr_/R)+Math.sin(rr*46+N(a*2,q*2)*1.6)*R*.009*Math.min(1,e*2.2)}}
  H[k]+=b*rough}
 // shadow under the part
 if(o.shadow!==0){const s=Float32Array.from(A),r=R*.32;blur(s,w,h,r);const dx=Math.round(R*.16),dy=Math.round(R*.34),im=new ImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=i-dx,b=j-dy;if(a>=0&&b>=0)im.data[(j*w+i)*4+3]=255*s[b*w+a]*(o.shadow??.45);im.data[(j*w+i)*4]=12;im.data[(j*w+i)*4+1]=18;im.data[(j*w+i)*4+2]=30}
  const t=new OffscreenCanvas(w,h);t.getContext('2d').putImageData(im,0,0);ctx.drawImage(t,bx,by)}
 const col=hex(o.color),im=new ImageData(w,h),L=[-.46,-.62,.64],gl=o.gloss??.22,e=Math.max(1,Math.round(R*.02));
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;if(A[k]<=0)continue;const hx=(H[j*w+Math.min(w-1,i+e)]-H[j*w+Math.max(0,i-e)])/(2*e),hy=(H[Math.min(h-1,j+e)*w+i]-H[Math.max(0,j-e)*w+i])/(2*e),l=1/Math.hypot(hx,hy,1),nx=-hx*l,ny=-hy*l,nz=l;
  const d=nx*L[0]+ny*L[1]+nz*L[2],wr=Math.max(0,(d+.35)/1.35),fill=Math.max(0,nx*.7+ny*.3+nz*.3)*.14,hz=L[2]+1,hl=Math.hypot(L[0],L[1],hz),sp=Math.pow(Math.max(0,(nx*L[0]+ny*L[1]+nz*hz)/hl),o.shine??26)*gl,li=.30+.86*wr+fill;
  for(let q=0;q<3;q++){let v=Math.pow(col[q],1+.45*Math.max(0,1-li))*li;v=v>1?1:v;v+=sp*(1-v)*[1,.96,.88][q];im.data[k*4+q]=255*Math.min(1,v)}im.data[k*4+3]=255*Math.min(1,A[k])}
 const t=new OffscreenCanvas(w,h);t.getContext('2d').putImageData(im,0,0);ctx.drawImage(t,bx,by)}
const circ=(x,y,rx,ry=rx,a=0)=>c=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,7);c.fill()};
// one eye: white ball, pupil, glint, brow. look = [-1..1,-1..1], tilt = brow angle
function eye(ctx,x,y,r,o={}){const [lx,ly]=o.look||[0,0],b=r*2.3,s=o.seed||3;
 clay(ctx,circ(x,y,r,r*1.04),{color:'#FFF6E4',R:r*.95,box:[x-b,y-b,2*b,2*b],seed:s,rough:.45,wobble:.03,gloss:.3});
 const px=x+lx*r*.36,py=y+ly*r*.36,p=r*.5;clay(ctx,circ(px,py,p),{color:'#2B1A1F',R:p*.8,box:[px-b/2,py-b/2,b,b],seed:s+1,rough:.4,shadow:.2,gloss:.35});
 clay(ctx,circ(px-p*.34,py-p*.38,p*.26),{color:'#FFFFFF',R:p*.3,box:[px-p,py-p,2*p,2*p],shadow:0,rough:0});
 if(o.brow!==false){const t=o.tilt||0,w=r*1.05,yy=y-r*(o.lift||1.42),bx=x-r*1.9;clay(ctx,c=>{c.save();c.translate(x,yy);c.rotate(t);c.lineCap='round';c.lineWidth=r*.46;c.beginPath();c.moveTo(-w*.72,r*.1);c.quadraticCurveTo(0,-r*.32,w*.72,r*.1);c.stroke();c.restore()},{color:o.browColor||'#2B1A1F',R:r*.24,box:[bx,yy-r*1.5,r*3.8,r*3],seed:s+2,rough:.8})}}
function slab(ctx,W,H,color,seed=5){ // rolled clay background
 const N=vnoise(seed),q=2,w=Math.ceil(W/q)+2,h=Math.ceil(H/q)+2,Z=new Float32Array(w*h),c=hex(color),u=Math.min(W,H)/q;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)Z[j*w+i]=N(i/u*4.5,j/u*4.5)*u*.018+N(i/u*13,j/u*13+7)*u*.004+N(i/u*60,j/u*60)*u*.00055;
 const im=new ImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,hx=Z[j*w+Math.min(w-1,i+1)]-Z[j*w+Math.max(0,i-1)],hy=Z[Math.min(h-1,j+1)*w+i]-Z[Math.max(0,j-1)*w+i],l=1/Math.hypot(hx/2,hy/2,1);let s=.84+.62*((hx/2*.46+hy/2*.62)*l+.64*l-.4);const v=Math.hypot(i/w-.45,j/h-.42);s*=1.06-.42*v*v;for(let a=0;a<3;a++)im.data[k*4+a]=255*Math.min(1,c[a]*s);im.data[k*4+3]=255}
 const t=new OffscreenCanvas(w,h);t.getContext('2d').putImageData(im,0,0);ctx.imageSmoothingQuality='high';ctx.drawImage(t,0,0,W+2*q,H+2*q)}
const C={teal:'#12666B',orange:'#FF7434',yellow:'#FFC233',pink:'#FF8FA6',cream:'#FFF1DA',ink:'#2B1A1F'};
// logo: s = px per font unit, (x,y) = left end of the baseline
function logo(ctx,x,y,s,o={}){const q=o.seed||0;const T=p=>c=>{const P=new Path2D();P.addPath(new Path2D(p),new DOMMatrix([s,0,0,-s,x,y]));c.fill(P)};
 const X=u=>x+u*s,Y=u=>y-u*s;
 clay(ctx,T(LOGO.body),{color:o.color||C.orange,R:78*s,box:[X(-90),Y(620),4060*s,1010*s],seed:4+q,wobble:.09,prints:[[X(3560),Y(330),80*s,.5],[X(2300),Y(130),72*s,-.5],[X(330),Y(-170),66*s,1.3],[X(1660),Y(80),50*s,.2]]});
 const dot=(u,v,r,col,sd)=>clay(ctx,circ(X(u),Y(v),r*s),{color:col,R:r*.9*s,box:[X(u-r*2.2),Y(v+r*2.2),r*4.4*s,r*4.4*s],seed:sd,wobble:.1});
 dot(2235,-150,92,C.pink,7);dot(816,-150,84,C.yellow,8);dot(1024,-150,84,C.yellow,9);
 eye(ctx,X(1262),Y(640),142*s,{look:o.l1||[-.75,.35],tilt:-.14,seed:11,browColor:o.brow||C.ink});
 eye(ctx,X(318),Y(462),142*s,{look:o.l2||[.75,-.3],tilt:.2,seed:14,browColor:o.brow||C.ink})}
// mascot "عجينة": centre x,y and size r
function lump(ctx,x,y,r,o={}){const q=o.seed||0;clay(ctx,c=>{c.save();c.translate(x,y);c.scale(r,r);c.beginPath();c.moveTo(-1.0,.42);c.bezierCurveTo(-1.12,-.1,-1.02,-.72,-.62,-.90);c.bezierCurveTo(-.30,-1.03,-.12,-.80,.10,-.80);c.bezierCurveTo(.30,-.80,.42,-1.08,.70,-.94);c.bezierCurveTo(1.06,-.74,1.10,-.02,1.0,.44);c.bezierCurveTo(.88,.92,-.84,.94,-1.0,.42);c.fill();c.restore()},{color:o.color||C.orange,R:r*.52,puff:.85,box:[x-r*1.35,y-r*1.45,r*2.8,r*2.75],seed:21+q,wobble:.05,prints:[[x+r*.56,y+r*.45,r*.17,.6]]});
 const e=r*.31;eye(ctx,x-r*.36,y-r*.14,e,{look:o.look||[.35,-.15],tilt:o.t1??-.12,lift:1.5,seed:31});eye(ctx,x+r*.36,y-r*.14,e*1.08,{look:o.look||[.35,-.15],tilt:o.t2??.3,lift:1.72,seed:35})}

function ctext(ctx,t,cx,y,size,color,o={}){const c=new OffscreenCanvas(9,9).getContext('2d');const F='800 '+size+'px Baloo';c.font=F;const w=c.measureText(t).width;clay(ctx,k=>{k.font=F;k.direction='rtl';k.textAlign='center';k.fillText(t,cx,y)},{color,R:size*.085,seed:o.seed||6,wobble:.12,box:[cx-w/2-size*.3,y-size*1.15,w+size*.6,size*1.85]})}
function text(ctx,t,cx,y,size,color,o={}){ctx.font=(o.w||800)+' '+size+'px Baloo';ctx.direction='rtl';ctx.textAlign=o.al||'center';if(o.stroke){ctx.lineJoin='round';ctx.lineWidth=size*.26;ctx.strokeStyle=o.stroke;ctx.strokeText(t,cx,y)}ctx.fillStyle=color;ctx.fillText(t,cx,y)}
const LC=(ctx,cx,y,s,o)=>logo(ctx,cx-1910*s,y,s,o); // centred logo
