/* ---------- motor 3D (WebGL 2) ----------
   Eixos: x para a direita, y para cima, z para baixo na tela (é o "y" do jogo). */
const view3d = $('c3d'),
  gl = view3d.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' });
if (!gl) {
  $('screen').textContent = 'Seu navegador não tem suporte a 3D (WebGL 2). Atualize o navegador para jogar.';
  throw new Error('WebGL 2 indisponível');
}
view3d.addEventListener('webglcontextlost', (e) => e.preventDefault());
view3d.addEventListener('webglcontextrestored', () => location.reload());

/* materiais: quanto brilha. A partir de LIT a cor é luz própria */
const MATTE = 0,
  SATIN = 0.3,
  PAINT = 0.62,
  GLASS = 0.9,
  BLINK = 0.96,
  LIT = 1;
const rgbCache = new Map();
function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  let c = rgbCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    rgbCache.set(hex, c);
  }
  return c;
}

/* ---------- construção de malhas ---------- */
const centroid = (pts) => {
  const c = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) c[k] += p[k] / pts.length;
  return c;
};
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const meshes = [];
let paintSwap = {}, // troca de cores ao montar um modelo personalizado
  addStripe = null;
class Mesh {
  constructor(build) {
    this.tris = [];
    this.move = (p) => p;
    this.data = []; // instâncias do quadro atual
    this.n = 0;
    this.build = build;
    this.look = [paintSwap, addStripe];
    meshes.push(this);
  }
  /* a forma só é montada quando a peça vai aparecer: abrir o jogo fica bem mais rápido */
  ready() {
    const keep = [paintSwap, addStripe];
    [paintSwap, addStripe] = this.look;
    this.build(this);
    [paintSwap, addStripe] = keep;
    this.build = null;
    this.upload();
  }
  /* desenha um trecho deslocado, girado e em outra escala */
  at(x, y, z, scale, yaw, fn) {
    const before = this.move,
      c = Math.cos(yaw) * scale,
      s = Math.sin(yaw) * scale;
    this.move = (p) => before([x + p[0] * c - p[2] * s, y + p[1] * scale, z + p[0] * s + p[2] * c]);
    fn(this);
    this.move = before;
  }
  /* polígono convexo; "inside" é um ponto do lado de dentro */
  face(pts, col, mat, inside) {
    pts = pts.map(this.move);
    let n = [0, 0, 0];
    for (let i = 1; i < pts.length - 1; i++) {
      const c = cross(sub3(pts[i], pts[0]), sub3(pts[i + 1], pts[0]));
      n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]];
    }
    n = unit(n);
    if (inside && dot3(n, sub3(centroid(pts), this.move(inside))) < 0) n = n.map((v) => -v);
    for (let i = 1; i < pts.length - 1; i++)
      this.tris.push({ p: [pts[0], pts[i], pts[i + 1]], n, c: rgb(paintSwap[col] || col), mat });
  }
  /* liga anéis de pontos, formando um corpo contínuo */
  loft(rings, col, mat = MATTE, caps = true) {
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i],
        b = rings[i + 1],
        inside = centroid([centroid(a), centroid(b)]);
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length;
        this.face([a[j], a[k], b[k], b[j]], col, mat, inside);
      }
    }
    if (!caps) return;
    this.face(rings[0], col, mat, centroid(rings[1]));
    this.face(rings[rings.length - 1], col, mat, centroid(rings[rings.length - 2]));
  }
  /* pele contínua sobre uma grade de anéis: cada ponto tem a sua luz (e, se quiser, a sua cor).
     "open" é para peças que não dão a volta: um ponto do lado de dentro */
  skin(rings, col, mat = MATTE, caps = false, open = false, hidden = null) {
    const rows = rings.length,
      n = rings[0].length,
      P = rings.map((r) => r.map(this.move)),
      N = P.map((r) => r.map(() => [0, 0, 0])),
      quads = [],
      core = open && this.move(open);
    let volume = 0;
    for (let i = 0; i + 1 < rows; i++)
      for (let j = 0; j < n - (open ? 1 : 0); j++) {
        const k = (j + 1) % n,
          q = [
            [i, j],
            [i, k],
            [i + 1, k],
            [i + 1, j],
          ],
          [a, b, c, d] = q.map(([r, t]) => P[r][t]),
          f = cross(sub3(c, a), sub3(d, b));
        for (const [r, t] of q) for (let e = 0; e < 3; e++) N[r][t][e] += f[e];
        volume += dot3(f, sub3(a, open ? core : P[0][0]));
        quads.push(q);
      }
    const s = volume < 0 ? -1 : 1,
      paint = typeof col === 'function' ? col : ((c) => () => c)(typeof col === 'string' ? rgb(paintSwap[col] || col) : col);
    const corner = ([r, t]) => ({ p: P[r][t], n: unit(N[r][t].map((v) => v * s)), c: paint(r, t) });
    for (const q of quads) {
      if (hidden && q.every(([r, t]) => hidden(r, t))) continue;
      const v = q.map(corner);
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ])
        this.tris.push({ v: t.map((e) => v[e]), mat });
    }
    if (!caps) return;
    for (const [r, r2] of [
      [0, 1],
      [rows - 1, rows - 2],
    ]) {
      const mid = centroid(P[r]),
        nor = unit(sub3(mid, centroid(P[r2])));
      for (let j = 0; j < n; j++) this.tris.push({ v: [P[r][j], P[r][(j + 1) % n], mid].map((p) => ({ p, n: nor, c: paint(r, j) })), mat });
    }
  }
  /* caixa apoiada em y; tx/tz afinam o topo */
  box(x, y, z, sx, sy, sz, col, mat = MATTE, tx = 1, tz = 1) {
    const ring = (yy, a, b) => [
      [x - a, yy, z - b],
      [x + a, yy, z - b],
      [x + a, yy, z + b],
      [x - a, yy, z + b],
    ];
    this.loft([ring(y, sx / 2, sz / 2), ring(y + sy, (sx / 2) * tx, (sz / 2) * tz)], col, mat);
  }
  /* cone, cilindro ou tronco; "jag" deixa a borda recortada */
  cone(x, y, z, r0, r1, h, n, col, mat = MATTE, jag = 1, seed = 0) {
    const ring = (yy, r) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU + seed,
          q = r * (i % 2 ? jag : 1) * (seed ? 0.9 + hash(i, seed) * 0.2 : 1);
        return [x + Math.cos(a) * q, yy, z + Math.sin(a) * q];
      });
    this.loft([ring(y, r0), ring(y + h, Math.max(r1, 0.02))], col, mat);
  }
  rod(a, b, r, col, mat = MATTE, n = 6, r2 = r) {
    const d = unit(sub3(b, a)),
      u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(d, u);
    const ring = (p, q) =>
      Array.from({ length: n }, (_, i) => {
        const c = Math.cos((i / n) * TAU) * q,
          s = Math.sin((i / n) * TAU) * q;
        return [0, 1, 2].map((k) => p[k] + u[k] * c + v[k] * s);
      });
    this.loft([ring(a, r), ring(b, r2)], col, mat);
  }
  ball(x, y, z, r, col, mat = MATTE, n = 10, sy = 1, sx = 1) {
    const rows = Math.max(4, n >> 1),
      rings = [];
    for (let i = 0; i <= rows; i++) {
      const t = (i / rows) * Math.PI,
        q = Math.max(Math.sin(t) * r, 0.01);
      rings.push(
        Array.from({ length: n }, (_, j) => {
          const a = (j / n) * TAU;
          return [x + Math.cos(a) * q * sx, y - Math.cos(t) * r * sy, z + Math.sin(a) * q];
        }),
      );
    }
    this.loft(rings, col, mat, false);
  }
  /* suaviza a luz entre faces quase alinhadas e envia para a placa de vídeo */
  upload() {
    const near = new Map(),
      key = (p) => (Math.round(p[0] * 50) + 32768) * 4294967296 + (Math.round(p[1] * 50) + 32768) * 65536 + Math.round(p[2] * 50) + 32768;
    for (const t of this.tris)
      for (const p of t.p || []) {
        const k = key(p);
        if (!near.has(k)) near.set(k, []);
        near.get(k).push(t.n);
      }
    /* onde duas peles se encontram, a luz passa de uma para a outra sem emenda */
    const weld = new Map();
    for (const t of this.tris)
      for (const v of t.v || []) {
        const k = key(v.p),
          list = weld.get(k) || weld.set(k, []).get(k);
        if (!list.some((n) => dot3(n, v.n) > 0.9995)) list.push(v.n);
      }
    const soft = (v) => {
      const list = weld.get(key(v.p));
      if (list.length < 2) return v.n;
      let n = [0, 0, 0];
      for (const m of list) if (dot3(m, v.n) > 0.45) n = [n[0] + m[0], n[1] + m[1], n[2] + m[2]];
      return unit(n);
    };
    const out = [];
    for (const t of this.tris) {
      if (t.v) {
        for (const v of t.v) out.push(...v.p, ...soft(v), ...v.c, t.mat);
        continue;
      }
      for (const p of t.p) {
        let n = [0, 0, 0];
        for (const m of near.get(key(p)))
          if (dot3(m, t.n) > 0.72) n = [n[0] + m[0], n[1] + m[1], n[2] + m[2]];
        out.push(...p, ...unit(n), ...t.c, t.mat);
      }
    }
    this.count = out.length / 10;
    this.tris = null;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    for (const [i, size, off] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 4, 24],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, off);
    }
    for (let i = 3; i < 7; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
}

