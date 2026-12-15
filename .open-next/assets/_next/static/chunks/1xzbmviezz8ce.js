(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,3981,e=>{"use strict";let t,a,i;var r=e.i(78669),n=e.i(36316);let o=`#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,l=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2  uRes;     // the field, CSS px
uniform float uDpr;
uniform vec2  uO;       // the point, CSS px from the field's top left
uniform float uSpan;    // the length the lean is measured by, CSS px
uniform float uReach;   // where the field ends, CSS px from the point
uniform float uScale;   // 0..1, how hard the page moves, by the span
uniform float uGather;  // 0..1, pull towards the point (a lean its caller drives: up to 2)
uniform float uHaze;    // 0..1, how much the gather softens
uniform float uFront;   // the crest, CSS px from the point
uniform float uWidth;   // crest half-width, CSS px
uniform float uRing;    // 0..1, ripple strength (fades as it travels)
uniform vec2  uLean;    // the pull at the point, and the share of the span it fades over
uniform vec4  uWave;    // the haze, the crest, the trough and the wake, CSS px
uniform float uSplit;   // how far apart the colours are read at the crest, CSS px
uniform vec4  uKeep;    // what is left as it is: its centre and its half size, CSS px (no size: nothing is)
uniform float uKeepR;   // its corner radius, CSS px
uniform float uKeepSoft; // how far in from its edge the picture fades out, CSS px (0: at the edge)

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uRes, vec2(0.0), vec2(1.0)), lod);
}

vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 5.0));
  vec4 acc = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    acc += page(p + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r, lod);
  }
  return acc / 16.0;
}

void main() {
  vec2 px = vUV * uRes;
  vec2 d = px - uO;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  // The field ends where nothing is moved any more: past it the page itself shows.
  float within = 1.0 - smoothstep(0.6 * uReach, uReach, dist);

  // Gather: read further out near the point, so the page there is drawn in towards it. The
  // softening rings it: the point is where something is about to stand, and the blur comes in around it.
  float near = exp(-dist / (uLean.y * uSpan));
  vec2 move = d * uGather * uLean.x * near;
  float blur = uHaze * uWave.x * uScale * near * near * smoothstep(48.0, 48.0 + 0.22 * uSpan, dist);

  // The crest pushes the page on as it passes and a weaker trough behind it pulls back, so the
  // surface ripples and springs flat. It runs out of the point, every way alike.
  float u = (dist - uFront) / uWidth;
  float crest = exp(-u * u);
  float trough = exp(-pow(abs((u + 2.6) / 1.4), 2.0));
  move -= dir * (crest * uWave.y - trough * uWave.z) * uRing * uScale;
  // Heaviest just behind the crest, easing out ahead of it and over a longer run behind.
  blur += uWave.w * uScale * uRing * exp(-pow(abs((u * 0.5 + 0.2) / 0.9), 2.0));

  move *= within;
  blur *= within;

  // The picture shows only where it differs from the page under it.
  float shown = smoothstep(0.2, 1.2, length(move) + blur);
  // What was pressed is left as it is, live: the page leans in around it.
  if (uKeep.z > 0.0) {
    vec2 q = abs(px - uKeep.xy) - uKeep.zw + uKeepR;
    // (A box of room around what was pressed lets the picture go softly, over its room: light
    // that reaches past the glass, a lit thumb's halo, fades there and is not cut off on a line.)
    shown *= smoothstep(-0.5 - uKeepSoft, 0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uKeepR);
  }
  // Where it does not show, the picture is not read at all. (Only this: the lines above stay as
  // they are written. Keeping the ripple's own lines for when a ripple runs would spare three
  // exponentials a pixel, and the compiler then rounds one value in two million another way.)
  if (shown <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 sp = px + move;
  vec4 col = soft(sp, blur);

  // A hairline of colour either side of the crest, as soft as the page around it.
  float split = crest * uRing * uSplit * uScale * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 5.0));
    col.r = page(sp + dir * split, lod).r;
    col.b = page(sp - dir * split, lod).b;
  }

  outColor = vec4(col.rgb * shown, shown);
}`;function s(){if(void 0!==t)return t;t=null;let e=document.createElement("canvas"),a=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1}),i=document.createElement("canvas"),r=i.getContext("2d");if(!a||!r)return null;let n=(e,t)=>{let i=a.createShader(e);return i?(a.shaderSource(i,t),a.compileShader(i),i):null},s=n(a.VERTEX_SHADER,o),h=n(a.FRAGMENT_SHADER,l),f=a.createProgram();if(!s||!h||!f)return null;if(a.attachShader(f,s),a.attachShader(f,h),a.linkProgram(f),!a.getProgramParameter(f,a.LINK_STATUS)){for(let e of[s,h])a.getShaderParameter(e,a.COMPILE_STATUS)||console.warn("[liquid-glass] gather shader failed to compile",a.getShaderInfoLog(e));return null}a.useProgram(f),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW);let d=a.getAttribLocation(f,"aPos");a.enableVertexAttribArray(d),a.vertexAttribPointer(d,2,a.FLOAT,!1,0,0),a.uniform1i(a.getUniformLocation(f,"uPage"),0);let c={};for(let e of["uRes","uDpr","uO","uSpan","uReach","uScale","uGather","uHaze","uFront","uWidth","uRing","uLean","uWave","uSplit","uKeep","uKeepR","uKeepSoft"])c[e]=a.getUniformLocation(f,e);return e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.setAttribute("data-glass-gather",""),e.style.cssText="position:fixed;z-index:2147482999;pointer-events:none;margin:0",e.addEventListener("webglcontextlost",()=>{u?.end(),t=null}),t={canvas:e,gl:a,at:c,tex:null,tw:0,th:0,picture:i,ctx:r}}let u=null;function h(e,t,a,i){if(!(!document.hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(0,n._)()&&s()))return null;let o=(0,n._)(),l=s();if(!o||!l)return null;let{canvas:h,gl:f,at:d,picture:c,ctx:m}=l,p=Math.max(120,t.span??420),g=1.15*p,v=Math.max(0,Math.floor(e.x-g)),x=Math.max(0,Math.ceil(t.above??0),Math.floor(e.y-g)),w=Math.min(innerWidth,Math.ceil(e.x+g)),b=Math.min(innerHeight,Math.ceil(e.y+g)),y=w-v,R=b-x;if(y<8||R<8)return null;let T=Math.min(2,devicePixelRatio||1),E=u?.gather??0;u?.end();let S=e=>e.hasAttribute("data-glass-skip")||!!t.skip?.(e),A=!1,M=()=>{A=!1,m.setTransform(T,0,0,T,0,0),m.fillStyle=(0,n.T)(document.body),m.fillRect(0,0,y,R),(0,r.s)(m,document.body,{origin:{left:v,top:x},region:{left:v,top:x,right:w,bottom:b},skip:S,onStale:()=>void(A=!0)}),f.texSubImage2D(f.TEXTURE_2D,0,0,0,f.RGBA,f.UNSIGNED_BYTE,c),f.generateMipmap(f.TEXTURE_2D)};c.width=Math.round(y*T),c.height=Math.round(R*T),h.width=c.width,h.height=c.height,h.style.left=`${v}px`,h.style.top=`${x}px`,h.style.width=`${y}px`,h.style.height=`${R}px`,f.viewport(0,0,h.width,h.height),f.activeTexture(f.TEXTURE0),l.tex&&l.tw===c.width&&l.th===c.height?f.bindTexture(f.TEXTURE_2D,l.tex):(l.tex&&f.deleteTexture(l.tex),l.tex=f.createTexture(),f.bindTexture(f.TEXTURE_2D,l.tex),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_WRAP_S,f.CLAMP_TO_EDGE),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_WRAP_T,f.CLAMP_TO_EDGE),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_MAG_FILTER,f.LINEAR),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_MIN_FILTER,f.LINEAR_MIPMAP_LINEAR),f.texStorage2D(f.TEXTURE_2D,Math.floor(Math.log2(Math.max(c.width,c.height)))+1,f.RGBA8,c.width,c.height),l.tw=c.width,l.th=c.height),M();let P=performance.now(),C=(0,n.O)(p/600,.25,1),k=.5*g/Math.sqrt(28);f.uniform2f(d.uRes,y,R),f.uniform1f(d.uDpr,T),f.uniform2f(d.uO,e.x-v,e.y-x),f.uniform1f(d.uSpan,p),f.uniform1f(d.uReach,g),f.uniform1f(d.uScale,C),f.uniform1f(d.uWidth,k);let F=.45*p,L=(t.haze??16)*C;f.uniform2f(d.uLean,.16,.45),f.uniform4f(d.uWave,t.haze??16,22,8,14),f.uniform1f(d.uSplit,2);let _=t.keep&&parseFloat(getComputedStyle(t.keep).borderTopLeftRadius)||0,D=Math.max(0,t.soft??0),U="",B=()=>{let e=t.keep?.getBoundingClientRect(),a=e?`${e.left},${e.top},${e.width},${e.height}`:"";if(!e||a===U)return;U=a,f.uniform4f(d.uKeep,e.left+e.width/2-v,e.top+e.height/2-x,e.width/2,e.height/2),f.uniform1f(d.uKeepR,Math.min(e.width/2,e.height/2,_));let i=t.keep instanceof HTMLElement&&t.keep.offsetWidth?e.width/t.keep.offsetWidth:1;f.uniform1f(d.uKeepSoft,D*i)};f.uniform4f(d.uKeep,0,0,0,0),f.uniform1f(d.uKeepR,0),f.uniform1f(d.uKeepSoft,0),B();let z=performance.now(),I=!1,O=()=>{},W=()=>{I||(I=!0,O(),removeEventListener("scroll",q,{capture:!0}),removeEventListener("resize",W),h.remove(),u===N&&(u=null))},q=()=>{i?.()||W()},N={end:W,gather:E};u=N;let H=!0;return addEventListener("scroll",q,{capture:!0,passive:!0}),addEventListener("resize",W),f.clearColor(0,0,0,0),f.clear(f.COLOR_BUFFER_BIT),document.body.appendChild(h),O=o.drive(()=>{if(I)return!1;let r=performance.now();!i?.()&&(A?M():r-P>=120&&(P=r,document.getAnimations().some(e=>{if("running"!==e.playState)return!1;let t=e.effect?.target;if(!t)return!1;for(let e=t;e;e=e.parentElement)if(S(e))return!1;let a=t.getBoundingClientRect();return a.width>0&&a.height>0&&a.right>v&&a.left<w&&a.bottom>x&&a.top<b})&&M())),t.keep?.isConnected&&!i?.()&&B();let n=a(r-z,E,g);if(!n)return W(),!1;N.gather=n.gather;let o=n.ring>0?g:function(e,t,a,i){let r=i=>i*e*Math.exp(-i/a)+t*Math.exp(-2*i/a);if(e*a/Math.E+t*Math.exp(-96/a)<.19)return 0;if(r(i)>=.19)return i;let n=Math.min(a,i);if(.19>r(n))return n;let o=i;for(let e=0;e<24;e++){let e=(n+o)/2;r(e)>=.19?n=e:o=e}return o}(.16*Math.abs(n.gather),Math.abs(n.haze)*L,F,g);if(o<=0)return H||(H=!0,f.clearColor(0,0,0,0),f.clear(f.COLOR_BUFFER_BIT)),!0;H=!1,f.uniform1f(d.uGather,n.gather),f.uniform1f(d.uHaze,n.haze),f.uniform1f(d.uFront,n.front),f.uniform1f(d.uRing,n.ring),f.clearColor(0,0,0,0),f.clear(f.COLOR_BUFFER_BIT);let l=Math.max(0,Math.floor((e.x-v-o-1)*T)),s=Math.min(h.width,Math.ceil((e.x-v+o+1)*T)),u=Math.max(0,Math.floor((e.y-x-o-1)*T)),c=Math.min(h.height,Math.ceil((e.y-x+o+1)*T)),m=s-l<h.width||c-u<h.height;return m&&(f.enable(f.SCISSOR_TEST),f.scissor(l,h.height-c,Math.max(0,s-l),Math.max(0,c-u))),f.drawArrays(f.TRIANGLES,0,3),m&&f.disable(f.SCISSOR_TEST),!0}),{end:W,canvas:h}}let f={colorful:{colors:[[255,201,21],[126,196,255],[180,40,230],[235,100,160],[255,176,122],[154,160,255],[127,217,238]],ahead:[255,122,182],behind:[90,190,255]},green:{colors:[[53,186,0],[140,235,90],[0,196,110],[190,250,130],[40,160,60],[110,225,160],[90,210,40]],ahead:[196,255,120],behind:[0,150,70]},ocean:{colors:[[40,120,255],[90,200,255],[20,80,200],[120,230,240],[60,150,255],[150,180,255],[0,180,220]],ahead:[150,230,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[255,200,80],[240,70,90],[255,170,120],[220,90,200],[255,120,80]],ahead:[255,220,120],behind:[200,60,160]},mono:{colors:[[240,240,245],[200,205,215],[255,255,255],[170,175,190],[225,228,235],[190,195,205],[245,245,250]],ahead:[255,255,255],behind:[160,165,180]}},d={colorful:{colors:[[255,186,0],[70,160,255],[180,40,230],[235,90,150],[255,140,80],[120,110,255],[40,190,220]],ahead:[235,90,150],behind:[70,160,255]},green:{colors:[[53,186,0],[40,160,60],[0,196,110],[90,210,40],[0,150,70],[60,200,120],[70,180,20]],ahead:[53,186,0],behind:[0,150,70]},ocean:{colors:[[40,120,255],[20,80,200],[60,150,255],[0,140,220],[30,70,220],[90,130,255],[0,160,230]],ahead:[60,150,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[240,150,40],[240,70,90],[255,120,80],[220,90,200],[235,100,60]],ahead:[255,140,60],behind:[200,60,160]},mono:{colors:[[150,154,162],[120,124,134],[175,178,186],[105,109,118],[140,144,152],[165,168,176],[128,132,140]],ahead:[175,178,186],behind:[100,104,112]}};function c(e){return e.anticipation+Math.max(.6*e.travel,e.linger+e.rimFade,e.linger+e.hairlineLinger+e.hairlineFade,e.particleLife)}function m(e,t,a,i){let r=(e,t,a)=>{let i=1-e;return 3*i*i*e*t+3*i*e*e*a+e*e*e};return n=>{if(n<=0)return 0;if(n>=1)return 1;let o=0,l=1;for(let t=0;t<24;t++){let t=(o+l)/2;r(t,e,a)<n?o=t:l=t}return r((o+l)/2,t,i)}}let p=m(.22,1,.36,1),g=[.22,1,.36,1],v=p,x=m(.42,0,.58,1),w=(e,t,a)=>{let i=Math.min(Math.max((a-e)/(t-e),0),1);return i*i*(3-2*i)};function b(){return{ox:0,oy:0,tilt:0,spine:0,radius:0,moved:0,squash:1,time:0,energy:0,swell:0,width:0,height:0,gravity:0,glow:0,clearRadius:0,hairClearRadius:0,rim:0,sparkle:0,flying:0,launched:!1,hasCleared:!1,ring:!1,sideways:!1,hold:0}}let y=new Float32Array(21),R=(e,t,a)=>{let i=43758.5453*Math.sin(e*t+a);return i-Math.floor(i)},T=(e,t,a)=>{let i=43758.5453*Math.sin(12.9898*e+78.233*t+37.719*a);return i-Math.floor(i)};function E(e){let t=e=>{let t=e/255;return t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4)},[a,i,r]=[t(e[0]),t(e[1]),t(e[2])],n=Math.cbrt(.4122214708*a+.5363325363*i+.0514459929*r),o=Math.cbrt(.2119034982*a+.6806995451*i+.1073969566*r),l=Math.cbrt(.0883024619*a+.2817188376*i+.6299787005*r);return[.2104542553*n+.793617785*o-.0040720468*l,1.9779984951*n-2.428592205*o+.4505937099*l,.0259040371*n+.7827717662*o-.808675766*l]}let S=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,A=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  float r = ceil(uSigma * 3.0);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (float i = -48.0; i <= 48.0; i += 1.0) {
    if (abs(i) > r) continue;
    float w = exp(-0.5 * i * i / (uSigma * uSigma));
    acc += texture(uTex, vUv + uStep * i) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`,M=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`,P=`#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPx;
uniform float uF[19];
uniform sampler2D uC0;
uniform sampler2D uC1;
uniform sampler2D uC2;
uniform sampler2D uR0;
uniform sampler2D uR1;
uniform sampler2D uR2;
uniform int uContent;
uniform int uRevealed;
uniform int uLens;
uniform int uLive;
uniform int uSame;
uniform int uRound;
uniform float uFloor;
uniform float uRelease;
uniform float uAmplitude;
uniform float uLensWidth;
uniform float uAberration;
uniform float uBlur;
uniform float uBlurAhead;
uniform float uBlurBehind;
uniform float uNear;
uniform vec3 uPal[9];
uniform int uPalCount;
uniform vec3 uAhead;
uniform vec3 uBehind;
uniform float uLead;
uniform float uTail;
uniform float uStrength;
uniform float uRimWidth;
uniform float uRimSoftness;
uniform float uCorner;
uniform float uUneven;
uniform float uPulse;
uniform float uHairW;
uniform float uHairO;
uniform float uHairWhite;
uniform float uLight;
uniform vec3 uLumps[7];
out vec4 outColor;

const float coverZone = 60.0;
const float PI = 3.14159265;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

float heldAt(vec2 p) {
  if (uF[16] <= 0.0) return 1.0;
  return smoothstep(uF[16] * 0.9, uF[16] * 1.8, length(p - vec2(uF[0], uF[1])));
}

Field fieldAt(vec2 p) {
  vec2 raw = p - vec2(uF[0], uF[1]);
  float cs = cos(uF[14]), sn = sin(uF[14]);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7];
  float mx = q.x * squash;
  vec2 v = vec2(max(abs(mx) - spine, 0.0), q.y);
  float l = max(length(v), 1e-3);
  vec2 grad = vec2(v.x * sign(q.x) * squash, v.y) / l;
  float g = max(length(grad), 1e-3);
  float bend;
  if (uF[15] > 0.5) {
    float a = atan(q.y, q.x);
    bend = 0.62 * sin(2.0 * a + time * 1.1) + 0.38 * sin(3.0 * a - time * 1.5 + 1.7);
  } else {
    float s = mx * 0.0058;
    bend = 0.62 * sin(s + time * 1.1) + 0.38 * sin(s * 2.1 - time * 1.5 + 1.7);
  }
  vec2 n = grad / g;
  Field o;
  o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y);
  o.q = q;
  o.raw = raw;
  o.g = g;
  return o;
}

/* The progressive blur, as the stacked blurred copies: near over sharp, far
   over that, each taking over where the last ends.

   Every read names its level. These calls sit inside branches that differ
   from one pixel to the next, where the derivatives a plain texture() picks
   its mip level from are undefined: along each branch's boundary it would
   read a far smaller level, and draw the boundary as a thin dotted line. */
vec3 side(sampler2D a, sampler2D b, sampler2D c, vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(a, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(b, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(c, uv, 0.0).rgb, tf);
  return col;
}

const vec3 spectrum[5] = vec3[5](
  vec3(0.571, 0.0, 0.0), vec3(0.343, 0.206, 0.0), vec3(0.086, 0.588, 0.086), vec3(0.0, 0.206, 0.343), vec3(0.0, 0.0, 0.571)
);

vec3 lensed(int which, vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) {
    return which == 0 ? side(uC0, uC1, uC2, s, tn, tf) : side(uR0, uR1, uR2, s, tn, tf);
  }
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    vec3 c = which == 0 ? side(uC0, uC1, uC2, s + split * along, tn, tf) : side(uR0, uR1, uR2, s + split * along, tn, tf);
    o += c * spectrum[i];
  }
  return o;
}

float continuousRectSDF(vec2 p, vec2 halfSize, float radius) {
  float a = min(radius * 1.528665, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - a);
  if (q.x <= 0.0 || q.y <= 0.0) return max(abs(p.x) - halfSize.x, abs(p.y) - halfSize.y);
  const float n = 3.26;
  vec2 u = q / a;
  float norm = pow(pow(u.x, n) + pow(u.y, n), 1.0 / n);
  vec2 gg = pow(u / max(norm, 1e-4), vec2(n - 1.0));
  return (norm - 1.0) * a / max(length(gg), 1e-3);
}

/* The area's edge: the continuous corners of an iOS screen, or the circular
   ones CSS draws. */
float edgeSDF(vec2 p, vec2 halfSize, float radius) {
  if (uRound == 0) return continuousRectSDF(p, halfSize, radius);
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 perimeterAt(vec2 p, vec2 halfSize, float r) {
  float ex = max(halfSize.x - r, 0.0);
  float ey = max(halfSize.y - r, 0.0);
  float arc = 0.5 * PI * r;
  float P = 4.0 * (ex + ey + arc);
  float ax = abs(p.x), ay = abs(p.y);
  if (ax > ex && ay > ey) {
    vec2 v = p - vec2(sign(p.x) * ex, sign(p.y) * ey);
    float a, base;
    if (p.x >= 0.0 && p.y < 0.0) { a = atan(v.x, -v.y); base = ex; }
    else if (p.x >= 0.0) { a = atan(v.y, v.x); base = ex + arc + 2.0 * ey; }
    else if (p.y >= 0.0) { a = atan(-v.x, v.y); base = 3.0 * ex + 2.0 * arc + 2.0 * ey; }
    else { a = atan(-v.y, -v.x); base = 3.0 * ex + 3.0 * arc + 4.0 * ey; }
    return vec2(base + r * clamp(a, 0.0, 0.5 * PI), P);
  }
  bool sideHit = ax > ex ? true : (ay > ey ? false : (halfSize.x - ax) < (halfSize.y - ay));
  if (sideHit) return vec2(p.x >= 0.0 ? ex + arc + (p.y + ey) : 3.0 * ex + 3.0 * arc + 2.0 * ey + (ey - p.y), P);
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : ex + 2.0 * arc + 2.0 * ey + (ex - p.x), P);
}

float rimThickness(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < 7; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}

float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

vec3 paletteAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1);
  int j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x);
  m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}

vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 lin = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);

  if (uLive == 0) {
    outColor = vec4(uRevealed == 1 ? textureLod(uR0, p / uSize, 0.0).rgb : textureLod(uC0, p / uSize, 0.0).rgb, 1.0);
    return;
  }

  Field w = fieldAt(p);
  float energy = uF[6], gravity = uF[10];
  float held = heldAt(p);

  // ─── The two screens, through the swell (waveLens) ───
  vec2 s = p;
  vec2 split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    float lift = exp(-u * u);
    float r = max(length(w.raw), 1.0);
    vec2 swollen = w.n * energy * uAmplitude * lift * held;
    vec2 inward = w.raw / r;
    s = p - swollen + inward * gravity * exp(-r / 900.0) * held;
    split = (swollen - inward * gravity * exp(-r / 240.0) * held) * uAberration;
  }
  // The progressive blur, read where the pixel is (waveBlurMask).
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu) * held;
  float tn = clamp(radius / max(uNear, 1e-3), 0.0, 1.0);
  tn = tn * tn * (3.0 - 2.0 * tn);
  float tf = clamp((radius - uNear) / max(uBlur - uNear, 1e-3), 0.0, 1.0);
  tf = tf * tf * (3.0 - 2.0 * tf);

  float cover = 1.0;
  if (uContent == 1 && uF[17] > 0.5) cover = smoothstep(-coverZone, coverZone, w.d);
  if (uContent == 0) cover = 0.0;

  // How much of this pixel the canvas owns. All of it when opaque; over a
  // page, only what the wave changes: where the lens moves, splits or blurs
  // the screen, and where the revealed screen has taken over from the
  // content the page is still showing. Each reaches 1 well before its
  // effect can be seen, so the hand-over to the page has no seam.
  float own = uFloor;
  if (own < 1.0) {
    float moved = max(smoothstep(0.03, 0.4, length(s - p)), smoothstep(0.03, 0.4, length(split)));
    own = max(own, max(moved, smoothstep(0.0, 0.6, radius)));
    // (Ours, for a whole page: behind the front the page itself is the revealed screen already, so
    // the canvas lets go of it uRelease points behind the front. 0: it keeps all of it, as the package does.)
    float kept = uRelease > 0.0 ? smoothstep(-uRelease - 40.0, -uRelease, w.d) : 1.0;
    if (uSame == 0 && uContent == 1) own = max(own, (1.0 - smoothstep(0.9, 1.0, cover)) * kept);
  }

  vec3 col = vec3(0.0);
  if (own > 0.0) {
    if (uSame == 1) {
      col = lensed(0, s, split, tn, tf);
    } else {
      bool showRevealed = uRevealed == 1 && w.d <= coverZone + 6.0 && cover < 1.0;
      if (showRevealed) col = lensed(1, s, split, tn, tf);
      if (cover > 0.0) col = mix(col, lensed(0, s, split, tn, tf), cover);
    }
  }

  // ─── The colour (waveBand) ───
  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = max(-edgeSDF(c, uSize * 0.5, uCorner), 0.0);
  bool nearEdge = rim > 0.0 && inset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
  if (glow <= 0.0 && !nearEdge) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  bool ring = uF[15] > 0.5;
  float turn = atan(w.q.y, w.q.x);
  float along = w.q.x * 0.0068;
  float lobes = ring
    ? 0.5 + 0.5 * sin(2.0 * turn + time * 1.4) * cos(turn - time * 0.7 + 1.2)
    : 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) {
      float k = 1.0 - d / uLead;
      bandA = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    } else {
      bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3);
    }
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0)) * held;
  }
  float aroundA = atan(c.y / uSize.y, c.x / uSize.x);
  float rimA = 0.0;
  float hairA = 0.0;
  float shimmer = 0.5;
  if (nearEdge) {
    vec2 edge = perimeterAt(c, uSize * 0.5, uCorner);
    float thickness = 1.0;
    if (uUneven > 0.0) thickness = max(1.0 + (rimThickness(edge.x, edge.y) - 1.0) * uUneven, 0.04);
    float hk = inset / (uRimWidth * thickness);
    float hug = exp(-hk * hk);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float kept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / edge.y * 4.0 * PI);
    rimA = hug * reached * kept * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
    if (uHairW > 0.0) {
      float line = 1.0 - smoothstep(uHairW * 0.5, uHairW * 0.5 + 0.75, inset);
      float hairKept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[18]) / w.g);
      hairA = line * reached * hairKept * rim * uHairO
        * mix(0.5, 1.0, smoothstep(0.1, 1.5, thickness))
        * mix(1.0, 0.55 + 0.45 * shimmer, uPulse);
    }
  }
  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  float total = 1.0 - (1.0 - a) * (1.0 - hairA);
  if (total <= 0.0005) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  float flow = 0.62 + (ring ? turn / (2.0 * PI) : along * 0.2) + time * 0.13 + d * 0.0015 + (ring ? 0.0 : 0.05 * sin(w.q.y * 0.009 + time));
  vec3 lab = paletteAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow(abs((d - 30.0) / 50.0), 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow(abs((d + 84.0) / 72.0), 2.0)));
  lab.yz *= 1.22;
  // the near-white core just behind the front: a glow on a dark screen, a milky ring on a light one
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * (1.0 - uLight) * exp(-pow(abs((d + 8.0) / 26.0), 2.0)));
  vec3 rimLab = paletteAt(aroundA / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  if (hairA > 0.0) {
    // the edge line leans to white on a dark surface, to near-black on a light one
    vec3 hair = mix(oklabToSRGB(rimLab), mix(vec3(1.0), vec3(0.05), uLight), uHairWhite * (0.5 + 0.5 * shimmer));
    rgb = (rgb * a * (1.0 - hairA) + hair * hairA) / total;
  }
  float noise = dither(gl_FragCoord.xy) * 2.0 / 255.0;
  // The colour over the screens, as the band view over the transition —
  // premultiplied, so it lies as well over the page where the canvas is clear.
  float over = clamp(total + noise, 0.0, 1.0);
  outColor = vec4(col * own * (1.0 - over) + clamp(rgb + noise, 0.0, 1.0) * over, 1.0 - (1.0 - own) * (1.0 - over));
}`,C=`#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  vec2 clip = vec2(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`,k=`#version 300 es
precision highp float;
in float vA;
uniform float uScale;
uniform float uPoint;
uniform float uLight;
out vec4 outColor;
void main() {
  float a = fract(vA);
  float size = floor(vA) / 10.0;
  float r = length(gl_PointCoord - 0.5) * uPoint;
  float edge = size * uScale * 0.5;
  float cov = clamp(edge - r + 0.5, 0.0, 1.0);
  // white particles on a dark surface, near-black on a light one
  outColor = vec4(mix(vec3(1.0), vec3(0.05), uLight) * a * cov, a * cov);
}`;function F(e,t,a){let i=e.createShader(t);if(e.shaderSource(i,a),e.compileShader(i),!e.getShaderParameter(i,e.COMPILE_STATUS))throw Error(`${t===e.VERTEX_SHADER?"vertex":"fragment"} shader: ${e.isContextLost()?"context lost":e.getShaderInfoLog(i)}`);return i}function L(e,t,a){let i=e.createProgram();if(e.attachShader(i,F(e,e.VERTEX_SHADER,t)),e.attachShader(i,F(e,e.FRAGMENT_SHADER,a)),e.bindAttribLocation(i,0,"aPos"),e.bindAttribLocation(i,0,"aDot"),e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))throw Error(e.getProgramInfoLog(i)||"link");let r=new Map;return{p:i,loc:t=>(r.has(t)||r.set(t,e.getUniformLocation(i,t)),r.get(t))}}let _=["uC0","uC1","uC2","uR0","uR1","uR2"];function D(e){return{w:e.naturalWidth||e.videoWidth||e.displayWidth||e.width||1,h:e.naturalHeight||e.videoHeight||e.displayHeight||e.height||1}}class U{canvas;gl;quad;dots;main;blur;copy;dot;screens;blank;sizePt;farBlur;field;dotsSize;pal;palKey;ahead;behind;alpha;ok;constructor(e,t={}){this.canvas=e,this.screens={content:null,revealed:null},this.blank=null,this.sizePt={w:1,h:1},this.farBlur=-1,this.field=new Float32Array(19),this.dotsSize=0,this.pal=new Float32Array(27),this.palKey=null,this.ahead=new Float32Array(3),this.behind=new Float32Array(3),this.scratches=new Map,this.alpha=!!t.alpha;let a=e.getContext("webgl2",{antialias:!1,premultipliedAlpha:!0,alpha:this.alpha,depth:!1,stencil:!1,preserveDrawingBuffer:!1});if(this.ok=!!a,this.gl=a,!a){this.quad=this.dots=null,this.main=this.blur=this.copy=this.dot=null;return}this.main=L(a,S,P),this.blur=L(a,S,A),this.copy=L(a,S,M),this.dot=L(a,C,k),this.quad=a.createBuffer(),a.bindBuffer(a.ARRAY_BUFFER,this.quad),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),a.STATIC_DRAW),this.dots=a.createBuffer()}get lost(){return!this.ok||this.gl.isContextLost()}get maxTextureSize(){return this.ok?this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE):0}has(e){return!!this.screens[e]}texture(e,t,a,i=!1){let r=this.gl,n=r.createTexture();return r.bindTexture(r.TEXTURE_2D,n),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),a?r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,a):r.texImage2D(r.TEXTURE_2D,0,r.RGBA,e,t,0,r.RGBA,r.UNSIGNED_BYTE,null),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,i?r.LINEAR_MIPMAP_LINEAR:r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),i&&r.generateMipmap(r.TEXTURE_2D),n}target(e,t){let a=this.gl,i=this.texture(e,t),r=a.createFramebuffer();return a.bindFramebuffer(a.FRAMEBUFFER,r),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,i,0),{tex:i,fb:r,w:e,h:t}}drop(e){e&&(this.gl.deleteTexture(e.tex),this.gl.deleteFramebuffer(e.fb))}quadDraw(e){let t=this.gl;t.useProgram(e.p),t.bindBuffer(t.ARRAY_BUFFER,this.quad),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.drawArrays(t.TRIANGLE_STRIP,0,4)}blurred(e,t,a,i,r){let n=this.gl,o=i*(t/this.sizePt.w),l=Math.max(1,Math.round(o/5)),s=Math.max(1,Math.round(t/l)),u=Math.max(1,Math.round(a/l)),h=r;h&&h.w===s&&h.h===u||(this.drop(h),h=this.target(s,u));let f=this.scratch(s,u);return n.viewport(0,0,s,u),n.bindFramebuffer(n.FRAMEBUFFER,h.fb),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,e),n.useProgram(this.copy.p),n.uniform1i(this.copy.loc("uTex"),0),n.uniform1f(this.copy.loc("uLod"),Math.log2(l)),this.quadDraw(this.copy),n.useProgram(this.blur.p),n.uniform1i(this.blur.loc("uTex"),0),n.uniform1f(this.blur.loc("uSigma"),Math.max(o/l,.01)),n.bindFramebuffer(n.FRAMEBUFFER,f.fb),n.bindTexture(n.TEXTURE_2D,h.tex),n.uniform2f(this.blur.loc("uStep"),1/s,0),this.quadDraw(this.blur),n.bindFramebuffer(n.FRAMEBUFFER,h.fb),n.bindTexture(n.TEXTURE_2D,f.tex),n.uniform2f(this.blur.loc("uStep"),0,1/u),this.quadDraw(this.blur),n.bindFramebuffer(n.FRAMEBUFFER,null),h}scratches;scratch(e,t){let a=`${e}x${t}`,i=this.scratches.get(a);return i||(i=this.target(e,t),this.scratches.set(a,i)),i}setScreen(e,t,a,i,r="content"){if(!this.ok)return;let n=this.gl,{w:o,h:l}=D(e);this.sizePt.w=t,this.sizePt.h=a;let s=this.screens[r];s&&(s.w!==o||s.h!==l)&&(this.dropScreen(s),s=null),s?(n.bindTexture(n.TEXTURE_2D,s.sharp),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,e),n.generateMipmap(n.TEXTURE_2D)):s={sharp:this.texture(o,l,e,!0),near:null,far:null,w:o,h:l},s.near=this.blurred(s.sharp,s.w,s.h,7,s.near),s.far=this.blurred(s.sharp,s.w,s.h,Math.max(i,7),s.far),this.screens[r]=s,this.farBlur=i}setSize(e,t){this.sizePt.w=Math.max(e,1),this.sizePt.h=Math.max(t,1)}clearScreen(e){this.ok&&(this.dropScreen(this.screens[e]),this.screens[e]=null)}dropScreen(e){e&&(this.gl.deleteTexture(e.sharp),this.drop(e.near),this.drop(e.far))}patchScreen(e,t,a,i){if(!this.ok)return;let r=this.screens[e];if(!r)return;let{w:n,h:o}=D(t);if(a<0||i<0||a+n>r.w||i+o>r.h)return;let l=this.gl;l.bindTexture(l.TEXTURE_2D,r.sharp),l.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),l.texSubImage2D(l.TEXTURE_2D,0,a,i,l.RGBA,l.UNSIGNED_BYTE,t),l.generateMipmap(l.TEXTURE_2D)}reblur(e){if(!this.ok)return;let t=this.screens[e];t&&(t.near=this.blurred(t.sharp,t.w,t.h,7,t.near),t.far=this.blurred(t.sharp,t.w,t.h,Math.max(this.farBlur,7),t.far))}setBlur(e){if(this.ok&&e!==this.farBlur)for(let t of(this.farBlur=e,[this.screens.content,this.screens.revealed]))t&&(t.far=this.blurred(t.sharp,t.w,t.h,Math.max(e,7),t.far))}clear(){if(!this.ok)return;let e=this.gl;e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,this.canvas.width,this.canvas.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)}blankTexture(){if(!this.blank){let e=this.gl;this.blank=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.blank),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST)}return this.blank}render(e,t,a,i,r={}){if(!this.ok)return;let n=this.screens.content;if(!n&&!this.alpha)return;if(!e&&this.alpha)return void this.clear();let o=r.same?n:this.screens.revealed??n,l=this.gl,s=this.canvas.width,u=this.canvas.height;l.bindFramebuffer(l.FRAMEBUFFER,null),l.viewport(0,0,s,u),l.disable(l.BLEND);let h=this.main;l.useProgram(h.p);let f=n?null:this.blankTexture();for(let e=0;e<6;e++){let t=e<3?n:o,a=t?e%3==0?t.sharp:e%3==1?t.near.tex:t.far.tex:f;l.activeTexture(l.TEXTURE0+e),l.bindTexture(l.TEXTURE_2D,a),l.uniform1i(h.loc(_[e]),e)}l.uniform2f(h.loc("uSize"),this.sizePt.w,this.sizePt.h),l.uniform2f(h.loc("uPx"),s,u);let d=!!e;if(l.uniform1i(h.loc("uLive"),+!!d),!e){l.uniform1i(h.loc("uRevealed"),0),this.quadDraw(h);return}let c=n?Math.min(Math.max(r.gain??1,0),1):0,m=e.energy*c,p=e.gravity*c,g=this.field;g[0]=e.ox,g[1]=e.oy,g[2]=e.spine,g[3]=e.radius,g[4]=e.squash,g[5]=e.time,g[6]=m,g[7]=e.swell,g[8]=e.width,g[9]=e.height,g[10]=p,g[11]=e.glow,g[12]=e.clearRadius,g[13]=e.rim,g[14]=e.tilt,g[15]=+!!e.ring,g[16]=e.hold,g[17]=+!!e.launched,g[18]=e.hairClearRadius,l.uniform1fv(h.loc("uF"),g);let v=m>0;l.uniform1i(h.loc("uContent"),+!e.hasCleared),l.uniform1i(h.loc("uRevealed"),+!!e.launched),l.uniform1i(h.loc("uLens"),v||p>0?1:0),l.uniform1i(h.loc("uSame"),r.same||o===n?1:0),l.uniform1i(h.loc("uRound"),+!!r.round),l.uniform1f(h.loc("uFloor"),Math.min(Math.max(r.floor??+!this.alpha,0),1)),l.uniform1f(h.loc("uRelease"),Math.max(r.release??0,0)),l.uniform1f(h.loc("uAmplitude"),t.amplitude),l.uniform1f(h.loc("uLensWidth"),t.lensWidth),l.uniform1f(h.loc("uAberration"),t.aberration),l.uniform1f(h.loc("uBlur"),v?Math.max(t.blur,7):0),l.uniform1f(h.loc("uBlurAhead"),t.blurAhead),l.uniform1f(h.loc("uBlurBehind"),t.blurBehind),l.uniform1f(h.loc("uNear"),7);let x=Math.min(t.palette.colors.length,9);if(this.palKey!==t.palette){this.palKey=t.palette;for(let e=0;e<x;e++)this.pal.set(E(t.palette.colors[e]),3*e);this.ahead.set(E(t.palette.ahead)),this.behind.set(E(t.palette.behind))}if(l.uniform3fv(h.loc("uPal"),this.pal),l.uniform1i(h.loc("uPalCount"),Math.max(x,1)),l.uniform3fv(h.loc("uAhead"),this.ahead),l.uniform3fv(h.loc("uBehind"),this.behind),l.uniform1f(h.loc("uLead"),t.lead),l.uniform1f(h.loc("uTail"),t.tail),l.uniform1f(h.loc("uStrength"),t.strength),l.uniform1f(h.loc("uRimWidth"),t.rimWidth),l.uniform1f(h.loc("uRimSoftness"),t.rimSoftness),l.uniform1f(h.loc("uCorner"),t.cornerRadius),l.uniform1f(h.loc("uUneven"),t.rimUnevenness),l.uniform1f(h.loc("uPulse"),t.rimPulse),l.uniform1f(h.loc("uHairW"),t.hairlineWidth),l.uniform1f(h.loc("uHairO"),t.hairlineOpacity),l.uniform1f(h.loc("uHairWhite"),t.hairlineWhite),l.uniform1f(h.loc("uLight"),+!!r.light),l.uniform3fv(h.loc("uLumps"),a),this.quadDraw(h),i&&i.count>0){let e=this.dot;l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE_MINUS_SRC_ALPHA),l.useProgram(e.p),l.uniform2f(e.loc("uSize"),this.sizePt.w,this.sizePt.h);let a=s/this.sizePt.w;l.uniform1f(e.loc("uScale"),a),l.uniform1f(e.loc("uLight"),+!!r.light),l.uniform1f(e.loc("uPoint"),Math.ceil((t.particleSize+1)*a)+2),l.bindBuffer(l.ARRAY_BUFFER,this.dots),this.dotsSize<i.data.length&&(l.bufferData(l.ARRAY_BUFFER,i.data.byteLength,l.DYNAMIC_DRAW),this.dotsSize=i.data.length),l.bufferSubData(l.ARRAY_BUFFER,0,i.data,0,3*i.count),l.enableVertexAttribArray(0),l.vertexAttribPointer(0,3,l.FLOAT,!1,0,0),l.drawArrays(l.POINTS,0,i.count),l.disable(l.BLEND)}}prime(e,t,a,i,r={}){if(!this.ok)return;let n=this.gl;n.enable(n.SCISSOR_TEST),n.scissor(0,0,1,1),this.render(e,t,a,i,r),n.disable(n.SCISSOR_TEST),this.clear()}dispose(){if(!this.ok)return;let e=this.gl;for(let t of(this.dropScreen(this.screens.content),this.dropScreen(this.screens.revealed),this.screens={content:null,revealed:null},this.blank&&e.deleteTexture(this.blank),this.blank=null,this.scratches.values()))this.drop(t);for(let t of(this.scratches.clear(),[this.main,this.blur,this.copy,this.dot]))e.deleteProgram(t.p);e.deleteBuffer(this.quad),e.deleteBuffer(this.dots)}}let B=["top","bottom","left","right","center"],z={look:"wave",wave:{},letGo:240,from:"top",colors:null,edge:0,tones:1,soft:0,dusk:0,wake:600,line:30,dots:.5,linger:.5,drag:.2,dragCurve:3,dragHaze:1,warm:3e3,gather:1500,hold:1.35,strike:1.8,sink:0,beat:0,snap:700,ripple:1,rippleRun:900,release:1200,run:1700,ramp:140,peek:.08,tight:15,curve:.4,alpha:1.1,brightness:1.8,dim:1.8,swell:.3,palette:{a:[.3868,.4775,.9051],b:[.3987,.2431,.0931],c:[.5,.5,.5],d:[.4333,.0268,.7671]}},I=`
html[data-sweep] { view-transition-name: root !important; }
html[data-sweep] [data-sweep-unnamed] { view-transition-name: none !important; }
html[data-sweep] [data-glass-gather] { view-transition-name: sweep-lean !important; }
html[data-sweep] [data-sweep-band] { view-transition-name: sweep-band !important; }
html[data-sweep] [data-sweep-kept] { view-transition-name: sweep-keep !important; }
@keyframes sweep-hold { from { opacity: 1; } to { opacity: 1; } }
html[data-sweep]::view-transition { pointer-events: none; }
html[data-sweep]::view-transition-group(*) { animation: sweep-hold 86400s linear both; }
html[data-sweep]::view-transition-image-pair(*) { isolation: auto; }
html[data-sweep]::view-transition-old(*),
html[data-sweep]::view-transition-new(*) { animation: none; mix-blend-mode: normal; opacity: 1; }
html[data-sweep]::view-transition-old(root) { z-index: 2; }
html[data-sweep]::view-transition-new(root) { z-index: 1; }
html[data-sweep]::view-transition-group(sweep-lean) { z-index: 2147483645; }
html[data-sweep]::view-transition-group(sweep-band) { z-index: 2147483646; }
html[data-sweep]::view-transition-group(sweep-keep) { z-index: 2147483647; }
html[data-sweep]::view-transition-old(sweep-lean),
html[data-sweep]::view-transition-old(sweep-band),
html[data-sweep]::view-transition-old(sweep-keep) { display: none; }
html[data-sweep]::view-transition-old(sweep-keep):only-child { display: block; }
`,O=["pointerdown","wheel","keydown"],W=`
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`,q=`
precision mediump float;
uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;    // 0..1 along the travel
uniform float uAlpha;
uniform float uTight;
uniform vec2  uTravel;      // where the crest starts and ends, in screens from the side it leaves
uniform float uFrom;        // 0 top, 1 bottom, 2 left, 3 right, 4 a ring from uOrigin
uniform vec2  uOrigin;      // where the ring opens, in pixels from the top left corner
uniform float uEdge;        // how far in from the edges its colour is left, in pixels (0: none)
uniform float uWake;        // how long the wake behind the front is, in pixels (0: a crest)
uniform float uLine;        // how thick the pale line at the front is, in pixels
uniform float uDots;        // how many specks of light the wake carries, 0..1
uniform float uDpr;
uniform float uLinger;      // how far past an edge the front is when its colour has gone, in screens
uniform vec4  uUnder;       // what a ring comes out from under: its centre and half size, in pixels (no size: nothing)
uniform float uUnderR;      // its corner radius, in pixels
uniform float uUnderA;      // 0..1, how much of it is still kept clear of the band
uniform float uDusk;        // 0..1, how much the page away from uOrigin darkens (while it leans in)
uniform float uTones;       // how far the colours run across the band and along it
uniform float uStops;       // 1: four colours of its own, 0: the palette
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uC3;
uniform float uHue;
uniform float uBrightness;
uniform float uSwell;
uniform float uCurve;       // how far the ends trail the middle, in screen heights
uniform float uCenter;      // where the curve centres, 0..1 across
uniform vec3  uPalA;
uniform vec3  uPalB;
uniform vec3  uPalC;
uniform vec3  uPalD;

#define PI 3.14159265359

vec3 pal(float t) {
  if (uStops < 0.5) return uPalA + uPalB * cos(2.0 * PI * (uPalC * t + uPalD));
  // Four colours in a ring, each run into the next.
  float f = fract(t) * 4.0;
  float k = smoothstep(0.0, 1.0, fract(f));
  if (f < 1.0) return mix(uC0, uC1, k);
  if (f < 2.0) return mix(uC1, uC2, k);
  if (f < 3.0) return mix(uC2, uC3, k);
  return mix(uC3, uC0, k);
}

// The page under the band darkens a little while it leans in, least at the point it leans towards.
vec4 dusked(vec4 c) {
  if (uDusk <= 0.0) return c;
  vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float near = exp(-distance(at, uOrigin) / (0.45 * min(uRes.x, uRes.y)));
  return vec4(c.rgb, c.a + (1.0 - c.a) * uDusk * (1.0 - near));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 s = vec2(uv.x, 1.0 - uv.y);   // from the top left corner
  // What a ring comes out from under is left clear: the band is drawn around it, not over it.
  float clear = 1.0;
  if (uUnder.z > 0.0) {
    vec2 q = abs(s * uRes - uUnder.xy) - uUnder.zw + uUnderR;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uUnderR;
    clear = mix(1.0, smoothstep(-0.5 * uDpr, 0.5 * uDpr, edge), uUnderA);
  }
  float pos = uTravel.x + uProgress * (uTravel.y - uTravel.x);
  float cross = s.x;
  float unit = uRes.y;   // what d is measured in, in pixels
  float d;
  if (uFrom > 3.5) {
    // A ring: how far out from where it opened, in screen heights.
    d = distance(s * uRes, uOrigin) / uRes.y - pos;
  } else {
    // A band: away from the side it leaves, down the screen from the top.
    bool sideways = uFrom > 1.5;
    float axis = sideways ? s.x : s.y;
    if (sideways) cross = s.y;
    if (mod(uFrom, 2.0) > 0.5) axis = 1.0 - axis;
    float shape = sideways ? uRes.x / uRes.y : uRes.y / uRes.x;
    if (sideways) unit = uRes.x;

    // The ends trail the middle on a parabola.
    float c = (cross - uCenter) / 0.5;
    float cc = clamp(c, -1.0, 1.0);
    d = axis - pos + uCurve * cc * cc;
    // Measured square to the band, not along its travel: its slanted ends would come out thinner.
    // Past the end of the curve (a band centred on something near a side of the screen runs
    // straight from there on) the measure is let go over a quarter of the screen, not at once:
    // the band would change its width along a line.
    float bend = 2.0 * uCurve * cc / 0.5 * (1.0 - smoothstep(1.0, 1.5, abs(c))) * shape;
    d /= sqrt(1.0 + bend * bend);
  }
  if (uWake > 0.5 && uStops > 0.5) {
    // A front with a wake. From the front back: a pale line, the light colour, the vivid one,
    // then the deep one thinning out; ahead of it, a faint dark haze.
    float far = d * unit;
    vec2 at = s * uRes;
    float turn = uFrom > 3.5 ? atan(at.y - uOrigin.y, at.x - uOrigin.x) / (2.0 * PI) : cross;
    float uneven = 1.0 + uTones * (sin(turn * 2.0 * PI * 3.0 + uTime * 0.6) * 0.18 + sin(turn * 2.0 * PI * 7.0 - uTime * 0.4) * 0.08);
    float b = max(-far, 0.0) / (uWake * uneven);
    float a = max(far, 0.0) / (uWake * 0.3);
    vec3 wakeCol = b < 0.07 ? mix(uC3, uC2, b / 0.07) : b < 0.22 ? mix(uC2, uC1, (b - 0.07) / 0.15) : mix(uC1, uC0, clamp((b - 0.22) / 0.4, 0.0, 1.0));
    float wakeA = step(far, 0.0) * min(0.9 * exp(-b * 4.5) + 0.35 * (1.0 - smoothstep(0.35, 1.0, b)), 1.0);
    float hazeA = step(0.0, far) * 0.45 * exp(-a * a * 1.6);
    vec3 rgb = uC0 * 0.45 * hazeA + wakeCol * wakeA;
    float alpha = hazeA + wakeA;

    // Specks of light in the wake, each in a cell of its own, coming and going.
    vec2 cell = floor(at / (16.0 * uDpr));
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 spot = (cell + 0.2 + 0.6 * vec2(fract(h * 17.0), fract(h * 71.0))) * 16.0 * uDpr;
    float speck = step(1.0 - uDots * 0.35, h) * (1.0 - smoothstep(0.5 * uDpr, 1.5 * uDpr, distance(at, spot)));
    speck *= (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * step(far, 0.0) * (1.0 - smoothstep(0.1, 1.0, b));
    rgb = rgb * (1.0 - speck) + vec3(speck);
    alpha = alpha * (1.0 - speck) + speck;

    // The colour it leaves on the edges of the screen: pale as it arrives, then vivid, then deep, then gone.
    float behindIt = max(-d, 0.0);
    float inset = min(min(at.x, uRes.x - at.x), min(at.y, uRes.y - at.y)) / max(uEdge, 1.0);
    float age = clamp(behindIt / uLinger, 0.0, 1.0);
    vec3 rimCol = age < 0.12 ? mix(uC3, uC2, age / 0.12) : age < 0.4 ? mix(uC2, uC1, (age - 0.12) / 0.28) : mix(uC1, uC0, (age - 0.4) / 0.6);
    rimCol = mix(rimCol, uC0, clamp(inset * 0.6, 0.0, 1.0));
    float rimA = exp(-inset * inset) * smoothstep(0.0, 0.04, behindIt) * (1.0 - smoothstep(0.55, 1.0, age)) * step(0.5, uEdge);
    rgb = rgb * (1.0 - rimA) + rimCol * rimA;
    alpha = alpha * (1.0 - rimA) + rimA;

    // The line at the front, over all of it.
    float line = 0.85 * exp(-far * far / (uLine * uLine));
    rgb = rgb * (1.0 - line) + mix(uC3, vec3(1.0), 0.6) * line;
    alpha = alpha * (1.0 - line) + line;

    float k = min(uAlpha, 1.0);
    gl_FragColor = dusked(vec4(rgb * uBrightness * k, alpha * k) * clear);
    return;
  }

  float band = exp(-d * d * uTight);

  // The slope of the crest, as if it stood up from the page: the colours turn with it.
  float slope = -2.0 * d * uTight * band;
  vec3 N = normalize(vec3(0.0, -slope * 0.18, 1.0));

  // A short, faint wake behind the crest, and a halo while it is mid-screen.
  float behind = max(-d, 0.0);
  float trail = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.12, 0.65, behind)) * 0.10;
  float halo = exp(-d * d * 2.5) * 0.05 * 4.0 * uProgress * (1.0 - uProgress);
  // The colour it leaves on the edges of the screen, where it has passed.
  vec2 px = s * uRes;
  float inset = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / max(uEdge, 1.0);
  float rim = exp(-inset * inset) * smoothstep(0.0, 0.12, behind) * step(0.5, uEdge);
  float intensity = clamp(max(band, trail) + halo * (1.0 - band) + rim, 0.0, 1.0);

  float ripple = sin(cross * 12.0 + uv.y * 3.0 + uTime * 0.40) * 0.015;
  float t = N.y * 0.08 + uv.y * 0.90 + cross * 0.16 + ripple + uHue + uTime * 0.04;
  // Several tones at once: the colours run across the band, front to back, and drift along it.
  float along = uFrom > 3.5 ? atan(s.y * uRes.y - uOrigin.y, s.x * uRes.x - uOrigin.x) / (2.0 * PI) : cross;
  t += uTones * (d * 2.4 + sin(along * 2.0 * PI * 2.0 + uTime * 0.30) * 0.14 + sin(along * 2.0 * PI * 5.0 - uTime * 0.22) * 0.06);
  // Neighbouring hues run into one another instead of standing in lanes (less so with tones on: they would run into one).
  float near = mix(0.18, 0.05, clamp(uTones, 0.0, 1.0));
  vec3 col = (pal(t) * 0.50 + pal(t - near) * 0.25 + pal(t + near) * 0.25) * uBrightness;

  vec3 H = normalize(normalize(vec3(0.35, 0.55, 0.9)) + vec3(0.0, 0.0, 1.0));
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 80.0);

  // Weaker as it comes on and as it leaves the screen.
  float entry = mix(0.2, 1.0, 4.0 * uProgress * (1.0 - uProgress));
  float bodyA = intensity * uAlpha * entry;
  float high = band * uAlpha * entry * uSwell;
  vec3 emit = (col * fresnel * 0.55 + vec3(spec) * 1.1) * high;
  gl_FragColor = dusked(vec4(col * bodyA + emit, min(bodyA + (fresnel * 0.4 + spec * 0.9) * high, 1.0)) * clear);
}`;function N(){if(void 0!==a)return a;a=null;let e=document.createElement("canvas"),t=e.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,depth:!1,stencil:!1});if(!t)return null;let i=(e,a)=>{let i=t.createShader(e);return i?(t.shaderSource(i,a),t.compileShader(i),i):null},r=i(t.VERTEX_SHADER,W),n=i(t.FRAGMENT_SHADER,q),o=t.createProgram();if(!r||!n||!o)return null;if(t.attachShader(o,r),t.attachShader(o,n),t.linkProgram(o),!t.getProgramParameter(o,t.LINK_STATUS))return console.warn("[sweep] the band shader failed to compile",t.getShaderInfoLog(n)),null;t.useProgram(o),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);let l=t.getAttribLocation(o,"a");t.enableVertexAttribArray(l),t.vertexAttribPointer(l,2,t.FLOAT,!1,0,0);let s={};for(let e of["uRes","uTime","uProgress","uAlpha","uTight","uTravel","uHue","uBrightness","uSwell","uCurve","uCenter","uFrom","uOrigin","uEdge","uWake","uLine","uDots","uDpr","uLinger","uUnder","uUnderR","uUnderA","uDusk","uTones","uStops","uC0","uC1","uC2","uC3","uPalA","uPalB","uPalC","uPalD"])s[e]=t.getUniformLocation(o,e);return e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.setAttribute("data-sweep-band",""),e.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0",e.addEventListener("webglcontextlost",()=>{e.remove(),a=void 0}),H(),a={canvas:e,gl:t,at:s,hue:.4*Math.random(),born:performance.now()}}function H(){if(document.querySelector("style[data-sweep-css]"))return;let e=document.createElement("style");e.setAttribute("data-sweep-css",""),e.textContent=I,document.head.appendChild(e)}function G(e){let t=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_ELEMENT),a=t.nextNode();for(;a;){let i=!0;if(!e.has(a)&&!a.hasAttribute("data-glass-gather")&&!a.hasAttribute("data-sweep-band")){let t=getComputedStyle(a),r=t.getPropertyValue("view-transition-name");r&&"none"!==r&&(a.setAttribute("data-sweep-unnamed",""),e.add(a)),i="none"!==t.display}a=i?t.nextNode():function(e){do if(e.nextSibling())return e.currentNode;while(e.parentNode())return null}(t)}}function X(e){for(let t of e)t.removeAttribute("data-sweep-unnamed");e.clear()}let $={anticipation:0,pull:0,inhale:0,gatherGlow:0,gatherDots:0};function K(){if(void 0!==i)return i;i=null;let e=document.createElement("canvas"),t=new U(e,{alpha:!0});if(!t.ok)return null;e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.setAttribute("data-sweep-band",""),e.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0";let a=()=>{let e=document.createElement("canvas");return e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.style.cssText="position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none",e},r={canvas:e,renderer:t,pictures:[a(),a()],cut:null};e.addEventListener("webglcontextlost",()=>{for(let t of(e.remove(),r.pictures))t.remove();i=void 0}),H();try{let e=document.createElement("style");e.setAttribute("data-sweep-cut",""),document.head.appendChild(e);let t=e.sheet;t&&(t.insertRule("html[data-sweep]::view-transition-old(root) {}",0),t.insertRule("html[data-sweep]::view-transition-new(sweep-lean) {}",1),r.cut=[t.cssRules[0],t.cssRules[1]])}catch{}return i=r,r}let Y=(e,t,a)=>[e[0]+(t[0]-e[0])*a,e[1]+(t[1]-e[1])*a,e[2]+(t[2]-e[2])*a],V=null,j=e=>e*e*(3-2*e),Z=e=>1-(1-e)**3,J=e=>{let t=e.replace("#",""),a=parseInt(3===t.length?t.replace(/./g,"$&$&"):t,16)||0;return[(a>>16)/255,(a>>8&255)/255,(255&a)/255]},Q=e=>new Promise(t=>setTimeout(t,e));function ee(e){let t=t=>{if(i(),t.target!==document.documentElement)return;let a=document.elementFromPoint(e.clientX,e.clientY);a instanceof HTMLElement&&a!==document.documentElement&&(t.stopImmediatePropagation(),a.closest("a[href], button, input, select, textarea, summary, [tabindex]")?.focus({preventScroll:!0}),a.click())},a=setTimeout(()=>i(),1500),i=()=>{clearTimeout(a),removeEventListener("click",t,!0)};addEventListener("click",t,!0)}let et=!1,ea=()=>"u">typeof document&&!document.hidden&&"function"==typeof document.startViewTransition&&!matchMedia("(prefers-reduced-motion: reduce)").matches,ei=(e,t,a,i)=>(function(e,t={}){let a=0,i=0,r=0,o=0,l=!1,s=h(e,t,(e,t,n)=>({gather:a,haze:i,front:r*n,ring:o}),()=>l);return s&&{lean:(e,t=e)=>{a=(0,n.O)(e,0,2),i=(0,n.O)(t)},ripple:(e,t)=>{r=(0,n.O)(e),o=(0,n.O)(t,0,2)},still:()=>void(l=!0),end:s.end,canvas:s.canvas}})(e,{span:t??Math.min(innerWidth,innerHeight),keep:a,soft:er(a),above:i,skip:a&&(e=>e===a)}),er=e=>{if(!e?.hasAttribute("data-sweep-keep"))return 0;let t=getComputedStyle(e);return Math.max(0,Math.min(parseFloat(t.paddingTop),parseFloat(t.paddingRight),parseFloat(t.paddingBottom),parseFloat(t.paddingLeft))||0)};function en(e,t,a,i){let r=a>0&&e instanceof HTMLElement?e:null;if(!r)return{to:e=>{},end:()=>{}};let n=r.getBoundingClientRect(),o={origin:r.style.transformOrigin,transform:r.style.transform};return r.style.transformOrigin=`${t.x-n.left}px ${t.y-n.top}px`,{to:e=>void(r.style.transform=`scale(${(1/(1+.16*a*Math.max(0,e-i))).toFixed(4)})`),end:()=>{r.style.transformOrigin=o.origin,r.style.transform=o.transform}}}let eo=null;function el(e,t=z.from){let a=e.getBoundingClientRect(),i="center"===t&&e.matches('[role="slider"]'),r={x:i?a.right-a.height/2:a.left+a.width/2,y:a.top+a.height/2},n=0;for(let e of document.querySelectorAll("[data-sweep-above]"))n=Math.max(n,e.getBoundingClientRect().bottom);let o=n<r.y?n:0,l="top"===t?{x:r.x,y:o}:"bottom"===t?{x:r.x,y:innerHeight}:"left"===t?{x:0,y:r.y}:"right"===t?{x:innerWidth,y:r.y}:r,s="center"===t&&n<r.y?(r.y-n)/1.15:1/0,u=i&&e.querySelector('[data-glass-slide="disc"]')||e;return{at:l,keep:e.closest("[data-sweep-keep]")??e,under:u,span:Math.min(innerWidth,innerHeight,s),above:o,from:t}}function es(e,t=z.from){let a=0,i=0,r=!1,o=[()=>{if(!e?.isConnected)return;let{at:a,keep:i,span:r,above:n}=el(e,t);!function(e,t={}){u||h(e,t,()=>null)?.end()}(a,{span:r??Math.min(innerWidth,innerHeight),keep:i,soft:er(i),above:n,skip:i&&(e=>e===i)})},()=>void("wave"===z.look&&K()||N())],l=()=>{if(r)return;let e=!et&&!eo&&ea()&&(0,n._)()?o.shift():void 0;if(e){try{e()}catch{}o.length&&s()}},s=()=>{"function"==typeof requestIdleCallback?i=requestIdleCallback(l,{timeout:2e3}):a=window.setTimeout(l,120)};return s(),()=>{r=!0,window.clearTimeout(a),i&&"function"==typeof cancelIdleCallback&&cancelIdleCallback(i)}}e.s(["SWEEP",0,z,"SWEEP_CSS",0,I,"pullPage",0,function(e,t=z.from){let a=!1,i=!1,r=null,o=()=>{},l=()=>{},s=z.warm>0?window.setTimeout(()=>void(l=es(e,t)),z.warm):0,u=()=>{window.clearTimeout(s),l()},h=()=>{r&&eo===r&&(eo=null,r.lean.end()),r=null},f=()=>{if(r&&eo!==r)r=null;else{let i=(0,n.O)(Number(e.getAttribute("aria-valuenow"))/100||0);if(!r&&i>0&&z.drag>0){let{at:i,keep:n,span:o,above:l}=el(e,t),s=ei(i,o,n,l);s?r=eo={lean:s,gather:0,haze:0}:a=!1}if(r&&(i<=0&&!a||!r.lean.canvas.isConnected)&&(h(),a=!1),r){let e=i**Math.max(.05,z.dragCurve);return r.gather=z.drag*e,r.haze=z.dragHaze*e,r.lean.lean(r.gather,r.haze),!0}if(a)return!0}return i=!1},d=()=>{if(a=!0,u(),i||!ea()||et)return;let e=(0,n._)();e&&(i=!0,o=e.drive(f))},c=()=>void(a=!1),m=["pointerdown","keydown"],p=["pointerup","pointercancel","keyup","blur"];for(let t of m)e.addEventListener(t,d);for(let t of p)e.addEventListener(t,c);return()=>{for(let t of m)e.removeEventListener(t,d);for(let t of p)e.removeEventListener(t,c);u(),o(),h()}},"sweepFrom",0,el,"sweepPage",0,function({at:e,keep:t,under:a=t,span:i,above:o,tune:l,work:s,change:u,...h}){let E={...z,...l},S=h.from??E.from,A=void 0!==h.colors?h.colors:E.colors,M=eo;eo=null;let P=ea()&&!et?(0,n._)():null,C=P&&"wave"===E.look?K():null;if(P&&C)return function({point:e,keep:t,under:a,span:i,above:o,work:l,change:s,S:u,from:h,colors:E,taken:S,engine:A,w:M}){let P,C,k;et=!0;let F=t instanceof HTMLElement?t:null,L=F?.contains(document.activeElement)?document.activeElement:null;F&&(F.inert=!0);let _=()=>{F&&F.inert&&(F.inert=!1,L?.isConnected&&document.activeElement===document.body&&L.focus({preventScroll:!0}))},{canvas:D,renderer:U,pictures:B}=M,z=document.documentElement,I=innerWidth,W=innerHeight,q=S?.lean.canvas.isConnected?S:null,N=!q,H=q?q.lean:N?null:ei(e,i,t,o),K=q?.gather??0,ea=q?.haze??0,er=en(t,e,u.sink,K),eo="center"===h,el=eo?"center":"left"===h||"right"===h?"horizontal":"vertical",es="right"===h,eu="top"===h,eh=(0,n.O)(Math.sqrt(I*W/334836),.6,2.2),ef=I/eh,ed=W/eh,ec=(C={type:el,anticipation:.5,travel:2.28,launchGap:0,linger:-.35,rimFade:3.03,returnSpeed:1.45,pull:24,inhale:56,gatherGlow:.33,gatherDots:1,amplitude:34,lensWidth:150,aberration:.78,swell:22,blur:18,blurAhead:90,blurBehind:240,lead:130,tail:300,strength:.92,rimWidth:14,rimUnevenness:1,rimStrength:.82,rimSoftness:343,cornerRadius:62,rimPulse:.6,hairlineWidth:1.5,hairlineOpacity:.9,hairlineWhite:.95,hairlineLinger:.47,hairlineFade:3,orientation:.5,particleCount:64,particleSize:1.8,particleReach:150,particleFlight:30,particleGap:24,particleLife:2.19,particleSpread:1,palette:f.colorful},"center"!==el?C:{...C,anticipation:.25,travel:3.43,rimFade:2.51,hairlineLinger:.96,strength:.6,rimStrength:.6,aberration:0,gatherGlow:0,gatherDots:0,particleCount:89,particleLife:3.93,particleSpread:.64,palette:f.green,cornerRadius:48,pull:14.4,inhale:33.6,amplitude:20.4,lensWidth:90,swell:13.2,blur:10.8,blurAhead:54,blurBehind:144,lead:78,tail:180,rimSoftness:205.8,particleReach:90,particleFlight:18,particleGap:11});for(let[e,t]of Object.entries({...eo&&!N?$:null,...u.wave}))"number"==typeof t&&Number.isFinite(t)&&(ec[e]=t);ec.palette=function(e,t){if(e){let[t,a,i,r]=[0,1,2,3].map(t=>(e=>{let[t,a,i]=J(e);return[255*t,255*a,255*i]})(e[t%e.length]));return{colors:[a,i,t,r,a,Y(i,r,.5),Y(a,t,.5)],ahead:r,behind:t}}let a=e=>[0,1,2].map(a=>255*(0,n.O)(t.a[a]+t.b[a]*Math.cos(2*Math.PI*(t.c[a]*e+t.d[a]))));return{colors:[0,1,2,3,4,5,6].map(e=>a(e/7)),ahead:Y(a(.2),[255,255,255],.45),behind:Y(a(.7),[0,0,0],.3)}}(E,u.palette),ec.cornerRadius=0,ec.hairlineWidth/=Math.sqrt(eh),ec.particleSize/=Math.sqrt(eh);let em=function(e){if(!V){let e=document.createElement("canvas");e.width=e.height=1,V=e.getContext("2d",{willReadFrequently:!0})}if(!V)return!1;V.clearRect(0,0,1,1),V.fillStyle=e,V.fillRect(0,0,1,1);let[t,a,i]=V.getImageData(0,0,1,1).data,r=e=>(e/=255)<=.04045?e/12.92:Math.pow((e+.055)/1.055,2.4);return .2126*r(t)+.7152*r(a)+.0722*r(i)>.3}((0,n.T)(document.body)),ep=em?(k={...ec},k.strength*=.6,k.rimStrength*=.6,k.hairlineOpacity*=.6,k.gatherGlow*=.6,k.blur*=.35,k.blurBehind*=.5,(ec.palette===f.mono||ec.palette===d.mono)&&(k.hairlineOpacity=0),k.palette=function(e){for(let t in f)if(f[t]===e)return d[t];return e}(ec.palette),k):ec,eg=c(ep),ev=function(e){let t=[];for(let a=0;a<Math.round(e.particleCount);a++){let i=a+1,r=e=>i*e%1,n=r(.5497004779);t.push({index:i,column:(2*r(.7548776662)-1)*.92,heading:2*r(.7548776662)*Math.PI,pace:.35+.72*Math.sqrt(r(.8191725134)),drift:15+50*r(.6710436067),sway:3+11*r(.4142135624),swayRate:2.5+3.5*r(.7320508076),twinkleRate:8+12*r(.2360679775),phase:2*r(.6180339887)*Math.PI,life:e.particleLife*(.4+.6*r(.6457513111)),size:e.particleSize*(.55+.45*n*n),brightness:.3+.7*r(.6055512755),hop:.16+.14*r(.1231056256),hopOffset:r(.472135955)})}return t}(ep),ex={data:new Float32Array(3*ev.length),count:0},ew=b(),eb={x:0,y:0,a:0},ey=eo&&a?.isConnected?a.getBoundingClientRect():null,eR=es?I-e.x:e.x,eT=eu?W-e.y:e.y;if(eo)P=ey&&ey.width>0?{x:ey.left,y:ey.top,w:ey.width,h:ey.height}:{x:eR-29*eh,y:eT-29*eh,w:58*eh,h:58*eh};else if("horizontal"===el){let e=W-48*eh;P={x:-20*eh,y:(W-e)/2,w:40*eh,h:e}}else{let e=I-48*eh;P={x:(I-e)/2,y:W-20*eh,w:e,h:40*eh}}let eE={x:P.x/eh,y:P.y/eh,w:P.w/eh,h:P.h/eh},eS=Math.min(2,devicePixelRatio||1,Math.sqrt(9e6/(I*W))),eA=Math.max(1,Math.round(I*eS)),eM=Math.max(1,Math.round(W*eS)),eP=e=>e.hasAttribute("data-glass-skip")||e===t,eC=(e,t)=>{let a=B[e];a.isConnected||document.body.appendChild(a),(a.width!==eA||a.height!==eM)&&(a.width=eA,a.height=eM);let i=a.getContext("2d");return!!i&&(i.setTransform(es?-eS:eS,0,0,eu?-eS:eS,es?eA:0,eu?eM:0),i.globalAlpha=1,i.fillStyle=(0,n.T)(document.body),i.fillRect(0,0,I,W),(0,r.s)(i,document.body,{origin:{left:0,top:0},region:{left:0,top:0,right:I,bottom:W},skip:eP}),U.setScreen(a,ef,ed,ep.blur,t),!0)};D.width=eA,D.height=eM,D.style.width=`${I}px`,D.style.height=`${W}px`,D.style.transform=es||eu?`scale(${es?-1:1}, ${eu?-1:1})`:"",U.clear();let ek=(e=0,t=0)=>{let a=ew.radius-60;if(a<=0)return"none";let i=[],r=(a,r)=>i.push(`${(a-e).toFixed(1)}px ${(r-t).toFixed(1)}px`);for(let[e,t]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])r(e*I,t*W);let n=Math.cos(ew.tilt),o=Math.sin(ew.tilt);for(let e=0;e<=56;e++){let t=e/56*Math.PI*2,i=((Math.cos(t)>=0?ew.spine:-ew.spine)+a*Math.cos(t))/ew.squash,l=a*Math.sin(t),s=(ew.ox+n*i-o*l)*eh,u=(ew.oy+o*i+n*l)*eh;r(es?I-s:s,eu?W-u:u)}return`polygon(evenodd, ${i.join(", ")})`},eF=60+ep.swell+12,eL="waiting",e_=performance.now(),eD=0,eU=0,eB=0,ez=1,eI={gather:K,haze:ea},eO=!1,eW=null,eq=null,eN=new Set,eH=()=>{for(let e of M.cut??[])e.style.clipPath=""},eG=()=>{let e=!!eW&&!ew.hasCleared;eW?.skipTransition(),H?.end(),H=null,_(),e&&eO&&(eO=!1,eC(1,"content"))},eX=e=>{eG(),e instanceof PointerEvent&&e.isPrimary&&0===e.button&&ee(e)},e$=()=>{for(let e of(eW=null,eq?.cancel(),eq=null,eH(),O))removeEventListener(e,eX,!0);z.removeAttribute("data-sweep"),X(eN),t?.removeAttribute("data-sweep-kept"),"run"===eL&&eG()},eK=()=>{eB=performance.now(),ez=eI.gather,eL="run"},eY=e=>e.catch(()=>{}).then(()=>{eG(),eO=!1,eC(0,"content"),requestAnimationFrame(eK)}),eV=()=>{eL="turn",H?.still(),eC(0,"content"),document.body.appendChild(D),G(eN),z.setAttribute("data-sweep",""),ey&&t?.setAttribute("data-sweep-kept","");let e=Promise.resolve(),a=!1,i=document.startViewTransition(async()=>{e=Promise.resolve().then(s),(a=!await Promise.race([e.then(()=>!0,()=>!0),Q(200).then(()=>!1)]))||(eO=eC(1,"revealed"),G(eN))});eW=i,i.finished.catch(()=>{}).then(e$),i.ready.then(()=>{if(a){i.skipTransition(),eY(e);return}if(ey)try{(eq=z.animate({opacity:[1,0]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"})).pause()}catch{}for(let e of O)addEventListener(e,eX,{capture:!0,passive:!0});eK()},()=>void eY(e))},ej=()=>{H?.end(),H=null,er.end(),eW?.skipTransition(),eH(),U.lost||U.clear(),D.remove(),et=!1,_()};Promise.all([l,Q(N?0:u.gather)]).then(()=>u.beat>0?Q(u.beat):void 0).then(()=>{eD=performance.now(),eU=eI.gather,eL="snap"},ej);let eZ=ey?Math.max(...[ey.left,ey.right].flatMap(e=>[ey.top,ey.bottom].map(t=>Math.hypot(e-(ey.left+ey.width/2),t-(ey.top+ey.height/2))))):0;return A.drive(()=>{if(!et)return!1;let e=performance.now(),{gather:t,haze:a}=eI;if(N&&"snap"===eL)return eV(),!0;if(N&&"waiting"===eL)return!0;if("waiting"===eL||"snap"===eL){let i=(0,n.O)((e-e_)/(u.gather+u.beat));if(t=K+Math.max(0,u.hold-K)*j(i)*i,a=ea,"snap"===eL){let i=Math.max(u.strike,eU),r=i>0?u.snap*(1-eU/i):0,o=r>0?(0,n.O)((e-eD)/r):1;if(t=eU+(i-eU)*Z(o),a=ea+(1-ea)*j(o),o>=1)return eI={gather:t,haze:a},H?.lean(t,a),er.to(t),eV(),!0}}else if("run"===eL){if(U.lost)return ej(),!1;let i=e-eB,r=(0,n.O)(i/(1e3*eg)),o=Math.max(0,1-Math.max(0,i-1e3*ep.anticipation)/Math.max(1,u.letGo))**2;if(t=ez*o,a=Math.min(1,ez)*o,r>=1)return ej(),!1;if(!function(e,t,a,i,r,n){let o,l,s,u,h=c(r),f=Math.min(Math.max(e,0),1)*h,d=f-r.anticipation,y=w(0,Math.max(r.anticipation,.001),f),R=Math.min(Math.max(d/r.travel,0),1),T=(o=r.easeX1??.22,l=r.easeY1??1,s=r.easeX2??.36,u=r.easeY2??1,.22===o&&1===l&&.36===s&&1===u?p:((o!==g[0]||l!==g[1]||s!==g[2]||u!==g[3])&&(g=[o,l,s,u],v=m(Math.min(Math.max(o,0),1),l,Math.min(Math.max(s,0),1),u)),v))(R),E="center"===r.type,S="horizontal"===r.type,A=E?1:1.4,M=t.x+t.w/2,P=t.y+t.h/2,C=Math.min(t.w,t.h)/2,k=S?t.h:t.w,F=E?0:Math.max(0,k/2-C),L=S?Math.PI/2:0,_=Math.cos(L),D=Math.sin(L),U=0*k/2*r.orientation,B=0*r.orientation*.45,z=L+B,I=w(0,.45,T),O=Math.cos(z),W=Math.sin(z),q=0;for(let e=0;e<4;e++){let t=(1&e?a:0)-M-U*_,r=(2&e?i:0)-P-U*D;q=Math.max(q,Math.hypot((O*t+W*r)*A,-W*t+O*r))}let N=q+(r.swell+60)*A,H=1-w(.2,.55,R),G=C+Math.max(r.launchGap,0),X=d<0?G+r.inhale*(1-y):G+(N+100-G)*T,$=Math.min(.5*Math.max(r.gatherGlow,0),1),K=C-r.rimSoftness,Y=q+(r.rimSoftness+r.swell)*A,V=n??b(),j=w(0,.1,T);V.ox=M+U*j*_,V.oy=P+U*j*D,V.tilt=L+B*j,V.spine=F*(1-I),V.radius=X,V.moved=T,V.squash=1+(A-1)*w(0,.5,T),V.time=f,V.energy=w(0,.05,R)*H,V.swell=r.swell*w(0,.3,T),V.width=a,V.height=i,V.gravity=r.pull*y*(1-w(0,.22,d)),V.glow=d<0?$*y:($+(1-$)*w(0,.07,R))*H,V.clearRadius=K+(Y-K)*x((d-r.linger)/Math.max(r.rimFade,.01)),V.hairClearRadius=K+(Y-K)*x((d-r.linger-r.hairlineLinger)/Math.max(r.hairlineFade,.01)),V.rim=r.rimStrength*w(0,.1,R)*(1-w(.9,1,f/h)),V.sparkle=w(0,.35*Math.max(r.anticipation,.001),f),V.flying=Math.max(d,0),V.launched=d>0,V.hasCleared=X>N,V.ring=E,V.sideways=S,V.hold=E?C:0}(r,eE,ef,ed,ep,ew),eW){if(ew.hasCleared)eG();else if(M.cut){M.cut[0].style.clipPath=ek();let e=H?.canvas.getBoundingClientRect();M.cut[1].style.clipPath=e?ek(e.left,e.top):""}eq&&(eq.currentTime=1e3*j((0,n.O)((ew.radius*eh-eZ-24)/(.3*W))))}let l=0;for(let e of ev)!function(e,t,a,i,r={x:0,y:0,a:0}){let n=.5+.5*Math.sin(t.time*e.twinkleRate+e.phase),o=e.brightness*(.7+.3*n),l=Math.min(Math.max(i.particleSpread,0),1),s=a.x+a.w/2,u=a.y+a.h/2;if(!t.launched){let n=t.time/e.hop+e.hopOffset,l=Math.floor(n),h=n-l,f=w(0,.25,h)*(1-w(.55,1,h)),d=1-w(.75*i.anticipation,i.anticipation,t.time),c=t.sparkle*f*d*o*i.gatherDots;if(t.ring){let t=2*T(e.index,l,1)*Math.PI,n=Math.min(a.w,a.h)/2+i.particleGap+i.particleFlight,o=n+Math.max(i.particleReach-n,0)*T(e.index,l,2)-i.particleFlight*h*h;return r.x=s+Math.cos(t)*o,r.y=u+Math.sin(t)*o,r.a=c}let m=(t.sideways?a.h:a.w)/2,p=(t.sideways?a.w:a.h)/2,g=(2*T(e.index,l,1)-1)*(m+24),v=i.particleGap+i.particleFlight,x=v+Math.max(i.particleReach-v,0)*T(e.index,l,2),b=Math.min(a.w,a.h)/2,y=p+x,R=Math.min(Math.max(g,-m+b),m-b),E=t.sideways?s+y:s+g,S=t.sideways?u+g:u-y,A=(t.sideways?s+p:s+R)-E,M=(t.sideways?u+R:u-p)-S,P=Math.max(Math.hypot(A,M),1),C=i.particleFlight*h*h;return r.x=E+A/P*C,r.y=S+M/P*C,r.a=c}let h=(1-w(.55*e.life,e.life,t.flying))*o,f=e.sway*Math.sin(e.swayRate*t.flying+e.phase)*Math.min(t.flying/.25,1);if(t.ring){let i=Math.min(a.w,a.h)/2,n=i+((t.radius-i)*e.pace+e.drift*t.flying)*l,o=Math.cos(e.heading),s=Math.sin(e.heading);return r.x=t.ox+o*n-s*f,r.y=t.oy+s*n+o*f,r.a=h}let d=Math.min(a.w,a.h)/2,c=1+.22*t.moved*e.pace*l,m=e.column*(t.sideways?a.h:a.w)/2*c+f,p=(d+(t.radius-d)*e.pace*l)*(1-.3*e.column*e.column)+e.drift*t.flying*l,g=Math.cos(t.tilt),v=Math.sin(t.tilt);r.x=t.ox+g*m+v*p,r.y=t.oy+v*m-g*p,r.a=h}(e,ew,eE,ep,eb),!(eb.a<=.002)&&(ex.data[3*l]=eb.x,ex.data[3*l+1]=eb.y,ex.data[3*l+2]=Math.floor(10*e.size)+Math.min(eb.a,.999),l++);ex.count=l,U.setSize(ef,ed),U.setBlur(ep.blur),U.render(ew,ep,function(e,t,a,i){let r=4*(Math.max(t/2-0,0)+Math.max(a/2-0,0)+.5*Math.PI*0);for(let t=0;t<7;t++){let a=R(t,12.9898,1.3),n=R(t,78.233,4.1),o=R(t,39.425,2.7),l=r*(t+.35*a)/7+e*(-22+44*n)*(1+2*i),s=r/7*(.2+.25*o),u=(.25+.3*i)*Math.sin(e*(1.1+1.2*a)*(1+i)+2.4*t);y[3*t]=l,y[3*t+1]=s,y[3*t+2]=(.2+2.6*n)*(1+u)}return y}(r*eg,ef,ed,ep.rimPulse),ex,{floor:0,gain:1,round:!0,same:!eO,light:em,release:eO?eF:0})}return eI={gather:t,haze:a},H?.lean(t,a),er.to(t),!0}),!0}({point:e,keep:t,under:a,span:i,above:o,work:s,change:u,S:E,from:S,colors:A?.length?A:null,taken:M,engine:P,w:C});let k=P&&N();if(!P||!k)return M?.lean.end(),!1;et=!0;let F=t instanceof HTMLElement?t:null,L=F?.contains(document.activeElement)?document.activeElement:null;F&&(F.inert=!0);let{canvas:_,gl:D,at:U}=k,I=document.documentElement,W=innerWidth,q=innerHeight,H=Math.min(2,devicePixelRatio||1),er=M?.lean.canvas.isConnected?M:null,el=er?er.lean:ei(e,i,t,o),es=er?.gather??0,eu=er?.haze??0,eh=en(t,e,E.sink,es),ef=A?.length?A:null,ed="center"===S,ec="left"===S||"right"===S,em="bottom"===S||"right"===S,ep=E.wake>0&&!!ef,eg=Math.max(.2,E.linger),ev=ep?eg:Math.max(.2,Math.sqrt(4.6/E.tight)),ex=Math.hypot(Math.max(e.x,W-e.x),Math.max(e.y,q-e.y))/q,ew=ed?{start:0,end:ex+ev}:{start:-.2,end:1+ev+E.curve},eb=(0,n.O)(ec?e.y/q:e.x/W),ey=(e,t)=>{let a=em?1-t:t;return ec?[a*W,e*q]:[e*W,a*q]},eR=(t,a=0,i=0)=>{let r=ew.start+(ew.end-ew.start)*t,o=[],l=(e,t)=>o.push(`${(e-a).toFixed(1)}px ${(t-i).toFixed(1)}px`);if(ed){for(let[e,t]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])l(e*W,t*q);for(let t=0;t<=48;t++){let a=t/48*Math.PI*2;l(e.x+Math.cos(a)*r*q,e.y+Math.sin(a)*r*q)}return`polygon(evenodd, ${o.join(", ")})`}for(let e=0;e<=32;e++){let t=-.02+1.04*e/32,a=(0,n.O)((t-eb)/.5,-1,1);l(...ey(t,r-E.curve*a*a))}return l(...ey(1.02,r+3)),l(...ey(-.02,r+3)),`polygon(${o.join(", ")})`},eT=ec?W:q,eE=ed?0:.5*Math.max(0,E.soft)*eT/Math.sqrt(E.tight),eS=eE>0?function({zone:e,along:t,lag:a,center:i,sideways:r,far:o}){let l=a+e,s=Math.ceil((l+e+1.5*t)/4),u=4*s,h=document.createElement("canvas");h.width=r?s:96,h.height=r?96:s;let f=h.getContext("2d");if(!f)return null;let d=f.createImageData(h.width,h.height);for(let t=0;t<96;t++){let u=(0,n.O)(((t+.5)/96-i)/.5,-1,1),f=l-a*u*u;for(let a=0;a<s;a++){let i=(0,n.O)(((a+.5)*4-f+e)/(2*e)),l=o?s-1-a:a;d.data[(r?t*h.width+l:l*h.width+t)*4+3]=Math.round(255*i*i*(3-2*i))}}f.putImageData(d,0,0);let c=h.toDataURL("image/png"),m=new Image;return m.src=c,m.decode?.().catch(()=>{}),{url:c,length:u,crest:l,read:m}}({zone:eE,along:eT,lag:E.curve*eT,center:eb,sideways:ec,far:em}):null,eA=((ed?ex:1+E.curve+eE/eT)-ew.start)/(ew.end-ew.start);_.width=Math.round(W*H),_.height=Math.round(q*H),_.style.width=`${W}px`,_.style.height=`${q}px`,D.viewport(0,0,_.width,_.height),D.uniform2f(U.uRes,_.width,_.height),D.uniform1f(U.uTight,E.tight),D.uniform2f(U.uTravel,ew.start,ew.end),D.uniform1f(U.uHue,k.hue),D.uniform1f(U.uBrightness,"dark"===I.getAttribute("data-theme")?E.dim:E.brightness),D.uniform1f(U.uSwell,E.swell),D.uniform1f(U.uCurve,E.curve),D.uniform1f(U.uCenter,eb),D.uniform1f(U.uFrom,B.indexOf(S)),D.uniform2f(U.uOrigin,e.x*H,e.y*H),D.uniform1f(U.uEdge,E.edge*H),D.uniform1f(U.uTones,E.tones),D.uniform1f(U.uWake,E.wake*H),D.uniform1f(U.uLine,Math.max(.5,E.line)*H),D.uniform1f(U.uDots,E.dots),D.uniform1f(U.uDpr,H),D.uniform1f(U.uLinger,eg);let eM=ed&&a?a.getBoundingClientRect():null,eP=()=>{let e=a?.isConnected?a.getBoundingClientRect():null;if(!a||!e||e.width<=0)return;let t=Math.min(e.width/2,e.height/2,parseFloat(getComputedStyle(a).borderTopLeftRadius)||0);D.uniform4f(U.uUnder,(e.left+e.width/2)*H,(e.top+e.height/2)*H,e.width/2*H,e.height/2*H),D.uniform1f(U.uUnderR,t*H)};D.uniform4f(U.uUnder,0,0,0,0),eM&&eP();let eC=eM?Math.max(Math.hypot(eM.left-e.x,eM.top-e.y),Math.hypot(eM.right-e.x,eM.top-e.y),Math.hypot(eM.left-e.x,eM.bottom-e.y),Math.hypot(eM.right-e.x,eM.bottom-e.y)):0,ek=[(eC+24)/(ew.end*q),(eC+24)/(ew.end*q)+.3/ew.end].map(e=>(0,n.O)(e,0,.98));if(D.uniform1f(U.uStops,+!!ef),ef)for(let e=0;e<4;e++)D.uniform3f(U[`uC${e}`],...J(ef[e%ef.length]));let{a:eF,b:eL,c:e_,d:eD}=E.palette;D.uniform3f(U.uPalA,eF[0],eF[1],eF[2]),D.uniform3f(U.uPalB,eL[0],eL[1],eL[2]),D.uniform3f(U.uPalC,e_[0],e_[1],e_[2]),D.uniform3f(U.uPalD,eD[0],eD[1],eD[2]),D.clearColor(0,0,0,0),D.clear(D.COLOR_BUFFER_BIT),document.body.appendChild(_);let eU=E.hold>=E.strike,eB="waiting",ez=performance.now(),eI=0,eO=0,eW=0,eq=1,eN=1,eH={gather:es,haze:eu,progress:0,strength:0},eG=null,eX=[],e$=new Set,eK=()=>{eG?.skipTransition(),el?.end(),el=null},eY=e=>{eK(),e instanceof PointerEvent&&e.isPrimary&&0===e.button&&ee(e)},eV=()=>{for(let e of(eG=null,eX))e.cancel();for(let e of(eX=[],O))removeEventListener(e,eY,!0);I.removeAttribute("data-sweep"),X(e$),t?.removeAttribute("data-sweep-kept"),"run"===eB&&eK()},ej=()=>{eW=performance.now(),eq=eH.strength,eN=eH.gather,eB="run"},eZ=()=>{el?.end(),el=null,eh.end(),eG?.skipTransition(),_.remove(),et=!1,F&&(F.inert=!1,L?.isConnected&&document.activeElement===document.body&&L.focus({preventScroll:!0}))};return Promise.all([s,Q(E.gather)]).then(()=>E.beat>0?Q(E.beat):void 0).then(()=>{eI=performance.now(),eO=eH.gather,eB="snap"},eZ),P.drive(()=>{let e;if(!et)return!1;let a=performance.now(),{gather:i,haze:r,progress:o,strength:l}=eH,s={along:0,ring:0};if("waiting"===eB||"snap"===eB){let e=(0,n.O)((a-ez)/(E.gather+E.beat));if(i=es+Math.max(0,E.hold-es)*j(e)*e,r=eU?Math.max(eu,Math.min(1,i)):eu,l=(eU?1:.55)*j(e),o=E.peek*j(e),"snap"===eB){let e,o,s,h=Math.max(E.strike,eO),f=h>0?E.snap*(1-eO/h):0,d=f>0?(0,n.O)((a-eI)/f):1;i=eO+(h-eO)*Z(d),r=eu+(1-eu)*j(d),l=Math.max(l,j(d)),d>=1&&(eB="turn",el?.still(),G(e$),I.setAttribute("data-sweep",""),eM&&t?.setAttribute("data-sweep-kept",""),e=Promise.resolve(),o=!1,eG=s=document.startViewTransition(async()=>{e=Promise.resolve().then(u),(o=!await Promise.race([e.then(()=>!0,()=>!0),Q(200).then(()=>!1)]))||G(e$)}),s.finished.catch(()=>{}).then(eV),s.ready.then(()=>{if(o){s.skipTransition(),e.catch(()=>{}).then(()=>{eK(),requestAnimationFrame(ej)});return}let t=(e,t=0,a=0)=>void(((e,t=0,a=0)=>{if(!eS)return!1;try{let i=e=>{let i=(ew.start+(ew.end-ew.start)*e)*eT-eS.crest,r=em?eT-i-eS.length:i;return ec?`${(r-t).toFixed(1)}px ${-a}px`:`${-t}px ${(r-a).toFixed(1)}px`},r=ec?`${eS.length}px ${q}px`:`${W}px ${eS.length}px`,n=`url("${eS.url}")`,o=I.animate({maskImage:[n,n],maskSize:[r,r],maskRepeat:["no-repeat","no-repeat"],maskPosition:[i(0),i(1)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:e});return o.pause(),eX.push(o),!0}catch{return!1}})(e,t,a)||((e,t=0,a=0)=>{try{let i=I.animate({clipPath:[eR(0,t,a),eR(1,t,a)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:e});i.pause(),eX.push(i)}catch{}})(e,t,a));t("::view-transition-old(root)");let a=el?.canvas.getBoundingClientRect();if(a&&t("::view-transition-new(sweep-lean)",a.left,a.top),eM)try{let e=I.animate({opacity:[1,1,0,0],offset:[0,ek[0],ek[1],1]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"});e.pause(),eX.push(e)}catch{}for(let e of O)addEventListener(e,eY,{capture:!0,passive:!0});ej()},()=>e.catch(()=>{}).then(()=>{eK(),ej()})))}}else if("run"===eB){let e=a-eW,t=(0,n.O)(e/E.run),u=Math.max(0,1-e/E.release)**2;i=eN*u,r=Math.min(1,eN)*u;let h=E.rippleRun>0?(0,n.O)(e/E.rippleRun):1;for(let a of(s={along:.08+.92*(1-(1-h)**2.4),ring:E.ripple*(1-h)**1.2*j((0,n.O)(e/E.ramp))},o=E.peek+(1-E.peek)*(1-(1-t)**2.4),l=(ep?1-j((0,n.O)((t-.7)/.3)):(1-t)**1.2)*(eq+(1-eq)*j((0,n.O)(e/E.ramp))),eX))a.currentTime=1e3*(0,n.O)(o);if(eG&&o>=eA&&eK(),t>=1)return eZ(),!1}return eH={gather:i,haze:r,progress:o,strength:l},el?.lean(i,r),eh.to(i),el?.ripple(s.along,s.ring),D.uniform1f(U.uTime,(a-k.born)/1e3),D.uniform1f(U.uProgress,o),D.uniform1f(U.uAlpha,(0,n.O)(l*E.alpha,0,1.5)),D.uniform1f(U.uUnderA,"run"===eB?(e=o,1-j((0,n.O)((e-ek[0])/Math.max(.001,ek[1]-ek[0])))):1),D.uniform1f(U.uDusk,(0,n.O)(E.dusk)*(0,n.O)(i)),eM&&eP(),D.clear(D.COLOR_BUFFER_BIT),D.drawArrays(D.TRIANGLE_STRIP,0,4),!0}),!0},"warmSweep",0,es],3981)}]);