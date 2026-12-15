(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,78669,36316,e=>{"use strict";let t,a,o,r=["TopLeft","TopRight","BottomRight","BottomLeft"],i=e=>"number"==typeof e?e>0:e.some(e=>e.x>0&&e.y>0),l=e=>!!e&&"transparent"!==e&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function n(e,t){let a=[],o=0,r=0;for(let i=0;i<e.length;i++){let l=e[i];"("===l?o++:")"===l?o--:l===t&&0===o&&(a.push(e.slice(r,i)),r=i+1)}return a.push(e.slice(r)),a.map(e=>e.trim()).filter(Boolean)}let s=(e,t)=>e.endsWith("%")?t*parseFloat(e)/100:parseFloat(e)||0;function h(e,t){if(!e)return t/2;let a=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(e);return a?t*Number(a[1])/100+("-"===a[2]?-1:1)*Number(a[3]):/^-?[\d.]/.test(e)?s(e,t):"left"===e||"top"===e?0:"right"===e||"bottom"===e?t:t/2}function u(e,t,a){let[o,r,i,l]=n(e," ");return l?["right"===o?t-h(r,t):h(r,t),"bottom"===i?a-h(l,a):h(l,a)]:(("top"===o||"bottom"===o||"left"===r||"right"===r)&&([o,r]=[r,o]),[h(o,t),h(r,a)])}let d=new WeakMap;function c(e,t=""){let a=d.get(e);if(a&&a.key===t)return a.ok;let o=!1;try{let t=document.createElement("canvas");t.width=t.height=1;let a=t.getContext("2d",{willReadFrequently:!0});a&&(a.drawImage(e,0,0,1,1),a.getImageData(0,0,1,1),o=!0)}catch{}return d.set(e,{key:t,ok:o}),o}let f=new WeakMap;function m(e,t){if(e.complete)return e.naturalWidth>0;if(!t)return!1;let a=f.get(e);if(!a){let t=a=new Set;f.set(e,t),e.addEventListener("load",()=>{f.delete(e),t.forEach(e=>e())},{once:!0})}return a.add(t),!1}let g=new Map;function p(e){let t=g.get(e);return t||(g.size>200&&g.clear(),t=new Image,(e=>{try{let t=new URL(e,location.href);return"data:"===t.protocol||"blob:"===t.protocol||t.origin===location.origin}catch{return!1}})(e)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=e,g.set(e,t)),t}function x(e,t,a,o,r,l,n){let s=n.objectFit,h=r.w,d=r.h;if("fill"!==s){let e=Math.min(r.w/a,r.h/o),t="cover"===s?Math.max(r.w/a,r.h/o):"none"===s?1:"scale-down"===s?Math.min(1,e):e;h=a*t,d=o*t}let[c,f]=u(n.objectPosition,r.w-h,r.h-d),m=i(l)||h>r.w+.5||d>r.h+.5;m&&(e.save(),e.beginPath(),e.roundRect(r.x,r.y,r.w,r.h,l),e.clip()),e.drawImage(t,r.x+c,r.y+f,h,d),m&&e.restore()}let b=new WeakMap,w=!1;function v(e,t){let a=[];for(let o of e){let e=n(o," "),r=[];for(;e.length&&/^-?[\d.]+(%|px)$/.test(e[e.length-1]);)r.unshift(e.pop());if(!e.length)continue;let i=e.join(" ").replace(/currentcolor/gi,t);for(let e of(r.length||a.push({color:i,at:null,px:!1}),r))a.push({color:i,at:parseFloat(e),px:e.endsWith("px")})}return a.length>1?a:null}function y(e,t){let a=/^url\((['"]?)(.*)\1\)$/.exec(e);if(a)return{kind:"url",src:a[2]};let o=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(e);if(!o)return null;let r=!!o[1],i=n(o[3],","),l=i[0]??"",s=l.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),h=""===s&&""!==l;if("linear"===o[2]){let e=Math.PI,a="",o=h;if(/^to\s/.test(s)){let t=/top/.test(s)?"t":/bottom/.test(s)?"b":"",r=/left/.test(s)?"l":/right/.test(s)?"r":"";t&&r?a=t+r:e=({t:0,r:Math.PI/2,b:Math.PI,l:1.5*Math.PI})[t||r]??Math.PI,o=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(s)){let t=parseFloat(s);e=s.endsWith("turn")?t*Math.PI*2:s.endsWith("grad")?t*Math.PI/200:s.endsWith("rad")?t:t*Math.PI/180,o=!0}let l=v(o?i.slice(1):i,t);return l&&{kind:"linear",repeating:r,stops:l,angle:e,corner:a}}let u=h||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(s),[d="",c="center"]=u?s.split(/\s*\bat\s+/):[],f=d.match(/-?[\d.]+(px|%)/g)??[],m=v(u?i.slice(1):i,t);return m&&{kind:"radial",repeating:r,stops:m,circle:/circle/.test(d)||1===f.length,extent:/(closest|farthest)-(side|corner)/.exec(d)?.[0]??"farthest-corner",size:f,at:c}}let M=new Map;function S(e){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(e);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let a=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(e);return a?`${a[1]} / 0)`:e}function T(e,t,a,o=1){let r=e.map(e=>null===e.at?null:e.px?e.at/Math.max(t,1e-6):e.at/100);null===r[0]&&(r[0]=0),null===r[r.length-1]&&(r[r.length-1]=1);for(let e=1;e<r.length;e++){if(null===r[e]){let t=e;for(;null===r[t];)t++;let a=r[e-1],o=Math.max(r[t],a);for(let i=e;i<t;i++)r[i]=a+(o-a)*(i-e+1)/(t-e+1)}r[e]=Math.max(r[e],r[e-1])}let i=[];e.forEach((t,a)=>{let o=r[a],n=e[a-1],s=e[a+1],h=!l(t.color),u=h&&!!n&&l(n.color),d=h&&!!s&&l(s.color);u&&i.push([o,S(n.color)]),d&&i.push([o,S(s.color)]),u||d||i.push([o,t.color])});let n=i[0][0],s=i[i.length-1][0],h=s-n;if(a&&h>1e-4){let e=Math.floor(-n/h),t=Math.ceil((o-n)/h)-e;if(t>200)return null;let a=i;i=[];for(let o=e;o<e+t;o++)for(let[e,t]of a)i.push([e+o*h,t]);n+=e*h,s=n+t*h}let u=Math.max(s-n,.02/Math.max(t,1e-6));return{from:n,to:n+u,stops:i.map(([e,t])=>[Math.min(1,Math.max(0,(e-n)/u)),t])}}function k(e,t,a,o){if("linear"===t.kind){let r=t.angle;if(t.corner){let e=Math.atan2(o,a);r=({tr:e,br:Math.PI-e,bl:Math.PI+e,tl:-e})[t.corner]??e}let i=Math.sin(r),l=Math.cos(r),n=Math.abs(a*i)+Math.abs(o*l),s=T(t.stops,n,t.repeating);if(!s)return;let h=e=>a/2+i*n*(e-.5),u=e=>o/2-l*n*(e-.5),d=e.createLinearGradient(h(s.from),u(s.from),h(s.to),u(s.to));for(let[e,t]of s.stops)d.addColorStop(e,t);e.fillStyle=d,e.fillRect(0,0,a,o);return}let[r,i]=u(t.at,a,o),l=[Math.abs(r),Math.abs(a-r)],n=[Math.abs(i),Math.abs(o-i)],h=t.extent.startsWith("closest")?Math.min:Math.max,d=h(...l),c=h(...n);if(t.size.length?(d=s(t.size[0],a),c=t.size[1]?s(t.size[1],o):d):t.circle?d=c=t.extent.endsWith("corner")?Math.hypot(d,c):h(d,c):t.extent.endsWith("corner")&&(d*=Math.SQRT2,c*=Math.SQRT2),d<.01||c<.01)return;let f=T(t.stops,d,t.repeating,Math.hypot(Math.max(...l)/d,Math.max(...n)/c));if(!f)return;let m=Math.max(0,d*f.from),g=e.createRadialGradient(0,0,m,0,0,Math.max(d*f.to,m+.001));for(let[e,t]of f.stops)g.addColorStop(e,t);e.save(),e.translate(r,i),e.scale(1,c/d),e.fillStyle=g,e.fillRect(-r,-i*d/c,a,o*d/c),e.restore()}let E=[],R=0,B=["Top","Right","Bottom","Left"],F=(e,t)=>[2*e[0]-t[0],2*e[1]-t[1]],C=e=>e.width<=0||e.height<=0||e.width<=1&&e.height<=1;function L(e,o,h){let{origin:d,region:f,pinnedIn:g,skip:v,onStale:S,cacheKey:T=document.documentElement.className,found:L}=h,A=d.left,N=d.top,P=[],z=e=>!f||e.right>f.left&&e.left<f.right&&e.bottom>f.top&&e.top<f.bottom,D=function(e){let t;if(a?.of===e)return a.is;try{t=Intl.getCanonicalLocales(e)[0]}catch{}return a={of:e,is:t},t}(document.documentElement.lang),U=document.createRange(),I=(t,a,r=!1,i=getComputedStyle(t),l)=>{if(v?.(t))return;let s=i.display;if("none"===s||"hidden"===i.visibility)return;let h=a*Number(i.opacity);if(h<.01)return;let u=r||t===o?"":i.position;if("fixed"===u||"sticky"===u){P.push({element:t,opacity:a}),L?.pinned.push(t);return}let d=()=>{let a=/flex|grid/.test(s),o=[];if("hidden"===i.contentVisibility)return;let r=t instanceof HTMLDetailsElement&&!t.open?t.querySelector(":scope > summary"):void 0;for(let e of t.childNodes){let t;if(void 0!==r&&e!==r)continue;if(!(e instanceof Element)){o.push({node:e,childStyle:null,layer:1,z:0});continue}let i=getComputedStyle(e),l=i.position;if("fixed"!==l&&"sticky"!==l&&"contents"!==i.display&&(C(t=e.getBoundingClientRect())||!z(t)))continue;let[n,s]=function(e,t){let a="static"!==e.position,o=(a||t)&&"auto"!==e.zIndex&&parseInt(e.zIndex,10)||0;return o?[o<0?0:3,o]:[a||"1"!==e.opacity||"none"!==e.transform||"none"!==e.filter||"isolate"===e.isolation||"none"!==(e.backdropFilter||"none")?2:1,0]}(i,a);o.push({node:e,childStyle:i,layer:n,z:s,rect:t})}for(let{node:t,childStyle:a,rect:r}of(o.sort((e,t)=>e.layer-t.layer||e.z-t.z),o))a?I(t,h,!1,a,r):t.nodeType===Node.TEXT_NODE&&(e.globalAlpha=h,function(e,t,a,o,r,i,l,n){let s=t.textContent??"",h=s.replace(/\s+/g," ").trim();if(!h)return;n.selectNodeContents(t);let u=[...n.getClientRects()].filter(e=>e.width>.5);if(!u.some(l))return;let d=a.textTransform;"uppercase"===d?h=h.toLocaleUpperCase(i):"lowercase"===d?h=h.toLocaleLowerCase(i):"capitalize"===d&&(h=h.replace(/(^|\s)(\S)/g,(e,t,a)=>t+a.toUpperCase()));let c="rtl"===a.direction;e.font=`${a.fontStyle} ${a.fontWeight} ${a.fontSize} ${a.fontFamily}`,"letterSpacing"in e&&(e.letterSpacing="normal"===a.letterSpacing?"0px":a.letterSpacing),e.direction=c?"rtl":"ltr",e.textAlign="left",e.fillStyle=a.color,e.textBaseline="alphabetic";let f=e.measureText("Hgİş"),m=f.fontBoundingBoxAscent,g=f.fontBoundingBoxDescent,p=e.measureText(" ").width,x=h.split(" "),b=0;u.forEach((t,a)=>{let i="";if(a===u.length-1)i=x.slice(b).join(" ");else for(;b<x.length;){let a=i?`${i} ${x[b]}`:x[b];if(i&&e.measureText(a).width>t.width+1)break;i=a,b++}if(!i||!l(t))return;let n=0===a&&!c&&/^\s/.test(s)&&t.width-e.measureText(i).width>.5*p?p:0,h=t.top-r+(t.height-(m+g))/2+m;e.fillText(i,t.left-o+n,h)})}(e,t,i,A,N,D,z,U))};if("contents"===s)return void d();let c=l??t.getBoundingClientRect();if(C(c)||!z(c))return;if(L){if(r)L.touched=!0;else if(!L.loose){let e=t.style;L.loose="none"!==i.animationName||"none"!==i.backgroundImage&&i.backgroundAttachment.includes("fixed")||!!e&&!!(e.transform||e.translate||e.rotate||e.scale)}}let f={x:c.left-A,y:c.top-N,w:c.width,h:c.height},m=function(e,t){if(!e||"none"===e)return null;let a=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(e);if(a){let e=new Path2D;return e.addPath(new Path2D(a[1]),new DOMMatrix().translate(t.x,t.y)),e}let o=/^inset\((.*)\)$/s.exec(e);if(!o)return null;let[r,i=""]=o[1].split(/\s+round\s+/),l=(e,t)=>e.endsWith("%")?parseFloat(e)/100*t:parseFloat(e)||0,n=r.trim().split(/\s+/),s=l(n[0],t.h),h=l(n[1]??n[0],t.w),u=l(n[2]??n[0],t.h),d=l(n[3]??n[1]??n[0],t.w),c=Math.max(0,t.w-d-h),f=Math.max(0,t.h-s-u),m=new Path2D;return m.roundRect(t.x+d,t.y+s,c,f,Math.min(i?l(i.trim().split(/\s+/)[0],Math.min(c,f)):0,c/2,f/2)),m}(i.clipPath,f);m&&(e.save(),e.clip(m));try{let a=function(e,t){let a=e.maskImage||e.webkitMaskImage;if(!a||"none"===a||!a.includes("gradient(")||1!==n(a,",").length)return null;let o=e.maskSize||"auto",r=e.maskPosition||"0% 0%";if("auto"!==o&&"auto auto"!==o||!/^(0%|0px) (0%|0px)$/.test(r))return null;let i=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(a)?t.w:t.h,l=a.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(e,t,a,o)=>`${i*Number(t)/100+("-"===a?-1:1)*Number(o)}px`);if(l.includes("calc("))return null;let s=y(l,e.color);return s&&"url"!==s.kind?s:null}(i,f);a?function(e,t,a,o){let r=e.getTransform(),i=Math.max(0,Math.floor(t.x*r.a+r.e)),l=Math.max(0,Math.floor(t.y*r.d+r.f)),n=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*r.a+r.e))-i,s=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*r.d+r.f))-l;if(n<1||s<1)return;let h=E[R]??=[document.createElement("canvas"),document.createElement("canvas")],[u,d]=h.map(e=>(e.width=n,e.height=s,e.getContext("2d")));if(!u||!d)return o();u.drawImage(e.canvas,i,l,n,s,0,0,n,s),e.save(),e.beginPath(),e.rect(t.x,t.y,t.w,t.h),e.clip(),R++;try{o()}finally{R--,e.restore()}d.drawImage(e.canvas,i,l,n,s,0,0,n,s);try{for(let[e,o]of[[u,"destination-out"],[d,"destination-in"]])e.globalCompositeOperation=o,e.setTransform(r.a,0,0,r.d,r.e-i+t.x*r.a,r.f-l+t.y*r.d),k(e,a,t.w,t.h),e.setTransform(1,0,0,1,0,0),e.globalCompositeOperation="source-over"}catch{return}e.save(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.filter="none",e.clearRect(i,l,n,s),e.drawImage(h[0],i,l),e.globalCompositeOperation="lighter",e.drawImage(h[1],i,l),e.restore()}(e,f,a,()=>X(t,i,c,f,h,d)):X(t,i,c,f,h,d)}finally{m&&e.restore()}},X=(a,h,d,g,v,E)=>{let R,C=()=>R??=function(e,t,a){let o=e.borderRadius;if(o&&!o.includes("%")&&!o.includes(" ")&&!o.includes("/"))return Math.min(parseFloat(o)||0,t/2,a/2);let i=e.borderTopLeftRadius;return i.includes("%")||i.includes(" ")||i!==e.borderTopRightRadius||i!==e.borderBottomRightRadius||i!==e.borderBottomLeftRadius?r.map(o=>{let[r="0",i=r]=e[`border${o}Radius`].split(" ");return{x:Math.max(0,s(r,t)),y:Math.max(0,s(i,a))}}):Math.min(parseFloat(i)||0,t/2,a/2)}(h,d.width,d.height),L=/blur\(([\d.]+)px\)/.exec(h.backdropFilter);L&&function(e,a,o,r){let i=e.getTransform(),l=i.a,n=i.d,s=Math.max(0,Math.floor(a.x*l+i.e)),h=Math.max(0,Math.floor(a.y*n+i.f)),u=Math.min(e.canvas.width,Math.ceil((a.x+a.w)*l+i.e))-s,d=Math.min(e.canvas.height,Math.ceil((a.y+a.h)*n+i.f))-h;if(u<1||d<1)return;let c=Math.ceil(r*l*3);(t??=document.createElement("canvas")).width=u+2*c,t.height=d+2*c;let f=t.getContext("2d");f&&(f.imageSmoothingEnabled=!1,f.drawImage(e.canvas,s,h,u,d,c,c,u,d),f.drawImage(t,c,c,1,d,0,c,c,d),f.drawImage(t,c+u-1,c,1,d,c+u,c,c,d),f.drawImage(t,0,c,u+2*c,1,0,0,u+2*c,c),f.drawImage(t,0,c+d-1,u+2*c,1,0,c+d,u+2*c,c),e.save(),e.beginPath(),e.roundRect(a.x,a.y,a.w,a.h,o),e.clip(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.clearRect(s,h,u,d),e.filter=`blur(${r*l}px)`,e.drawImage(t,s-c,h-c),e.restore())}(e,g,C(),Number(L[1])),e.globalAlpha=v;let P="text"!==h.backgroundClip,z=P?h.backgroundColor:"";if(P&&l(z)&&(e.beginPath(),e.roundRect(g.x,g.y,g.w,g.h,C()),e.fillStyle=z,e.fill()),P&&"none"!==h.backgroundImage){let t={...g};f&&(t.x=Math.max(g.x,f.left-A),t.y=Math.max(g.y,f.top-N),t.w=Math.min(g.x+g.w,f.right-A)-t.x,t.h=Math.min(g.y+g.h,f.bottom-N)-t.y);let a=h.backgroundAttachment.includes("fixed")?{x:-A,y:-N,w:innerWidth,h:innerHeight}:g;e.save(),e.beginPath(),e.roundRect(g.x,g.y,g.w,g.h,C()),e.clip(),function(e,t,a,o,r){let i,l,h,d=(i=t.backgroundImage,l=/currentcolor/i.test(i)?`${i}|${t.color}`:i,(h=M.get(l))||(M.size>300&&M.clear(),h=n(i,",").map(e=>y(e,t.color)),M.set(l,h)),h),f=n(t.backgroundSize,","),g=n(t.backgroundPosition,","),x=n(t.backgroundRepeat,",");for(let t=d.length-1;t>=0;t--){let i=d[t];if(!i)continue;let l=null,h=a.w,b=a.h;if("url"===i.kind){if(!m(l=p(i.src),r)||!c(l))continue;h=l.naturalWidth,b=l.naturalHeight}let w=f[t%f.length]??"auto";if("cover"===w||"contain"===w){let e=("cover"===w?Math.max:Math.min)(a.w/h,a.h/b);h*=e,b*=e}else{let[e="auto",t="auto"]=n(w," "),o=h/b;"auto"!==e&&(h=s(e,a.w)),"auto"!==t&&(b=s(t,a.h)),l&&"auto"!==e&&"auto"===t&&(b=h/o),l&&"auto"===e&&"auto"!==t&&(h=b*o)}if(!(h>=.5&&b>=.5))continue;let[v,y]=u(g[t%g.length]??"0% 0%",a.w-h,a.h-b),M=x[t%x.length]??"repeat",[S,T=S]=M.split(" "),E="repeat-y"!==M&&"no-repeat"!==S,R="repeat-x"!==M&&"no-repeat"!==T,B=a.x+v,F=a.y+y,C=E?Math.floor((o.x-B)/h):0,L=E?Math.floor((o.x+o.w-B-.01)/h):0,A=R?Math.floor((o.y-F)/b):0,N=R?Math.floor((o.y+o.h-F-.01)/b):0;if(!((L-C+1)*(N-A+1)>400))try{for(let t=A;t<=N;t++)for(let a=C;a<=L;a++)e.save(),e.translate(B+a*h,F+t*b),l?e.drawImage(l,0,0,h,b):k(e,i,h,b),e.restore()}catch{e.restore()}}}(e,h,a,t,S),e.restore()}if("0px"!==h.borderWidth){let t=B.map(e=>({width:parseFloat(h[`border${e}Width`])||0,line:h[`border${e}Style`],color:h[`border${e}Color`]})),[a,o,r,n]=t.map(e=>e.width),s=t.every(e=>e.width===a&&e.line===t[0].line&&e.color===t[0].color),u=[[g.x,g.y],[g.x+g.w,g.y],[g.x+g.w,g.y+g.h],[g.x,g.y+g.h]],d=[[g.x+n,g.y+a],[g.x+g.w-o,g.y+a],[g.x+g.w-o,g.y+g.h-r],[g.x+n,g.y+g.h-r]];t.forEach(({width:t,line:a,color:o},r)=>{if(t>0&&"none"!==a&&l(o)&&(!s||!(r>0))){if(e.save(),e.beginPath(),s){let a,o;e.roundRect(g.x+t/2,g.y+t/2,g.w-t,g.h-t,(a=C(),o=t/2,"number"==typeof a?Math.max(0,a-o):a.map(e=>({x:Math.max(0,e.x-o),y:Math.max(0,e.y-o)}))))}else{let[t,a,o,l]=[u[r],u[(r+1)%4],d[(r+1)%4],d[r]];for(let[r,n]of(i(C())&&(e.roundRect(g.x,g.y,g.w,g.h,C()),e.clip(),e.beginPath()),[F(t,l),F(a,o),F(o,a),F(l,t)]))e.lineTo(r,n);e.clip(),e.beginPath();let n=[(t[0]+l[0])/2,(t[1]+l[1])/2],s=[(a[0]+o[0])/2,(a[1]+o[1])/2];e.moveTo(...F(n,s)),e.lineTo(...F(s,n))}e.lineWidth=t,e.strokeStyle=o,e.setLineDash("dashed"===a?[4,3]:[]),e.stroke(),e.restore()}})}if(a instanceof SVGSVGElement)return void function(e,t,a,o,r,i){if(w)return;let l=`${a}|${i}|${Math.round(o.w)}x${Math.round(o.h)}`,n=b.get(t);if(!n||n.key!==l){let e=t.cloneNode(!0),r=[t,...t.querySelectorAll("*")],i=[e,...e.querySelectorAll("*")];r.forEach((e,t)=>{let a=getComputedStyle(e),o=i[t];o.removeAttribute("class"),o.style.fill=a.fill,o.style.stroke=a.stroke,o.style.animation="none"}),e.setAttribute("xmlns","http://www.w3.org/2000/svg"),e.setAttribute("width",String(o.w)),e.setAttribute("height",String(o.h)),e.style.color=a;let s=new Image;s.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(e))}`,n={key:l,image:s},b.set(t,n)}m(n.image,r)&&(c(n.image)?e.drawImage(n.image,o.x,o.y,o.w,o.h):w=!0)}(e,a,h.color,g,S,T);if(a instanceof HTMLCanvasElement){a.width&&a.height&&c(a)&&e.drawImage(a,g.x,g.y,g.w,g.h);return}if(a instanceof HTMLImageElement){let t=a.currentSrc||a.src;if(!t)return;let o=a.complete&&a.naturalWidth&&c(a,t)?a:p(t);m(o,S)&&c(o,t)&&x(e,o,o.naturalWidth,o.naturalHeight,g,C(),h);return}if(a instanceof HTMLVideoElement){a.readyState>=2&&a.videoWidth&&c(a,a.currentSrc)&&x(e,a,a.videoWidth,a.videoHeight,g,C(),h);return}let D=a!==o&&"visible"!==h.overflow&&a!==document.body&&a!==document.documentElement;D&&(e.save(),e.beginPath(),e.roundRect(g.x,g.y,g.w,g.h,C()),e.clip()),E(),D&&e.restore()};I(o,1);for(let e=0;e<P.length;e++){if(g){let t=P[e].element.getBoundingClientRect();if(!(t.right>g.left&&t.left<g.right&&t.bottom>g.top&&t.top<g.bottom))continue}I(P[e].element,P[e].opacity,!0)}e.globalAlpha=1}function A(e,t,{omega:a,zeta:o},r){let i=e.x-t;if(o>.9995){let o=e.v+a*i,l=Math.exp(-a*r);e.x=t+(i+o*r)*l,e.v=(e.v-a*o*r)*l}else{let l=a*Math.sqrt(1-o*o),n=(e.v+o*a*i)/l,s=Math.exp(-o*a*r),h=Math.cos(l*r),u=Math.sin(l*r),d=(i*h+n*u)*s;e.x=t+d,e.v=s*l*(n*h-i*u)-o*a*d}let l=Math.max(1,Math.abs(t)),n=Math.abs(e.x-t)<5e-4*l&&Math.abs(e.v)<.005*l;return n&&(e.x=t,e.v=0),!n}e.s(["w",0,function(e,t,a,o,r){L(e,t,{...r,origin:a,region:{left:a.left-o,top:a.top-o,right:a.left+a.width+o,bottom:a.top+a.height+o}})},"s",0,L],78669);let N={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},P={...N,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},z={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},D={...N,stack:3.5,hold:.5},U={...P,stack:D.stack,hold:D.hold},I={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10};function X(e){return Math.min(Math.max(1.2*e,2),6)}let W=new WeakSet,O=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function _(e,t,a=.55){return t>0?Math.sign(e)*t*(1-1/(Math.abs(e)*a/t+1)):0}let $=(e,t,a)=>e+(t-e)*a,G=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),H=(e,t,a)=>{let o=G((a-e)/(t-e));return o*o*(3-2*o)},Y=e=>!!e&&"transparent"!==e&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e),q=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],j=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,V=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,J=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xd7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xd7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + Σ r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  // (uRoom: what the canvas keeps at its sides and top for the glass alone. The shadow ends before it.)
  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;e.s(["J",0,{wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},"e",0,120,"W",0,N,"I",0,P,"m",0,{weight:6,openSpeed:11,openDamping:1,closeSpeed:26,detachAt:.1,snapSpeed:5.6,neckSoftness:50,neckPull:11,kick:6,recoilSpeed:4,recoilDamping:1,triggerJolt:0,panelJolt:0,triggerSag:6,itemsAt:.85,itemsGap:.06,itemsFade:.22,smallNeckSoftness:14,smallEdgeFade:1,smallEdgeReach:.5,smallNeck:.6,smallNeckWide:1.2},"z",0,W,"t",0,{open:.94,openBounce:.18,close:.56,closeBounce:.1,reach:.43,reachBounce:.47,size:.33,sizeBounce:0,reachAcross:.54,reachAcrossBounce:.28,sizeAcross:.58,sizeAcrossBounce:.2,round:.5,roundFrom:.55,roundUntil:.85,labelFrom:.01,labelTo:.12,labelBlur:3,contentFrom:.3,contentTo:.7,closeFade:.12,contentBlur:8,contentZoom:.22,contentZoomFrom:.45,frostFrom:0,frostTo:.3},"c",0,{openSpeed:30,openDamping:1,crossSpeed:16,crossDamping:.58,pinch:0,calmSpeed:12,closePace:1.7,labelOut:.02,contentFade:.75,labelBlur:0,contentBlur:5.5,zoom:1,gooey:0,softness:40,seed:1,cornersFrom:.3,weight:8,kick:8,swingSpeed:17.5,swingDamping:.6,throw:80,openDelay:.1,drop:60,dropDelay:.2,dropSpeed:9,dropDamping:1,closeDelay:0,closeSoft:1,closeSpeed:14,closeFade:.12,closeGlowReach:1,closeKick:1,frostFrom:0,frostTo:.05},"R",0,D,"H",0,U,"n",0,I,"o",0,{stretch:{open:2.12,close:1.12},morph:{open:3.4,close:2.08},menu:{open:.4,close:.27}},"k",0,{press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},"V",0,O,"O",0,G,"M",0,X,"_",0,function(){return void 0===o&&(o=function(){let e,t=document.createElement("canvas"),a=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!a)return null;let r=(e,t)=>{let o=a.createShader(e);return o?(a.shaderSource(o,t),a.compileShader(o),o):null},i=r(a.VERTEX_SHADER,j),l=r(a.FRAGMENT_SHADER,J),n=a.createProgram();if(!i||!l||!n)return null;if(a.attachShader(n,i),a.attachShader(n,l),a.linkProgram(n),!a.getProgramParameter(n,a.LINK_STATUS)){for(let e of[i,l])a.getShaderParameter(e,a.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",a.getShaderInfoLog(e));return null}a.useProgram(n),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW);let s=a.getAttribLocation(n,"a");a.enableVertexAttribArray(s),a.vertexAttribPointer(s,2,a.FLOAT,!1,0,0);let h=()=>{let e=document.createElement("canvas");return{canvas:e,ctx:e.getContext("2d")}},u=e=>{a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,e?a.LINEAR_MIPMAP_LINEAR:a.LINEAR)},d=e=>{let t=a.createTexture();return a.bindTexture(a.TEXTURE_2D,t),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,1,1,0,a.RGBA,a.UNSIGNED_BYTE,new Uint8Array(4)),u(e),e&&a.generateMipmap(a.TEXTURE_2D),t},c=h(),f=(e,t,o,r)=>e.tex&&e.w===t&&e.h===o?(a.bindTexture(a.TEXTURE_2D,e.tex),!1):(e.tex&&a.deleteTexture(e.tex),e.tex=a.createTexture(),a.bindTexture(a.TEXTURE_2D,e.tex),u(r),a.texStorage2D(a.TEXTURE_2D,r?Math.floor(Math.log2(Math.max(t,o)))+1:1,a.RGBA8,t,o),e.w=t,e.h=o,!0),m=(e,t,o,r)=>{let i=t.width,l=t.height;if(f(e,i,l,o)&&(r=null),r&&c.ctx){let e=Math.min(i,Math.max(c.canvas.width,r.w)),o=Math.min(l,Math.max(c.canvas.height,r.h));(c.canvas.width!==e||c.canvas.height!==o)&&(c.canvas.width=e,c.canvas.height=o),r={x:Math.min(r.x,i-e),y:Math.min(r.y,l-o),w:e,h:o};let n=c.ctx;n.globalCompositeOperation="copy",n.imageSmoothingEnabled=!1,n.drawImage(t,r.x,r.y,r.w,r.h,0,0,r.w,r.h),a.texSubImage2D(a.TEXTURE_2D,0,r.x,l-r.y-r.h,a.RGBA,a.UNSIGNED_BYTE,c.canvas)}else r=null,a.texSubImage2D(a.TEXTURE_2D,0,0,0,a.RGBA,a.UNSIGNED_BYTE,t);return o&&a.generateMipmap(a.TEXTURE_2D),r??null},g=h(),p=h();if(!g.ctx||!p.ctx)return null;let x=new Map,b=0,w=(e,t)=>{let a=h();return a.canvas.width=e,a.canvas.height=t,a},v=new Map,y=h();if(!y.ctx)return null;let M=[],S=new Map,T=new Set,k=document.createElement("canvas"),E=k.getContext("2d",{willReadFrequently:!0}),R=()=>{if(void 0!==e)return e;e=null;let t=r(a.FRAGMENT_SHADER,V),o=a.createProgram(),l=a.createFramebuffer();return t&&o&&l&&(a.attachShader(o,i),a.attachShader(o,t),a.bindAttribLocation(o,s,"a"),a.linkProgram(o),a.getProgramParameter(o,a.LINK_STATUS))?(a.useProgram(o),a.uniform1i(a.getUniformLocation(o,"uWas"),4),a.uniform1i(a.getUniformLocation(o,"uNext"),5),a.useProgram(n),e={program:o,at:a.getUniformLocation(o,"uMix"),fbo:l,sure:!1}):null},B=e=>{[e.pic,e.next]=[e.next,e.pic],e.since=0},F=!1,C=!1,L={back:d(!0),front:d(!1)};a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,L.front),a.activeTexture(a.TEXTURE0);a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!0),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a.uniform1i(a.getUniformLocation(n,"uBack"),0),a.uniform1i(a.getUniformLocation(n,"uFront"),1),a.uniform1i(a.getUniformLocation(n,"uAround"),2);a.uniform1i(a.getUniformLocation(n,"uFrostPic"),3);let D=a.getUniformLocation(n,"uFrostPass"),U=0,O={tex:null,fbo:null,w:0,h:0,broken:!1},Y=new Map,K=e=>(Y.has(e)||Y.set(e,a.getUniformLocation(n,e)),Y.get(e)??null),Q=[],Z=[],ee=[],et=(e,t,a,o,r)=>{Z.push(e),ee.push(void 0===a?1:void 0===o?2:void 0===r?3:4),Q.push(t,a??0,o??0,r??0)},ea=new Map,eo=new WeakMap,er=new Set,ei=window.matchMedia("(prefers-reduced-motion: reduce)"),el=!1,en=document.createElement("canvas");en.width=en.height=1;let es=en.getContext("2d",{willReadFrequently:!0}),eh=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,eu=new Map,ed={x:0,y:0,active:!1,moved:!1,mix:0},ec={x:0,y:0,over:null,id:-1},ef=new Map,em=!1,eg=e=>e.canvas.parentElement,ep=e=>!!e.blob&&Math.abs(ec.x-(e.sx-e.bodyX+e.blob.x))<=e.blob.hx&&Math.abs(ec.y-(e.sy+e.blob.y))<=e.blob.hy,ex=(e,t)=>{if((Math.abs(ec.x-t.sx)>t.hx||Math.abs(ec.y-t.sy)>t.hy)&&!ep(t))return!1;if(t.free)return!0;let a=eg(e);return!!a&&ec.over instanceof Node&&a.contains(ec.over)&&!a.matches(':disabled, [data-disabled], [aria-disabled="true"]')},eb=(e,t,a)=>{let o=ef.get(e);if(!o)return!1;let r=o.press||o.key,i=1*!!r;if(a){let e=o.glow.x!==i;return o.glow.x=i,o.glow.v=0,e}return A(o.glow,i,r?{omega:2*Math.PI/.24,zeta:G(.8,.05,1)}:{omega:2*Math.PI/.42,zeta:1},t)},ew=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",ev=new Map,ey=(e,t=!1)=>{if(t)return{...ey(e),...z};if(e<=0)return N;if(e>=1)return P;let a={...N};for(let t of Object.keys(a))a[t]=$(N[t],P[t],e);return a},eM=(e,t,a,o,r,i=!1,l=!1)=>{let n=eg(e);if(!n)return null;let s=ev.get(e);s||ev.set(e,s={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let h=n.getBoundingClientRect();s.glow.x<.08&&(s.spread.x=s.spread.v=0),s.x=void 0===t?0:G(t-(h.left+h.width/2),-h.width/2,h.width/2),s.y=void 0===a?0:G(a-(h.top+h.height/2),-h.height/2,h.height/2),s.choice=!!o,s.halo=i,s.brief=l,s.height=(o??r??n).offsetHeight,s.small=o?0:1-H(2,2.4,(r??n).offsetWidth/Math.max(s.height,1));let u=ey(s.small,s.brief);return s.level=Math.min(Math.max(s.glow.x,0)+(o?u.select:1),u.stack),s.hold=u.hold,eQ(),s},eS=(e,t,a)=>{let o=ev.get(e);if(!o)return!1;if(a){let e=0!==o.glow.x;return o.glow.x=o.glow.v=o.spread.x=o.spread.v=o.hold=0,e}let r=-1!==o.by||o.key||o.hold>0,i=o.hold>0;o.hold=Math.max(0,o.hold-t);let l=ey(o.small,o.brief),n=A(o.glow,r?o.level:0,{omega:r?l.riseSpeed:l.fadeSpeed,zeta:1},t),s=A(o.spread,r||o.glow.x>.004?1:0,{omega:l.spreadSpeed,zeta:1},t);return i||n||s&&o.glow.x>.004},eT=e=>{let t=ev.get(e);if(!t||t.glow.x<=.004)return;let a=ey(t.small,t.brief),o=Math.max(.5,e.grow??1),r=G(t.spread.x),i=t.choice?a.selectReach+a.selectSpread*r:a.reach+a.spread*r;return{x:t.x/o,y:t.y/o,r:t.height*i,amount:Math.max(0,t.glow.x)*a.amount,blob:1,halo:t.halo?{around:"body",amount:a.halo}:void 0}},ek=new Map,eE=e=>{let t=ek.get(e);return t||ek.set(e,t={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),t},eR=(e,t)=>{let a=e.getBoundingClientRect();return{x:a.left+a.width/2-t.x.x,y:a.top+a.height/2-t.y.x}},eB=(e,t)=>{t.by=null,e.held=!1},eF=(e,t,a)=>{let o=ek.get(e);if(!o&&void 0===e.grow)return!1;let r=eg(e);if(!r)return!1;let i=o??eE(e);i.by&&(!0!==e.pull||!I.on)&&eB(e,i);let l=1,n=1,s=!1;if(a)i.x.x=i.x.v=i.y.x=i.y.v=i.driftX=i.driftY=0;else if(i.by||0!==i.x.x||0!==i.y.x||0!==i.x.v||0!==i.y.v||0!==i.driftX||0!==i.driftY){let e=Math.max(r.offsetWidth,1),a=Math.max(r.offsetHeight,1),o=Math.max(e,a),h=o<=I.smallUntil,u=0,d=0,c=i.by;if(c){let l=eR(r,i),n=h?c.nowX-c.x-(l.x-c.cx):c.nowX-G(c.nowX,l.x-e/2,l.x+e/2),s=h?c.nowY-c.y-(l.y-c.cy):c.nowY-G(c.nowY,l.y-a/2,l.y+a/2),f=h?I.smallReach+I.smallReachPerPx*o:Math.min(I.reachMax,I.reach+I.reachPerPx*o);u=_(n,f,I.resistance),d=_(s,f,I.resistance),t>0&&(i.driftX+=((l.x-c.lastX)/t-i.driftX)*Math.min(1,t*I.driftIn),i.driftY+=((l.y-c.lastY)/t-i.driftY)*Math.min(1,t*I.driftIn)),c.lastX=l.x,c.lastY=l.y}else i.driftX=1>Math.abs(i.driftX)?0:i.driftX*Math.exp(-t*I.driftOut),i.driftY=1>Math.abs(i.driftY)?0:i.driftY*Math.exp(-t*I.driftOut);let f=c?{omega:2*Math.PI/(I.follow+I.followPerPx*c.size),zeta:1}:{omega:2*Math.PI/I.release,zeta:1-I.releaseBounce},m=A(i.x,u,f,t),g=A(i.y,d,f,t),p=h?I.smallStretchMax:I.stretchMax,x=(e,t,a)=>Math.min(p,I.stretch*Math.abs(e.x)/t+I.stretchPerSpeed*Math.abs(e.v)+I.stretchPerDrift*Math.abs(a)),b=x(i.x,e,i.driftX),w=x(i.y,a,i.driftY);l=(1+b)/Math.sqrt(1+w),n=(1+w)/Math.sqrt(1+b),s=!!c||m||g||0!==i.driftX||0!==i.driftY}let h=Math.abs(i.x.x)>.01||Math.abs(i.y.x)>.01,u=`${i.x.x.toFixed(3)}px`,d=`${i.y.x.toFixed(3)}px`,c=h?i.own?`calc(${i.own[0]} + ${u}) calc(${i.own[1]??"0px"} + ${d})`:`${u} ${d}`:"",f=e.grow??1,m=1e-4>Math.abs(l-1)&&1e-4>Math.abs(n-1),g=m?1===f?"":f.toFixed(4):`${(f*l).toFixed(5)} ${(f*n).toFixed(5)}`;(c!==i.moved||g!==i.scaled)&&(s=!0),c!==i.moved&&(r.style.translate=i.moved=c),g!==i.scaled&&(r.style.scale=i.scaled=g);let p=e.pulled??(e.pulled={x:0,y:0,sx:1,sy:1});return p.x=h?i.x.x:0,p.y=h?i.y.x:0,p.sx=m?1:l,p.sy=m?1:n,s},eC=e=>{let t=ed.x-e.screenX,a=ed.y-e.screenY,o=Math.hypot(t,a),r=e.cursorLight?ed.mix:0;return{aim:r>0&&o>.5?Math.round(360/Math.PI*Math.atan2(a,t))*Math.PI/360:-Math.PI/2,mix:r}},eL=(e,t)=>{let a=!1!==t.pointerLight?G(e.glow.x):0;if(a<=0)return null;let o=.2126*t.surface[0]+.7152*t.surface[1]+.0722*t.surface[2],r=G(1.8*(e.onBlob&&e.blob?Math.max(e.blob.hx,e.blob.hy):Math.max(t.hx,t.hy)),36,180);return[e.x,e.y,r,a*G($(.16,.3,H(.25,.6,o)))]},eA=Array.from({length:4},(e,t)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(e=>`${e}[${t}]`)),eN=Array.from({length:4},(e,t)=>`uNearPair[${t}]`),eP=4*eA[0].length+2,ez=e=>e.refraction?e.strength*Math.max(0,e.tune?.mirror??1)*G((1-e.refraction.frost)/.4):0,eD=new Map,eU=new Set,eI=!1,eX=(e,t)=>{let a=eg(e);if(!a||!t||t.width<2||t.height<2)return null;let o=t.scale&&t.scale>0?t.scale:1,r=Math.max(0,Math.min(t.radius,t.hx-.5,t.hy-.5)),i=t.refraction?(t.band??0)*t.unit:0;return{v:e,m:t,host:a,g:o,sx:t.screenX,sy:t.screenY,x:t.screenX+t.bodyX*o,y:t.screenY,hx:Math.max(t.hx,.5*t.unit)*o,hy:Math.max(t.hy,.5*t.unit)*o,r:r*o,fr:Math.min(Math.max(r,i),Math.max(0,Math.min(t.hx,t.hy)-.5))*o,rest:120*t.unit*o,du:t.unit*o}},eW=e=>Number.parseInt(getComputedStyle(e).zIndex)||0,eO=(e,t,a,o,r)=>{let i,l=1/e.du,n=t.m,s=n.refraction,h=n.border?Math.max(0,n.borderWidth??1):0,u=n.border??n.color;r.push((t.x-e.sx)*l,(t.y-e.sy)*l,t.hx*l,t.hy*l),r.push(t.r*l,t.fr*l,Math.max(a*l,.001),Math.max(n.bevel,2)*t.du*l),r.push(n.color[0],n.color[1],n.color[2],s?G(s.frost):0),r.push(u[0],u[1],u[2],h>0?G(n.borderAlpha??1):0),r.push((s?.refract??0)*t.du*l,+!!s,h*t.g*l,eC(n).aim),r.push(n.shadow*n.strength,n.shadowSoftness*t.du*l,n.shadowOffset*t.du*l,t.du*l);let d=(i=n.reflection?G(.55*n.reflection.height,24,96):0,{deep:.58*Math.max(1,Math.min(n.hx,n.hy,i||1/0)),reach:ez(n)>0&&n.reflection?i:0,soft:+i}),c=ez(e.m);r.push(d.deep*t.g*l,d.reach*t.g*l,d.soft*t.g*l,c>0?ez(n)/c:0);let f=n.glow??eT(t.v);f?r.push((t.sx+f.x*t.g-e.sx)*l,(t.sy+f.y*t.g-e.sy)*l,f.r*t.g*l,Math.max(0,f.amount)):r.push(0,0,1,0);let m=ef.get(t.v),g=m?eL(m,n):null;g?r.push((t.sx+g[0]*t.g-e.sx)*l,(t.sy+g[1]*t.g-e.sy)*l,g[2]*t.g*l,g[3]):r.push(0,0,1,0);let[p,x]=[eW(e.host),eW(t.host)];r.push(+(p!==x?x>p:!!(e.host.compareDocumentPosition(t.host)&Node.DOCUMENT_POSITION_FOLLOWING)),o)},e_=(o,r,i,l,s=!1,h=!1)=>{var d,c,g,C;let A,N,P,z,I,X=void 0!==l?l:o.lens(r),W=eo.get(o);if(W||eo.set(o,W={sent:[],box:""}),!X||X.width<2||X.height<2){o.ctx.clearRect(0,0,o.canvas.width,o.canvas.height),W.sent.length=0;return}let _=`${X.left}|${X.top}|${X.width}|${X.height}`;if(_!==W.box){W.box=_;let e=o.canvas.style;e.left=`${X.left}px`,e.top=`${X.top}px`,e.width=`${X.width}px`,e.height=`${X.height}px`}let $=Math.min(window.devicePixelRatio||1,2),H=Math.max(2,Math.round(X.width*$)),Y=Math.max(2,Math.round(X.height*$));(o.canvas.width!==H||o.canvas.height!==Y)&&(o.canvas.width=H,o.canvas.height=Y,W.sent.length=0);let j=X.unit,V=X.refraction,J=!0,er=!!V&&V.paint.length>1,ei=((e,t)=>{let a=e.refraction;if(!a||e.blob?.material||1>G(a.blurMix??1))return 0;let o=Math.max(0,a.blur??0)*Math.min(1,Math.max(.05,e.tune?.frostEdge??1))*t;return o>0?G(Math.floor(Math.log2(.8*o)-.5),0,2):0})(X,$),el=V?.part?((e,t,a,o,r,i)=>{let l=t.refraction;if(!l?.part||i||(l.blur??0)>0||(l.radial??0)>0||l.bezel&&l.bezel.depth>0||l.magnify<=-1||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length||!0===e.button&&eD.get(e)?.length)return null;let n=t.unit,s=l.magnify>=0?1:1/(1+l.magnify),h=Math.max(t.hx,n/2)+2,u=Math.max(t.hy,n/2)+2,d=Math.abs(l.refract)*(1+.35*Math.abs(l.dispersion))*n,c=Math.max(l.blurCenter,l.blurEdge)+Math.log2(Math.max(n*a/2.27,.001)),f=2**(Math.ceil(Math.max(c,0))+2)+4,m=(e,t,o)=>{let r=Math.max(0,Math.floor(G(e*a,0,o)-f)),i=Math.min(o,Math.ceil(G(t*a,0,o)+f)),l=Math.min(o,32*Math.ceil((i-r)/32));return[Math.max(0,Math.min(r,o-l)),l]},[g,p]=m(t.cx+Math.min(0,s*(t.bodyX-h))-d,t.cx+Math.max(0,s*(t.bodyX+h))+d,o),[x,b]=m(t.cy-s*u-d,t.cy+s*u+d,r);return p*b<.85*o*r?{x:g,y:x,w:p,h:b}:null})(o,X,$,H,Y,ei):null;if(V){let e;(N=v.get(o))||v.set(o,N={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});let t=performance.now(),a=N.w===H&&N.h===Y&&N.skip===ei,r=(e=N.held,!e||!!el&&e.x<=el.x&&e.y<=el.y&&e.x+e.w>=el.x+el.w&&e.y+e.h>=el.y+el.h);ed.active&&Math.abs(ed.x-X.screenX)<=X.width/2+48&&Math.abs(ed.y-X.screenY)<=X.height/2+48&&(N.near=t);let l=h&&t-N.near>600;if(!(J=!i&&a&&r&&(s||l||t-N.at<120))){let e=ei?Math.max(2,Math.ceil(H/2**ei)):H,o=ei?Math.max(2,Math.ceil(Y/2**ei)):Y,i=((e,t,a,o)=>{let r=`${e}x${t}|${a}x${o}`,i=x.get(r);if(!i){if(x.size>=12){let e="",t=1/0;for(let[a,o]of x)o.used<t&&([e,t]=[a,o.used]);let a=x.get(e);for(let e of a?[a.back,a.front]:[])e&&(e.canvas.width=e.canvas.height=0);x.delete(e)}x.set(r,i={back:w(e,t),front:null,used:0})}return a&&!i.front&&(i.front=w(a,o)),i.used=++b,i})(e,o,er?H:0,er?Y:0);i.back.ctx.setTransform(1,0,0,1,0,0),i.back.ctx.clearRect(0,0,e,o),ei?i.back.ctx.setTransform(e/X.width,0,0,o/X.height,0,0):i.back.ctx.setTransform($,0,0,$,0,0),er&&i.front&&(i.front.ctx.setTransform(1,0,0,1,0,0),i.front.ctx.clearRect(0,0,H,Y),i.front.ctx.setTransform($,0,0,$,0,0)),(J=!1===V.paint(i.back.ctx,(i.front??p).ctx)&&a&&r)||(P=i,N.w=H,N.h=Y,N.skip=ei,N.at=t)}}Q.length=Z.length=ee.length=0;let en=V?G((1-V.frost)/.4):0,es=X.strength*Math.max(0,X.tune?.mirror??1)*en,eh=es>.001?X.reflection:void 0;if(r&&X.reflection&&!eh){let e=S.get(o);e&&(e.due=!0)}let eu=!1,eb=-1;if(eh){let e=S.get(o);e||(R(),S.set(o,e={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),I=e;let t=e,a=G(.55*eh.height,24,96),l=Math.max(2,Math.ceil((X.width+2*a)*.5)),n=Math.max(2,Math.ceil((X.height+2*a)*.5)),s=performance.now();if((r||eh.live&&i||e.w!==l||e.h!==n||e.reach!==a)&&(e.due=!0),e.due&&e.w&&"moving"===o.around&&!eh.live);else if(e.due&&e.w&&F&&!eh.live&&s-e.at<2e3)e.busy=!0;else if(e.due&&e.w&&s-e.at<400)e.timer||(e.timer=window.setTimeout(()=>{t.timer=0,S.get(o)===t&&(o.repaint=!0,eQ())},400-(s-e.at)));else if(e.due){e.due=!1,(y.canvas.width!==l||y.canvas.height!==n)&&(y.canvas.width=l,y.canvas.height=n);let t=y.ctx;t.setTransform(1,0,0,1,0,0),t.clearRect(0,0,l,n),t.setTransform(.5,0,0,.5,.5*a,.5*a),eh.paint(t,a),z=e,e.since&&s-e.since>=e.over&&B(e);let o=Math.max(0,eh.live?400:600),r=null!==e.pic.tex&&e.w===l&&e.h===n&&e.reach===a,i=o>0?(e=>{if(!E)return null;let t=Math.max(1,Math.round(.25*e.width)),a=Math.max(1,Math.round(.25*e.height));return(k.width<t||k.height<a)&&(k.width=Math.max(k.width,t),k.height=Math.max(k.height,a)),E.globalCompositeOperation="copy",E.imageSmoothingQuality="high",E.drawImage(e,0,0,e.width,e.height,0,0,t,a),E.getImageData(0,0,t,a).data})(y.canvas):null;r&&i&&e.glance&&((e,t)=>{if(e.length!==t.length)return!0;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-t[a])>2)return!0;return!1})(i,e.glance)&&R()?(eu=!0,e.since=s,e.over=o,e.even=!!eh.live,e.dx=(X.left-e.left)*.5/l,e.dy=-(.5*(X.top-e.top))/n):r||(e.since=0),e.glance=i,e.w=l,e.h=n,e.at=s,e.left=X.left,e.top=X.top,e.reach=a,M.push(e),J=!1}if(e.since){J=!1;let t=(s-e.since)/e.over;eb=t>=1?1:e.even?t:.5-.5*Math.cos(Math.PI*t),t<1&&T.add(o)}et("uAroundBox",(e.left-X.left-e.reach)/j,(e.top-X.top-e.reach)/j,e.w/.5/j,e.h/.5/j),et("uAroundScale",.5*j),et("uReach",a/j)}else et("uAroundBox",0,0,1,1),et("uAroundScale",1),et("uReach",0);et("uTextured",+!!V),et("uRefract",V?.refract??0),et("uMag",V?.magnify??0),et("uDisp",V?.dispersion??0),et("uBlurCenter",V?.blurCenter??0),et("uBlurEdge",V?.blurEdge??0),et("uBlurShift",Math.log2(Math.max(j*$/2.27,.001))),et("uFrost",V?.frost??0),et("uBackSkip",ei),et("uFrostBlur",Math.max(0,V?.blur??0)/j),et("uFrostMix",G(V?.blurMix??1));let ew=Math.max(0,V?.radial??0);et("uRadial",ew*window.innerWidth/j,ew*window.innerHeight/j);let ev=V?.bezel&&V.bezel.depth>0?V.bezel:void 0;et("uBezel",ev?ev.depth/j:0,ev?ev.bend/j:0,ev?G(ev.zoom??1,.25,8):1,ev?Math.max(0,ev.split??0):0),et("uBezelShine",ev?G(ev.shine??0):0),et("uCssPx",1/j),et("uSize",H,Y),et("uRoom",Math.max(0,X.room?.x??0)*$,Math.max(0,X.room?.top??0)*$),et("uUnit",j*$),et("uDevicePx",1/(j*$)),et("uCenter",X.cx/j,X.cy/j),et("uHalf",Math.max(X.hx/j,.5),Math.max(X.hy/j,.5));let ey=Math.max(0,Math.min(X.radius,X.hx-.5,X.hy-.5)/j);et("uRadius",ey);let eM=V?ev?ev.depth/j:X.band??0:0;et("uBand",eM);let eS=e=>Math.min(Math.max(e,eM),Math.max(0,(Math.min(X.hx,X.hy)-.5)/j));et("uFieldRadius",eS(ey));let[ek,eE,eR,eB]=X.corners?X.corners.map(e=>Math.max(0,Math.min(e,X.hx-.5,X.hy-.5)/j)):[ey,ey,ey,ey];et("uCorners",ek,eE,eR,eB),et("uFieldCorners",eS(ek),eS(eE),eS(eR),eS(eB)),et("uBodyX",X.bodyX/j),et("uDrop",(X.droplet?.x??0)/j,(X.droplet?.r??0)/j,(X.droplet?.k??0)/j);let eF=X.droplets,ez=eF?Math.min(q.length,eF.length):0;et("uDropCount",ez);for(let e=0;e<ez;e++)et(q[e],eF[e].x/j,eF[e].y/j,eF[e].r/j,eF[e].k/j);let eU=X.blob;et("uBlob",(eU?.x??0)/j,(eU?.y??0)/j,(eU?.hx??0)/j,(eU?.hy??0)/j),et("uBlobShape",(eU?.r??0)/j,(eU?.k??0)/j),et("uBlobNeck",(eU?.neck?.x??0)/j,(eU?.neck?.w??0)/j),et("uBlobFade",eU?.fade?.amount??0,eU?.fade?.reach??.5);let eI=eU?.material;et("uBlobMat",G(eI?.frost??0),Math.max(0,eI?.blur??0)/j,Math.max(.05,eI?.bendCurve??1.6),.35*Math.max(.05,eI?.bendDepth??1)),et("uBlobLine",Math.max(0,eI?.borderWidth??0)/j,G(eI?.borderAlpha??0),+!!eI,G(eI?.borderShade??1));let eX=eI?.color??X.color;et("uBlobLook",eX[0],eX[1],eX[2],Math.max(0,eI?.saturation??X.tune?.saturation??1)),et("uBevel",Math.max(X.bevel,2));let eW=X.tune??{};et("uRim",.55*X.strength*(eW.rim??1)),et("uCaustic",.08*X.strength*(eW.caustic??1)),et("uInner",.1*X.strength*(eW.inner??1)),et("uTopRefl",.3*X.strength*(eW.reflection??1)),et("uTopBase",.02*X.strength*(eW.reflection??1)),et("uRimWidth",Math.max(.05,eW.rimWidth??1)),et("uFresnel",.02*(eW.fresnel??1));let eO=X.reflection?G(.55*X.reflection.height,24,96):0,e_=.58*Math.max(1,Math.min(X.hx,X.hy,eO||1/0))/j;et("uMirror",G(1)*es,.7*es,e_,G(.65)),et("uSoft",eO/j);let e$=Math.max(1,.001);et("uSeen",.25/e$,.35/e$,.4/e$,1.8),et("uBounce",.6,G(1)*en),et("uFall",1),et("uUnder",.08,Math.max(.081,.24)),et("uBendCurve",Math.max(.05,eW.bendCurve??1.6)),et("uEdgeBand",.35*Math.max(.05,eW.bendDepth??1)),et("uSaturation",Math.max(0,eW.saturation??1)),et("uFrostEdge",Math.max(.05,eW.frostEdge??1)),et("uShadow",X.shadow*X.strength),et("uShadowSoft",X.shadowSoftness),et("uShadowOffset",X.shadowOffset),et("uShadowFlush",+!!X.shadowFlush),et("uSurface",...X.surface),et("uColor",...X.color),et("uEdgeClear",X.edgeClear),et("uBorder",...X.border??X.color);let eG=X.outline&&X.outline.alpha>0?Math.max(0,X.outline.width):0;et("uBorderWidth",X.border?(Math.max(0,X.borderWidth??1)+eG)/j:0),et("uOutline",...X.outline?.color??X.color,eG?G(X.outline.alpha):0),et("uOutlineWidth",eG/j),et("uBorderAlpha",G(X.borderAlpha??1));let{aim:eH,mix:eY}=eC(X);et("uLightDir",Math.cos(eH),Math.sin(eH)),et("uLightMix",eY);let eq=X.glow??eT(o);et("uGlow",(eq?.x??0)/j,(eq?.y??0)/j,(eq?.r??0)/j,Math.max(0,eq?.amount??0)),et("uGlowHalo",eq?.halo?"blob"===eq.halo.around&&eU?2:1:0,G(eq?.halo?.amount??0)),et("uGlowBlob",G(eq?.blob??1));let ej=ef.get(o),eV=X.lightOf&&X.lightOf!==o?ef.get(X.lightOf):void 0;if(eV)ej={...eV,x:eV.x+eV.sx-eV.bodyX-X.screenX,y:eV.y+eV.sy-X.screenY};else if(!1!==X.pointerLight){if(!ej){let e=eg(o);ej={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!e&&"none"===getComputedStyle(e).pointerEvents,sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},ef.set(o,ej)}ej.sx=X.screenX+X.bodyX,ej.sy=X.screenY,ej.hx=X.hx,ej.hy=X.hy,ej.bodyX=X.bodyX,ej.blob=eU?{x:eU.x,y:eU.y,hx:eU.hx,hy:eU.hy}:null;let e=ej.press||-1!==ec.id&&ex(o,ej)&&(e=>{let t=eg(e);for(let[a,o]of ef){let r=eg(a);if(a!==e&&!o.free&&a.visible&&t&&r&&r!==t&&t.contains(r)&&ex(a,o))return!1}return!0})(o);e!==ej.press&&(em=!0,e&&(ej.x=ec.x-X.screenX,ej.y=ec.y-X.screenY,ej.onBlob=ep(ej)&&(Math.abs(ec.x-ej.sx)>ej.hx||Math.abs(ec.y-ej.sy)>ej.hy))),ej.press=e}let eJ=ej?eL(ej,X):null;eJ?et("uLight",eJ[0]/j,eJ[1]/j,eJ[2]/j,eJ[3]):et("uLight",0,0,1,0);let eK=!0===o.button?eD.get(o):void 0,eZ=eK?Math.min(4,eK.length/eP):0;et("uNearCount",eZ),eZ&&et("uNearFade",1);for(let e=0;e<eZ;e++){let t=eA[e];for(let a=0;a<t.length;a++){let o=e*eP+4*a;et(t[a],eK[o],eK[o+1],eK[o+2],eK[o+3])}et(eN[e],eK[e*eP+eP-2],eK[e*eP+eP-1])}if(J&&W.sent.length===Q.length&&Q.every((e,t)=>e===W.sent[t]))return;W.sent=Q.slice(),(t.width<H||t.height<Y)&&(t.width=Math.max(t.width,H),t.height=Math.max(t.height,Y)),a.viewport(0,0,H,Y),a.activeTexture(a.TEXTURE0),N&&P?N.held=m(N.back,P.back.canvas,!0,el):a.bindTexture(a.TEXTURE_2D,N?.back.tex??L.back),a.activeTexture(a.TEXTURE1),N&&P?.front&&er?m(N.front,P.front.canvas,!1):a.bindTexture(a.TEXTURE_2D,er&&N?.front.tex||L.front),z&&eu?([z.pic,z.was]=[z.was,z.pic],a.activeTexture(a.TEXTURE5),m(z.next,y.canvas,!0)):z&&(a.activeTexture(z.since?a.TEXTURE5:a.TEXTURE2),m(z.since?z.next:z.pic,y.canvas,!0)),I?.since&&(eb>=1?B(I):(d=I,c=eb,g=H,C=Y,(A=R())?(a.activeTexture(a.TEXTURE4),a.bindTexture(a.TEXTURE_2D,d.was.tex),a.activeTexture(a.TEXTURE5),a.bindTexture(a.TEXTURE_2D,d.next.tex),a.activeTexture(a.TEXTURE2),f(d.pic,d.w,d.h,!0),a.bindFramebuffer(a.FRAMEBUFFER,A.fbo),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,d.pic.tex,0),A.sure||(A.sure=!0,a.checkFramebufferStatus(a.FRAMEBUFFER)===a.FRAMEBUFFER_COMPLETE))?(a.viewport(0,0,d.w,d.h),a.useProgram(A.program),a.uniform4f(A.at,d.dx,d.dy,c,0),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),a.useProgram(n),a.viewport(0,0,g,C),a.generateMipmap(a.TEXTURE_2D)):(a.bindFramebuffer(a.FRAMEBUFFER,null),e=null,B(d)):B(d))),a.activeTexture(a.TEXTURE2),a.bindTexture(a.TEXTURE_2D,I?.pic.tex||L.back),(()=>{for(let e=0;e<Z.length;e++){let t=4*e,o=Q[t],r=Q[t+1],i=Q[t+2],l=Q[t+3],n=ea.get(Z[e]);if(n&&n[0]===o&&n[1]===r&&n[2]===i&&n[3]===l)continue;n?[n[0],n[1],n[2],n[3]]=[o,r,i,l]:ea.set(Z[e],n=[o,r,i,l]);let s=K(Z[e]);1===ee[e]?a.uniform1f(s,o):2===ee[e]?a.uniform2f(s,o,r):3===ee[e]?a.uniform3f(s,o,r,i):a.uniform4f(s,o,r,i,l)}})();let e0=V&&!eU?.material?Math.max(0,V.blur??0)*Math.min(1,Math.max(.05,eW.frostEdge??1))*$:0,e1=e0>=5&&4*X.hx*X.hy*$*$>=15e4?Math.min(3,Math.floor(e0/2.5)):0,e2=e1>=2?Math.ceil(H/e1)+1:0,e5=e1>=2?Math.ceil(Y/e1)+1:0;if(e1>=2&&((e,t)=>{if(O.broken)return!1;if(O.tex&&O.w>=e&&O.h>=t)return!0;let o=Math.max(O.w,e),r=Math.max(O.h,t);return O.tex&&a.deleteTexture(O.tex),O.tex=a.createTexture(),a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,O.tex),u(!1),a.texStorage2D(a.TEXTURE_2D,1,a.RGBA8,o,r),O.fbo??=a.createFramebuffer(),a.bindFramebuffer(a.FRAMEBUFFER,O.fbo),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,O.tex,0),O.broken=a.checkFramebufferStatus(a.FRAMEBUFFER)!==a.FRAMEBUFFER_COMPLETE,a.bindFramebuffer(a.FRAMEBUFFER,null),O.w=o,O.h=r,!O.broken})(e2,e5)){let e=1/(e1*O.w),t=1/(e1*O.h);a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,L.front),a.bindFramebuffer(a.FRAMEBUFFER,O.fbo),a.invalidateFramebuffer(a.FRAMEBUFFER,[a.COLOR_ATTACHMENT0]),a.viewport(0,0,e2,e5),a.uniform4f(D,1,e1,e,t),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,H,Y),a.bindTexture(a.TEXTURE_2D,O.tex),a.uniform4f(D,2,e1,e,t),U=2}else U&&(a.uniform4f(D,0,1,0,0),U=0);let e3=((e,t,a,o,r,i)=>{if(r||i||e.blob||e.droplet&&e.droplet.r>0||e.droplets?.length)return null;let l=e.unit,n=Math.max(e.hx/l,.5),s=Math.max(e.hy/l,.5),h=n,u=s,d=s;if(e.shadow*e.strength>0){let t=e.shadowSoftness,a=e.shadowOffset;if(!(t>0)||!Number.isFinite(a))return null;h=n+1.5*t,u=s+Math.max(0,t-a,1.5*t-1.6*a),d=s+Math.max(0,t+a,1.5*t+1.6*a)}let c=l*t,f=(e.cx+e.bodyX)/l,m=e.cy/l,g=Math.max(0,Math.floor((f-h)*c)-3),p=Math.min(a,Math.ceil((f+h)*c)+3),x=Math.max(0,Math.floor((m-u)*c)-3),b=Math.min(o,Math.ceil((m+d)*c)+3);return p>g&&b>x&&(p-g)*(b-x)<.85*a*o?{x:g,y:x,w:p-g,h:b-x}:null})(X,$,H,Y,eZ,!!eq?.halo);e3&&(a.enable(a.SCISSOR_TEST),a.scissor(e3.x,Y-e3.y-e3.h,e3.w,e3.h)),a.drawArrays(a.TRIANGLES,0,3),o.ctx.clearRect(0,0,H,Y),e3?(a.disable(a.SCISSOR_TEST),o.ctx.drawImage(t,e3.x,t.height-Y+e3.y,e3.w,e3.h,e3.x,e3.y,e3.w,e3.h)):o.ctx.drawImage(t,0,t.height-Y,H,Y,0,0,H,Y),o.drawn?.()},e$=new Set,eG=e=>{let t=!1;for(let a of[...e$])a(e)?t=!0:e$.delete(a);return t},eH=!1,eY=0,eq=e=>{let t=eY?Math.min((e-eY)/1e3,1/30):1/60;eY=e,(eH=eG(t))?requestAnimationFrame(eq):eY=0},ej=()=>{!eH&&e$.size&&(eH=!0,requestAnimationFrame(eq))},eV=0,eJ=0,eK=e=>{if(eV=0,el)return;let t=eJ?Math.min((e-eJ)/1e3,1/30):1/60;eJ=e;let a=ei.matches,o=ed.active&&!a?1:0,r=ed.mix;ed.mix+=(o-ed.mix)*Math.min(1,6*t),.002>Math.abs(ed.mix-o)&&(ed.mix=o);let i=ed.moved||ed.mix!==r;ed.moved=!1;let l=ed.mix!==o;F=C||l,eG(t)&&(l=F=!0);0;let n=[],s=!1,h=!1,u=eI;for(let e of(eI=!1,er)){let o=e.step(t,a),r=eF(e,t,a),d=o||r,c=eb(e,t,a),f=eS(e,t,a),m=c||f;(d||m)&&(l=F=!0);let g=!0===e.button;g&&e.visible!==eU.has(e)&&(u=!0);let p=T.delete(e);if(!e.visible)continue;let x=!0===e.repaint;if("changed"===e.around){let t=S.get(e);t&&s?h=!0:(e.around=void 0,t&&(s=p=t.due=!0))}if(d||m||e.dirty||x||i||p){let t=!(d||m||e.dirty||x||i),a=e.dirty;e.dirty=!1,e.repaint=!1;let o=!(d||m||a||x);g?n.push({v:e,refresh:a,repaint:d||a||x,kept:t,lightOnly:o}):e_(e,a,d||a||x,void 0,t,o)}}if(n.length||u){let e=new Map;for(let t of n)e.set(t.v,t.v.lens(t.refresh));let{changed:t,regrouped:a}=(e=>{let t=[],a=new Set;for(let o of er){if(!0!==o.button||!o.visible)continue;a.add(o);let r=e.get(o);void 0===r&&e.set(o,r=o.lens(!1));let i=eX(o,r);i&&t.push(i)}eU=a;let o=new Set,r=new Set,i=new Set;for(let e of t){let a=[];for(let o of t){if(o===e||e.host.contains(o.host)||o.host.contains(e.host))continue;let t=X(Math.min(e.rest,o.rest));if(t<=0)continue;let r=Math.max(Math.abs(o.x-e.x)-e.hx-o.hx,Math.abs(o.y-e.y)-e.hy-o.hy),i=t*(1-H(.5,1,r/t));i>.05&&a.push({b:o,gap:r,k:i,join:(1-H(t/4,t/2,r))*G(.07)})}a.sort((e,t)=>e.gap-t.gap);let l=[],n=[];for(let{b:t,k:o,join:r}of a.slice(0,4))eO(e,t,o,r,l),n.push(t.host);let s=eD.get(e.v);((s?.length??0)!==l.length||l.some((e,t)=>e!==s[t]))&&o.add(e.v),l.length?(eD.set(e.v,l),i.add(e.v)):eD.delete(e.v);let h=e.v.near??[];(h.length!==n.length||n.some(e=>!h.includes(e)))&&(e.v.near=n.length?n:void 0,r.add(e.v))}for(let e of[...eD.keys()])i.has(e)||(eD.delete(e),o.add(e));return{changed:o,regrouped:r}})(e);for(let o of n)e_(o.v,o.refresh,o.repaint||a.has(o.v),e.get(o.v),o.kept,o.lightOnly&&!t.has(o.v)&&!a.has(o.v));for(let o of t)o.visible&&!n.some(e=>e.v===o)&&e_(o,!1,a.has(o),e.get(o))}if(em&&(l=!0),em=!1,l)for(let e of M)e.busy=!0;if(M.length=0,C=l,l)eQ();else{eV||(eJ=0);let e=!1;for(let[t,a]of S)a.busy&&(a.busy=!1,a.due=!0,a.at=0,t.repaint=!0,e=!0);e&&eQ()}(T.size||h)&&eQ()},eQ=()=>{eV||el||(eV=requestAnimationFrame(eK))},eZ=()=>{for(let e of er)e.dirty=!0;eQ()},e0={at:0,timer:0,boxes:new Set,beside:new Set},e1=()=>{let e=120-(performance.now()-e0.at);if(e>1){e0.timer=window.setTimeout(e1,e);return}e0.timer=0,e0.boxes.clear();let t=!1;for(let e of e0.beside)er.has(e)&&(e.around="changed",t=!0);e0.beside.clear(),t&&eQ()};window.addEventListener("scroll",e=>{let t=e.target instanceof Element?e.target:null;if(t&&S.size){if(!e0.boxes.has(t)){let e;for(let[a,o]of(e0.boxes.add(t),S)){if(!a.visible||!o.w||e0.beside.has(a)||t.contains(a.canvas))continue;e??=t.getBoundingClientRect();let r=a.canvas.getBoundingClientRect();e.right>r.left-o.reach&&e.left<r.right+o.reach&&e.bottom>r.top-o.reach&&e.top<r.bottom+o.reach&&(e0.beside.add(a),a.around="moving")}}e0.at=e.timeStamp,e0.timer||(e0.timer=window.setTimeout(e1,120))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{"mouse"===e.pointerType&&(ed.x=e.clientX,ed.y=e.clientY,ed.active=!0,ed.moved=!0,eQ())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{ed.active=!1,ed.moved=!0,eQ()}),window.addEventListener("pointerdown",e=>{if(!I.on||0!==e.button||ei.matches||!(e.target instanceof Node)||W.has(e))return;let t=null,a=null;for(let o of er){let r=eg(o);if(!(!0!==o.pull||!r||!r.contains(e.target)||r.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(ek.get(o)?.by)return;(!a||a.contains(r))&&(t=o,a=r)}}if(!t||!a)return;let o=eE(t);if(!o.moved){let e=getComputedStyle(a).translate;o.own=e&&"none"!==e?e.split(" "):null}let r=eR(a,o);o.by={id:e.pointerId,x:e.clientX,y:e.clientY,nowX:e.clientX,nowY:e.clientY,cx:r.x,cy:r.y,lastX:r.x,lastY:r.y,size:Math.max(a.offsetWidth,a.offsetHeight)},o.driftX=o.driftY=0,t.held=!0,eQ()},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{for(let t of ek.values())t.by?.id===e.pointerId&&(t.by.nowX=e.clientX,t.by.nowY=e.clientY,eQ())},{passive:!0,capture:!0});let e2=e=>{for(let[t,a]of ek)a.by?.id===e.pointerId&&(eB(t,a),eQ())};window.addEventListener("pointerup",e2,{passive:!0,capture:!0}),window.addEventListener("pointercancel",e2,{passive:!0,capture:!0});let e5=()=>{ed.moved=!0,eQ()};window.addEventListener("pointermove",e=>{e.pointerId===ec.id&&(ec.x=e.clientX,ec.y=e.clientY,ec.over=e.target,e5())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{0!==e.button||W.has(e)||(ec.x=e.clientX,ec.y=e.clientY,ec.over=e.target,ec.id=e.pointerId,e5())},{passive:!0,capture:!0});let e3=e=>{if(e.pointerId===ec.id){for(let e of(ec.id=-1,ef.values()))e.press=!1;e5()}};window.addEventListener("pointerup",e3,{passive:!0,capture:!0}),window.addEventListener("pointercancel",e3,{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{if(0!==e.button||W.has(e)||!(e.target instanceof Node))return;let t=e.target instanceof Element?e.target.closest(ew):null,a=t&&!t.matches('[data-disabled], [aria-disabled="true"]')?t:null,o=null,r=null;for(let t of er){let i=eg(t);!(!i||i.matches(':disabled, [data-disabled], [aria-disabled="true"]'))&&(!0===t.button?(t.pressArea??i).contains(e.target):a&&!1!==t.choices&&t.visible&&i.contains(a))&&(!r||r.contains(i))&&(o=t,r=i)}let i=o&&eM(o,e.clientX,e.clientY,!0===o.button?void 0:a??void 0);i&&(i.by=e.pointerId)},{passive:!0,capture:!0});let e4=e=>{for(let t of ev.values())t.by===e.pointerId&&(t.by=-1,eQ())};window.addEventListener("pointerup",e4,{passive:!0,capture:!0}),window.addEventListener("pointercancel",e4,{passive:!0,capture:!0});let e6=e=>{if(" "!==e.key&&"Enter"!==e.key)return;let t="keydown"===e.type;if(t&&e.repeat)return;if(!t){for(let e of ev.values())e.key=!1;return eQ()}let a=document.activeElement;if(!a)return;let o=a.closest(ew),r=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,i=null,l=null;for(let e of er){let t=eg(e);if(!(!t||t.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(!0===e.button){if(!a.contains(e.canvas))continue;let t=eM(e);t&&(t.key=!0)}else r&&!1!==e.choices&&e.visible&&t.contains(r)&&(!l||l.contains(t))&&(i=e,l=t)}if(i&&r){let e=r.getBoundingClientRect(),t=eM(i,e.left+e.width/2,e.top+e.height/2,r);t&&(t.key=!0)}eQ()};window.addEventListener("keydown",e6,!0),window.addEventListener("keyup",e6,!0),window.addEventListener("focusout",()=>{for(let e of ev.values())e.key=!1;eQ()},!0);let e8=e=>{if(" "!==e.key&&"Enter"!==e.key)return;let t="keydown"===e.type;if(t&&(0,e.repeat))return;let a=document.activeElement;for(let[e,o]of ef){let r=t&&!o.free&&!!a&&a.contains(e.canvas);!r||o.key||o.press||(o.x=o.bodyX,o.y=0),o.key=r}eQ()};return window.addEventListener("keydown",e8,!0),window.addEventListener("keyup",e8,!0),window.addEventListener("focusout",()=>{for(let e of ef.values())e.key=!1;eQ()},!0),new MutationObserver(eZ).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(eZ).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",eZ),window.addEventListener("resize",eZ,{passive:!0}),t.addEventListener("webglcontextlost",()=>{for(let e of(el=!0,er))e.lost(),e.ctx.clearRect(0,0,e.canvas.width,e.canvas.height);for(let[e,t]of ek){let a=eg(e);e.held=!1,a&&t.moved&&(a.style.translate=""),a&&t.scaled&&(a.style.scale="")}ek.clear(),ej(),o=void 0}),{add:e=>{er.add(e),eI=!0,eQ()},remove:e=>{er.delete(e),ef.delete(e),ev.delete(e),!0===e.button&&(eI=!0,eQ()),eD.delete(e),eU.delete(e),e.near=void 0;let t=ek.get(e);if(t){ek.delete(e),e.held=!1;let a=eg(e);a&&t.moved&&(a.style.translate=""),a&&t.scaled&&(a.style.scale="")}let o=S.get(e);o&&(S.delete(e),T.delete(e),clearTimeout(o.timer),a.deleteTexture(o.pic.tex),a.deleteTexture(o.was.tex),a.deleteTexture(o.next.tex));let r=v.get(e);r&&(v.delete(e),a.deleteTexture(r.back.tex),a.deleteTexture(r.front.tex))},wake:eQ,light:(e,t)=>{!0===e.button||t?.press?eM(e,void 0,void 0,void 0,t?.on,t?.press===!0&&!0!==e.button,t?.brief):eM(e,void 0,void 0,t?.on??eg(e)??void 0,void 0,!1,t?.brief)},lit:e=>(ev.get(e)?.glow.x??0)>.004||(ef.get(e)?.glow.x??0)>.004,drive:e=>(e$.add(e),el?ej():eQ(),()=>void e$.delete(e)),resolveColor:e=>{if(!es)return[1,1,1,1];let t=eh.test(e)&&!/currentcolor/i.test(e),a=t?eu.get(e):void 0;if(a)return[a[0],a[1],a[2],a[3]];let o=document.createElement("span");o.style.color=e,document.body.appendChild(o);let r=getComputedStyle(o).color;o.remove(),es.clearRect(0,0,1,1),es.fillStyle=r,es.fillRect(0,0,1,1);let[i,l,n,s]=es.getImageData(0,0,1,1).data;return t&&(eu.size>400&&eu.clear(),eu.set(e,[i/255,l/255,n/255,s/255])),[i/255,l/255,n/255,s/255]}}}()),o},"h",0,$,"l",0,(e,t,a)=>[$(e[0],t[0],a),$(e[1],t[1],a),$(e[2],t[2],a)],"i",0,e=>`rgb(${Math.round(255*e[0])} ${Math.round(255*e[1])} ${Math.round(255*e[2])})`,"p",0,H,"Q",0,A,"T",0,function(e){for(let t=e;t;t=t.parentElement){let e=getComputedStyle(t).backgroundColor;if(Y(e))return e}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"},"X",0,e=>e??"default"],36316)}]);