import * as T from "three";

// One atlas shared by all the phones. Each station instances its twelve
// caps in row-major order. Only the top face carries a legend.
export function dialPad(canvas) {
  const map = canvas(1024, 1024, (ctx) => {
    ctx.fillStyle = "#191b1b";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const letters = [
      "",
      "ABC",
      "DEF",
      "GHI",
      "JKL",
      "MNO",
      "PRS",
      "TUV",
      "WXY",
      "",
      "OPER",
      "",
    ];
    for (let i = 0; i < 12; i++) {
      const x = (i % 3) * 256 + 128;
      const y = Math.floor(i / 3) * 256;
      ctx.fillStyle = i === 9 || i === 11 ? "#baab8b" : "#e3dfcf";
      ctx.font = "bold 128px Arial";
      ctx.fillText("123456789*0#"[i], x, y + (letters[i] ? 108 : 138));
      ctx.font = "bold 36px Arial";
      ctx.fillText(letters[i], x, y + 187);
    }
  });
  map.anisotropy = 16;
  const caps = new T.MeshStandardMaterial({ map, roughness: 0.54 });
  caps.customProgramCacheKey = () => "keypad-v1";
  caps.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
       int cap = gl_InstanceID % 12;
       vMapUv = normal.y>.5 ? (uv+vec2(float(cap%3),float(3-cap/3)))*.25 : vec2(.875,.875);`,
    );
  };
  return caps;
}

// The tube curves under the bezel. Simulate its surface normal on the
// existing inset so the flash and archive images stay flush with the glass.
export function crtGlass(base, time, flash) {
  const glass = base.clone();
  glass.roughness = 0.24;
  glass.metalness = 0;
  glass.customProgramCacheKey = () => "d7-wet-glass";
  glass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { time, flash });
    shader.vertexShader =
      "varying vec3 screenPt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n screenPt=position;",
      );
    shader.fragmentShader =
      "varying vec3 screenPt;uniform float time, flash;\n" +
      shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      vec2 pane=screenPt.xy;
      float face=smoothstep(.006,.008,screenPt.z);
      // Each track beads, pauses, then slides down the tube.
      vec2 grid=pane*vec2(87.,18.);
      float column=fract(sin(floor(grid.x)*37.11)*1621.);
      grid.y+=column*4.+time*(.45+column*.85);
      vec2 bead=fract(grid)-.5;
      bead.x+=.12*sin(22.*column+pane.y*48.);
      bead.y*=3.7;
      float radius=length(bead);
      float mask=(1.-smoothstep(.135,.23,radius))*smoothstep(.33,.91,column);
      mask*=1.-smoothstep(.04,.23,fwidth(grid.x));
      vec2 curve=pane*1.26+bead*mask*2.2;
      normal=normalize(normal+mat3(viewMatrix)*vec3(curve*face,0.));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 bounceDir=reflect(-normalize(vViewPosition),normal);
      vec3 roomDir=(vec4(bounceDir,0.)*viewMatrix).xyz;
      float line=exp(-abs(roomDir.y-.24)*16.)*smoothstep(.55,.96,roomDir.z);
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
      outgoingLight+=vec3(.50,.74,.90)*face*(.008*line+.016*rim+.032*mask)*(1.+flash*3.);
      #include <opaque_fragment>`,
        );
  };
  return glass;
}
