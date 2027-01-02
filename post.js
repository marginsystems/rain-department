import * as T from "three";

export function bodycam(renderer, time, signal) {
  const gl = renderer.getContext();
  const supported = (format) =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? [];
  const color = supported(gl.RGBA16F),
    depth = supported(gl.DEPTH_COMPONENT24);
  const samples =
    [4, 2].find((n) => color.includes(n) && depth.includes(n)) ?? 0;
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    // Depth testing stays multisampled. Post-processing only samples color.
    resolveDepthBuffer: false,
    storeMultisampledDepthBuffer: false,
    samples,
  });
  const halo = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const night = { value: 0 };
  const panic = { value: 0 };
  const wet = { value: 0 };
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new T.PlaneGeometry(2, 2);
  function pass(fragmentShader) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          time,
          signal,
          panic,
          wet,
          night,
          frame: { value: target.texture },
          bloom: { value: halo.texture },
        },
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader:
          "uniform sampler2D frame,bloom;uniform float time,panic,signal,wet,night;varying vec2 v;\n" +
          fragmentShader,
      }),
    );
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  const record = pass(`
  uniform vec2 center, span;
  void main(){
    vec3 c=texture2D(frame,center+(v-.5)*span).rgb;
    float l=dot(c,vec3(.24,.69,.07));
    // Expand a narrow band of shadow detail before the CRT scans it out.
    float y=smoothstep(.06,.36,log(1.+max(0.,l)*580.)*.34);
    gl_FragColor=vec4(vec3(y),1.);
  }`);
  record.material.uniforms.center = { value: new T.Vector2() };
  record.material.uniforms.span = { value: new T.Vector2() };
  const extract = pass(`
 void main(){
 vec3 c=clamp(texture2D(frame,v).rgb,0.,12.);
 if(any(isnan(c))) c=vec3(0.);
 float l=dot(c,vec3(.21,.72,.07));
 gl_FragColor=vec4(c*smoothstep(.13,.85,l),1.);
 }`);
  // Filter the wide halo at its own bandwidth before combining with
  // the full-resolution bodycam image.
  const diffuse = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
  });
  const spread = pass(`
vec3 glow(vec2 uv,float level){
 vec2 d=.39/vec2(textureSize(bloom,int(level)));
 return .25*(textureLod(bloom,uv+d,level).rgb+textureLod(bloom,uv-d,level).rgb+
 textureLod(bloom,uv+vec2(d.x,-d.y),level).rgb+textureLod(bloom,uv+vec2(-d.x,d.y),level).rgb);
}
void main(){
 vec2 uv=v;
 gl_FragColor=vec4(.08*glow(uv,1.)+.13*glow(uv,2.)+.19*glow(uv,3.)+.24*glow(uv,4.)+.23*glow(uv,5.)+.16*glow(uv,6.),1.);
 }`);
  const grade = pass(`
uniform sampler2D veil;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
void main(){
 vec2 q=v*2.-1.;
 float r=dot(q,q);
 vec2 uv=.5+q*(.441+.028*r);
 // Water on the cover glass catches the troffers when the wearer
 // walks into the downpour. Keep the center readable.
 vec2 scale=vec2(textureSize(frame,0));
 // Large drops collect near the edge, slip, and thin out in dry aisles.
 vec2 cell=v*vec2(scale.x/scale.y,1.)*9.;
 vec2 id=floor(cell);
 float seed=hash(id+vec2(19.,63.));
 float phase=fract(time*(.11+.08*seed)+hash(id.yx+3.1));
 float slip=smoothstep(.51,.96,phase);
 vec2 delta=fract(cell)-.5+.24*vec2(cos(seed*42.),sin(seed*32.));
 delta.y+=.2*slip-.07;
 float radius=.028+.066*hash(id+67.);
 vec2 shape=delta*vec2(1.,.88-.23*sin(phase*3.14159))/radius;
 float dist=length(shape);
 float lens=wet*smoothstep(.1,.8,r)*smoothstep(.64,.91,seed)
   *smoothstep(.0,.1,phase)*(1.-smoothstep(.89,1.,phase));
 float bead=lens*(1.-smoothstep(.69,1.14,dist));
 uv+=bead*delta*.083;
 float tear=panic*panic;
 uv.x+=tear*.012*(hash(vec2(floor(v.y*53.),floor(time*25.)))-.5);
 vec2 offset=q*r*(.78+tear*10.)/scale;
 vec3 c=vec3(texture2D(frame,uv+offset).r,texture2D(frame,uv).g,texture2D(frame,uv-offset).b);
 // Highlights pick up actual local radiance rather than glowing in the dark.
 float cap=exp(-8.*abs(dist-.84))*smoothstep(.06,.68,shape.y);
 c*=1.+lens*(1.9*cap-.26*bead);

 c+=texture2D(veil,uv).rgb;
 if(night>.5){
  float l=dot(c,vec3(.24,.69,.07));
  // Compress phosphor highlights but retain separation in the toe.
  float energy=log(1.+max(l,0.)*235.);
  float gain=energy*(.166+.123*smoothstep(.08,1.85,energy));
  vec3 phosphor=mix(vec3(.12,1.,.47),vec3(.64,1.,.81),smoothstep(1.7,6.,energy));
  c=phosphor*gain+vec3(.001,.005,.003);
 }
 c=pow(1.-exp(-max(c,vec3(0.))*1.21),vec3(.49));
 c=mix(c,vec3(dot(c,vec3(.22,.69,.09))),.19);
 c=max(vec3(0.),c-.026)*1.09;
 c*=1.-(.28+.62*tear)*smoothstep(.24,2.,r);
 c+=night*.006*sin(gl_FragCoord.y*2.2);
 float grain=hash(gl_FragCoord.xy+floor(time*32.)*21.)-.5;
 gl_FragColor=vec4((c+grain*(.017+.036*night+.18*tear))*signal,1.);
}`);
  grade.material.uniforms.veil = { value: diffuse.texture };
  return {
    night,
    samples,
    /** Builds every shader of the scene, hidden things too, so that nothing stops the picture later. */
    /** Draws everything once behind the loading screen, also what is still hidden
     *  or out of view, so nothing has to be built in the middle of a scare. */
    prepare(scene, camera) {
      renderer.setRenderTarget(target);
      renderer.compile(scene, camera);
      const hidden = [],
        culled = [];
      scene.traverse((o) => {
        if (!o.visible) hidden.push(o);
        if (o.frustumCulled) culled.push(o);
      });
      for (const o of hidden) o.visible = true;
      for (const o of culled) o.frustumCulled = false;
      this.draw(scene, camera, 0);
      for (const o of hidden) o.visible = false;
      for (const o of culled) o.frustumCulled = true;
    },
    panic,
    resize(w, h) {
      target.setSize(w, h);
      diffuse.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
      halo.setSize(Math.max(64, w >> 1), Math.max(64, h >> 1));
    },
    dispose() {
      target.dispose();
      halo.dispose();
      diffuse.dispose();
    },
    draw(scene, camera, dt, capture) {
      wet.value = T.MathUtils.damp(
        wet.value,
        Math.hypot(camera.position.x, camera.position.z - 0.56) < 1.32 ? 1 : 0,
        0.75,
        dt,
      );
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      if (capture) {
        record.material.uniforms.center.value.copy(capture.center);
        record.material.uniforms.span.value.copy(capture.size);
        renderer.setRenderTarget(capture.target);
        renderer.render(record, flat);
      }
      renderer.setRenderTarget(halo);
      renderer.render(extract, flat);
      renderer.setRenderTarget(diffuse);
      renderer.render(spread, flat);
      renderer.setRenderTarget(null);
      renderer.render(grade, flat);
    },
  };
}
