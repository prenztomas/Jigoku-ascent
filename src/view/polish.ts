// C4. Metal somebody polishes every morning: it gives back a blue night above, lamps all around and a dark floor, and wears thin along its edges.
import * as THREE from 'three';
export function polish(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 st;varying vec3 gS,gW,gN;').replace('#include <project_vertex>', '#include <project_vertex>\ngS=st;gW=(modelMatrix*vec4(transformed,1.)).xyz;gN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gS,gW,gN;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+1.),f.x),f.y);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat scr=gn(gS.xy*vec2(6.,46.)),stain=smoothstep(.55,.85,gn(gS.xy*3.1));diffuseColor.rgb*=.5+.16*scr-.2*stain;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 gv=normalize(gW-cameraPosition),gn2=normalize(gN);if(dot(gn2,gv)>0.)gn2=-gn2;vec3 gr=reflect(gv,gn2+.03*(scr-.5));float up=gr.y;vec3 env=mix(vec3(.05,.05,.1),vec3(.3,.36,.7),smoothstep(-.1,.75,up));env+=vec3(1.3,.95,.5)*smoothstep(.2,.02,abs(up-.08+.05*sin(atan(gr.z,gr.x)*5.)))*(.55+.45*sin(atan(gr.z,gr.x)*9.+gW.x*.3));totalEmissiveRadiance+=vColor.rgb*env*(.62-.3*stain)*(.75+.5*scr);');
  }; m.customProgramCacheKey = () => 'gilt'; return m;
}
