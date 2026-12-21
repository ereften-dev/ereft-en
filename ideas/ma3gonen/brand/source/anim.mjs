import {run} from './lib.mjs';
await run([['intro',1080,1920,`
const mk=(w,h,f)=>{const c=new OffscreenCanvas(w,h);f(c.getContext('2d'));return c};
const bg=mk(W,H,c=>slab(c,W,H,C.teal));
const L=[[0,.3],[-.9,0],[.9,0]].map((l,i)=>mk(800,800,c=>lump(c,400,420,240,{look:l,seed:i*100})));
const G=[0,100,200].map((q,i)=>mk(1080,700,c=>LC(c,540,440,.235,{seed:q,l1:i==2?[0,.6]:undefined,l2:i==2?[0,.6]:undefined})));
const T=[[0,-250,.88,1.18],[0,150,.86,1.22],[0,560,.84,1.26],[0,900,.86,1.2],[0,1010,1.34,.62],[0,945,.9,1.13],[0,965,1.05,.94],[0,960,1,1],[1,960,1,1],[1,960,1,1.02],[1,960,1,1],[2,960,1,1],[2,960,1,1.02],[2,960,1,1],[0,985,1.16,.8],[0,1015,1.5,.5],[0,1040,2.0,.26]];
const S=[[1.0,.35],[.94,1.28],[1.08,.9],[.98,1.04],[1,1]];
var FR=[];for(let f=0;f<32;f++){ctx.drawImage(bg,0,0);if(f<T.length){const [i,y,a,b]=T[f];ctx.save();ctx.translate(540,y+200);ctx.scale(a,b);ctx.drawImage(L[i],-400,-620);ctx.restore()}else{const k=f-T.length,[a,b]=S[Math.min(k,4)],i=k<9?(k>>1)%2:2;ctx.save();ctx.translate(540,1070);ctx.scale(a,b);ctx.drawImage(G[i],-540,-540);ctx.restore()}FR.push(cv.toDataURL('image/jpeg',.94))}`]]);
