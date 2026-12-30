import * as T from 'three';
// A short screen-space refraction pulse. Copy color only while a pulse is visible.
export function ripple(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let texture: T.FramebufferTexture | undefined;
  const size = new T.Vector2();
  const uniforms = {
    image: { value: null as T.Texture | null },
    center: { value: new T.Vector2() },
    phase: { value: 1 },
    kind: { value: 0 },
    aspect: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D image;uniform vec2 center;uniform float phase,aspect,kind;varying vec2 v;
    void main(){
      vec2 scale=vec2(aspect,1.);vec2 delta=(v-center)*scale;
      float radius=length(delta);
      float u=kind>.5?1.-phase:phase;
      float envelope=sin(phase*3.141593);
      float edge=radius-(.048+.225*u);
      if(abs(edge)>.081){gl_FragColor=texture2D(image,v);return;}
      float pulse=exp(-edge*edge*1580.)*envelope;
      vec2 dir=delta/(.001+radius)/scale;
      vec2 offset=dir*sin(121.*edge)*pulse*.009;
      vec3 color=texture2D(image,v+offset).rgb;
      if(abs(edge)<.066){
        float a=atan(delta.y,delta.x)+u*.28;
        float tick=smoothstep(.89,.999,cos(a*60.));
        float major=smoothstep(.98,.999,cos(a*12.));
        float rim=exp(-abs(edge)*620.)+.33*exp(-abs(edge+.014)*780.);
        float sweep=smoothstep(.72,1.,cos(a*3.-phase*5.));
        float filigree=rim*(.74+.65*sweep)+tick*.66*step(0.,edge)*step(edge,.006+.015*major);
        vec3 tint=kind<-.5?vec3(.56,.86,1.):vec3(1.,.67,.26);
        color+=tint*(.16*pulse+filigree*envelope*.76);
      }
      gl_FragColor=vec4(color,1.);
    }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  scene.add(quad);
  let start = -10;
  return {
    fire(now: number, x = 0.5, y = 0.5, kind = 0) {
      uniforms.kind.value = kind;
      start = now;
      uniforms.center.value.set(x, y);
    },
    reset() {
      start = -10;
    },
    draw(now: number) {
      const phase = (now - start) / (uniforms.kind.value < 0 ? 0.44 : 0.63);
      if (phase < 0 || phase >= 1) return;
      renderer.getDrawingBufferSize(size);
      if (!texture || texture.image.width !== size.x || texture.image.height !== size.y) {
        texture?.dispose();
        texture = new T.FramebufferTexture(size.x, size.y);
        uniforms.image.value = texture;
      }
      uniforms.phase.value = phase;
      uniforms.aspect.value = size.x / size.y;
      // Bound fragment work to the advancing dial. Scissors use CSS pixels.
      const radius = (0.135 + 0.225 * (uniforms.kind.value > 0.5 ? 1 - phase : phase)) * size.y;
      const x = uniforms.center.value.x * size.x,
        y = uniforms.center.value.y * size.y;
      if (x + radius < 0 || y + radius < 0 || x - radius > size.x || y - radius > size.y) return;
      renderer.copyFramebufferToTexture(texture);
      const ratio = renderer.getPixelRatio();
      renderer.setScissor(
        (x - radius) / ratio,
        (y - radius) / ratio,
        (2 * radius) / ratio,
        (2 * radius) / ratio,
      );
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
    },
    dispose() {
      material.dispose();
      quad.geometry.dispose();
      texture?.dispose();
    },
  };
}
