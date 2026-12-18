/* Lebende Kulisse hinter dem Quiz: Strasse (Start), Foyer (Einrichten/Lobby), Bühne (Fragen/Ende).
   Szenen sind in Ebenen gebacken (arcade/kulisse-*.png): a Albedo, n Normale, m Emission/Nässe/Anim, l Lichtkarte.
   Laufzeit: WebGL mit kleinem Shader in Szenenauflösung, ganzzahlig vergrössert; ohne WebGL ein lichtgebackenes Standbild. */
(() => {
  'use strict';
  if (typeof document === 'undefined' || !document.body || window.__kulisse) return;
  const doc = document, body = doc.body;
  const NL = 3;
  const ANCH = {"strasse":{"kino":[125,65],"bar":[40,183],"lantern":[58,42],"door":[248,186],"mq":[134,95,362,66],"mir":[204,64,1,1]},"strasse-h":{"kino":[33,50],"bar":null,"lantern":[46,42],"door":[108,302],"mq":[10,47,206,18],"mir":[320,64,1,1]},"buehne":{"spots":[[112,66],[192,66],[288,66],[368,66]],"floor":194,"wash":[240,210],"mood":[240,32],"mir":[166,70,1,0.9]},"buehne-h":{"spots":[[46,77],[108,77],[170,77]],"floor":312,"wash":[108,318],"mood":[108,40],"mir":[268,70,1,0.9]},"foyer":{"screens":[[18,133],[117.646561451828,166.71983984631214],[135.04979535243376,158.9366325809591],[462,133],[362.353438548172,166.71983984631214]],"chand":[240,40],"mir":[171.24259467566554,40,1,1]},"foyer-h":{"screens":[[-5.000000000000002,190],[44.682095551321005,247.72190704744614],[53.68826909488448,239.22721879291265],[221,190],[171.317904448679,247.72190704744614]],"chand":[108,35],"mir":[267.49006374203225,40,1,1]}};
  const SCENES = {
    strasse: { dim: [480, 270], dimH: [216, 400], par: [.1, .5, 1], amb: [[1, 1, 1], [.2, .17, .3], [.16, .13, .24]], lampLayer: [0, 1, 1] },
    foyer: { dim: [480, 270], dimH: [216, 400], par: [.1, .5, 1], amb: [[.24, .2, .34], [.22, .19, .32], [.18, .15, .27]], lampLayer: [1, 1, 1] },
    buehne: { dim: [480, 270], dimH: [216, 400], par: [.1, .5, 1], amb: [[1, 1, 1], [.2, .17, .3], [.16, .13, .24]], lampLayer: [0, 1, 1] },
  };
  const MOODS = {
    'Klassiker': ['#7a4dff', '#50e7ff', '#ffd35a'], 'Schätzduell': ['#2fe0c0', '#50e7ff', '#ffd35a'], 'Denkfalle': ['#7dff3a', '#2fe0a0', '#e8ff7a'],
    'Was tippt die Runde?': ['#ff4fa3', '#c04dff', '#ffd0ea'], 'Bluff': ['#ff3b3b', '#ff7a3a', '#ffd35a'], 'Doppelt-Finale': ['#ffb030', '#ff5a1a', '#ffe08a'],
    'Stechen': ['#ff3b5a', '#ffd35a', '#ffffff'], 'Solo-Leiter': ['#50e7ff', '#ffd35a', '#7a4dff'], 'Minispiel': ['#50e7ff', '#ff4fa3', '#ffd35a'],
    base: ['#7a4dff', '#50e7ff', '#ffd35a'],
  };
  const hexv = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  // ---------- Zustand ----------
  const st = { scene: null, key: null, want: null, wantKey: null, t0: performance.now(), cam: [0, 0], phase: '', mode: '', event: '', view: '', moodAt: 0, mood: hexv('#7a4dff').concat(hexv('#50e7ff'), hexv('#ffd35a')), moodTo: null, flash: 0, resultAt: -9, endAt: -9, trans: null, fade: 0, ok: false, paused: false, gl: null, lost: false, reduced: false, last: 0, frames: 0, ms: 0 };
  const reduceQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReduced = () => !!(reduceQ && reduceQ.matches);
  let cv = doc.createElement('canvas'); cv.id = 'kulisse'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;background:#0b0716';
  const place = () => { if (!cv.isConnected) body.insertBefore(cv, body.firstChild); };
  place();

  // ---------- Bilder ----------
  const imgs = new Map();
  function load(key) {
    let e = imgs.get(key); if (e) return e;
    e = { key, state: 0, imgs: {}, n: 0 }; imgs.set(key, e);
    for (const k of ['a', 'n', 'm', 'l']) { const im = new Image(); im.decoding = 'async'; im.onload = () => { e.n++; if (e.n === 4) { e.state = 2; wake(); } }; im.onerror = () => { e.state = -1; }; im.src = '/arcade/kulisse-' + key + '-' + k + '.png'; e.imgs[k] = im; }
    return e;
  }
  // ---------- Shader ----------
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform sampler2D uA,uN,uM,uL; uniform vec2 uTex,uSc,uView,uCam; uniform vec3 uPar,uA0,uA1,uA2,uLayerLamp; uniform float uT,uFade,uGain,uScene,uRain,uFog,uConf,uDust,uFlash,uSweep;
uniform vec4 uLamp[8]; uniform vec3 uLC[8]; uniform vec4 uMir; uniform vec3 uMood0,uMood1,uMood2,uLmTint;
uniform vec4 uBeam[4]; uniform vec3 uBC[4]; uniform vec2 uBob; uniform float uBL[4];
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bay2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bay(vec2 a){return bay2(a*.5)*.25+bay2(a);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 samp(sampler2D s,float L,vec2 q){return texture2D(s,vec2(q.x+L*uSc.x+.5,q.y+.5)/uTex).rgb;}
float animF(float c,vec2 q){
  if(c<.5)return 1.;
  if(c<1.5){float n=h1(floor(uT*14.));return n<.06?.22:(n<.18?.7:1.);}
  if(c<2.5){float n=h1(floor(uT*9.)+17.);return n<.05?.3:(n<.14?.75:1.);}
  if(c<3.5)return .84+.16*sin(uT*2.3);
  if(c<4.5)return step(.55,fract(uT*.8))*.9+.1;
  if(c<5.5)return .6+.4*h2(floor(q/vec2(14.,16.))+floor(uT*4.));
  if(c>=10.&&c<20.){float i=c-10.;return mod(i-floor(uT*7.),6.)<2.?1.:.22;}
  if(c>=20.&&c<30.)return .7+.3*h1(floor(uT*3.)+c);
  return 1.;
}
vec3 pal(float i){i=mod(i,4.);return i<1.?uMood0:(i<2.?uMood1:(i<3.?uMood2:vec3(1.,.5,.2)));}
// Ebenen zusammensetzen und beleuchten
vec3 shade(vec2 sp,out float wet,out float lay){
  wet=0.;lay=0.;
  for(int ii=2;ii>=0;ii--){
    float i=float(ii),par=ii==0?uPar.x:(ii==1?uPar.y:uPar.z);
    vec2 q=floor(sp+(uSc-uView)*.5+uCam*par); q=clamp(q,vec2(0.),uSc-1.);
    vec3 m=samp(uM,i,q)*255.;
    if(m.b>39.5&&m.b<40.5){q.x+=floor(sin(q.y*.06+uT*.7+q.x*.015)*1.6+.5);q.x=clamp(q.x,0.,uSc.x-1.);m=samp(uM,i,q)*255.;}
    if(m.b>40.5&&m.b<41.5){q.y+=uBob.x*step(.5,sin(uT*uBob.y+floor(q.x/9.)*1.9));q.y=clamp(q.y,0.,uSc.y-1.);m=samp(uM,i,q)*255.;}
    vec3 a=samp(uA,i,q);
    if(ii>0&&abs(a.r-1.)<.01&&a.g<.01&&abs(a.b-1.)<.01)continue;
    vec3 n3=samp(uN,i,q);vec3 n=vec3((n3.xy-128./255.)*2.*255./127.,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
    vec3 amb=ii==0?uA0:(ii==1?uA1:uA2);
    vec3 lm=samp(uL,i,q)*1.5*uLmTint;
    float code=floor(m.b+.5),f=animF(code,q);
    vec3 alb=a;
    if(code>=20.&&code<30.){alb=pal(floor(uT*.4+code*.7))*(.35+.65*dot(a,vec3(.33)))*1.4;}
    vec3 col=alb*(amb*uGain+lm);
    vec3 L=vec3(0.);
    for(int k=0;k<8;k++){
      vec4 lp=uLamp[k]; if(lp.z<=0.)continue;
      vec2 d=lp.xy-sp; float dist=length(d)/lp.z; if(dist>=1.)continue;
      float fall=min(1.,(1.-dist)*1.5); fall=floor(fall*6.+bay(sp))/6.;
      float len=sqrt(dot(d,d)+lp.w*lp.w); float fac=max(.12,(n.x*d.x+n.y*d.y+n.z*lp.w)/len);
      L+=uLC[k]*fall*fac;
    }
    col+=alb*L*(ii==0?uLayerLamp.x:(ii==1?uLayerLamp.y:uLayerLamp.z));
    col+=alb*(m.r/255.)*1.25*f;
    wet=m.g/255.;lay=i;
    return col;
  }
  return vec3(0.);
}
float rainStreak(vec2 p,float cw,float len,float spd,float dens,float seed){
  float c=floor((p.x+p.y*.22)/cw);float h=h1(c+seed);if(h>dens)return 0.;
  float y=fract((p.y/(len*7.))+uT*spd*(.75+h*.5)+h*9.);float g=y*7.;
  float x=fract((p.x+p.y*.22)/cw);if(x>1./cw*1.1&&cw>1.5)return 0.;
  return step(g,1.)*(1.-g*.6);
}
void main(){
  vec2 sp=vec2(floor(gl_FragCoord.x),uView.y-1.-floor(gl_FragCoord.y));
  float wet,lay;vec3 col=shade(sp,wet,lay);
  // Spiegelung nasser Flächen
  if(uMir.y>0.&&wet>.02&&sp.y>uMir.x){
    float dd=sp.y-uMir.x;
    float rip=floor(sin(sp.y*1.1+uT*1.6+sin(sp.x*.07)*3.)*1.3+.5)*step(.4,wet)*uMir.z;
    vec2 rp=vec2(sp.x+rip,uMir.x-dd*uMir.w);
    float w2,l2;vec3 rc=shade(rp,w2,l2);
    float k=clamp(1.-dd/uMir.y,0.,1.);k=floor(k*5.+bay(sp))/5.;
    col+=rc*k*wet*.62;
  }
  // Beams
  for(int k=0;k<4;k++){vec4 b=uBeam[k];float bl=k==0?uBL[0]:(k==1?uBL[1]:(k==2?uBL[2]:uBL[3]));if(b.w<=0.)continue;
    vec2 v=sp-b.xy;vec2 dir=vec2(sin(b.z),cos(b.z));float al=dot(v,dir);float pe=dot(v,vec2(-dir.y,dir.x));
    if(al>0.){float wd=al*b.w+1.;float a=abs(pe)/wd;if(a<1.){float I=(1.-a)*(1.-clamp(al/bl,0.,1.));I=floor(I*5.+bay(sp))/5.;col+=uBC[k]*I*.30*(lay>1.5?.25:1.);}}}
  // Wetter / Staub / Nebel / Flitter
  if(uRain>0.){
    float r=rainStreak(sp,3.,5.,.9,.35,3.)*.38+rainStreak(sp,2.,3.,1.3,.28,11.)*.22;
    col+=vec3(.55,.62,.9)*r*uRain*.8;
    if(wet>.45&&sp.y>uMir.x){vec2 c=floor(sp/vec2(22.,7.));float h=h2(c);float ph=fract(uT*.6+h);vec2 ctr=(c+vec2(.2+h*.6,.3+fract(h*7.)*.4))*vec2(22.,7.);vec2 dp=(sp+.5-ctr)/vec2(1.,.38);float rr=ph*9.;float ring=1.-smoothstep(.0,1.15,abs(length(dp)-rr));col+=vec3(.5,.62,.9)*ring*(1.-ph)*.5*uRain*step(.45,h);}
  }
  if(uDust>0.){vec2 c=floor(sp/22.);float h=h2(c);vec2 o=vec2(h*19.+sin(uT*.3+h*6.)*3.,mod(h*17.-uT*(1.2+h*2.),22.));float on=step(.55,h2(c+7.))*step(length(sp-(c*22.+o)),.8);col+=vec3(1.,.85,.6)*on*uDust*smoothstep(.04,.35,dot(col,vec3(.33)))*1.2;}
  if(uFog>0.){float n=vn(vec2(sp.x*.02+uT*.025,sp.y*.06+uT*.01))*.6+vn(vec2(sp.x*.05-uT*.04,sp.y*.1))*.4;float bot=smoothstep(uView.y*.5,uView.y,sp.y);float f=floor(n*bot*uFog*6.+bay(sp))/6.;col=mix(col,vec3(.32,.3,.5),clamp(f*.8,0.,.7));}
  if(uConf>0.){vec2 g=vec2(floor(sp.x/11.),0.);float hh=h1(g.x*3.1);float sp2=22.+hh*30.;float yy=sp.y+uT*sp2+hh*200.;float row=floor(yy/16.);float hr=h2(vec2(g.x,row));
    if(hr<.3){float sx=sin(uT*2.+hr*30.)*3.;vec2 lc=vec2(sp.x-g.x*11.-5.-sx,mod(yy,16.)-4.-hr*6.);if(abs(lc.x)<1.5&&abs(lc.y)<2.){float tw=.55+.45*sin(uT*9.+hr*40.);col=mix(col,mix(vec3(1.,.72,.2),vec3(1.,.95,.6),tw),uConf);}}}
  col*=uGain;
  col+=vec3(1.,.9,.7)*uFlash;
  vec2 vv=(sp/uView-.5);col*=1.-.42*smoothstep(.45,1.05,length(vv*vec2(1.1,1.45)));
  col*=uFade;
  gl_FragColor=vec4(col,1.);
}`;
  function mkGL() {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }) || cv.getContext('experimental-webgl');
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i), nm = a.name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(pr, a.name); }
    return { gl, pr, U, tex: new Map() };
  }
  function texFor(G, e) {
    let t = G.tex.get(e.key); if (t) return t;
    const gl = G.gl; t = [];
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const k of ['a', 'n', 'm', 'l']) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.imgs[k]); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); t.push(x); }
    G.tex.set(e.key, t); return t;
  }

  // ---------- Layout ----------
  const lay = { W: 480, H: 270, cw: 0, ch: 0, s: 1, portrait: false, dpr: 1 };
  function layout() {
    const vw = window.innerWidth || 1280, vh = window.innerHeight || 720, dpr = window.devicePixelRatio || 1;
    lay.portrait = vh > vw * 1.05; lay.dpr = dpr;
    const sc = SCENES[st.scene || 'strasse'], d = lay.portrait ? sc.dimH : sc.dim; lay.W = d[0]; lay.H = d[1];
    const vwD = vw * dpr, vhD = vh * dpr, s = Math.max(1, Math.ceil(Math.max(vwD / d[0], vhD / d[1]) / 1.03));
    lay.s = s; lay.cw = Math.ceil(vwD / s); lay.ch = Math.ceil(vhD / s);
    cv.width = lay.cw; cv.height = lay.ch;
    cv.style.width = (lay.cw * s / dpr) + 'px'; cv.style.height = (lay.ch * s / dpr) + 'px';
    cv.style.left = (-(lay.cw * s / dpr - vw) / 2) + 'px'; cv.style.top = (-(lay.ch * s / dpr - vh) / 2) + 'px';
    st.dirty = true;
  }
  const keyOf = name => name + (lay.portrait ? '-h' : '');

  // ---------- Wünsche aus dem Seitenzustand ----------
  function wantScene() {
    const v = body.dataset.view || '', ph = body.dataset.phase || '';
    if (v === 'home') return 'strasse';
    if (ph === 'setup' || ph === 'join' || ph === 'lobby') return 'foyer';
    if (ph === 'question' || ph === 'result' || ph === 'end') return 'buehne';
    return v ? (st.scene || 'strasse') : 'strasse';
  }
  const now = () => (performance.now() - st.t0) / 1000;
  const paused = () => doc.hidden || body.classList.contains('mini-on') || st.lost;
  function sync() {
    const d = body.dataset, ph = d.phase || '', prev = st.phase;
    st.mode = d.mode || ''; st.event = d.event || ''; st.view = d.view || '';
    if (ph !== prev) { if (ph === 'result') st.resultAt = now(); if (ph === 'end') st.endAt = now(); if (prev === 'end') st.endAt = -9; st.phase = ph; }
    st.want = wantScene(); st.dirty = true; wake();
  }

  // ---------- Stimmung ----------
  const moodCols = () => { let c = (st.mode && MOODS[st.mode]) || MOODS.base; if (st.phase === 'end') c = ['#ffd35a', '#ffb030', '#fff0b0']; return c.flatMap(hexv); };

  // ---------- Dynamische Lampen ----------
  const flick = (t, s) => { const n = Math.abs(Math.sin(Math.floor(t * 14) * 12.9898 + s) * 43758.5453) % 1; return n < .06 ? .22 : n < .18 ? .7 : 1; };
  const spotAngle = (i, t, G) => { const base = [-.28, .14, -.06, .3][i] || 0, sw = G.result ? 2.4 : 1, s = [.31, .23, .27, .19][i] || .25; return base + Math.sin(t * s * sw + i * 1.7) * (G.result ? .5 : .32); };
  function lampsFor(key, name, t, G) {
    const A = ANCH[key] || {}, out = [], mc = st.mood, m = i => [mc[i * 3], mc[i * 3 + 1], mc[i * 3 + 2]];
    const add = (p, r, h, c, k, layer) => { if (p && out.length < 8) out.push({ x: p[0], y: p[1], r, h, c: [c[0] * k, c[1] * k, c[2] * k], layer }); };
    if (name === 'strasse') {
      add(A.kino, 64, 18, [1, .32, .72], .85 * flick(t, 3.1), 1); add(A.bar, 56, 16, [.25, .85, 1], .8 * flick(t * .65, 7.7), 1);
      add(A.lantern, 96, 30, [1, .74, .4], .9 + (Math.sin(t * .9) > .8 ? .06 * Math.sin(t * 7) : 0), 2);
      add(A.door, 74, 22, [1, .78, .42], .75 + .1 * Math.sin(t * 1.7), 1);
      if (A.mq) { const u = (t * .22) % 1; add([A.mq[0] + (A.mq[2] - A.mq[0]) * u, A.mq[1]], 44, 14, [1, .8, .45], .8, 1); const v = 1 - (t * .17 + .5) % 1; add([A.mq[0] + (A.mq[2] - A.mq[0]) * v, A.mq[3] != null ? A.mq[3] : A.mq[1]], 36, 14, [1, .7, .35], .6, 1); }
    } else if (name === 'foyer') {
      (A.screens || []).slice(0, 5).forEach((p, i) => { const ph = Math.floor(t * .4 + i * .7) % 4, c = ph === 3 ? [1, .55, .2] : m(ph % 3); add(p, 46, 14, c, .55 + .2 * Math.sin(t * 3 + i * 2), 1); });
      if (A.chand) add([A.chand[0] + Math.sin(t * .5) * 3, A.chand[1]], 130, 34, [1, .8, .5], .9, 1);
    } else if (name === 'buehne') {
      (A.spots || []).slice(0, 4).forEach((p, i) => { const a = spotAngle(i, t, G), fy = A.floor != null ? A.floor : 200; add([p[0] + Math.tan(a) * (fy - p[1]), fy], 38, 16, m(i % 3), G.result ? 1.1 : .85, 1); });
      if (A.wash) add(A.wash, 120, 30, [1, .78, .5], G.end ? 1.1 : .5, 1);
      if (A.mood) add(A.mood, 100, 26, m(0), .5, 1);
    }
    return out;
  }

  // ---------- Rendern (WebGL) ----------
  let G0 = null;
  function drawGL(e, name, t, ctx) {
    const G = G0, gl = G.gl, U = G.U, sc = SCENES[name], tx = texFor(G, e), W = lay.W, H = lay.H;
    gl.viewport(0, 0, lay.cw, lay.ch);
    tx.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uN, 1); gl.uniform1i(U.uM, 2); gl.uniform1i(U.uL, 3);
    gl.uniform2f(U.uTex, W * NL, H); gl.uniform2f(U.uSc, W, H); gl.uniform2f(U.uView, lay.cw, lay.ch);
    const cam = ctx.cam; gl.uniform2f(U.uCam, cam[0], cam[1]); gl.uniform3f(U.uPar, sc.par[0], sc.par[1], sc.par[2]);
    gl.uniform3fv(U.uA0, sc.amb[0]); gl.uniform3fv(U.uA1, sc.amb[1]); gl.uniform3fv(U.uA2, sc.amb[2]); gl.uniform3fv(U.uLayerLamp, sc.lampLayer);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uFade, ctx.fade); gl.uniform1f(U.uGain, ctx.gain);
    gl.uniform1f(U.uRain, ctx.rain); gl.uniform1f(U.uFog, ctx.fog); gl.uniform1f(U.uConf, ctx.conf); gl.uniform1f(U.uDust, ctx.dust); gl.uniform1f(U.uFlash, ctx.flash);
    const mc = st.mood; gl.uniform3f(U.uMood0, mc[0], mc[1], mc[2]); gl.uniform3f(U.uMood1, mc[3], mc[4], mc[5]); gl.uniform3f(U.uMood2, mc[6], mc[7], mc[8]); gl.uniform3fv(U.uLmTint, ctx.lmTint);
    const off = [(W - lay.cw) / 2, (H - lay.ch) / 2], toScr = (p, layer) => [p[0] - off[0] - cam[0] * sc.par[layer], p[1] - off[1] - cam[1] * sc.par[layer]];
    const lp = new Float32Array(32), lc = new Float32Array(24);
    ctx.lamps.forEach((l, i) => { const p = toScr([l.x, l.y], l.layer); lp.set([p[0], p[1], l.r, l.h], i * 4); lc.set(l.c, i * 3); });
    gl.uniform4fv(U.uLamp, lp); gl.uniform3fv(U.uLC, lc);
    const bm = new Float32Array(16), bc = new Float32Array(12), bl = new Float32Array(4);
    (ctx.beams || []).slice(0, 4).forEach((b, i) => { const p = toScr(b.o, b.l); bm.set([p[0], p[1], b.a, b.w], i * 4); bc.set(b.c, i * 3); bl[i] = b.len; });
    gl.uniform4fv(U.uBeam, bm); gl.uniform3fv(U.uBC, bc); gl.uniform1fv(U.uBL, bl);
    const A = ANCH[e.key] || {}, mir = A.mir; if (mir) { const p = toScr([0, mir[0]], 1); gl.uniform4f(U.uMir, p[1], mir[1], mir[2], mir[3]); } else gl.uniform4f(U.uMir, 0, 0, 0, 1);
    gl.uniform2f(U.uBob, ctx.bob ? 2 : 0, ctx.bobSpeed || 1.6);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------- Fallback: lichtgebackenes Standbild (2D) ----------
  function stillOf(e, name) {
    if (e.still) return e.still;
    const sc = SCENES[name], W = e.W, H = e.H, AW = W * NL, rd = k => { const c = doc.createElement('canvas'); c.width = AW; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(e.imgs[k], 0, 0); return x.getImageData(0, 0, AW, H).data; };
    const a = rd('a'), m = rd('m'), l = rd('l'), out = doc.createElement('canvas'); out.width = W; out.height = H; const o = out.getContext('2d'), im = o.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      for (let li = NL - 1; li >= 0; li--) { const q = (y * AW + li * W + x) * 4; if (li > 0 && a[q] === 255 && a[q + 1] === 0 && a[q + 2] === 255) continue; const am = sc.amb[li], ev = m[q] / 255 * 1.25, p = (y * W + x) * 4; for (let k = 0; k < 3; k++) d[p + k] = Math.min(255, a[q + k] * (am[k] + l[q + k] / 255 * 1.5 + ev) * .92); d[p + 3] = 255; break; }
    }
    o.putImageData(im, 0, 0); e.still = out; return out;
  }
  function drawStill(e, name, ctx) {
    const c2 = cv.getContext('2d'); if (!c2) return; const s = stillOf(e, name);
    c2.imageSmoothingEnabled = false; const ox = Math.round((lay.cw - lay.W) / 2), oy = Math.round((lay.ch - lay.H) / 2);
    c2.fillStyle = '#0b0716'; c2.fillRect(0, 0, lay.cw, lay.ch); c2.globalAlpha = ctx.fade; c2.drawImage(s, ox, oy); c2.globalAlpha = 1;
  }

  // ---------- Hauptschleife ----------
  const coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  let raf = 0, lastStamp = 0, cur = null, readyOnce = false;
  function wake() { if (raf || !st.ok || paused()) return; raf = requestAnimationFrame(tick); }
  function ctxFor(name, t) {
    const red = isReduced(), tt = red ? 3 : t, A = ANCH[cur.key] || {}, ph = st.phase, res = Math.max(0, 1 - (now() - st.resultAt) / 2.2), endOn = ph === 'end', resultOn = ph === 'result';
    const G = { result: resultOn && res > 0, end: endOn }, sw = st.event === 'wirbel' ? 3.2 : 1;
    const cam = red ? [0, 0] : [Math.sin(tt * .085 * sw) * 6 + Math.sin(tt * .031) * 2, Math.sin(tt * .06 + 1) * 1.6];
    cam[0] += st.dollyX || 0;
    let gain = 1, flash = 0; if (resultOn) { gain = 1 + .12 * res; flash = .025 * res * res; } if (endOn) gain = 1.12;
    const beams = []; let lmTint = [1, 1, 1], mc = st.mood;
    if (name === 'buehne' && A.spots) A.spots.slice(0, 4).forEach((p, i) => { beams.push({ o: p, l: 1, len: 360, a: spotAngle(i, tt, G), w: .13, c: endOn ? [1, .82, .4] : [mc[(i % 3) * 3], mc[(i % 3) * 3 + 1], mc[(i % 3) * 3 + 2]] }); });
    if (name === 'strasse' && A.lantern) beams.push({ o: A.lantern, l: 2, len: 120, a: 0, w: .55, c: [.95, .62, .3] });
    if (name === 'buehne') lmTint = endOn ? [1.4, 1.1, .5] : [.75 + mc[0] * .5, .75 + mc[1] * .5, .75 + mc[2] * .5];
    st.fogV = (st.fogV || 0) + ((st.event === 'nebel' ? 1 : 0) - (st.fogV || 0)) * .05;
    return { cam, fade: st.fade, gain, flash, rain: name === 'strasse' && !red ? 1 : 0, fog: red ? (st.event === 'nebel' ? .8 : 0) : st.fogV, conf: endOn && name === 'buehne' && !red ? 1 : 0, dust: (name !== 'strasse') && !red ? 1 : 0, lmTint, beams, lamps: lampsFor(cur.key, name, tt, G), bob: name === 'buehne' && !red, bobSpeed: G.result ? 4 : 1.6 };
  }
  function easeMood() { const to = moodCols(); for (let i = 0; i < 9; i++) { const d = to[i] - st.mood[i]; st.mood[i] = Math.abs(d) > .003 ? st.mood[i] + d * .08 : to[i]; } }
  function dims(name) { const d = SCENES[name]; return lay.portrait ? d.dimH : d.dim; }
  function tick(stamp) {
    raf = 0; if (!st.ok || paused()) return;
    const red = isReduced(), interval = 1000 / (st.slow ? 15 : (coarse || lay.cw < 330) ? 18 : 30);
    if (!red && stamp - lastStamp < interval - 3) { raf = requestAnimationFrame(tick); return; }
    lastStamp = stamp; const c0 = performance.now(), t = now();
    const wantName = st.want || 'strasse', wantKey = keyOf(wantName);
    if (!cur || (cur.key !== wantKey && !st.trans)) {
      const e = load(wantKey); e.name = wantName; const d = dims(wantName); e.W = d[0]; e.H = d[1];
      if (e.state === 2) {
        if (!cur) { cur = e; st.scene = wantName; st.fade = 0; layout(); st.trans = { t0: t, kind: 'in', dur: red ? .01 : .6 }; }
        else if (red) { cur = e; st.scene = wantName; st.fade = 1; layout(); }
        else st.trans = { t0: t, kind: 'out', dur: .42, to: e };
      }
    }
    if (st.trans) {
      const tr = st.trans, p = Math.min(1, (t - tr.t0) / tr.dur);
      if (tr.kind === 'out') { st.fade = 1 - p * p; st.dollyX = p * 16; if (p >= 1) { cur = tr.to; st.scene = cur.name; layout(); st.trans = { t0: t, kind: 'in', dur: .5, dolly: true }; st.fade = 0; st.dollyX = -16; } }
      else { st.fade = p * (2 - p); st.dollyX = tr.dolly ? -16 * (1 - p) * (1 - p) : 0; if (p >= 1) { st.trans = null; st.fade = 1; st.dollyX = 0; } }
    } else st.fade = 1;
    if (!cur) { raf = requestAnimationFrame(tick); return; }
    if (cur.W !== lay.W || cur.H !== lay.H) layout();
    easeMood();
    const name = cur.name, ctx = ctxFor(name, t);
    try { if (G0) drawGL(cur, name, red ? 3 : t, ctx); else drawStill(cur, name, ctx); } catch (err) { fail(err); return; }
    if (!readyOnce) { readyOnce = true; body.classList.add('has-kulisse'); setTimeout(preload, 1800); }
    st.frames++; st.ms = st.ms * .9 + (performance.now() - c0) * .1; st.dirty = false;
    if (st.frames % 60 === 0 && st.ms > 7 && !st.slow) st.slow = true;
    if (!red || st.trans) raf = requestAnimationFrame(tick);
  }
  function preload() { for (const n of ['foyer', 'buehne', 'strasse']) { const e = load(keyOf(n)); const d = dims(n); e.name = n; e.W = d[0]; e.H = d[1]; } }
  function fail(err) { st.ok = false; body.classList.remove('has-kulisse'); cv.style.display = 'none'; try { console.warn('kulisse aus:', err && err.message); } catch (_) { } }

  // ---------- Start ----------
  function start() {
    try {
      layout();
      try { if (/[?&]kulisse=2d/.test(location.search)) throw new Error('2d erzwungen'); G0 = mkGL(); } catch (err) { G0 = null; try { console.warn('kulisse: WebGL fehlt, Standbild', err && err.message); } catch (_) { } }
      if (!G0) { const n = cv.cloneNode(false); n.id = 'kulisse'; n.setAttribute('aria-hidden', 'true'); cv.replaceWith(n); cv = n; layout(); }
      st.ok = true; sync();
      cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); st.lost = true; }, false);
      cv.addEventListener('webglcontextrestored', () => { try { G0 = mkGL(); st.lost = false; st.dirty = true; wake(); } catch (err) { fail(err); } }, false);
    } catch (err) { fail(err); return; }
    let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); wake(); }, 120); }, { passive: true });
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) { lastStamp = 0; wake(); } });
    if (reduceQ && reduceQ.addEventListener) reduceQ.addEventListener('change', () => { st.dirty = true; wake(); });
    if (typeof MutationObserver === 'function') new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['data-view', 'data-phase', 'data-mode', 'data-event', 'class'] });
    else setInterval(sync, 500);
    wake();
  }
  window.__kulisse = { st, lay, get cur() { return cur; }, sync, bench(n) { if (!G0 || !cur) return -1; n = n || 40; const t0 = performance.now(); for (let i = 0; i < n; i++) { const t = now(); drawGL(cur, cur.name, t, ctxFor(cur.name, t)); } const gl = G0.gl, px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; } };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
