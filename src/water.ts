import * as T from 'three';
// A continuous translucent falling sheet. The material clock advances only
// with water credit. At rest the entire waveform is retained.
export function cascade(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  yaw = 0,
) {
  const time = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { t: time },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `uniform float t; varying vec2 st; varying float r;
    void main(){st=vec2(uv.x,1.-uv.y);
      vec3 p=position;float u=st.x,v=st.y;
      r=sin(27.*u+4.*v-t*3.)*.38+sin(u*65.+v*9.-t*7.)*.23+sin(u*12.-v*4.+t*3.)*.39;
      p.z+=.058*r+(.09+.02*r)*sin(v*2.)+.04*v;
      p.x*=1.-.24*sin(v*3.1)+v*r*.23;p.x+=.049*sin(v*8.+r*3.-t*6.);
      p.y+=.023*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float t; varying vec2 st; varying float r;
    void main(){
      float v=st.y;
      float u=st.x+.014*sin(v*24.+r*4.-t*9.)+.014*v*sin(18.*r+v*35.-t*15.);
      float q=sqrt(v+.07)*19.-t*9.;
      float a=sin(u*44.+r*1.7+q*.35)*.25+sin(u*120.+q*.47+r)*.12+.41+.32*r;
      float edge=1.-smoothstep(.0,.19,min(st.x,1.-st.x));
      float foam=smoothstep(.74,1.,v+r*.115)+.42*smoothstep(.83,1.,sin(q+16.*u)*.5+.5);
      vec3 col=mix(vec3(.155,.364,.432),vec3(.69,.862,.91),a);
      col+=vec3(.37,.33,.30)*(edge+foam+smoothstep(.72,.93,a));
      float strand=sin(u*104.+r*3.+q*.44)+.43*sin(u*318.+q*.65);
      float mist=smoothstep(.76,1.,v);
      float broken=smoothstep(-.91,.4,strand+.3*r-v*.34);
      col=mix(col*.87,vec3(.91,.98,1.),mist*.82+.48*smoothstep(.88,1.48,strand));
      float alpha=.24+.39*broken+.26*foam-.13*edge;
      col=mix(col,vec3(.95,.98,1.),smoothstep(.31,.86,foam)*.63);
      gl_FragColor=vec4(col,alpha*(1.-.52*edge));}`,
  });
  material.forceSinglePass = true;
  const sheet = new T.Mesh(new T.PlaneGeometry(width, height, 24, 26), material);
  sheet.position.set(x, y - height / 2, z);
  sheet.rotation.y = yaw;
  parent.add(sheet);
  return (seconds: number) => (time.value = seconds);
}
