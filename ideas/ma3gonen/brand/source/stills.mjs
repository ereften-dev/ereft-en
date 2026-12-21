import {run} from './lib.mjs';
const J={
'logo.png':[2000,960,"LC(ctx,1000,590,.47)"],
'avatar.png':[1080,1080,"slab(ctx,W,H,C.teal);lump(ctx,540,580,390)"],
'mascot.png':[1000,1000,"lump(ctx,500,500,340)"],
'title-card.png':[1080,1920,"slab(ctx,W,H,'#7A2B3F');LC(ctx,540,430,.155);ctext(ctx,'سكان النيش',540,900,182,C.pink,{seed:12});ctext(ctx,'الضيوف جم!',540,1130,130,C.cream,{seed:15});lump(ctx,540,1480,170,{look:[0,-.8]})"],
'end-card.png':[1080,1920,"slab(ctx,W,H,C.teal);ctext(ctx,'النيش عندكم اتفتح',540,470,118,C.cream,{seed:9});ctext(ctx,'آخر مرة إمتى؟',540,640,150,C.yellow,{seed:10});lump(ctx,540,1000,230,{look:[0,.8]});LC(ctx,540,1500,.185)"],
'youtube-banner.png':[2560,1440,"slab(ctx,W,H,C.teal);LC(ctx,1390,735,.19);text(ctx,'حكايات من طينة تانية',1390,868,48,C.cream);lump(ctx,880,715,100,{look:[.8,0]})"],
'subtitle-sample.png':[1080,1920,`slab(ctx,W,H,'#4A3A34');LC(ctx,800,230,.095);lump(ctx,540,900,300,{look:[0,-.4]});
 const sub=(n,c,t,y)=>{text(ctx,n,540,y-88,46,c,{stroke:C.ink});text(ctx,t,540,y,72,C.cream,{stroke:C.ink})};sub('عجينة',C.orange,'أنا أصل الحكاية كلها!',1420)`]};
await run(Object.entries(J).map(([n,v])=>[n,...v]));