/* ---------- matrizes ---------- */
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function lookAt(eye, to, up = [0, 1, 0]) {
  const f = unit(sub3(to, eye)),
    s = unit(cross(f, up)),
    u = cross(s, f);
  return new Float32Array([
    ...[s[0], u[0], -f[0], 0],
    ...[s[1], u[1], -f[1], 0],
    ...[s[2], u[2], -f[2], 0],
    ...[-dot3(s, eye), -dot3(u, eye), dot3(f, eye), 1],
  ]);
}
function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([
    ...[f / aspect, 0, 0, 0],
    ...[0, f, 0, 0],
    ...[0, 0, (far + near) / (near - far), -1],
    ...[0, 0, (2 * far * near) / (near - far), 0],
  ]);
}
const ortho = (r, depth) =>
  new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / depth, 0, 0, 0, -1, 1]);

/* ---------- shaders ---------- */
const MAX_LIGHTS = 8;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2DShadow;
const float HALF=${ROAD / 2}.;
`;
/* relevo: igual a groundAt() em world.js */
const RELIEF = `
uniform vec2 uOrigin;uniform vec4 uFlat,uTrecho;
float roadX(float y){return sin(y/1400.)*140.+sin(y/3100.)*220.;}
float relief(vec2 p){
  float m=smoothstep(HALF+65.,HALF+465.,abs(p.x-roadX(p.y)));
  vec2 q=max(max(uFlat.xy-p,p-uFlat.zw),0.);
  m*=smoothstep(0.,350.,length(q));
  float h=m*(30.+22.*sin(p.x*.0061+sin(p.y*.0037)*1.3)+15.*sin(p.y*.0083+p.x*.004));
  /* montanha do túnel e rio da ponte: igual a trechoGround() */
  float s=smoothstep(0.,180.,min(uTrecho.x-p.y,p.y-uTrecho.y));
  return max(h*(1.-s)+uTrecho.z*s*smoothstep(40.,uTrecho.w,abs(p.x-roadX(p.y))-HALF),-70.);
}`;
const LIGHTING = `
uniform vec3 uSun,uSunCol,uSky,uBounce,uFog,uEye;
uniform vec2 uFogRange;
uniform float uShade;
uniform mat4 uShadowMat;
uniform sampler2DShadow uShadow;
uniform int uLightN;
uniform vec4 uLightPos[${MAX_LIGHTS}];
uniform vec3 uLightCol[${MAX_LIGHTS}];
uniform vec4 uBeam;uniform vec3 uBeamPos;
uniform float uFx;uniform vec2 uTile;uniform sampler2D uNoise;
float shadowAt(vec3 w,vec3 n){
  if(uShade<.5)return 1.;
  vec3 s=(uShadowMat*vec4(w+n*2.2,1.)).xyz*.5+.5;
  if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998))))return 1.;
  float t=1./float(textureSize(uShadow,0).x),v=0.;
  v+=texture(uShadow,vec3(s.xy+vec2(-.6,-.4)*t,s.z));
  v+=texture(uShadow,vec3(s.xy+vec2(.5,-.7)*t,s.z));
  v+=texture(uShadow,vec3(s.xy+vec2(-.5,.7)*t,s.z));
  v+=texture(uShadow,vec3(s.xy+vec2(.7,.4)*t,s.z));
  return v*.25;
}
vec3 light(vec3 base,vec3 n,float gloss,vec3 w){
  vec3 v=normalize(uEye-w);
  float sh=shadowAt(w,n),nv=max(dot(n,v),0.);
  vec3 c=base*(mix(uBounce,uSky,n.y*.5+.5)+uSunCol*max(dot(n,uSun),0.)*sh);
  for(int i=0;i<uLightN;i++){
    vec3 d=uLightPos[i].xyz-w;
    float a=clamp(1.-dot(d,d)/(uLightPos[i].w*uLightPos[i].w),0.,1.);
    if(a<=0.)continue;
    vec3 e=normalize(d);
    c+=(base*(.3+.7*max(dot(n,e),0.))+gloss*.06)*uLightCol[i]*a*a;
    /* farol, sirene e fogo espelhados na lataria e no asfalto molhado */
    if(uFx>.5&&gloss>.2)c+=uLightCol[i]*pow(max(dot(n,normalize(e+v)),0.),mix(14.,60.,gloss))*gloss*.5*a;
  }
  if(uBeam.w>0.){
    vec3 d=w-uBeamPos;float l=length(d);
    float cone=smoothstep(.86,.97,dot(d/l,uBeam.xyz));
    c+=base*vec3(1.,.93,.75)*cone*uBeam.w*clamp(1.-l/520.,0.,1.)*3.;
  }
  if(gloss>0.){
    vec3 h=normalize(uSun+v);
    c+=uSunCol*pow(max(dot(n,h),0.),mix(18.,90.,gloss))*gloss*sh*.8;
    float f=pow(1.-nv,4.);
    vec3 r=reflect(-v,n),env=mix(uBounce,uSky*1.3,smoothstep(-.2,.6,r.y));
    float k=.035+.6*f;
    if(uFx>.5&&gloss>.5){
      /* céu com nuvens correndo no verniz, e a linha escura do horizonte */
      float cloud=texture(uNoise,(w.xz+uTile)/900.+r.xz*.34/(abs(r.y)+.45)).r;
      env=mix(uBounce*.35,uSky*(.45+1.7*smoothstep(.36,.68,cloud)),smoothstep(-.05,.22,r.y));
      env+=uSunCol*.5*pow(max(dot(r,uSun),0.),24.)*sh;
      k=.075+.7*f;
    }
    c+=env*gloss*k;
  }
  if(uFx>.5)c+=uSky*pow(1.-nv,3.)*.05; // contorno claro, separa do fundo escuro
  return c;
}
vec3 finish(vec3 c,vec3 w){
  c=mix(c,uFog,smoothstep(uFogRange.x,uFogRange.y,length(w.xz)));
  c*=.82;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  return pow(clamp(c,0.,1.),vec3(.4545));
}`;
const INSTANCE = `
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNor;layout(location=2)in vec4 aCol;
layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 iTint;
vec3 place(){vec4 p=vec4(aPos,1.);return vec3(dot(i0,p),dot(i1,p),dot(i2,p));}`;

/* a placa de vídeo prepara os programas em paralelo; a tela já funciona enquanto isso */
const programs = [],
  parallel = gl.getExtension('KHR_parallel_shader_compile');
let glDone = false;
const glReady = () => (glDone ||= !parallel || programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)));
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, HEAD + src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  programs.push(p);
  /* só pergunta o resultado no primeiro uso: até lá a placa de vídeo prepara todos ao mesmo tempo */
  let u;
  return {
    p,
    get u() {
      return (u ||= uniforms(p));
    },
  };
}
function uniforms(p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error([gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s))].join('\n'));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name;
    u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return u;
}
const solidProg = program(
  INSTANCE +
    RELIEF + `uniform mat4 uView;uniform float uTime,uFx;
