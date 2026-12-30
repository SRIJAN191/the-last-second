// Isolated scene benchmark. This bundle is never part of index.html.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const code = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {createView} from './src/view';
import {Physics} from './src/physics';
import {Puzzle} from './src/puzzle';
import R from '@dimforge/rapier3d-compat';
window.measure=async()=>{
 const start=performance.now();
 const [view]=await Promise.all([createView(),R.init()]);
 const built=Math.round(performance.now()-start),r=view.quality.renderer,gl=r.getContext();
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 console.log(JSON.stringify({built,device}));
 r.info.autoReset=false;
 const seen=new Set();let bytes=0,texels=0;
 const draw=r.render.bind(r);
 r.render=(scene,camera)=>{
  if(!seen.size)scene.traverse(o=>{
    if(o.geometry&&!seen.has(o.geometry)){
      seen.add(o.geometry);
      for(const a of Object.values(o.geometry.attributes))bytes+=a.array.byteLength;
      bytes+=o.geometry.index?.array.byteLength||0;
    }
    const m=o.material;
    for(const t of [m?.map,m?.bumpMap,m?.alphaMap]){
      if(t&&t.image&&!seen.has(t)){
        seen.add(t);texels+=t.image.width*t.image.height;
      }
    }
  });
  draw(scene,camera);
 };
 const pixel=new Uint8Array(4);
 for(const [stage,z] of [[1,3.4],[2,20],[2,3.5],[3,3.4],[4,2],[5,3.4]]){
   const puzzle=new Puzzle(stage),physics=new Physics(stage);
   view.pose(0,z,-.081,0,stage);
   for(let i=0;i<2;i++){
     r.info.reset(); const t=performance.now();
     view.render(puzzle,physics,i,false);
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     const m=r.info.render;
     console.log(JSON.stringify({stage,z,pass:i?'repeat':'entry',ms:Math.round(performance.now()-t),calls:m.calls,triangles:m.triangles,programs:r.info.programs.length,bytes,texels}));
   }
   physics.dispose();
 }
 view.dispose();
};`,
  },
  loader: { '.jpg': 'dataurl', '.webp': 'dataurl' },
  bundle: true,
  write: false,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  p.on('console', (m) => {
    if (m.text().startsWith('{')) console.log(m.text());
    if (m.type() === 'error') console.error(m.text());
  });
  await p.setContent('<canvas></canvas>');
  await p.addScriptTag({ content: code.outputFiles[0].text });
  await p.evaluate(() => window.measure());
} finally {
  await browser.close();
}
