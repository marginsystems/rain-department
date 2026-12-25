import * as T from "three";

export function bodycam(renderer, time, signal) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    // Depth testing stays multisampled. Post-processing only samples color.
    resolveDepthBuffer: false,
    storeMultisampledDepthBuffer: false,
    samples: Math.min(4, renderer.capabilities.maxSamples),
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
    return new T.Mesh(
      geometry,
      new T.ShaderMaterial({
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
  }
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
 vec2 cell=v*vec2(scale.x/scale.y,1.)*13.;
 vec2 id=floor(cell);
 float seed=hash(id);
 vec2 delta=fract(cell)-.5+.27*vec2(cos(seed*42.),sin(seed*32.));
 delta.y+=.12*sin(time*.91+seed*18.);
 float dist=length(delta*vec2(1.,.87));
 float lens=wet*smoothstep(.07,.65,r)*smoothstep(.63,.99,seed);
 float bead=lens*(1.-smoothstep(.065,.12,dist));
 uv+=bead*delta*.08;
 float tear=panic*panic;
 uv.x+=tear*.012*(hash(vec2(floor(v.y*53.),floor(time*25.)))-.5);
 vec2 offset=q*r*(.78+tear*10.)/scale;
 vec3 c=vec3(texture2D(frame,uv+offset).r,texture2D(frame,uv).g,texture2D(frame,uv-offset).b);
 c+=.031*lens*exp(-abs(dist-.092)*77.)*smoothstep(.01,.061,delta.y);
 c+=texture2D(veil,uv).rgb;
 if(night>.5){
  float l=dot(c,vec3(.24,.69,.07));
  float gain=log(1.+max(l,0.)*540.)*.38;
  c=vec3(.26,1.,.51)*gain+vec3(.006,.022,.011);
 }
 c=pow(1.-exp(-max(c,vec3(0.))*1.21),vec3(.49));
 c=mix(c,vec3(dot(c,vec3(.22,.69,.09))),.19);
 c=max(vec3(0.),c-.026)*1.09;
 c*=1.-(.28+.62*tear)*smoothstep(.24,2.,r);
 c+=night*.013*sin(gl_FragCoord.y*2.2);
 float grain=hash(gl_FragCoord.xy+floor(time*32.)*21.)-.5;
 gl_FragColor=vec4((c+grain*(.018+.048*night+.18*tear))*signal,1.);
}`);
  grade.material.uniforms.veil = { value: diffuse.texture };
  return {
    night,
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
    draw(scene, camera, dt) {
      wet.value = T.MathUtils.damp(
        wet.value,
        Math.hypot(camera.position.x, camera.position.z - 0.56) < 1.32
          ? 1
          : 0.13,
        0.75,
        dt,
      );
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(halo);
      renderer.render(extract, flat);
      renderer.setRenderTarget(diffuse);
      renderer.render(spread, flat);
      renderer.setRenderTarget(null);
      renderer.render(grade, flat);
    },
  };
}