out vec3 vW,vN;out vec4 vC;out vec2 vSkin;out float vLow;flat out float vFlash,vHas;
void main(){
  vW=place();
  vN=vec3(dot(i0.xyz,aNor),dot(i1.xyz,aNor),dot(i2.xyz,aNor));
  vC=vec4(pow(aCol.rgb,vec3(2.2))*iTint.rgb,aCol.a);
  if(aCol.a>.95&&aCol.a<.98)vC.rgb*=.25+1.3*step(0.,sin(uTime*3.+floor(aPos.y*.4)*2.1+aCol.r*4.));
  /* material acima de 1,5: a cor vem da imagem dos carros */
  vHas=step(1.5,aCol.a);vSkin=aCol.rg;
  if(vHas>.5)vC=vec4(iTint.rgb,aCol.a-2.);
  vFlash=iTint.a;
  vLow=uFx>.5?(vW.y-relief(vW.xz+uOrigin))/11.:1.;
  gl_Position=uView*vec4(vW,1.);
}`,
  LIGHTING +
    `uniform sampler2D uSkin;uniform float uMask;in vec3 vW,vN;in vec4 vC;in vec2 vSkin;in float vLow;flat in float vFlash,vHas;out vec4 o;
void main(){
  vec3 skin=pow(texture(uSkin,vSkin).rgb,vec3(2.2)),paint=mix(vC.rgb,vC.rgb*skin,vHas);
  /* carro fantasma: um ponto em cada quatro some e o resto fica azul elétrico */
  if(vFlash>1.5){
    if(mod(floor(gl_FragCoord.x),2.)+mod(floor(gl_FragCoord.y),2.)<.5)discard;
    float rim=1.-abs(dot(normalize(vN),normalize(uEye-vW)));
    o=vec4(finish(mix(vec3(.01,.1,.5),vec3(.1,.95,1.5),smoothstep(.15,.75,rim)+.35*step(.95,vC.a))*(.75+.5*normalize(vN).y),vW),1.);return;
  }
  vec3 n=normalize(vN);
  /* perto do chão chega menos luz: as coisas assentam no lugar */
  if(uFx>.5)paint*=mix(.5,1.,clamp(vLow+.35*n.y,0.,1.));
  bool own=vC.a>.95;
  vec3 c=own?vC.rgb*1.9:light(paint,n,vC.a,vW);
  float shine=own?clamp(max(c.r,max(c.g,c.b))*.62,0.,1.):clamp((dot(c,vec3(.33))-1.15)*.5,0.,.7)*step(.5,vC.a);
  o=vec4(finish(c*(1.+vFlash*1.6)+vFlash*.12,vW),mix(1.,shine*smoothstep(uFogRange.y,uFogRange.x,length(vW.xz)),uMask));
}`,
);
const shadowProg = program(
  INSTANCE + 'uniform mat4 uView;void main(){gl_Position=uView*vec4(place(),1.)*step(iTint.a,1.5);}',
  'out vec4 o;void main(){o=vec4(1.);}',
);
const groundProg = program(
  RELIEF +
    `layout(location=0)in vec2 aPos;uniform mat4 uView;uniform vec2 uSnap;out vec3 vW;out vec2 vP;
