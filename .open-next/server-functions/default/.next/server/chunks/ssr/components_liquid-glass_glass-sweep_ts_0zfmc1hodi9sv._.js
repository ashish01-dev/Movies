module.exports=[21645,a=>{"use strict";let b,c,d;var e=a.i(88823),f=a.i(7496);let g=`#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,h=`#version 300 es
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
}`,i=null,j={colorful:{colors:[[255,201,21],[126,196,255],[180,40,230],[235,100,160],[255,176,122],[154,160,255],[127,217,238]],ahead:[255,122,182],behind:[90,190,255]},green:{colors:[[53,186,0],[140,235,90],[0,196,110],[190,250,130],[40,160,60],[110,225,160],[90,210,40]],ahead:[196,255,120],behind:[0,150,70]},ocean:{colors:[[40,120,255],[90,200,255],[20,80,200],[120,230,240],[60,150,255],[150,180,255],[0,180,220]],ahead:[150,230,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[255,200,80],[240,70,90],[255,170,120],[220,90,200],[255,120,80]],ahead:[255,220,120],behind:[200,60,160]},mono:{colors:[[240,240,245],[200,205,215],[255,255,255],[170,175,190],[225,228,235],[190,195,205],[245,245,250]],ahead:[255,255,255],behind:[160,165,180]}},k={colorful:{colors:[[255,186,0],[70,160,255],[180,40,230],[235,90,150],[255,140,80],[120,110,255],[40,190,220]],ahead:[235,90,150],behind:[70,160,255]},green:{colors:[[53,186,0],[40,160,60],[0,196,110],[90,210,40],[0,150,70],[60,200,120],[70,180,20]],ahead:[53,186,0],behind:[0,150,70]},ocean:{colors:[[40,120,255],[20,80,200],[60,150,255],[0,140,220],[30,70,220],[90,130,255],[0,160,230]],ahead:[60,150,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[240,150,40],[240,70,90],[255,120,80],[220,90,200],[235,100,60]],ahead:[255,140,60],behind:[200,60,160]},mono:{colors:[[150,154,162],[120,124,134],[175,178,186],[105,109,118],[140,144,152],[165,168,176],[128,132,140]],ahead:[175,178,186],behind:[100,104,112]}};function l(a){return a.anticipation+Math.max(.6*a.travel,a.linger+a.rimFade,a.linger+a.hairlineLinger+a.hairlineFade,a.particleLife)}function m(a,b,c,d){let e=(a,b,c)=>{let d=1-a;return 3*d*d*a*b+3*d*a*a*c+a*a*a};return f=>{if(f<=0)return 0;if(f>=1)return 1;let g=0,h=1;for(let b=0;b<24;b++){let b=(g+h)/2;e(b,a,c)<f?g=b:h=b}return e((g+h)/2,b,d)}}let n=m(.22,1,.36,1),o=[.22,1,.36,1],p=n,q=m(.42,0,.58,1),r=(a,b,c)=>{let d=Math.min(Math.max((c-a)/(b-a),0),1);return d*d*(3-2*d)};function s(){return{ox:0,oy:0,tilt:0,spine:0,radius:0,moved:0,squash:1,time:0,energy:0,swell:0,width:0,height:0,gravity:0,glow:0,clearRadius:0,hairClearRadius:0,rim:0,sparkle:0,flying:0,launched:!1,hasCleared:!1,ring:!1,sideways:!1,hold:0}}let t=new Float32Array(21),u=(a,b,c)=>{let d=43758.5453*Math.sin(a*b+c);return d-Math.floor(d)},v=(a,b,c)=>{let d=43758.5453*Math.sin(12.9898*a+78.233*b+37.719*c);return d-Math.floor(d)};function w(a){let b=a=>{let b=a/255;return b<=.04045?b/12.92:Math.pow((b+.055)/1.055,2.4)},[c,d,e]=[b(a[0]),b(a[1]),b(a[2])],f=Math.cbrt(.4122214708*c+.5363325363*d+.0514459929*e),g=Math.cbrt(.2119034982*c+.6806995451*d+.1073969566*e),h=Math.cbrt(.0883024619*c+.2817188376*d+.6299787005*e);return[.2104542553*f+.793617785*g-.0040720468*h,1.9779984951*f-2.428592205*g+.4505937099*h,.0259040371*f+.7827717662*g-.808675766*h]}let x=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,y=`#version 300 es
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
}`,z=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`,A=`#version 300 es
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
}`,B=`#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  vec2 clip = vec2(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`,C=`#version 300 es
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
}`;function D(a,b,c){let d=a.createShader(b);if(a.shaderSource(d,c),a.compileShader(d),!a.getShaderParameter(d,a.COMPILE_STATUS))throw Error(`${b===a.VERTEX_SHADER?"vertex":"fragment"} shader: ${a.isContextLost()?"context lost":a.getShaderInfoLog(d)}`);return d}function E(a,b,c){let d=a.createProgram();if(a.attachShader(d,D(a,a.VERTEX_SHADER,b)),a.attachShader(d,D(a,a.FRAGMENT_SHADER,c)),a.bindAttribLocation(d,0,"aPos"),a.bindAttribLocation(d,0,"aDot"),a.linkProgram(d),!a.getProgramParameter(d,a.LINK_STATUS))throw Error(a.getProgramInfoLog(d)||"link");let e=new Map;return{p:d,loc:b=>(e.has(b)||e.set(b,a.getUniformLocation(d,b)),e.get(b))}}let F=["uC0","uC1","uC2","uR0","uR1","uR2"];function G(a){return{w:a.naturalWidth||a.videoWidth||a.displayWidth||a.width||1,h:a.naturalHeight||a.videoHeight||a.displayHeight||a.height||1}}class H{canvas;gl;quad;dots;main;blur;copy;dot;screens;blank;sizePt;farBlur;field;dotsSize;pal;palKey;ahead;behind;alpha;ok;constructor(a,b={}){this.canvas=a,this.screens={content:null,revealed:null},this.blank=null,this.sizePt={w:1,h:1},this.farBlur=-1,this.field=new Float32Array(19),this.dotsSize=0,this.pal=new Float32Array(27),this.palKey=null,this.ahead=new Float32Array(3),this.behind=new Float32Array(3),this.scratches=new Map,this.alpha=!!b.alpha;let c=a.getContext("webgl2",{antialias:!1,premultipliedAlpha:!0,alpha:this.alpha,depth:!1,stencil:!1,preserveDrawingBuffer:!1});if(this.ok=!!c,this.gl=c,!c){this.quad=this.dots=null,this.main=this.blur=this.copy=this.dot=null;return}this.main=E(c,x,A),this.blur=E(c,x,y),this.copy=E(c,x,z),this.dot=E(c,B,C),this.quad=c.createBuffer(),c.bindBuffer(c.ARRAY_BUFFER,this.quad),c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),c.STATIC_DRAW),this.dots=c.createBuffer()}get lost(){return!this.ok||this.gl.isContextLost()}get maxTextureSize(){return this.ok?this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE):0}has(a){return!!this.screens[a]}texture(a,b,c,d=!1){let e=this.gl,f=e.createTexture();return e.bindTexture(e.TEXTURE_2D,f),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),c?e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,c):e.texImage2D(e.TEXTURE_2D,0,e.RGBA,a,b,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,d?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),d&&e.generateMipmap(e.TEXTURE_2D),f}target(a,b){let c=this.gl,d=this.texture(a,b),e=c.createFramebuffer();return c.bindFramebuffer(c.FRAMEBUFFER,e),c.framebufferTexture2D(c.FRAMEBUFFER,c.COLOR_ATTACHMENT0,c.TEXTURE_2D,d,0),{tex:d,fb:e,w:a,h:b}}drop(a){a&&(this.gl.deleteTexture(a.tex),this.gl.deleteFramebuffer(a.fb))}quadDraw(a){let b=this.gl;b.useProgram(a.p),b.bindBuffer(b.ARRAY_BUFFER,this.quad),b.enableVertexAttribArray(0),b.vertexAttribPointer(0,2,b.FLOAT,!1,0,0),b.drawArrays(b.TRIANGLE_STRIP,0,4)}blurred(a,b,c,d,e){let f=this.gl,g=d*(b/this.sizePt.w),h=Math.max(1,Math.round(g/5)),i=Math.max(1,Math.round(b/h)),j=Math.max(1,Math.round(c/h)),k=e;k&&k.w===i&&k.h===j||(this.drop(k),k=this.target(i,j));let l=this.scratch(i,j);return f.viewport(0,0,i,j),f.bindFramebuffer(f.FRAMEBUFFER,k.fb),f.activeTexture(f.TEXTURE0),f.bindTexture(f.TEXTURE_2D,a),f.useProgram(this.copy.p),f.uniform1i(this.copy.loc("uTex"),0),f.uniform1f(this.copy.loc("uLod"),Math.log2(h)),this.quadDraw(this.copy),f.useProgram(this.blur.p),f.uniform1i(this.blur.loc("uTex"),0),f.uniform1f(this.blur.loc("uSigma"),Math.max(g/h,.01)),f.bindFramebuffer(f.FRAMEBUFFER,l.fb),f.bindTexture(f.TEXTURE_2D,k.tex),f.uniform2f(this.blur.loc("uStep"),1/i,0),this.quadDraw(this.blur),f.bindFramebuffer(f.FRAMEBUFFER,k.fb),f.bindTexture(f.TEXTURE_2D,l.tex),f.uniform2f(this.blur.loc("uStep"),0,1/j),this.quadDraw(this.blur),f.bindFramebuffer(f.FRAMEBUFFER,null),k}scratches;scratch(a,b){let c=`${a}x${b}`,d=this.scratches.get(c);return d||(d=this.target(a,b),this.scratches.set(c,d)),d}setScreen(a,b,c,d,e="content"){if(!this.ok)return;let f=this.gl,{w:g,h}=G(a);this.sizePt.w=b,this.sizePt.h=c;let i=this.screens[e];i&&(i.w!==g||i.h!==h)&&(this.dropScreen(i),i=null),i?(f.bindTexture(f.TEXTURE_2D,i.sharp),f.pixelStorei(f.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),f.texImage2D(f.TEXTURE_2D,0,f.RGBA,f.RGBA,f.UNSIGNED_BYTE,a),f.generateMipmap(f.TEXTURE_2D)):i={sharp:this.texture(g,h,a,!0),near:null,far:null,w:g,h},i.near=this.blurred(i.sharp,i.w,i.h,7,i.near),i.far=this.blurred(i.sharp,i.w,i.h,Math.max(d,7),i.far),this.screens[e]=i,this.farBlur=d}setSize(a,b){this.sizePt.w=Math.max(a,1),this.sizePt.h=Math.max(b,1)}clearScreen(a){this.ok&&(this.dropScreen(this.screens[a]),this.screens[a]=null)}dropScreen(a){a&&(this.gl.deleteTexture(a.sharp),this.drop(a.near),this.drop(a.far))}patchScreen(a,b,c,d){if(!this.ok)return;let e=this.screens[a];if(!e)return;let{w:f,h:g}=G(b);if(c<0||d<0||c+f>e.w||d+g>e.h)return;let h=this.gl;h.bindTexture(h.TEXTURE_2D,e.sharp),h.pixelStorei(h.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),h.texSubImage2D(h.TEXTURE_2D,0,c,d,h.RGBA,h.UNSIGNED_BYTE,b),h.generateMipmap(h.TEXTURE_2D)}reblur(a){if(!this.ok)return;let b=this.screens[a];b&&(b.near=this.blurred(b.sharp,b.w,b.h,7,b.near),b.far=this.blurred(b.sharp,b.w,b.h,Math.max(this.farBlur,7),b.far))}setBlur(a){if(this.ok&&a!==this.farBlur)for(let b of(this.farBlur=a,[this.screens.content,this.screens.revealed]))b&&(b.far=this.blurred(b.sharp,b.w,b.h,Math.max(a,7),b.far))}clear(){if(!this.ok)return;let a=this.gl;a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,this.canvas.width,this.canvas.height),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)}blankTexture(){if(!this.blank){let a=this.gl;this.blank=a.createTexture(),a.bindTexture(a.TEXTURE_2D,this.blank),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,1,1,0,a.RGBA,a.UNSIGNED_BYTE,new Uint8Array(4)),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.NEAREST)}return this.blank}render(a,b,c,d,e={}){if(!this.ok)return;let f=this.screens.content;if(!f&&!this.alpha)return;if(!a&&this.alpha)return void this.clear();let g=e.same?f:this.screens.revealed??f,h=this.gl,i=this.canvas.width,j=this.canvas.height;h.bindFramebuffer(h.FRAMEBUFFER,null),h.viewport(0,0,i,j),h.disable(h.BLEND);let k=this.main;h.useProgram(k.p);let l=f?null:this.blankTexture();for(let a=0;a<6;a++){let b=a<3?f:g,c=b?a%3==0?b.sharp:a%3==1?b.near.tex:b.far.tex:l;h.activeTexture(h.TEXTURE0+a),h.bindTexture(h.TEXTURE_2D,c),h.uniform1i(k.loc(F[a]),a)}h.uniform2f(k.loc("uSize"),this.sizePt.w,this.sizePt.h),h.uniform2f(k.loc("uPx"),i,j);let m=!!a;if(h.uniform1i(k.loc("uLive"),+!!m),!a){h.uniform1i(k.loc("uRevealed"),0),this.quadDraw(k);return}let n=f?Math.min(Math.max(e.gain??1,0),1):0,o=a.energy*n,p=a.gravity*n,q=this.field;q[0]=a.ox,q[1]=a.oy,q[2]=a.spine,q[3]=a.radius,q[4]=a.squash,q[5]=a.time,q[6]=o,q[7]=a.swell,q[8]=a.width,q[9]=a.height,q[10]=p,q[11]=a.glow,q[12]=a.clearRadius,q[13]=a.rim,q[14]=a.tilt,q[15]=+!!a.ring,q[16]=a.hold,q[17]=+!!a.launched,q[18]=a.hairClearRadius,h.uniform1fv(k.loc("uF"),q);let r=o>0;h.uniform1i(k.loc("uContent"),+!a.hasCleared),h.uniform1i(k.loc("uRevealed"),+!!a.launched),h.uniform1i(k.loc("uLens"),r||p>0?1:0),h.uniform1i(k.loc("uSame"),e.same||g===f?1:0),h.uniform1i(k.loc("uRound"),+!!e.round),h.uniform1f(k.loc("uFloor"),Math.min(Math.max(e.floor??+!this.alpha,0),1)),h.uniform1f(k.loc("uRelease"),Math.max(e.release??0,0)),h.uniform1f(k.loc("uAmplitude"),b.amplitude),h.uniform1f(k.loc("uLensWidth"),b.lensWidth),h.uniform1f(k.loc("uAberration"),b.aberration),h.uniform1f(k.loc("uBlur"),r?Math.max(b.blur,7):0),h.uniform1f(k.loc("uBlurAhead"),b.blurAhead),h.uniform1f(k.loc("uBlurBehind"),b.blurBehind),h.uniform1f(k.loc("uNear"),7);let s=Math.min(b.palette.colors.length,9);if(this.palKey!==b.palette){this.palKey=b.palette;for(let a=0;a<s;a++)this.pal.set(w(b.palette.colors[a]),3*a);this.ahead.set(w(b.palette.ahead)),this.behind.set(w(b.palette.behind))}if(h.uniform3fv(k.loc("uPal"),this.pal),h.uniform1i(k.loc("uPalCount"),Math.max(s,1)),h.uniform3fv(k.loc("uAhead"),this.ahead),h.uniform3fv(k.loc("uBehind"),this.behind),h.uniform1f(k.loc("uLead"),b.lead),h.uniform1f(k.loc("uTail"),b.tail),h.uniform1f(k.loc("uStrength"),b.strength),h.uniform1f(k.loc("uRimWidth"),b.rimWidth),h.uniform1f(k.loc("uRimSoftness"),b.rimSoftness),h.uniform1f(k.loc("uCorner"),b.cornerRadius),h.uniform1f(k.loc("uUneven"),b.rimUnevenness),h.uniform1f(k.loc("uPulse"),b.rimPulse),h.uniform1f(k.loc("uHairW"),b.hairlineWidth),h.uniform1f(k.loc("uHairO"),b.hairlineOpacity),h.uniform1f(k.loc("uHairWhite"),b.hairlineWhite),h.uniform1f(k.loc("uLight"),+!!e.light),h.uniform3fv(k.loc("uLumps"),c),this.quadDraw(k),d&&d.count>0){let a=this.dot;h.enable(h.BLEND),h.blendFunc(h.ONE,h.ONE_MINUS_SRC_ALPHA),h.useProgram(a.p),h.uniform2f(a.loc("uSize"),this.sizePt.w,this.sizePt.h);let c=i/this.sizePt.w;h.uniform1f(a.loc("uScale"),c),h.uniform1f(a.loc("uLight"),+!!e.light),h.uniform1f(a.loc("uPoint"),Math.ceil((b.particleSize+1)*c)+2),h.bindBuffer(h.ARRAY_BUFFER,this.dots),this.dotsSize<d.data.length&&(h.bufferData(h.ARRAY_BUFFER,d.data.byteLength,h.DYNAMIC_DRAW),this.dotsSize=d.data.length),h.bufferSubData(h.ARRAY_BUFFER,0,d.data,0,3*d.count),h.enableVertexAttribArray(0),h.vertexAttribPointer(0,3,h.FLOAT,!1,0,0),h.drawArrays(h.POINTS,0,d.count),h.disable(h.BLEND)}}prime(a,b,c,d,e={}){if(!this.ok)return;let f=this.gl;f.enable(f.SCISSOR_TEST),f.scissor(0,0,1,1),this.render(a,b,c,d,e),f.disable(f.SCISSOR_TEST),this.clear()}dispose(){if(!this.ok)return;let a=this.gl;for(let b of(this.dropScreen(this.screens.content),this.dropScreen(this.screens.revealed),this.screens={content:null,revealed:null},this.blank&&a.deleteTexture(this.blank),this.blank=null,this.scratches.values()))this.drop(b);for(let b of(this.scratches.clear(),[this.main,this.blur,this.copy,this.dot]))a.deleteProgram(b.p);a.deleteBuffer(this.quad),a.deleteBuffer(this.dots)}}let I=["top","bottom","left","right","center"],J={look:"wave",wave:{},letGo:240,from:"top",colors:null,edge:0,tones:1,soft:0,dusk:0,wake:600,line:30,dots:.5,linger:.5,drag:.2,dragCurve:3,dragHaze:1,warm:3e3,gather:1500,hold:1.35,strike:1.8,sink:0,beat:0,snap:700,ripple:1,rippleRun:900,release:1200,run:1700,ramp:140,peek:.08,tight:15,curve:.4,alpha:1.1,brightness:1.8,dim:1.8,swell:.3,palette:{a:[.3868,.4775,.9051],b:[.3987,.2431,.0931],c:[.5,.5,.5],d:[.4333,.0268,.7671]}},K=`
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
`,L=["pointerdown","wheel","keydown"],M=`
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`,N=`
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
}`;function O(){if(document.querySelector("style[data-sweep-css]"))return;let a=document.createElement("style");a.setAttribute("data-sweep-css",""),a.textContent=K,document.head.appendChild(a)}function P(a){let b=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_ELEMENT),c=b.nextNode();for(;c;){let d=!0;if(!a.has(c)&&!c.hasAttribute("data-glass-gather")&&!c.hasAttribute("data-sweep-band")){let b=getComputedStyle(c),e=b.getPropertyValue("view-transition-name");e&&"none"!==e&&(c.setAttribute("data-sweep-unnamed",""),a.add(c)),d="none"!==b.display}c=d?b.nextNode():function(a){do if(a.nextSibling())return a.currentNode;while(a.parentNode())return null}(b)}}function Q(a){for(let b of a)b.removeAttribute("data-sweep-unnamed");a.clear()}let R={anticipation:0,pull:0,inhale:0,gatherGlow:0,gatherDots:0},S=(a,b,c)=>[a[0]+(b[0]-a[0])*c,a[1]+(b[1]-a[1])*c,a[2]+(b[2]-a[2])*c],T=null,U=a=>a*a*(3-2*a),V=a=>1-(1-a)**3,W=a=>{let b=a.replace("#",""),c=parseInt(3===b.length?b.replace(/./g,"$&$&"):b,16)||0;return[(c>>16)/255,(c>>8&255)/255,(255&c)/255]},X=a=>new Promise(b=>setTimeout(b,a));function Y(a){let b=b=>{if(d(),b.target!==document.documentElement)return;let c=document.elementFromPoint(a.clientX,a.clientY);c instanceof HTMLElement&&c!==document.documentElement&&(b.stopImmediatePropagation(),c.closest("a[href], button, input, select, textarea, summary, [tabindex]")?.focus({preventScroll:!0}),c.click())},c=setTimeout(()=>d(),1500),d=()=>{clearTimeout(c),removeEventListener("click",b,!0)};addEventListener("click",b,!0)}let Z=!1,$=()=>"u">typeof document&&!document.hidden&&"function"==typeof document.startViewTransition&&!matchMedia("(prefers-reduced-motion: reduce)").matches,_=(a,b,c,d)=>(function(a,b={}){let c=0,d=0,e=0,g=0,h=!1,i=function(a,b,c,d){1;return null}(a,b,(a,b,f)=>({gather:c,haze:d,front:e*f,ring:g}),()=>h);return i&&{lean:(a,b=a)=>{c=(0,f.O)(a,0,2),d=(0,f.O)(b)},ripple:(a,b)=>{e=(0,f.O)(a),g=(0,f.O)(b,0,2)},still:()=>void(h=!0),end:i.end,canvas:i.canvas}})(a,{span:b??Math.min(innerWidth,innerHeight),keep:c,soft:aa(c),above:d,skip:c&&(a=>a===c)}),aa=a=>{if(!a?.hasAttribute("data-sweep-keep"))return 0;let b=getComputedStyle(a);return Math.max(0,Math.min(parseFloat(b.paddingTop),parseFloat(b.paddingRight),parseFloat(b.paddingBottom),parseFloat(b.paddingLeft))||0)};function ab(a,b,c,d){let e=c>0&&a instanceof HTMLElement?a:null;if(!e)return{to:a=>{},end:()=>{}};let f=e.getBoundingClientRect(),g={origin:e.style.transformOrigin,transform:e.style.transform};return e.style.transformOrigin=`${b.x-f.left}px ${b.y-f.top}px`,{to:a=>void(e.style.transform=`scale(${(1/(1+.16*c*Math.max(0,a-d))).toFixed(4)})`),end:()=>{e.style.transformOrigin=g.origin,e.style.transform=g.transform}}}let ac=null;function ad(a,b=J.from){let c=a.getBoundingClientRect(),d="center"===b&&a.matches('[role="slider"]'),e={x:d?c.right-c.height/2:c.left+c.width/2,y:c.top+c.height/2},f=0;for(let a of document.querySelectorAll("[data-sweep-above]"))f=Math.max(f,a.getBoundingClientRect().bottom);let g=f<e.y?f:0,h="top"===b?{x:e.x,y:g}:"bottom"===b?{x:e.x,y:innerHeight}:"left"===b?{x:0,y:e.y}:"right"===b?{x:innerWidth,y:e.y}:e,i="center"===b&&f<e.y?(e.y-f)/1.15:1/0,j=d&&a.querySelector('[data-glass-slide="disc"]')||a;return{at:h,keep:a.closest("[data-sweep-keep]")??a,under:j,span:Math.min(innerWidth,innerHeight,i),above:g,from:b}}a.s(["SWEEP",0,J,"SWEEP_CSS",0,K,"pullPage",0,function(a,b=J.from){let c=!1,d=!1,e=null,g=()=>{},h=()=>{window.clearTimeout(0)},i=()=>{e&&ac===e&&(ac=null,e.lean.end()),e=null},j=()=>{if(e&&ac!==e)e=null;else{let d=(0,f.O)(Number(a.getAttribute("aria-valuenow"))/100||0);if(!e&&d>0&&J.drag>0){let{at:d,keep:f,span:g,above:h}=ad(a,b),i=_(d,g,f,h);i?e=ac={lean:i,gather:0,haze:0}:c=!1}if(e&&(d<=0&&!c||!e.lean.canvas.isConnected)&&(i(),c=!1),e){let a=d**Math.max(.05,J.dragCurve);return e.gather=J.drag*a,e.haze=J.dragHaze*a,e.lean.lean(e.gather,e.haze),!0}if(c)return!0}return d=!1},k=()=>{if(c=!0,h(),d||!$()||Z)return;let a=(0,f._)();a&&(d=!0,g=a.drive(j))},l=()=>void(c=!1),m=["pointerdown","keydown"],n=["pointerup","pointercancel","keyup","blur"];for(let b of m)a.addEventListener(b,k);for(let b of n)a.addEventListener(b,l);return()=>{for(let b of m)a.removeEventListener(b,k);for(let b of n)a.removeEventListener(b,l);h(),g(),i()}},"sweepFrom",0,ad,"sweepPage",0,function({at:a,keep:b,under:g=b,span:h,above:i,tune:w,work:x,change:y,...z}){let A={...J,...w},B=z.from??A.from,C=void 0!==z.colors?z.colors:A.colors,D=ac;ac=null;let E=$()&&!Z?(0,f._)():null,F=E&&"wave"===A.look?function(){if(void 0!==d)return d;d=null;let a=document.createElement("canvas"),b=new H(a,{alpha:!0});if(!b.ok)return null;a.setAttribute("aria-hidden","true"),a.setAttribute("data-glass-skip",""),a.setAttribute("data-sweep-band",""),a.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0";let c=()=>{let a=document.createElement("canvas");return a.setAttribute("aria-hidden","true"),a.setAttribute("data-glass-skip",""),a.style.cssText="position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none",a},e={canvas:a,renderer:b,pictures:[c(),c()],cut:null};a.addEventListener("webglcontextlost",()=>{for(let b of(a.remove(),e.pictures))b.remove();d=void 0}),O();try{let a=document.createElement("style");a.setAttribute("data-sweep-cut",""),document.head.appendChild(a);let b=a.sheet;b&&(b.insertRule("html[data-sweep]::view-transition-old(root) {}",0),b.insertRule("html[data-sweep]::view-transition-new(sweep-lean) {}",1),e.cut=[b.cssRules[0],b.cssRules[1]])}catch{}return d=e,e}():null;if(E&&F)return function({point:a,keep:b,under:c,span:d,above:g,work:h,change:i,S:w,from:x,colors:y,taken:z,engine:A,w:B}){let C,D,E;Z=!0;let F=b instanceof HTMLElement?b:null,G=F?.contains(document.activeElement)?document.activeElement:null;F&&(F.inert=!0);let H=()=>{F&&F.inert&&(F.inert=!1,G?.isConnected&&document.activeElement===document.body&&G.focus({preventScroll:!0}))},{canvas:I,renderer:J,pictures:K}=B,M=document.documentElement,N=innerWidth,O=innerHeight,$=z?.lean.canvas.isConnected?z:null,aa=!$,ac=$?$.lean:aa?null:_(a,d,b,g),ad=$?.gather??0,ae=$?.haze??0,af=ab(b,a,w.sink,ad),ag="center"===x,ah=ag?"center":"left"===x||"right"===x?"horizontal":"vertical",ai="right"===x,aj="top"===x,ak=(0,f.O)(Math.sqrt(N*O/334836),.6,2.2),al=N/ak,am=O/ak,an=(D={type:ah,anticipation:.5,travel:2.28,launchGap:0,linger:-.35,rimFade:3.03,returnSpeed:1.45,pull:24,inhale:56,gatherGlow:.33,gatherDots:1,amplitude:34,lensWidth:150,aberration:.78,swell:22,blur:18,blurAhead:90,blurBehind:240,lead:130,tail:300,strength:.92,rimWidth:14,rimUnevenness:1,rimStrength:.82,rimSoftness:343,cornerRadius:62,rimPulse:.6,hairlineWidth:1.5,hairlineOpacity:.9,hairlineWhite:.95,hairlineLinger:.47,hairlineFade:3,orientation:.5,particleCount:64,particleSize:1.8,particleReach:150,particleFlight:30,particleGap:24,particleLife:2.19,particleSpread:1,palette:j.colorful},"center"!==ah?D:{...D,anticipation:.25,travel:3.43,rimFade:2.51,hairlineLinger:.96,strength:.6,rimStrength:.6,aberration:0,gatherGlow:0,gatherDots:0,particleCount:89,particleLife:3.93,particleSpread:.64,palette:j.green,cornerRadius:48,pull:14.4,inhale:33.6,amplitude:20.4,lensWidth:90,swell:13.2,blur:10.8,blurAhead:54,blurBehind:144,lead:78,tail:180,rimSoftness:205.8,particleReach:90,particleFlight:18,particleGap:11});for(let[a,b]of Object.entries({...ag&&!aa?R:null,...w.wave}))"number"==typeof b&&Number.isFinite(b)&&(an[a]=b);an.palette=function(a,b){if(a){let[b,c,d,e]=[0,1,2,3].map(b=>(a=>{let[b,c,d]=W(a);return[255*b,255*c,255*d]})(a[b%a.length]));return{colors:[c,d,b,e,c,S(d,e,.5),S(c,b,.5)],ahead:e,behind:b}}let c=a=>[0,1,2].map(c=>255*(0,f.O)(b.a[c]+b.b[c]*Math.cos(2*Math.PI*(b.c[c]*a+b.d[c]))));return{colors:[0,1,2,3,4,5,6].map(a=>c(a/7)),ahead:S(c(.2),[255,255,255],.45),behind:S(c(.7),[0,0,0],.3)}}(y,w.palette),an.cornerRadius=0,an.hairlineWidth/=Math.sqrt(ak),an.particleSize/=Math.sqrt(ak);let ao=function(a){if(!T){let a=document.createElement("canvas");a.width=a.height=1,T=a.getContext("2d",{willReadFrequently:!0})}if(!T)return!1;T.clearRect(0,0,1,1),T.fillStyle=a,T.fillRect(0,0,1,1);let[b,c,d]=T.getImageData(0,0,1,1).data,e=a=>(a/=255)<=.04045?a/12.92:Math.pow((a+.055)/1.055,2.4);return .2126*e(b)+.7152*e(c)+.0722*e(d)>.3}((0,f.T)(document.body)),ap=ao?(E={...an},E.strength*=.6,E.rimStrength*=.6,E.hairlineOpacity*=.6,E.gatherGlow*=.6,E.blur*=.35,E.blurBehind*=.5,(an.palette===j.mono||an.palette===k.mono)&&(E.hairlineOpacity=0),E.palette=function(a){for(let b in j)if(j[b]===a)return k[b];return a}(an.palette),E):an,aq=l(ap),ar=function(a){let b=[];for(let c=0;c<Math.round(a.particleCount);c++){let d=c+1,e=a=>d*a%1,f=e(.5497004779);b.push({index:d,column:(2*e(.7548776662)-1)*.92,heading:2*e(.7548776662)*Math.PI,pace:.35+.72*Math.sqrt(e(.8191725134)),drift:15+50*e(.6710436067),sway:3+11*e(.4142135624),swayRate:2.5+3.5*e(.7320508076),twinkleRate:8+12*e(.2360679775),phase:2*e(.6180339887)*Math.PI,life:a.particleLife*(.4+.6*e(.6457513111)),size:a.particleSize*(.55+.45*f*f),brightness:.3+.7*e(.6055512755),hop:.16+.14*e(.1231056256),hopOffset:e(.472135955)})}return b}(ap),as={data:new Float32Array(3*ar.length),count:0},at=s(),au={x:0,y:0,a:0},av=ag&&c?.isConnected?c.getBoundingClientRect():null,aw=ai?N-a.x:a.x,ax=aj?O-a.y:a.y;if(ag)C=av&&av.width>0?{x:av.left,y:av.top,w:av.width,h:av.height}:{x:aw-29*ak,y:ax-29*ak,w:58*ak,h:58*ak};else if("horizontal"===ah){let a=O-48*ak;C={x:-20*ak,y:(O-a)/2,w:40*ak,h:a}}else{let a=N-48*ak;C={x:(N-a)/2,y:O-20*ak,w:a,h:40*ak}}let ay={x:C.x/ak,y:C.y/ak,w:C.w/ak,h:C.h/ak},az=Math.min(2,devicePixelRatio||1,Math.sqrt(9e6/(N*O))),aA=Math.max(1,Math.round(N*az)),aB=Math.max(1,Math.round(O*az)),aC=a=>a.hasAttribute("data-glass-skip")||a===b,aD=(a,b)=>{let c=K[a];c.isConnected||document.body.appendChild(c),(c.width!==aA||c.height!==aB)&&(c.width=aA,c.height=aB);let d=c.getContext("2d");return!!d&&(d.setTransform(ai?-az:az,0,0,aj?-az:az,ai?aA:0,aj?aB:0),d.globalAlpha=1,d.fillStyle=(0,f.T)(document.body),d.fillRect(0,0,N,O),(0,e.s)(d,document.body,{origin:{left:0,top:0},region:{left:0,top:0,right:N,bottom:O},skip:aC}),J.setScreen(c,al,am,ap.blur,b),!0)};I.width=aA,I.height=aB,I.style.width=`${N}px`,I.style.height=`${O}px`,I.style.transform=ai||aj?`scale(${ai?-1:1}, ${aj?-1:1})`:"",J.clear();let aE=(a=0,b=0)=>{let c=at.radius-60;if(c<=0)return"none";let d=[],e=(c,e)=>d.push(`${(c-a).toFixed(1)}px ${(e-b).toFixed(1)}px`);for(let[a,b]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])e(a*N,b*O);let f=Math.cos(at.tilt),g=Math.sin(at.tilt);for(let a=0;a<=56;a++){let b=a/56*Math.PI*2,d=((Math.cos(b)>=0?at.spine:-at.spine)+c*Math.cos(b))/at.squash,h=c*Math.sin(b),i=(at.ox+f*d-g*h)*ak,j=(at.oy+g*d+f*h)*ak;e(ai?N-i:i,aj?O-j:j)}return`polygon(evenodd, ${d.join(", ")})`},aF=60+ap.swell+12,aG="waiting",aH=performance.now(),aI=0,aJ=0,aK=0,aL=1,aM={gather:ad,haze:ae},aN=!1,aO=null,aP=null,aQ=new Set,aR=()=>{for(let a of B.cut??[])a.style.clipPath=""},aS=()=>{let a=!!aO&&!at.hasCleared;aO?.skipTransition(),ac?.end(),ac=null,H(),a&&aN&&(aN=!1,aD(1,"content"))},aT=a=>{aS(),a instanceof PointerEvent&&a.isPrimary&&0===a.button&&Y(a)},aU=()=>{for(let a of(aO=null,aP?.cancel(),aP=null,aR(),L))removeEventListener(a,aT,!0);M.removeAttribute("data-sweep"),Q(aQ),b?.removeAttribute("data-sweep-kept"),"run"===aG&&aS()},aV=()=>{aK=performance.now(),aL=aM.gather,aG="run"},aW=a=>a.catch(()=>{}).then(()=>{aS(),aN=!1,aD(0,"content"),requestAnimationFrame(aV)}),aX=()=>{aG="turn",ac?.still(),aD(0,"content"),document.body.appendChild(I),P(aQ),M.setAttribute("data-sweep",""),av&&b?.setAttribute("data-sweep-kept","");let a=Promise.resolve(),c=!1,d=document.startViewTransition(async()=>{a=Promise.resolve().then(i),(c=!await Promise.race([a.then(()=>!0,()=>!0),X(200).then(()=>!1)]))||(aN=aD(1,"revealed"),P(aQ))});aO=d,d.finished.catch(()=>{}).then(aU),d.ready.then(()=>{if(c){d.skipTransition(),aW(a);return}if(av)try{(aP=M.animate({opacity:[1,0]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"})).pause()}catch{}for(let a of L)addEventListener(a,aT,{capture:!0,passive:!0});aV()},()=>void aW(a))},aY=()=>{ac?.end(),ac=null,af.end(),aO?.skipTransition(),aR(),J.lost||J.clear(),I.remove(),Z=!1,H()};Promise.all([h,X(aa?0:w.gather)]).then(()=>w.beat>0?X(w.beat):void 0).then(()=>{aI=performance.now(),aJ=aM.gather,aG="snap"},aY);let aZ=av?Math.max(...[av.left,av.right].flatMap(a=>[av.top,av.bottom].map(b=>Math.hypot(a-(av.left+av.width/2),b-(av.top+av.height/2))))):0;return A.drive(()=>{if(!Z)return!1;let a=performance.now(),{gather:b,haze:c}=aM;if(aa&&"snap"===aG)return aX(),!0;if(aa&&"waiting"===aG)return!0;if("waiting"===aG||"snap"===aG){let d=(0,f.O)((a-aH)/(w.gather+w.beat));if(b=ad+Math.max(0,w.hold-ad)*U(d)*d,c=ae,"snap"===aG){let d=Math.max(w.strike,aJ),e=d>0?w.snap*(1-aJ/d):0,g=e>0?(0,f.O)((a-aI)/e):1;if(b=aJ+(d-aJ)*V(g),c=ae+(1-ae)*U(g),g>=1)return aM={gather:b,haze:c},ac?.lean(b,c),af.to(b),aX(),!0}}else if("run"===aG){if(J.lost)return aY(),!1;let d=a-aK,e=(0,f.O)(d/(1e3*aq)),g=Math.max(0,1-Math.max(0,d-1e3*ap.anticipation)/Math.max(1,w.letGo))**2;if(b=aL*g,c=Math.min(1,aL)*g,e>=1)return aY(),!1;if(!function(a,b,c,d,e,f){let g,h,i,j,k=l(e),t=Math.min(Math.max(a,0),1)*k,u=t-e.anticipation,v=r(0,Math.max(e.anticipation,.001),t),w=Math.min(Math.max(u/e.travel,0),1),x=(g=e.easeX1??.22,h=e.easeY1??1,i=e.easeX2??.36,j=e.easeY2??1,.22===g&&1===h&&.36===i&&1===j?n:((g!==o[0]||h!==o[1]||i!==o[2]||j!==o[3])&&(o=[g,h,i,j],p=m(Math.min(Math.max(g,0),1),h,Math.min(Math.max(i,0),1),j)),p))(w),y="center"===e.type,z="horizontal"===e.type,A=y?1:1.4,B=b.x+b.w/2,C=b.y+b.h/2,D=Math.min(b.w,b.h)/2,E=z?b.h:b.w,F=y?0:Math.max(0,E/2-D),G=z?Math.PI/2:0,H=Math.cos(G),I=Math.sin(G),J=0*E/2*e.orientation,K=0*e.orientation*.45,L=G+K,M=r(0,.45,x),N=Math.cos(L),O=Math.sin(L),P=0;for(let a=0;a<4;a++){let b=(1&a?c:0)-B-J*H,e=(2&a?d:0)-C-J*I;P=Math.max(P,Math.hypot((N*b+O*e)*A,-O*b+N*e))}let Q=P+(e.swell+60)*A,R=1-r(.2,.55,w),S=D+Math.max(e.launchGap,0),T=u<0?S+e.inhale*(1-v):S+(Q+100-S)*x,U=Math.min(.5*Math.max(e.gatherGlow,0),1),V=D-e.rimSoftness,W=P+(e.rimSoftness+e.swell)*A,X=f??s(),Y=r(0,.1,x);X.ox=B+J*Y*H,X.oy=C+J*Y*I,X.tilt=G+K*Y,X.spine=F*(1-M),X.radius=T,X.moved=x,X.squash=1+(A-1)*r(0,.5,x),X.time=t,X.energy=r(0,.05,w)*R,X.swell=e.swell*r(0,.3,x),X.width=c,X.height=d,X.gravity=e.pull*v*(1-r(0,.22,u)),X.glow=u<0?U*v:(U+(1-U)*r(0,.07,w))*R,X.clearRadius=V+(W-V)*q((u-e.linger)/Math.max(e.rimFade,.01)),X.hairClearRadius=V+(W-V)*q((u-e.linger-e.hairlineLinger)/Math.max(e.hairlineFade,.01)),X.rim=e.rimStrength*r(0,.1,w)*(1-r(.9,1,t/k)),X.sparkle=r(0,.35*Math.max(e.anticipation,.001),t),X.flying=Math.max(u,0),X.launched=u>0,X.hasCleared=T>Q,X.ring=y,X.sideways=z,X.hold=y?D:0}(e,ay,al,am,ap,at),aO){if(at.hasCleared)aS();else if(B.cut){B.cut[0].style.clipPath=aE();let a=ac?.canvas.getBoundingClientRect();B.cut[1].style.clipPath=a?aE(a.left,a.top):""}aP&&(aP.currentTime=1e3*U((0,f.O)((at.radius*ak-aZ-24)/(.3*O))))}let h=0;for(let a of ar)!function(a,b,c,d,e={x:0,y:0,a:0}){let f=.5+.5*Math.sin(b.time*a.twinkleRate+a.phase),g=a.brightness*(.7+.3*f),h=Math.min(Math.max(d.particleSpread,0),1),i=c.x+c.w/2,j=c.y+c.h/2;if(!b.launched){let f=b.time/a.hop+a.hopOffset,h=Math.floor(f),k=f-h,l=r(0,.25,k)*(1-r(.55,1,k)),m=1-r(.75*d.anticipation,d.anticipation,b.time),n=b.sparkle*l*m*g*d.gatherDots;if(b.ring){let b=2*v(a.index,h,1)*Math.PI,f=Math.min(c.w,c.h)/2+d.particleGap+d.particleFlight,g=f+Math.max(d.particleReach-f,0)*v(a.index,h,2)-d.particleFlight*k*k;return e.x=i+Math.cos(b)*g,e.y=j+Math.sin(b)*g,e.a=n}let o=(b.sideways?c.h:c.w)/2,p=(b.sideways?c.w:c.h)/2,q=(2*v(a.index,h,1)-1)*(o+24),s=d.particleGap+d.particleFlight,t=s+Math.max(d.particleReach-s,0)*v(a.index,h,2),u=Math.min(c.w,c.h)/2,w=p+t,x=Math.min(Math.max(q,-o+u),o-u),y=b.sideways?i+w:i+q,z=b.sideways?j+q:j-w,A=(b.sideways?i+p:i+x)-y,B=(b.sideways?j+x:j-p)-z,C=Math.max(Math.hypot(A,B),1),D=d.particleFlight*k*k;return e.x=y+A/C*D,e.y=z+B/C*D,e.a=n}let k=(1-r(.55*a.life,a.life,b.flying))*g,l=a.sway*Math.sin(a.swayRate*b.flying+a.phase)*Math.min(b.flying/.25,1);if(b.ring){let d=Math.min(c.w,c.h)/2,f=d+((b.radius-d)*a.pace+a.drift*b.flying)*h,g=Math.cos(a.heading),i=Math.sin(a.heading);return e.x=b.ox+g*f-i*l,e.y=b.oy+i*f+g*l,e.a=k}let m=Math.min(c.w,c.h)/2,n=1+.22*b.moved*a.pace*h,o=a.column*(b.sideways?c.h:c.w)/2*n+l,p=(m+(b.radius-m)*a.pace*h)*(1-.3*a.column*a.column)+a.drift*b.flying*h,q=Math.cos(b.tilt),s=Math.sin(b.tilt);e.x=b.ox+q*o+s*p,e.y=b.oy+s*o-q*p,e.a=k}(a,at,ay,ap,au),!(au.a<=.002)&&(as.data[3*h]=au.x,as.data[3*h+1]=au.y,as.data[3*h+2]=Math.floor(10*a.size)+Math.min(au.a,.999),h++);as.count=h,J.setSize(al,am),J.setBlur(ap.blur),J.render(at,ap,function(a,b,c,d){let e=4*(Math.max(b/2-0,0)+Math.max(c/2-0,0)+.5*Math.PI*0);for(let b=0;b<7;b++){let c=u(b,12.9898,1.3),f=u(b,78.233,4.1),g=u(b,39.425,2.7),h=e*(b+.35*c)/7+a*(-22+44*f)*(1+2*d),i=e/7*(.2+.25*g),j=(.25+.3*d)*Math.sin(a*(1.1+1.2*c)*(1+d)+2.4*b);t[3*b]=h,t[3*b+1]=i,t[3*b+2]=(.2+2.6*f)*(1+j)}return t}(e*aq,al,am,ap.rimPulse),as,{floor:0,gain:1,round:!0,same:!aN,light:ao,release:aN?aF:0})}return aM={gather:b,haze:c},ac?.lean(b,c),af.to(b),!0}),!0}({point:a,keep:b,under:g,span:h,above:i,work:x,change:y,S:A,from:B,colors:C?.length?C:null,taken:D,engine:E,w:F});let G=E&&function(){if(void 0!==c)return c;c=null;let a=document.createElement("canvas"),b=a.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,depth:!1,stencil:!1});if(!b)return null;let d=(a,c)=>{let d=b.createShader(a);return d?(b.shaderSource(d,c),b.compileShader(d),d):null},e=d(b.VERTEX_SHADER,M),f=d(b.FRAGMENT_SHADER,N),g=b.createProgram();if(!e||!f||!g)return null;if(b.attachShader(g,e),b.attachShader(g,f),b.linkProgram(g),!b.getProgramParameter(g,b.LINK_STATUS))return console.warn("[sweep] the band shader failed to compile",b.getShaderInfoLog(f)),null;b.useProgram(g),b.bindBuffer(b.ARRAY_BUFFER,b.createBuffer()),b.bufferData(b.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),b.STATIC_DRAW);let h=b.getAttribLocation(g,"a");b.enableVertexAttribArray(h),b.vertexAttribPointer(h,2,b.FLOAT,!1,0,0);let i={};for(let a of["uRes","uTime","uProgress","uAlpha","uTight","uTravel","uHue","uBrightness","uSwell","uCurve","uCenter","uFrom","uOrigin","uEdge","uWake","uLine","uDots","uDpr","uLinger","uUnder","uUnderR","uUnderA","uDusk","uTones","uStops","uC0","uC1","uC2","uC3","uPalA","uPalB","uPalC","uPalD"])i[a]=b.getUniformLocation(g,a);return a.setAttribute("aria-hidden","true"),a.setAttribute("data-glass-skip",""),a.setAttribute("data-sweep-band",""),a.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0",a.addEventListener("webglcontextlost",()=>{a.remove(),c=void 0}),O(),c={canvas:a,gl:b,at:i,hue:.4*Math.random(),born:performance.now()}}();if(!E||!G)return D?.lean.end(),!1;Z=!0;let K=b instanceof HTMLElement?b:null,aa=K?.contains(document.activeElement)?document.activeElement:null;K&&(K.inert=!0);let{canvas:ad,gl:ae,at:af}=G,ag=document.documentElement,ah=innerWidth,ai=innerHeight,aj=Math.min(2,devicePixelRatio||1),ak=D?.lean.canvas.isConnected?D:null,al=ak?ak.lean:_(a,h,b,i),am=ak?.gather??0,an=ak?.haze??0,ao=ab(b,a,A.sink,am),ap=C?.length?C:null,aq="center"===B,ar="left"===B||"right"===B,as="bottom"===B||"right"===B,at=A.wake>0&&!!ap,au=Math.max(.2,A.linger),av=at?au:Math.max(.2,Math.sqrt(4.6/A.tight)),aw=Math.hypot(Math.max(a.x,ah-a.x),Math.max(a.y,ai-a.y))/ai,ax=aq?{start:0,end:aw+av}:{start:-.2,end:1+av+A.curve},ay=(0,f.O)(ar?a.y/ai:a.x/ah),az=(a,b)=>{let c=as?1-b:b;return ar?[c*ah,a*ai]:[a*ah,c*ai]},aA=(b,c=0,d=0)=>{let e=ax.start+(ax.end-ax.start)*b,g=[],h=(a,b)=>g.push(`${(a-c).toFixed(1)}px ${(b-d).toFixed(1)}px`);if(aq){for(let[a,b]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])h(a*ah,b*ai);for(let b=0;b<=48;b++){let c=b/48*Math.PI*2;h(a.x+Math.cos(c)*e*ai,a.y+Math.sin(c)*e*ai)}return`polygon(evenodd, ${g.join(", ")})`}for(let a=0;a<=32;a++){let b=-.02+1.04*a/32,c=(0,f.O)((b-ay)/.5,-1,1);h(...az(b,e-A.curve*c*c))}return h(...az(1.02,e+3)),h(...az(-.02,e+3)),`polygon(${g.join(", ")})`},aB=ar?ah:ai,aC=aq?0:.5*Math.max(0,A.soft)*aB/Math.sqrt(A.tight),aD=aC>0?function({zone:a,along:b,lag:c,center:d,sideways:e,far:g}){let h=c+a,i=Math.ceil((h+a+1.5*b)/4),j=4*i,k=document.createElement("canvas");k.width=e?i:96,k.height=e?96:i;let l=k.getContext("2d");if(!l)return null;let m=l.createImageData(k.width,k.height);for(let b=0;b<96;b++){let j=(0,f.O)(((b+.5)/96-d)/.5,-1,1),l=h-c*j*j;for(let c=0;c<i;c++){let d=(0,f.O)(((c+.5)*4-l+a)/(2*a)),h=g?i-1-c:c;m.data[(e?b*k.width+h:h*k.width+b)*4+3]=Math.round(255*d*d*(3-2*d))}}l.putImageData(m,0,0);let n=k.toDataURL("image/png"),o=new Image;return o.src=n,o.decode?.().catch(()=>{}),{url:n,length:j,crest:h,read:o}}({zone:aC,along:aB,lag:A.curve*aB,center:ay,sideways:ar,far:as}):null,aE=((aq?aw:1+A.curve+aC/aB)-ax.start)/(ax.end-ax.start);ad.width=Math.round(ah*aj),ad.height=Math.round(ai*aj),ad.style.width=`${ah}px`,ad.style.height=`${ai}px`,ae.viewport(0,0,ad.width,ad.height),ae.uniform2f(af.uRes,ad.width,ad.height),ae.uniform1f(af.uTight,A.tight),ae.uniform2f(af.uTravel,ax.start,ax.end),ae.uniform1f(af.uHue,G.hue),ae.uniform1f(af.uBrightness,"dark"===ag.getAttribute("data-theme")?A.dim:A.brightness),ae.uniform1f(af.uSwell,A.swell),ae.uniform1f(af.uCurve,A.curve),ae.uniform1f(af.uCenter,ay),ae.uniform1f(af.uFrom,I.indexOf(B)),ae.uniform2f(af.uOrigin,a.x*aj,a.y*aj),ae.uniform1f(af.uEdge,A.edge*aj),ae.uniform1f(af.uTones,A.tones),ae.uniform1f(af.uWake,A.wake*aj),ae.uniform1f(af.uLine,Math.max(.5,A.line)*aj),ae.uniform1f(af.uDots,A.dots),ae.uniform1f(af.uDpr,aj),ae.uniform1f(af.uLinger,au);let aF=aq&&g?g.getBoundingClientRect():null,aG=()=>{let a=g?.isConnected?g.getBoundingClientRect():null;if(!g||!a||a.width<=0)return;let b=Math.min(a.width/2,a.height/2,parseFloat(getComputedStyle(g).borderTopLeftRadius)||0);ae.uniform4f(af.uUnder,(a.left+a.width/2)*aj,(a.top+a.height/2)*aj,a.width/2*aj,a.height/2*aj),ae.uniform1f(af.uUnderR,b*aj)};ae.uniform4f(af.uUnder,0,0,0,0),aF&&aG();let aH=aF?Math.max(Math.hypot(aF.left-a.x,aF.top-a.y),Math.hypot(aF.right-a.x,aF.top-a.y),Math.hypot(aF.left-a.x,aF.bottom-a.y),Math.hypot(aF.right-a.x,aF.bottom-a.y)):0,aI=[(aH+24)/(ax.end*ai),(aH+24)/(ax.end*ai)+.3/ax.end].map(a=>(0,f.O)(a,0,.98));if(ae.uniform1f(af.uStops,+!!ap),ap)for(let a=0;a<4;a++)ae.uniform3f(af[`uC${a}`],...W(ap[a%ap.length]));let{a:aJ,b:aK,c:aL,d:aM}=A.palette;ae.uniform3f(af.uPalA,aJ[0],aJ[1],aJ[2]),ae.uniform3f(af.uPalB,aK[0],aK[1],aK[2]),ae.uniform3f(af.uPalC,aL[0],aL[1],aL[2]),ae.uniform3f(af.uPalD,aM[0],aM[1],aM[2]),ae.clearColor(0,0,0,0),ae.clear(ae.COLOR_BUFFER_BIT),document.body.appendChild(ad);let aN=A.hold>=A.strike,aO="waiting",aP=performance.now(),aQ=0,aR=0,aS=0,aT=1,aU=1,aV={gather:am,haze:an,progress:0,strength:0},aW=null,aX=[],aY=new Set,aZ=()=>{aW?.skipTransition(),al?.end(),al=null},a$=a=>{aZ(),a instanceof PointerEvent&&a.isPrimary&&0===a.button&&Y(a)},a_=()=>{for(let a of(aW=null,aX))a.cancel();for(let a of(aX=[],L))removeEventListener(a,a$,!0);ag.removeAttribute("data-sweep"),Q(aY),b?.removeAttribute("data-sweep-kept"),"run"===aO&&aZ()},a0=()=>{aS=performance.now(),aT=aV.strength,aU=aV.gather,aO="run"},a1=()=>{al?.end(),al=null,ao.end(),aW?.skipTransition(),ad.remove(),Z=!1,K&&(K.inert=!1,aa?.isConnected&&document.activeElement===document.body&&aa.focus({preventScroll:!0}))};return Promise.all([x,X(A.gather)]).then(()=>A.beat>0?X(A.beat):void 0).then(()=>{aQ=performance.now(),aR=aV.gather,aO="snap"},a1),E.drive(()=>{let a;if(!Z)return!1;let c=performance.now(),{gather:d,haze:e,progress:g,strength:h}=aV,i={along:0,ring:0};if("waiting"===aO||"snap"===aO){let a=(0,f.O)((c-aP)/(A.gather+A.beat));if(d=am+Math.max(0,A.hold-am)*U(a)*a,e=aN?Math.max(an,Math.min(1,d)):an,h=(aN?1:.55)*U(a),g=A.peek*U(a),"snap"===aO){let a,g,i,j=Math.max(A.strike,aR),k=j>0?A.snap*(1-aR/j):0,l=k>0?(0,f.O)((c-aQ)/k):1;d=aR+(j-aR)*V(l),e=an+(1-an)*U(l),h=Math.max(h,U(l)),l>=1&&(aO="turn",al?.still(),P(aY),ag.setAttribute("data-sweep",""),aF&&b?.setAttribute("data-sweep-kept",""),a=Promise.resolve(),g=!1,aW=i=document.startViewTransition(async()=>{a=Promise.resolve().then(y),(g=!await Promise.race([a.then(()=>!0,()=>!0),X(200).then(()=>!1)]))||P(aY)}),i.finished.catch(()=>{}).then(a_),i.ready.then(()=>{if(g){i.skipTransition(),a.catch(()=>{}).then(()=>{aZ(),requestAnimationFrame(a0)});return}let b=(a,b=0,c=0)=>void(((a,b=0,c=0)=>{if(!aD)return!1;try{let d=a=>{let d=(ax.start+(ax.end-ax.start)*a)*aB-aD.crest,e=as?aB-d-aD.length:d;return ar?`${(e-b).toFixed(1)}px ${-c}px`:`${-b}px ${(e-c).toFixed(1)}px`},e=ar?`${aD.length}px ${ai}px`:`${ah}px ${aD.length}px`,f=`url("${aD.url}")`,g=ag.animate({maskImage:[f,f],maskSize:[e,e],maskRepeat:["no-repeat","no-repeat"],maskPosition:[d(0),d(1)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:a});return g.pause(),aX.push(g),!0}catch{return!1}})(a,b,c)||((a,b=0,c=0)=>{try{let d=ag.animate({clipPath:[aA(0,b,c),aA(1,b,c)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:a});d.pause(),aX.push(d)}catch{}})(a,b,c));b("::view-transition-old(root)");let c=al?.canvas.getBoundingClientRect();if(c&&b("::view-transition-new(sweep-lean)",c.left,c.top),aF)try{let a=ag.animate({opacity:[1,1,0,0],offset:[0,aI[0],aI[1],1]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"});a.pause(),aX.push(a)}catch{}for(let a of L)addEventListener(a,a$,{capture:!0,passive:!0});a0()},()=>a.catch(()=>{}).then(()=>{aZ(),a0()})))}}else if("run"===aO){let a=c-aS,b=(0,f.O)(a/A.run),j=Math.max(0,1-a/A.release)**2;d=aU*j,e=Math.min(1,aU)*j;let k=A.rippleRun>0?(0,f.O)(a/A.rippleRun):1;for(let c of(i={along:.08+.92*(1-(1-k)**2.4),ring:A.ripple*(1-k)**1.2*U((0,f.O)(a/A.ramp))},g=A.peek+(1-A.peek)*(1-(1-b)**2.4),h=(at?1-U((0,f.O)((b-.7)/.3)):(1-b)**1.2)*(aT+(1-aT)*U((0,f.O)(a/A.ramp))),aX))c.currentTime=1e3*(0,f.O)(g);if(aW&&g>=aE&&aZ(),b>=1)return a1(),!1}return aV={gather:d,haze:e,progress:g,strength:h},al?.lean(d,e),ao.to(d),al?.ripple(i.along,i.ring),ae.uniform1f(af.uTime,(c-G.born)/1e3),ae.uniform1f(af.uProgress,g),ae.uniform1f(af.uAlpha,(0,f.O)(h*A.alpha,0,1.5)),ae.uniform1f(af.uUnderA,"run"===aO?(a=g,1-U((0,f.O)((a-aI[0])/Math.max(.001,aI[1]-aI[0])))):1),ae.uniform1f(af.uDusk,(0,f.O)(A.dusk)*(0,f.O)(d)),aF&&aG(),ae.clear(ae.COLOR_BUFFER_BIT),ae.drawArrays(ae.TRIANGLE_STRIP,0,4),!0}),!0},"warmSweep",0,function(a,b=J.from){return()=>{}}],21645)}];

//# sourceMappingURL=components_liquid-glass_glass-sweep_ts_0zfmc1hodi9sv._.js.map