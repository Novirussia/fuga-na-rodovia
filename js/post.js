/* ---------- acabamento da imagem ----------
   A cena é desenhada em um quadro à parte, com bordas suaves. O canal alfa guarda o quanto cada ponto brilha:
   farol, sirene, fogo e reflexo do sol. Esse brilho é borrado e somado, e no fim entram contraste e vinheta */
const post = { w: 0, h: 0, ms: null, scene: null, steps: [], vao: gl.createVertexArray() };
const FULL = `out vec2 vUv;
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const pickProg = program(
  FULL,
  `uniform sampler2D uTex;uniform vec2 uPx;in vec2 vUv;out vec4 o;
vec3 at(vec2 d){vec4 c=texture(uTex,vUv+d*uPx);return c.rgb*c.a;}
void main(){o=vec4((at(vec2(-.75,-.75))+at(vec2(.75,-.75))+at(vec2(-.75,.75))+at(vec2(.75,.75)))*.25,1.);}`,
);
const blurProg = program(
  FULL,
  `uniform sampler2D uTex;uniform vec2 uPx;uniform float uGain;in vec2 vUv;out vec4 o;
vec3 at(float x,float y){return texture(uTex,vUv+vec2(x,y)*uPx).rgb;}
void main(){o=vec4((at(0.,0.)*4.+(at(1.,0.)+at(-1.,0.)+at(0.,1.)+at(0.,-1.))*2.+at(1.,1.)+at(-1.,1.)+at(1.,-1.)+at(-1.,-1.))*uGain/16.,1.);}`,
);
const lastProg = program(
  FULL,
  `uniform sampler2D uTex,uGlow;uniform float uFx;in vec2 vUv;out vec4 o;
void main(){
  vec3 c=texture(uTex,vUv).rgb;
  if(uFx>.5){
    vec3 b=min(texture(uGlow,vUv).rgb,vec3(1.));
    c=1.-(1.-c)*(1.-b);
    float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,1.1);
    c=mix(c,c*c*(3.-2.*c),.22);
    vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;
  }
  o=vec4(c,1.);
}`,
);
function postTarget(w, h) {
  const t = { w, h, tex: gl.createTexture(), fbo: gl.createFramebuffer() };
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  return t;
}
function postResize(w, h) {
  if (post.w === w && post.h === h) return;
  for (const t of [post.scene, ...post.steps].filter(Boolean)) {
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  }
  if (post.ms) {
    gl.deleteFramebuffer(post.ms.fbo);
    post.ms.parts.forEach((r) => gl.deleteRenderbuffer(r));
  }
  Object.assign(post, { w, h, scene: postTarget(w, h), steps: [2, 4, 8, 16].map((k) => postTarget(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)))) });
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)),
    part_ = (format, where) => {
      const r = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, r);
      return r;
    };
  post.ms = { fbo: gl.createFramebuffer() };
  gl.bindFramebuffer(gl.FRAMEBUFFER, post.ms.fbo);
  post.ms.parts = [part_(gl.RGBA8, gl.COLOR_ATTACHMENT0), part_(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT)];
}
function postBegin() {
  postResize(view3d.width, view3d.height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, post.ms.fbo);
}
function postPass(prog, from, to, gain) {
  gl.useProgram(prog.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
  gl.viewport(0, 0, to ? to.w : post.w, to ? to.h : post.h);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, from.tex);
  gl.uniform1i(prog.u.uTex, 0);
  if (prog.u.uPx) gl.uniform2f(prog.u.uPx, 1 / from.w, 1 / from.h);
  if (prog.u.uGain) gl.uniform1f(prog.u.uGain, gain);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function postEnd() {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, post.ms.fbo);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, post.scene.fbo);
  gl.blitFramebuffer(0, 0, post.w, post.h, 0, 0, post.w, post.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); // poupa memória do celular
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(post.vao);
  const S = post.steps;
  if (gfx.fx) {
    postPass(pickProg, post.scene, S[0]);
    for (let i = 1; i < S.length; i++) postPass(blurProg, S[i - 1], S[i], 1);
    /* volta crescendo e somando: halo fino e halo largo juntos */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = S.length - 1; i > 0; i--) postPass(blurProg, S[i], S[i - 1], 0.7);
    gl.disable(gl.BLEND);
  }
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, S[0].tex);
  gl.useProgram(lastProg.p);
  gl.uniform1i(lastProg.u.uGlow, 1);
  gl.uniform1f(lastProg.u.uFx, gfx.fx ? 1 : 0);
  postPass(lastProg, post.scene, null);
  gl.bindVertexArray(null);
}