void main(){
  vec2 r=aPos+uSnap;vP=r+uOrigin;
  vW=vec3(r.x,relief(vP),r.y);
  gl_Position=uView*vec4(vW,1.);
}`,
  RELIEF +
    LIGHTING +
    `uniform vec3 uGround,uSpeck,uEdge,uRoad;uniform float uSnow,uWet,uMelt,uTime;uniform vec3 uThaw;
uniform vec4 uTown,uTownBox;uniform vec3 uLoop;uniform float uWays[16];uniform sampler2D uTownMap;
in vec3 vW;in vec2 vP;out vec4 o;
float pool0(vec2 t){return uWet<.01?0.:uWet*smoothstep(.5,.6,texture(uNoise,t/512.+vec2(.37,.61)).r+texture(uNoise,t/128.).r*.1-.03);}
float onRoad0(float e){return 1.-smoothstep(HALF-2.,HALF+2.,e);}
float band(float d,float half_,float aa){return 1.-smoothstep(half_-aa,half_+aa,abs(d));}
void main(){
  vec2 t=vW.xz+uTile;
  vec4 a=texture(uNoise,t/512.),b=texture(uNoise,t/128.);
  float d=vP.x-roadX(vP.y),e=abs(d),aa=max(fwidth(d),.5);
  float h0=relief(vP),hx=relief(vP+vec2(6.,0.)),hy=relief(vP+vec2(0.,6.));
  vec3 n=normalize(vec3(h0-hx,6.,h0-hy));
  float off=smoothstep(HALF,HALF+15.,e);
  n=normalize(n+vec3(a.g-.5,0.,a.b-.5)*(.06+.74*off)*mix(.6,1.,uSnow)+vec3(b.g-.5,0.,b.b-.5)*(.12+.23*off));
  vec3 land=mix(uSpeck,uGround,smoothstep(.25,.7,a.r*.65+b.r*.35));
  land=mix(uEdge,land,smoothstep(HALF+9.,HALF+60.,e+(a.r-.5)*50.));
  float gloss=uSnow*.12*off;
  /* neve derretendo: o chão aparece em manchas, com a beirada encharcada */
  if(uMelt>0.){
    float hole=mix(.92,.2,uMelt),grain=a.r*.62+b.r*.38,bare=smoothstep(hole,hole+.07,grain),rim=smoothstep(hole-.09,hole,grain)*(1.-bare);
    land=mix(land*(1.-.35*rim),uThaw*(.62+.75*b.g),bare);
    gloss+=rim*.5*off;
  }
  vec3 road=uRoad*(.82+.36*b.r)*(1.-.16*band(abs(mod(e,HALF/3.)-HALF/6.)-20.,6.,8.)*(.5+a.r));
  float worn=.55+.45*smoothstep(.28,.5,b.r);
  float pool=pool0(t);
  /* grão do asfalto e remendos de piche, só de perto */
  if(uFx>.5){
    vec4 g=texture(uNoise,t/40.);
    road*=.8+.4*g.r;
    road*=1.-.17*smoothstep(.62,.66,texture(uNoise,t/vec2(300.,768.)+.37).r);
    n=normalize(n+vec3(g.g-.5,0.,g.b-.5)*.16*onRoad0(e)*(1.-.8*pool));
    land*=.86+.28*g.r;
  }
  vec3 tar=road;
  vec3 white=vec3(.88,.86,.78),yellow=vec3(1.,.5,.03);
  road=mix(road,yellow,band(e-5.,2.,aa)*worn);
  road=mix(road,white,band(e-HALF+12.,2.5,aa)*worn);
  float dash=step(mod(vP.y,80.),38.);
  road=mix(road,white,max(band(e-HALF/3.,2.5,aa),band(e-HALF*2./3.,2.5,aa))*dash*worn);
  float ice=uSnow*smoothstep(.5,.72,a.r+smoothstep(HALF*.55,HALF,e)*.22-.04);
  road=mix(road,uEdge*.9,ice*.75);
  float curb=step(1.,mod(vP.y/40.,2.));
  vec3 kerb=mix(vec3(.78,.05,.04),vec3(.9,.88,.82),curb);
  float onRoad=1.-smoothstep(HALF-aa,HALF+aa,e),onKerb=1.-smoothstep(HALF+10.-aa,HALF+10.+aa,e);
  vec3 c=mix(mix(land,kerb,onKerb),road,onRoad);
  /* Havana: asfalto, calçada, quintal, gramado e mar vêm do mapa de distâncias */
  if(uTown.w>.5){
    vec2 q=(vP-uTown.xy)*uTown.z;
    /* cidade sem fim: o mesmo mapa se repete dos dois lados, por cima da rodovia */
    if(uLoop.z>.5)q=vec2(mod(q.x,uLoop.x),uTownBox.y+900.+mod(q.y-uTownBox.y-900.,uLoop.y));
    vec2 k=(q-uTownBox.xy)/uTownBox.zw;
    if(k.y>0.&&k.y<1.&&q.x>-1500.&&q.x*uTown.z>-1e6){
      vec4 m=(textureLod(uTownMap,k,0.)*255.-128.)/1.6;
      if(k.x<0.)m=vec4(79.);
      float ways=1e6;
      for(int i=0;i<16;i++)ways=min(ways,abs(q.y-uWays[i])-42.);
      bool link=uLoop.z<.5&&q.x<60.&&e>HALF-3.&&d*uTown.z>0.;
      if(link)m.r=min(m.r,max(ways,q.x-60.));
      float in_=smoothstep(-34.,-26.,q.x)*smoothstep(0.,8.,q.y-uTownBox.y-900.+4.)*smoothstep(0.,8.,uTownBox.y+uTownBox.w-900.+4.-q.y);
      if(uLoop.z>.5)in_=1.;
      float w=.7+aa*.5,grain=.8+.3*b.r;
      vec2 slab=abs(fract(q/13.)-.5);
      vec3 pave=vec3(.47,.42,.34)*grain*(1.-.22*smoothstep(.46,.49,max(slab.x,slab.y)));
      vec3 yard=mix(vec3(.17,.2,.08),vec3(.33,.27,.17),smoothstep(.42,.62,a.r))*grain,lawn=mix(vec3(.1,.24,.05),vec3(.17,.31,.08),a.r)*(.7+.6*b.g);
      vec3 t2=mix(land,pave,in_);
      t2=mix(t2,yard,in_*(1.-smoothstep(-w,w,m.g)));
      t2=mix(t2,lawn,in_*(1.-smoothstep(-w,w,m.a)));
      float street=1.-smoothstep(-w,w,m.r),rim=(1.-smoothstep(3.-w,3.+w,m.r))*(1.-street);
      t2=mix(t2,vec3(.62,.59,.52),rim);
      t2=mix(t2,tar*(1.-.2*smoothstep(-9.,-1.,m.r)),street);
      float off2=uLoop.z>.5||(link&&ways<4.)?1.:step(HALF+10.,e);
      float g2=mix(.03+uWet*.12,.1+uWet*.3+pool*.5,street);
      vec3 n2=normalize(vec3(a.g-.5,0.,a.b-.5)*.12+vec3(b.g-.5,0.,b.b-.5)*.16+vec3(0.,1.,0.));
      float sea=1.-smoothstep(-1.,1.,m.b);
      if(sea>0.){
        vec4 s1=texture(uNoise,t/420.+vec2(uTime*.012,uTime*.007)),s2=texture(uNoise,t/150.-vec2(uTime*.02,uTime*.013));
        float deep=smoothstep(0.,75.,-m.b);
        vec3 water=mix(vec3(.05,.42,.42),vec3(.01,.14,.27),deep)*(.75+.5*s1.r);
        float foam=smoothstep(.0,.16,s2.r*.6+s1.r*.5-.42-.2*smoothstep(4.,34.,-m.b+8.*sin(uTime*.9+q.y*.012)));
        water=mix(water,vec3(.85,.93,.94),foam*(1.-deep)*.9);
        t2=mix(t2,water,sea);g2=mix(g2,.62,sea);
        n2=normalize(mix(n2,vec3((s1.g+s2.g-1.)*.55,1.,(s1.b+s2.b-1.)*.55),sea));
      }
      c=mix(c,t2,off2);n=normalize(mix(n,n2,off2*max(in_,max(street,sea))));gloss=mix(gloss,g2,off2*max(in_,max(street,sea)));
      onRoad=mix(onRoad,street,off2);
      pool*=1.-sea;
    }
  }
  /* rio debaixo da ponte: a mesma água do mar de Havana */
  if(uTrecho.z<0.&&vP.y<uTrecho.x&&vP.y>uTrecho.y){
    /* piso da ponte: concreto claro, sem neve nem terra, com junta escura a cada 240 */
    float deck=1.-smoothstep(HALF+40.-aa,HALF+40.+aa,e);
    vec3 slab=vec3(.27,.255,.22)*(.95+.1*b.r)*(1.-.3*uWet);
    slab=mix(slab,yellow,band(e-5.,2.,aa));
    slab=mix(slab,vec3(.92),max(band(e-HALF+12.,2.5,aa),max(band(e-HALF/3.,2.5,aa),band(e-HALF*2./3.,2.5,aa))*dash));
    float along=mod(uTrecho.x-vP.y,240.);
    slab=mix(slab,vec3(.025,.027,.032),band(along-120.,3.,max(fwidth(vP.y),.5))*step(e,HALF+10.));
    c=mix(c,slab,deck);
    n=normalize(mix(n,vec3(0.,1.,0.),deck));
    gloss=mix(gloss,.04,deck);
    onRoad*=1.-deck;pool*=1.-deck;
  }
  if(h0<-30.){
    float river=smoothstep(-30.,-40.,h0),deep=smoothstep(110.,190.,e-HALF);
    vec4 s1=texture(uNoise,t/420.+vec2(uTime*.012,uTime*.007)),s2=texture(uNoise,t/150.-vec2(uTime*.02,uTime*.013));
    vec3 water=mix(vec3(.05,.3,.33),vec3(.01,.13,.24),deep)*(.75+.5*s1.r);
    float foam=smoothstep(.0,.16,s2.r*.6+s1.r*.5-.42-.2*smoothstep(4.,34.,e-HALF-52.+8.*sin(uTime*.9+vP.y*.012)));
    water=mix(water,vec3(.85,.93,.94),foam*(1.-deep)*.9);
    c=mix(c,water,river);gloss=mix(gloss,.62,river);
    n=normalize(mix(n,vec3((s1.g+s2.g-1.)*.55,1.,(s1.b+s2.b-1.)*.55),river));
    pool*=1.-river;
  }
  /* molhado: poças lisas entre o asfalto áspero */
  if(uTown.w<.5||onRoad<.01||e<HALF)gloss=mix(gloss+uWet*.12,.1+.25*ice+uWet*.3+pool*.5,onRoad);
  n=normalize(mix(n,vec3(0.,1.,0.),pool*onRoad*.85));
  vec3 lit=light(c,n,gloss,vW);
  o=vec4(finish(lit,vW),clamp((dot(lit,vec3(.33))-1.9)*.2,0.,.3)*step(.25,gloss));
}`,
);
const quadProg = program(
  `layout(location=0)in vec3 aPos;layout(location=1)in vec2 aUv;layout(location=2)in vec4 aCol;
