// Measure the true sequence of render passes without modifying the shipped game.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const js = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {createView} from './src/view';
import {Physics} from './src/physics';
import {Puzzle} from './src/puzzle';
import R from '@dimforge/rapier3d-compat';
window.run=async(skip)=>{
 const start=performance.now();
 const [view]=await Promise.all([createView(),R.init()]);
 const r=view.quality.renderer,gl=r.getContext(),pixel=new Uint8Array(4);
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 const round=x=>+x.toFixed(1);
 const init=round(performance.now()-start);
 const a=new Puzzle(1),b=new Puzzle(2,2),pa=new Physics(1),pb=new Physics(2);
 let links=0;
 const link=gl.linkProgram.bind(gl);
 gl.linkProgram=(program)=>{links++;return link(program)};
 const result=[];
 function log(name,start,submit){
 const x=r.info.render;
 result.push({name,ms:round(performance.now()-start),submit:round(submit),links,calls:x.calls,tri:x.triangles,programs:r.info.programs.length});
 links=0;
 }
 function shot(name,g,phys,z,title=false,film=0){
 view.pose(0,z,-.081,0,g.stage);
 const t=performance.now();
 view.render(g,phys,0,title,film,film>0);
 const cost=performance.now()-t;
 sync();log(name,t,cost);
 }
 if(view.prepareVillage){
 const t=performance.now();await view.prepareVillage();
 const cost=performance.now()-t;sync(); log('prepare',t,cost);
 }
 shot('title',a,pa,3.4,true);
 if(!skip){shot('spring',a,pa,3.4,false,1.4);shot('clock',a,pa,3.4,false,4.8);}
 shot('chamber',a,pa,3.4);
 a.time.extract();a.time.transfer(6);
 for(let i=0;i<180;i++)a.time.tick();
 shot('door',a,pa,-2);
 shot('lane',b,pb,20);shot('repeat',b,pb,20);
 shot('court',b,pb,3.5);
 pa.dispose();pb.dispose();view.dispose();
 return {skip,init,result};
};`,
  },
  bundle: true,
  loader: { '.jpg': 'dataurl' },
  write: false,
});
for (const skip of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text());
    });
    await page.setContent('<canvas></canvas>');
    await page.addScriptTag({ content: js.outputFiles[0].text });
    console.log(JSON.stringify(await page.evaluate((s) => window.run(s), skip)));
  } finally {
    await browser.close();
  }
}
