// Skin, cloth and metal on the very big ones: pores and wrinkles that catch the light, creases, scratches down to the bright layer underneath. The same few lines for all of them.
/** goes where the shader has its normal. at: the point on the body at rest, n3: a noise of 0 to 1, size: how big the marks are. Leaves `scar`, `rub` and `pit` for the colour */
export const HIDE = (at: string, size: number, deep: number, /** how much of it here, 0 to 1, as shader code */ much = '1.') => `
vec3 hb=${at}*${(1 / size).toFixed(3)};float hf=length(fwidth(hb)),h1=smoothstep(.45,.12,hf*2.),h2=smoothstep(.45,.12,hf*7.),h3=smoothstep(.45,.12,hf*19.);
float hv=n3(hb*vec3(1.6,.8,1.6)+n3(hb*.9)*1.4),pit=smoothstep(.038,.0,abs(hv-.5))*h1,hs2=n3(hb*vec3(3.,17.,3.)+7.),scar=smoothstep(.80,.86,hs2)*smoothstep(.52,.66,n3(hb*.8+3.))*h2;
float rel=n3(hb*3.)*.34*h1+n3(hb*8.)*.12*h2+n3(hb*21.)*.04*h3-pit*.16-scar*.07;rel*=${much};
vec3 hk=normalize(normal),hp=-vViewPosition;float rub=smoothstep(.55,1.5,length(fwidth(hk))/max(length(fwidth(hb)),1e-5))*smoothstep(.35,.6,n3(hb*4.+1.));
{vec3 sx=dFdx(hp),sy=dFdy(hp),r1=cross(sy,hk),r2=cross(hk,sx);float det=dot(sx,r1);vec2 d=vec2(dFdx(rel),dFdy(rel))*${(deep * size).toFixed(4)};vec3 g=sign(det)*(d.x*r1+d.y*r2);normal=normalize(abs(det)*hk+1e-9*hk-g);}
`;
/** the colour under it. c: what to change */
export const HIDDEN = (c: string) => `${c}*=(.88+.24*n3(hb*2.2+5.))*(1.-.26*pit);${c}=mix(${c},${c}*1.7+.03,.55*scar+.35*rub);`;
/** a noise for materials that have none of their own */
export const N3H = 'float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