uniform mat4 uView;out vec2 vUv;out vec4 vC;
void main(){vUv=aUv;vC=aCol;gl_Position=uView*vec4(aPos,1.);}`,
  `uniform sampler2D uAtlas;uniform float uGlowOnly;in vec2 vUv;in vec4 vC;out vec4 o;
void main(){vec4 t=texture(uAtlas,vUv);
  if(uGlowOnly>.5){o=vec4(0.,0.,0.,vC.a>.001?0.:max(vC.r,max(vC.g,vC.b))*t.a*.11);return;}
  o=vec4(vC.rgb*t.rgb*t.a,vC.a*t.a);}`,
);

/* ---------- texturas ---------- */
function texture(source, wrapMode) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode);
  return t;
}
/* imagem com a lataria dos carros feitos a partir de desenho; até ela chegar, eles ficam pretos */
let skinTex = null;
const skinReady = new Promise((done) => {
  const img = $('skins');
  const load = () => {
    skinTex = texture(img, gl.CLAMP_TO_EDGE);
    const any = gl.getExtension('EXT_texture_filter_anisotropic');
    if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    done();
  };
  if (img.complete && img.naturalWidth) load();
  else img.addEventListener('load', load);
});
/* folhas de imagem à parte: a malha diz qual usa em "sheet" */
const sheets = {};
function useSheet(name) {
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, (name && sheets[name]) || skinTex);
  gl.activeTexture(gl.TEXTURE0);
}
function useSkins() {
  skinTex ||= texture(new ImageData(new Uint8ClampedArray([26, 27, 31, 255]), 1, 1), gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, skinTex);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(solidProg.u.uSkin, 2);
}
/* ruído que se repete: vermelho é a altura, verde e azul a inclinação */
const noiseTex = (() => {
  const N = 256,
    h = new Float32Array(N * N);
  for (const [cells, amp] of [
    [6, 0.5],
    [13, 0.27],
    [32, 0.15],
    [80, 0.08],
  ])
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const u = (x / N) * cells,
          v = (y / N) * cells,
          i = u | 0,
          j = v | 0,
          ease = (t) => t * t * (3 - 2 * t),
          at = (a, b) => hash((a % cells) + cells, (b % cells) + 3);
        h[y * N + x] +=
          amp *
          lerp(lerp(at(i, j), at(i + 1, j), ease(u - i)), lerp(at(i, j + 1), at(i + 1, j + 1), ease(u - i)), ease(v - j));
      }
  const px = new ImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        c = h[i];
      px.data[i * 4] = c * 255;
      px.data[i * 4 + 1] = 128 + (c - h[y * N + ((x + 1) % N)]) * 1400;
      px.data[i * 4 + 2] = 128 + (c - h[((y + 1) % N) * N + x]) * 1400;
      px.data[i * 4 + 3] = 255;
    }
  return texture(px, gl.REPEAT);
})();
/* figuras das partículas, em uma grade de 4 por 4 */
const CELL = { soft: 0, smoke: 1, ring: 2, solid: 3, star: 4 };
const atlasTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const draw = (i, fn) => {
    x.save();
    x.beginPath();
    x.rect((i % 4) * 128, (i >> 2) * 128, 128, 128);
    x.clip();
    x.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64);
    fn();
    x.restore();
  };
  const glowAt = (px, py, r, a) => {
    const gr = x.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.4, `rgba(255,255,255,${a * 0.42})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr;
    x.fillRect(-64, -64, 128, 128);
  };
  draw(CELL.soft, () => glowAt(0, 0, 62, 1));
  draw(CELL.smoke, () => {
    for (let i = 0; i < 16; i++)
      glowAt((hash(i, 1) - 0.5) * 56, (hash(i, 2) - 0.5) * 56, 20 + hash(i, 3) * 14, 0.45);
  });
  draw(CELL.ring, () => {
    x.strokeStyle = '#fff';
    x.lineWidth = 7;
    x.shadowColor = '#fff';
    x.shadowBlur = 10;
    x.beginPath();
    x.arc(0, 0, 50, 0, TAU);
    x.stroke();
  });
  draw(CELL.solid, () => {
    x.fillStyle = '#fff';
    x.fillRect(-64, -64, 128, 128);
  });
  draw(CELL.star, () => {
    glowAt(0, 0, 26, 1);
    x.fillStyle = '#fff';
    for (const [a, b] of [
      [60, 3],
      [3, 60],
    ]) {
      x.beginPath();
      x.ellipse(0, 0, a, b, 0, 0, TAU);
      x.fill();
    }
  });
  /* etiqueta do raio, usada no lugar do G pelo carro elétrico */
  CELL.raio = 15;
  draw(CELL.raio, () => {
    for (const [r, c] of [[54, '#10141d'], [47, '#c8ff3d'], [0, '#10141d']]) {
      x.fillStyle = c;
      x.beginPath();
      if (r) x.arc(0, 0, r, 0, TAU);
      else [[9, -36], [-19, 5], [-3, 5], [-10, 36], [20, -7], [3, -7]].forEach(([a, b]) => x.lineTo(a, b));
      x.fill();
    }
  });
  Object.keys(ITEMS).forEach((k, i) => {
    CELL[k] = 5 + i;
    draw(CELL[k], () => {
      x.fillStyle = '#10141d';
      x.beginPath();
      x.arc(0, 0, 54, 0, TAU);
      x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(0, 0, 47, 0, TAU);
      x.fill();
      x.fillStyle = '#10141d';
      x.font = '68px Impact,"Arial Black",sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(k, 0, 5);
    });
  });
  return texture(c, gl.CLAMP_TO_EDGE);
})();

