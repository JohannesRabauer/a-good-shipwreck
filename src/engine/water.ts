import * as THREE from 'three';
import type { Sky } from './sky';
import type { Terrain } from './terrain';

export class Water {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 0 to 1: how much spilled purple dye stains the surf near `dyeAt`. */
  dye = { value: 1 };
  storm = { value: 0 };
  constructor(scene: THREE.Scene, private sky: Sky, terrain: Terrain, dyeAt: THREE.Vector2) {
    const geo = new THREE.PlaneGeometry(1400, 1400, 1, 1); geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        time: { value: 0 }, sea: { value: sky.c.sea }, deep: { value: sky.c.seaDeep }, horizon: { value: sky.c.horizon }, top: { value: sky.c.top },
        sunCol: { value: sky.c.sun }, sunDir: { value: sky.sunDir }, sunPower: { value: 1 }, fogD: { value: 0.004 }, heights: { value: terrain.heightTexture },
        size: { value: terrain.size }, dye: this.dye, dyeAt: { value: dyeAt }, storm: this.storm,
      },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        varying vec3 vW; uniform float time, sunPower, fogD, size, dye, storm; uniform vec3 sea, deep, horizon, top, sunCol, sunDir; uniform vec2 dyeAt;
        uniform sampler2D heights;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        float wave(vec2 p){ float t = time*(1.+storm*.8);
          return n2(p*.16+vec2(t*.22,t*.1))*1.2 + n2(p*.42-vec2(t*.3,-t*.17))*.55 + n2(p*1.15+vec2(-t*.35,t*.45))*.22; }
        float ground(vec2 p){ vec2 uv = p/size + .5; if (uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return -7.;
          vec2 q = uv*200. ; vec2 i = floor(q), f = q-i; ivec2 a = ivec2(i);
          float A=texelFetch(heights,a,0).r, B=texelFetch(heights,min(a+ivec2(1,0),200),0).r, C=texelFetch(heights,min(a+ivec2(0,1),200),0).r, D=texelFetch(heights,min(a+ivec2(1,1),200),0).r;
          return mix(mix(A,B,f.x),mix(C,D,f.x),f.y); }
        void main(){
          vec2 p = vW.xz; float dist = length(vW - cameraPosition); float near = exp(-dist*.012);
          float e = .35, w = wave(p); float amp = (1.1+storm*1.6)*(.18+.82*near);
          vec3 n = normalize(vec3((w-wave(p+vec2(e,0)))*amp, e*1.6, (w-wave(p+vec2(0,e)))*amp));
          vec3 v = normalize(cameraPosition - vW);
          float depth = clamp(-ground(p), 0., 7.);
          float fres = pow(1.-max(dot(n,v),0.), 4.);
          vec3 col = mix(sea, deep, smoothstep(.2, 4.5, depth));
          col *= .86 + w*.16;
          float dd = length((p-dyeAt)*vec2(.55,1.)) + (n2(p*.22+time*.05)-.5)*13.;
          float stain = dye * smoothstep(17., 3., dd);
          col = mix(col, mix(vec3(.30,.02,.22), vec3(.52,.09,.33), w*.55), stain*.82);
          col = mix(col, mix(horizon, top, .35), fres*.6);
          vec3 h = normalize(v + normalize(sunDir));
          col += sunCol * pow(max(dot(n,h),0.), 220.) * sunPower * .9;
          // Foam rolls in where the water is shallow.
          float roll = sin(depth*4.2 + time*1.15 + n2(p*.25)*4.);
          float foam = smoothstep(.75,.0,depth) * smoothstep(.25,.95, roll*.5+.5 + n2(p*1.7+time*.2)*.35) + smoothstep(.16,.02,depth)*.7;
          foam += storm * smoothstep(1.3,1.75,w + n2(p*2.3)*.12) * near * .4;
          vec3 fc = mix(vec3(.93,.95,.93), vec3(.86,.62,.80), stain) * (.35 + .65*clamp(sunPower*.6,0.,1.));
          col = mix(col, fc, clamp(foam,0.,.92));
          float a = mix(.55, 1., smoothstep(.0, 2.2, depth)) + foam*.4;
          float fog = 1. - exp(-fogD*fogD*dist*dist);
          col = mix(col, horizon, fog);
          gl_FragColor = vec4(col, max(clamp(a,0.,1.), fog));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(this.mesh);
  }
  update(time: number) {
    const u = this.mesh.material.uniforms;
    u.time.value = time; u.sunPower.value = this.sky.n.sunPower; u.fogD.value = this.sky.n.fog;
  }
}
