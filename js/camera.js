// WebGL2 camera: HDR light, smoke, skyline, sea reflection, bloom, film tone.
const camera = (() => {
  const W = 1080, H = 1920, SEA = 1500, MAXF = 12;
  const S = matchMedia('(pointer: coarse)').matches ? 2 / 3 : 1;   // phones draw 720x1280, same size as the video
  const cvs = document.getElementById('cv'); cvs.width = W * S; cvs.height = H * S;
  const gl = cvs.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
    document.body.innerHTML = '<p style="color:#fff;font:18px system-ui;padding:40px">This browser cannot draw HDR WebGL2.</p>';
    throw new Error('WebGL2 half float targets are not available');
  }
  const QUAD = `#version 300 es
  out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;
  const HEAD = `#version 300 es
  precision highp float; out vec4 o;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
  `;
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, HEAD + fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {};
    return { p, u: k => loc[k] ?? (loc[k] = gl.getUniformLocation(p, k)) };
  }

  // every star or ember is a soft capsule from a to b
  const pDot = prog(`#version 300 es
  layout(location=0) in vec4 seg; layout(location=1) in vec4 col;
  out vec2 q; out vec3 c; flat out float L; flat out float r;
  void main(){
    vec2 d=seg.zw-seg.xy; L=length(d); vec2 x=L>.001?d/L:vec2(1,0), y=vec2(-x.y,x.x);
    r=col.w; float R=r*2.6; vec2 k=vec2(gl_VertexID&1, gl_VertexID>>1);
    q=vec2(mix(-R,L+R,k.x), mix(-R,R,k.y)); c=col.rgb;
    vec2 p=seg.xy+x*q.x+y*q.y;
    gl_Position=vec4(p.x/${W}.*2.-1., 1.-p.y/${H}.*2.,0,1);
  }`, `in vec2 q; in vec3 c; flat in float L; flat in float r;
  void main(){ float u=L>3.?clamp(q.x/L,0.,1.):1.; float d=length(vec2(q.x-clamp(q.x,0.,L),q.y))/(r*mix(.35,1.,u)); o=vec4(c*exp(-d*d*1.1)*mix(.03,1.,u*u*u),1); }`);

  // our own rain alphabet: Hindi letters and digits mixed with code symbols
  const ABC = [...'०१२३४५६७८९अकगचजतदनपमयरलवसह0123456789{}[]<>()=+*/;:$#&%!?xyzRT~^'].slice(0, 64);
  const atlas = gl.createTexture();
  {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 46px Menlo, Consolas, "Kohinoor Devanagari", "Noto Sans Devanagari", "Nirmala UI", monospace';
    ABC.forEach((ch, i) => g.fillText(ch, (i % 8) * 64 + 32, (i >> 3) * 64 + 34));
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  const FLASH = `uniform vec4 fp[${MAXF}]; uniform vec3 fc[${MAXF}];`;
  const pSky = prog(QUAD, FLASH + `in vec2 uv; uniform sampler2D abc; uniform float t, rain;
  // one layer of falling characters; cells of size s, sped up by v
  vec2 fall(vec2 p, float s, float v, float seed){
    vec2 c=floor(p/vec2(s*.86,s)), f=fract(p/vec2(s*.86,s)); float k=h(vec2(c.x,seed)), T=t+40.;
    float ph=fract(T*v*(.5+.8*k)-c.y/(26.+20.*h(vec2(c.x,seed+3.)))+k*17.);
    float id=floor(h(c+floor(T*(1.+5.*h(c+seed)))*.37+seed)*64.);
    vec2 g=(vec2(mod(id,8.),floor(id/8.))+f)/8.; float a=textureLod(abc,g,log2(64./s)).r;
    return vec2(a*exp(-ph*5.5), a*smoothstep(.035,.0,ph));
  }
  void main(){
    vec2 p=vec2(uv.x*${W}.,(1.-uv.y)*${H}.); float up=1.-p.y/${SEA}.;
    vec3 c=mix(vec3(.004,.004,.004),vec3(.0008,.0008,.0008),smoothstep(0.,.7,up));
    vec2 r1=fall(p,34.,.30,1.), r2=fall(p+9.,22.,.20,2.), r3=fall(p,15.,.13,3.);
    vec2 r=r1*.55+r2*.35+r3*.2;
    vec3 lit=vec3(.06,.07,.065)*rain; float m=fbm(p*.0032+vec2(t*.02,0.));
    for(int i=0;i<${MAXF};i++){ float d=length(p-fp[i].xy)/fp[i].z; vec3 e=fc[i]*fp[i].w;
      c+=e*(.013/(1.+d*d*3.))*(.45+m); lit+=e*.1/(1.+d*d*d*2.2); }        // fireworks light up the rain around them
    c+=lit*r.x+(lit*.9+vec3(.16,.17,.16)*rain)*r.y;
    o=vec4(c,1);
  }`);
  // a star drawn as a character, for 2027
  const pGlyph = prog(`#version 300 es
  layout(location=0) in vec4 seg; layout(location=1) in vec4 col; out vec2 q; out vec3 c;
  void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); q=(vec2(mod(seg.w,8.),floor(seg.w/8.))+k)/8.; c=col.rgb; vec2 p=seg.xy+(k-.5)*seg.z;
    gl_Position=vec4(p.x/${W}.*2.-1.,1.-p.y/${H}.*2.,0,1); }`,
  `in vec2 q; in vec3 c; uniform sampler2D abc; void main(){ o=vec4(c*texture(abc,q).r,1); }`);
  // smoke hangs where the shell broke and is only visible when something lights it
  const pSmoke = prog(`#version 300 es
  layout(location=0) in vec4 seg; layout(location=1) in vec4 col; out vec2 q; out vec3 c; flat out float s;
  void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; c=col.rgb; s=col.w; vec2 p=seg.xy+q*seg.z;
    gl_Position=vec4(p.x/${W}.*2.-1.,1.-p.y/${H}.*2.,0,1); }`,
  `in vec2 q; in vec3 c; flat in float s; uniform float t;
  void main(){ float f=fbm(q*1.8+s*17.+vec2(t*.05,-t*.03)); float d=1.-length(q*(.8+.5*f));
    o=vec4(c*smoothstep(0.,.8,d)*smoothstep(.25,.85,f),1); }`);
  // skyline in front of the fireworks, then everything mirrored in the sea
  const pWorld = prog(QUAD, FLASH + `in vec2 uv; uniform sampler2D a, city; uniform float t;
  vec3 scene(vec2 p){
    vec2 v=p/vec2(${W}.,${H}.); vec3 c=texture(a,vec2(v.x,1.-v.y)).rgb; vec4 b=texture(city,v);
    vec3 amb=vec3(.0004,.0016,.0009);
    for(int i=0;i<${MAXF};i++){ float d=length(p-fp[i].xy)/900.; amb+=fc[i]*fp[i].w*.0065/(1.+d*d*4.); }
    vec3 w=b.a>0.?b.rgb/b.a:vec3(0); float lit=max(w.r,max(w.g,w.b));
    return mix(c, amb*(1.2-b.a*.4)+pow(w,vec3(2.2))*step(.1,lit)*.75, b.a);
  }
  void main(){
    vec2 p=vec2(uv.x*${W}.,(1.-uv.y)*${H}.);
    if(p.y<${SEA}.){ o=vec4(scene(p),1); return; }
    float d=(p.y-${SEA}.)/420., z=1./(d+.045); vec3 c=vec3(0);
    for(int i=0;i<24;i++){
      float f=(float(i)+h(p))/24.;
      float w1=n(vec2(p.x*.010*z*.35, z*5.+t*.8))-.5, w2=n(vec2(p.x*.05, z*16.-t*1.6))-.5;
      vec2 r=vec2(p.x+(w1*60.+w2*10.+(f-.5)*26.)*(.15+d), ${SEA}.-(p.y-${SEA}.)*(1.9+d*1.6)*(.66+.68*f)+w2*18.*d);
      c+=scene(clamp(r,vec2(2.),vec2(${W-2}.,${SEA-2}.)));
    }
    float rip=n(vec2(p.x*.018*z*.4, z*14.+t*1.3));
    c=c/24.*mix(.75,.34,clamp(d,0.,1.))*(.55+.8*rip)+vec3(.0002,.0012,.0007);
    // the crowd stands between us and the sea
    vec4 b=texture(city,p/vec2(${W}.,${H}.)); vec3 w=b.a>0.?b.rgb/b.a:vec3(0); float lit=max(w.r,max(w.g,w.b));
    o=vec4(mix(c, vec3(.0006,.0006,.0012)+pow(w,vec3(2.2))*step(.1,lit)*.6, b.a),1);
  }`);
  const pDown = prog(QUAD, `in vec2 uv; uniform sampler2D a; uniform vec2 px;
  void main(){ vec3 c=texture(a,uv).rgb*.25;
    for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)*2.-1.; c+=texture(a,uv+k*px).rgb*.125+texture(a,uv+vec2(k.x*float(i>>1),k.y*float(1-(i>>1)))*px*2.).rgb*.0625; }
    o=vec4(c,1); }`);
  const pUp = prog(QUAD, `in vec2 uv; uniform sampler2D a; uniform vec2 px; uniform float g;
  void main(){ vec3 c=vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture(a,uv+vec2(x,y)*px*1.3).rgb*float((2-abs(x))*(2-abs(y)))/16.; o=vec4(c*g,1); }`);
  const pFilm = prog(QUAD, `in vec2 uv; uniform sampler2D a, b; uniform float t, dim;
  vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec3 c=texture(a,uv).rgb+texture(b,uv).rgb*.22;
    float l=max(c.r,max(c.g,c.b)); c=mix(c,vec3(l),smoothstep(1.2,9.,l)*.75);   // bright cores clip to white like a phone camera
    c=pow(aces(c*1.15),vec3(1./2.2)); c*=.94+.06*sin(uv.y*${H}.*1.5708); c+=(h(uv*900.+fract(t)*7.)-.5)*.022;
    o=vec4(c*(1.-.25*pow(length(uv-.5)*1.25,3.))*dim,1); }`);

  const target = (w, h) => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const A = target(W * S, H * S), B = target(W * S, H * S);
  const mips = Array.from({ length: 6 }, (_, i) => target(W * S >> (i + 1), H * S >> (i + 1)));

  // our own made-up skyline: far layer, near layer, sea-face lamps. The lamp colours follow the theme (see tint below)
  const city = gl.createTexture();
  const LAMPS = { win: '#2bd45f', hi: '#b9ffd0', lamp: '#35ff74' };
  const paintCity = (p = LAMPS) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const [lo, hi, w0, w1, lit] of [[110, 290, 34, 70, .16], [50, 165, 46, 110, .26]])
      for (let x = -20; x < W;) {
        const w = w0 + r() * (w1 - w0), h = lo + (hi - lo) * r() ** 1.8, y = SEA - h;
        g.fillStyle = '#020204'; g.fillRect(x, y, w + 1, h);
        if (r() > .6) g.fillRect(x + w * .25, y - 14, w * .5, 15);
        if (h > 200) { g.fillRect(x + w / 2 - 1, y - 46, 3, 46); g.fillStyle = '#ff2020'; g.fillRect(x + w / 2 - 2, y - 48, 4, 4); }
        for (let wy = y + 9; wy < SEA - 14; wy += 10) for (let wx = x + 6; wx < x + w - 7; wx += 9)
          if (r() < lit) { g.fillStyle = r() > .25 ? p.win : r() > .3 ? p.hi : '#ff2d2d'; g.globalAlpha = 1; g.fillRect(wx, wy, 4, 5); }
        x += w + (r() > .7 ? r() * 20 : 0);
      }
    g.fillStyle = '#020204'; g.fillRect(0, SEA - 10, W, 10);
    for (let x = 10; x < W; x += 30) { g.fillStyle = p.lamp; g.fillRect(x, SEA - 14, 5, 5); }
    gl.bindTexture(gl.TEXTURE_2D, city);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  paintCity();

  const MAX = 60000, data = new Float32Array(MAX * 8), vbo = gl.createBuffer(), vao = gl.createVertexArray(), none = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
  let count = 0;
  const push = (a, b, c, d, e, f, g, h) => { if (count < MAX) data.set([a, b, c, d, e, f, g, h], count++ * 8); };
  const flush = () => {
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, count * 8));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.bindVertexArray(none); count = 0;
  };
  const to = (T, pr) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.fb : null); gl.viewport(0, 0, T ? T.w : cvs.width, T ? T.h : cvs.height); gl.useProgram(pr.p); };
  const tex = (pr, name, unit, tx) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(pr.u(name), unit); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const fp = new Float32Array(MAXF * 4), fc = new Float32Array(MAXF * 3);

  const render = (shells, t, draw) => {
    // light each shell throws on sky, smoke, buildings
    const live = shells.map(s => ({ s, b: t - s.boom })).filter(f => f.b >= 0 && f.b < f.s.T.life + 1)
      .map(f => ({ ...f, i: (1.1 * Math.exp(-f.b * 7) + Math.exp(-f.b * 2.2 / f.s.T.life) * (1 - f.b / (f.s.T.life + 1))) * f.s.R / 300 }))
      .sort((a, b) => b.i - a.i).slice(0, MAXF);
    fp.fill(0); fc.fill(0);
    for (let i = 0; i < MAXF; i++) fp[i * 4 + 2] = 1;
    live.forEach((f, i) => { fp.set([f.s.x, f.s.y, f.s.R * 1.3, f.i], i * 4); fc.set(f.s.c1, i * 3); });
    const flashes = pr => { gl.uniform4fv(pr.u('fp'), fp); gl.uniform3fv(pr.u('fc'), fc); };

    gl.bindVertexArray(none); gl.disable(gl.BLEND);
    to(A, pSky); flashes(pSky); gl.uniform1f(pSky.u('rain'), t < 0 ? 0.22 : 0.05 + 0.17 * Math.exp(-t * 1.3)); tex(pSky, 'abc', 0, atlas); gl.uniform1f(pSky.u('t'), t); tri();

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pSmoke.p); gl.uniform1f(pSmoke.u('t'), t);
    shells.forEach((s, id) => {
      const b = t - s.boom; if (b < 0.15 || b > 9) return;
      const dens = Math.min(1, b * 1.2) * Math.exp(-b * 0.28) * 0.05;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + id, r = s.R * 0.62 * Math.sqrt(i / 9) * (1 + b * 0.07);
        const x = s.x + Math.cos(a) * r + b * 16, y = s.y + Math.sin(a) * r * 0.9 + b * 5;
        const c = [0.006, 0.006, 0.008];
        for (const f of live) { const d = Math.hypot(x - f.s.x, y - f.s.y) / (f.s.R * 1.2); for (let k = 0; k < 3; k++) c[k] += (f.s.c1[k] * 0.8 + 0.2) * f.i / (1 + d * d * 2.5); }
        push(x, y, s.R * (0.5 + b * 0.05), 0, c[0] * dens, c[1] * dens, c[2] * dens, (id * 9 + i) % 50);
      }
    });
    if (count) flush();

    gl.useProgram(pDot.p);
    const chars = [];
    draw(shells, t, (x0, y0, x1, y1, c, i, r, type) => {
      if (i <= 0.004) return;
      if (type === 'digit') chars.push([x1, y1, 23, Math.floor(Math.abs(Math.sin(chars.length * 91.7 + Math.floor(t * 5 + chars.length * 0.37) * 3.1)) * 63.9), c[0] * i, c[1] * i, c[2] * i, 0]);
      else push(x0, y0, x1, y1, c[0] * i, c[1] * i, c[2] * i, r);
    });
    if (count) flush();
    if (chars.length) { gl.useProgram(pGlyph.p); tex(pGlyph, 'abc', 0, atlas); chars.forEach(a => push(...a)); flush(); }

    gl.disable(gl.BLEND);
    to(B, pWorld); tex(pWorld, 'a', 0, A.tex); tex(pWorld, 'city', 1, city); flashes(pWorld); gl.uniform1f(pWorld.u('t'), t); tri();

    let from = B;
    for (const m of mips) { to(m, pDown); tex(pDown, 'a', 0, from.tex); gl.uniform2f(pDown.u('px'), 1 / from.w, 1 / from.h); tri(); from = m; }
    gl.enable(gl.BLEND);
    for (let i = mips.length - 1; i > 0; i--) { to(mips[i - 1], pUp); tex(pUp, 'a', 0, mips[i].tex); gl.uniform2f(pUp.u('px'), 1 / mips[i].w, 1 / mips[i].h); gl.uniform1f(pUp.u('g'), 0.8); tri(); }
    gl.disable(gl.BLEND);

    to(null, pFilm); tex(pFilm, 'a', 0, B.tex); tex(pFilm, 'b', 1, mips[0].tex);
    gl.uniform1f(pFilm.u('t'), Math.abs(t)); gl.uniform1f(pFilm.u('dim'), 1); tri();
  };
  // recolour the skyline lamps for a theme: { win, hi, lamp } as CSS colours, or null for the original green
  render.tint = p => paintCity(p || LAMPS);
  return render;
})();