/* ---------- chão ---------- */
const GRID = 36,
  GRID_N = 90;
const groundVao = gl.createVertexArray();
let groundCount = 0;
{
  const v = [],
    idx = [];
  for (let j = 0; j <= GRID_N; j++)
    for (let i = 0; i <= GRID_N; i++) v.push((i - GRID_N / 2) * GRID, (j - GRID_N / 2) * GRID);
  for (let j = 0; j < GRID_N; j++)
    for (let i = 0; i < GRID_N; i++) {
      const a = j * (GRID_N + 1) + i,
        b = a + GRID_N + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  groundCount = idx.length;
  gl.bindVertexArray(groundVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
}

/* ---------- mapa de sombras ---------- */
const shadow = { size: 0, tex: null, fbo: gl.createFramebuffer() };
function shadowSize(size) {
  if (shadow.tex) gl.deleteTexture(shadow.tex);
  shadow.size = size;
  shadow.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow.tex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
shadowSize(gfx.shade);

/* ---------- instâncias: cada peça repetida é desenhada de uma vez ---------- */
const origin = { x: 0, z: 0 }; // tudo é medido a partir da câmera, para não perder precisão longe do início
const instBuf = gl.createBuffer();
let instData = new Float32Array(16 * 1024);
/* pitch levanta o nariz; roll inclina para o lado; r,g,b tingem; flash clareia */
function put(mesh, x, y, z, yaw = 0, o) {
  const s = (o && o.s) || 1,
    sx = s * ((o && o.sx) || 1),
    sy = s * ((o && o.sy) || 1),
    sz = s * ((o && o.sz) || 1),
    pitch = (o && o.pitch) || 0,
    roll = (o && o.roll) || 0,
    t = o && o.tint,
    ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    cr = Math.cos(roll),
    sr = Math.sin(roll);
  if (mesh.build) mesh.ready();
  const d = mesh.data,
    i = mesh.n * 16;
  mesh.n++;
  d[i] = cp * ca * sx;
  d[i + 1] = (-sp * ca * cr - sa * sr) * sy;
  d[i + 2] = (-sa * cr + sp * ca * sr) * sz;
  d[i + 3] = x - origin.x;
  d[i + 4] = sp * sx;
  d[i + 5] = cp * cr * sy;
  d[i + 6] = -cp * sr * sz;
  d[i + 7] = y;
  d[i + 8] = cp * sa * sx;
  d[i + 9] = (-sp * sa * cr + ca * sr) * sy;
  d[i + 10] = (ca * cr + sp * sa * sr) * sz;
  d[i + 11] = z - origin.z;
  d[i + 12] = t ? t[0] : 1;
  d[i + 13] = t ? t[1] : 1;
  d[i + 14] = t ? t[2] : 1;
  d[i + 15] = (o && o.flash) || 0;
}
function uploadInstances() {
  let total = 0;
  for (const m of meshes) total += m.n;
  if (instData.length < total * 16) instData = new Float32Array(total * 24);
  let at = 0;
  for (const m of meshes) {
    m.first = at;
    for (let i = 0; i < m.n * 16; i++) instData[at * 16 + i] = m.data[i];
    at += m.n;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, instData.subarray(0, total * 16), gl.DYNAMIC_DRAW);
}
function drawInstances() {
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  let sheet = null;
  for (const m of meshes) {
    if (!m.n) continue;
    if ((m.sheet || null) !== sheet) useSheet((sheet = m.sheet || null));
    gl.bindVertexArray(m.vao);
    for (let k = 0; k < 4; k++)
      gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, m.first * 64 + k * 16);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, m.count, m.n);
  }
  if (sheet) useSheet(null);
  gl.bindVertexArray(null);
}
/* adianta as peças que faltam nos momentos livres, um pouco de cada vez, para nada travar na partida */
function warmMeshes(idle) {
  do {
    const m = meshes.find((q) => q.build),
      wave = Object.keys(SIREN).find((k) => !sirenWaves[k]);
    if (wave) sirenWaves[wave] = sirenWave(...SIREN[wave]);
    else if (m) m.ready();
    else return;
  } while (idle.timeRemaining() > 5);
  requestIdleCallback(warmMeshes, { timeout: 250 });
}
const clearInstances = () => {
  for (const m of meshes) m.n = 0;
};

/* ---------- partículas e marcas: quadrados com transparência ---------- */
const MAX_QUADS = 2400,
  quadData = new Float32Array(MAX_QUADS * 36),
  quadVao = gl.createVertexArray(),
  quadBuf = gl.createBuffer(),
  cameraAxes = { r: [1, 0, 0], u: [0, 1, 0] };
let quadN = 0;
{
  const idx = new Uint16Array(MAX_QUADS * 6);
  for (let i = 0; i < MAX_QUADS; i++) idx.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  gl.bindVertexArray(quadVao);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, quadData.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, size, off] of [
    [0, 3, 0],
    [1, 2, 12],
    [2, 4, 20],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, off);
  }
  gl.bindVertexArray(null);
}
/* u e v são as metades dos lados; glow = luz somada em vez de cobrir */
function quad(cell, x, y, z, ux, uy, uz, vx, vy, vz, col, a, glow) {
  if (quadN >= MAX_QUADS) return;
  const c = rgb(col),
    u0 = (cell % 4) / 4 + 0.004,
    v0 = (cell >> 2) / 4 + 0.004,
    w = 0.242;
  let i = quadN++ * 36;
  x -= origin.x;
  z -= origin.z;
  for (let k = 0; k < 4; k++) {
    const su = k === 1 || k === 2 ? 1 : -1,
      sv = k > 1 ? 1 : -1;
    quadData[i++] = x + ux * su + vx * sv;
    quadData[i++] = y + uy * su + vy * sv;
    quadData[i++] = z + uz * su + vz * sv;
    quadData[i++] = u0 + (su > 0 ? w : 0);
    quadData[i++] = v0 + (sv < 0 ? w : 0);
    quadData[i++] = c[0] * a;
    quadData[i++] = c[1] * a;
    quadData[i++] = c[2] * a;
    quadData[i++] = glow ? 0 : a;
  }
}
/* virado para a câmera */
function billboard(cell, x, y, z, r, col, a, glow, rot = 0) {
  const R = cameraAxes.r,
    U = cameraAxes.u,
    c = Math.cos(rot) * r,
    s = Math.sin(rot) * r;
  /* clarão vem um pouco para a frente: o chão não corta mais a metade de baixo */
  if (glow) {
    const F = cross(R, U),
      k = Math.min(r * 0.66, 60);
    x += F[0] * k;
    y += F[1] * k;
    z += F[2] * k;
  }
  quad(
    cell,
    ...[x, y, z],
    ...[R[0] * c + U[0] * s, R[1] * c + U[1] * s, R[2] * c + U[2] * s],
    ...[U[0] * c - R[0] * s, U[1] * c - R[1] * s, U[2] * c - R[2] * s],
    ...[col, a, glow],
  );
}
/* deitado no chão */
const decal = (cell, x, z, r, col, a, glow, y = groundAt(x, z) + 1) =>
  quad(cell, x, y, z, r, 0, 0, 0, 0, -r, col, a, glow);
/* faixa entre dois pontos do chão */
function ribbon(x1, z1, x2, z2, w, col, a, glow, y1 = groundAt(x1, z1) + 1, y2 = groundAt(x2, z2) + 1) {
  const dx = (x2 - x1) / 2,
    dz = (z2 - z1) / 2,
    l = Math.hypot(dx, dz) || 1;
  quad(
    CELL.solid,
    ...[x1 + dx, (y1 + y2) / 2, z1 + dz],
    ...[dx, (y2 - y1) / 2, dz],
    ...[(-dz / l) * w, 0, (dx / l) * w],
    ...[col, a, glow],
  );
}

/* ---------- quadro ---------- */
const lights = [];
const addLight = (x, y, z, r, col, power) => lights.push({ x, y, z, r, c: rgb(col), power });
const carried = [0, 0]; // quanto o mundo já andou ao dar a volta na cidade: a textura do chão não pula
const tileOf = (v) => v - Math.floor(v / 460800) * 460800; // múltiplo de todas as medidas de ruído
function setLighting({ u }, env, eye, shadowMat, beam) {
  gl.uniform3fv(u.uSun, env.dir);
  gl.uniform3fv(u.uSunCol, env.sun);
  gl.uniform3fv(u.uSky, env.sky);
  gl.uniform3fv(u.uBounce, env.bounce);
  gl.uniform3fv(u.uFog, env.fog);
  gl.uniform2fv(u.uFogRange, env.fogRange);
  gl.uniform3fv(u.uEye, eye);
  gl.uniform1f(u.uShade, shadowMat ? 1 : 0);
  if (shadowMat) gl.uniformMatrix4fv(u.uShadowMat, false, shadowMat);
  gl.uniform1i(u.uShadow, 0);
  gl.uniform1i(u.uNoise, 1);
  gl.uniform1f(u.uFx, gfx.fx ? 1 : 0);
  if (u.uFlat) {
    const t = townAt(origin.z);
    gl.uniform4f(u.uFlat, ...(t ? t.flat : [1e7, 1e7, 1e7, 1e7]));
  }
  if (u.uTrecho) gl.uniform4f(u.uTrecho, ...trechoUniform(origin.z));
  gl.uniform2f(u.uTile, tileOf(origin.x - carried[0]), tileOf(origin.z - carried[1]));
  const near = lights
    .sort((a, b) => Math.hypot(a.x - origin.x, a.z - origin.z) - Math.hypot(b.x - origin.x, b.z - origin.z))
    .slice(0, MAX_LIGHTS);
  gl.uniform1i(u.uLightN, near.length);
  if (near.length) {
    gl.uniform4fv(
      u.uLightPos,
      near.flatMap((l) => [l.x - origin.x, l.y, l.z - origin.z, l.r]),
    );
    gl.uniform3fv(
      u.uLightCol,
      near.flatMap((l) => l.c.map((v) => v * l.power)),
    );
  }
  gl.uniform4fv(u.uBeam, beam ? beam.dir : [0, 0, 0, 0]);
  gl.uniform3fv(u.uBeamPos, beam ? beam.pos : [0, 0, 0]);
}
/* cam: {eye, to, fov, range}; pal: cores do chão; env: sol, céu e névoa */
function renderScene(cam, pal, env, beam, now) {
  uploadInstances();
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.depthMask(true);

  /* 1: sombras vistas do sol */
  const up = [0, 0, -1],
    d = env.dir,
    sunView = lookAt([d[0] * 1600, d[1] * 1600, d[2] * 1600], [0, 0, 0], up),
    shadowMat = mul4(ortho(cam.range, 3200), sunView);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
  gl.viewport(0, 0, shadow.size, shadow.size);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(shadowProg.p);
  gl.uniformMatrix4fv(shadowProg.u.uView, false, shadowMat);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(2, 3);
  drawInstances();
  gl.disable(gl.POLYGON_OFFSET_FILL);

  /* 2: chão e objetos */
  postBegin();
  gl.viewport(0, 0, view3d.width, view3d.height);
  gl.clearColor(...finishColor(env.fog), 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
  gl.useProgram(solidProg.p);
  setLighting(solidProg, env, cam.eye, shadowMat, beam);
  gl.uniformMatrix4fv(solidProg.u.uView, false, cam.mat);
  gl.uniform1f(solidProg.u.uTime, (now / 1000) % 1000);
  gl.uniform1f(solidProg.u.uMask, 1);
  gl.uniform2f(solidProg.u.uOrigin, origin.x, origin.z);
  useSkins();
  drawInstances();

  gl.useProgram(groundProg.p);
  setLighting(groundProg, env, cam.eye, shadowMat, beam);
  const G = groundProg.u,
    fit = (v, m) => v - Math.floor(v / m) * m;
  gl.uniformMatrix4fv(G.uView, false, cam.mat);
  gl.uniform2f(G.uOrigin, origin.x, origin.z);
  gl.uniform2f(G.uSnap, -fit(origin.x, GRID), -fit(origin.z, GRID));
  gl.uniform3fv(G.uGround, pal.ground);
  gl.uniform3fv(G.uSpeck, pal.speck);
  gl.uniform3fv(G.uEdge, pal.edge);
  gl.uniform3fv(G.uRoad, pal.road);
  gl.uniform1f(G.uSnow, pal.snow);
  gl.uniform1f(G.uWet, pal.wet || 0);
  gl.uniform1f(G.uMelt, pal.melt || 0);
  gl.uniform3fv(G.uThaw, pal.thaw || pal.ground);
  gl.uniform1f(G.uTime, (now / 1000) % 1000);
  useTown(G);
  gl.bindVertexArray(groundVao);
  gl.drawElements(gl.TRIANGLES, groundCount, gl.UNSIGNED_SHORT, 0);

  /* 3: transparências */
  if (quadN) {
    gl.useProgram(quadProg.p);
    gl.uniformMatrix4fv(quadProg.u.uView, false, cam.mat);
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); // fumaça na frente tampa o brilho
    gl.uniform1f(quadProg.u.uGlowOnly, 0);
    gl.depthMask(false);
    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, quadData, 0, quadN * 36);
    gl.drawElements(gl.TRIANGLES, quadN * 6, gl.UNSIGNED_SHORT, 0);
    if (gfx.fx) {
      gl.uniform1f(quadProg.u.uGlowOnly, 1);
      gl.colorMask(false, false, false, true);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawElements(gl.TRIANGLES, quadN * 6, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(true, true, true, true);
    }
    gl.depthMask(true);
  }
  gl.bindVertexArray(null);
  postEnd();
  clearInstances();
  quadN = 0;
  lights.length = 0;
}
/* mesma correção de cor do shader, para o fundo combinar com a névoa */
const finishColor = (c) =>
  c.map((v) => v * 0.82).map((v) => clamp((v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14), 0, 1) ** 0.4545);

/* foto de um modelo para a loja */
function portrait(addModel, w, h, far = 1) {
  const S = 2,
    tex = gl.createRenderbuffer(),
    depth = gl.createRenderbuffer(),
    fbo = gl.createFramebuffer(),
    keep = { ...origin };
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER, tex);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w * S, h * S);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, tex);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w * S, h * S);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.viewport(0, 0, w * S, h * S);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  clearInstances();
  lights.length = 0;
  origin.x = origin.z = 0;
  addModel();
  uploadInstances();
  const eye = [120 * far, 88 * far, 130 * far],
    mat = mul4(perspective(0.2, w / h, 10, 600), lookAt(eye, [0, 7, 0]));
  gl.useProgram(solidProg.p);
  setLighting(
    solidProg,
    {
      dir: unit([0.3, 0.8, 0.6]),
      sun: [2.4, 2.3, 2.1],
      sky: [0.8, 0.9, 1.1],
      bounce: [0.3, 0.3, 0.36],
      fog: [0, 0, 0],
      fogRange: [5000, 6000],
    },
    eye,
    null,
    null,
  );
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
  gl.uniformMatrix4fv(solidProg.u.uView, false, mat);
  gl.uniform1f(solidProg.u.uTime, 0);
  gl.uniform1f(solidProg.u.uMask, 0);
  gl.uniform2f(solidProg.u.uOrigin, 0, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  useSkins();
  drawInstances();
  const px = new Uint8ClampedArray(w * h * S * S * 4);
  gl.readPixels(0, 0, w * S, h * S, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fbo);
  gl.deleteRenderbuffer(tex);
  gl.deleteRenderbuffer(depth);
  clearInstances();
  Object.assign(origin, keep);
  const big = document.createElement('canvas'),
    out = document.createElement('canvas');
  big.width = w * S;
  big.height = h * S;
  big.getContext('2d').putImageData(new ImageData(px, w * S, h * S), 0, 0);
  out.width = w;
  out.height = h;
  const x = out.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.translate(0, h);
  x.scale(1, -1);
  x.drawImage(big, 0, 0, w, h);
  return out;
}
