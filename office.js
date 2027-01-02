import { dialPad, crtGlass } from "./desk-finish.js";
import { REMIX } from "./remix.config.js";
import { archives } from "./records.js";
import { partitionFinishes, partitions } from "./partitions.js";
import { peripherals } from "./peripherals.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function office(scene, mapsBaked, time, flash) {
  let seed = 832;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function canvas(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 12;
    return map;
  }
  function surface(kind) {
    const map = canvas(512, 512, (c) => {
      c.fillStyle = "#ddd";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 55000; i++) {
        let x = rand() * 512,
          y = rand() * 512;
        c.fillStyle = rand() < 0.5 ? "#ffffff70" : "#15100945";
        c.fillRect(x, y, 1 + rand() * 2, kind === 1 ? rand() * 5 : 2);
        if (kind === 2 && i % 50 === 0) {
          c.fillStyle = "#50281560";
          c.fillRect(x, y, 2, rand() * 6);
        }
      }
      if (kind === 2) {
        for (let i = 0; i < 180; i++) {
          const x = rand() * 512,
            y = rand() * 512;
          c.fillStyle = "#39241152";
          c.fillRect(x, y, rand() * 2, rand() * 245);
          c.fillStyle = "#4f240e63";
          c.fillRect(x, y, rand() * 4, rand() * 6);
        }
      }
      if (kind === 1) {
        c.fillStyle = "#0003";
        for (let i = 0; i < 512; i += 3) c.fillRect(0, i, 512, 1);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  const maps = [surface(0), surface(1), surface(2)];
  const mats = new Map(),
    batches = new Map();
  function mat(color, kind = 0) {
    const key = color + ":" + kind;
    if (!mats.has(key))
      mats.set(
        key,
        new T.MeshStandardMaterial({
          color,
          map: maps[kind],
          roughness: kind === 2 ? 0.38 : 0.83,
          metalness: kind === 2 ? 0.24 : 0,
        }),
      );
    return mats.get(key);
  }
  const lit = (color) => new T.MeshBasicMaterial({ color });
  const unit = new T.BoxGeometry(),
    round = new T.SphereGeometry(1, 12, 8),
    rod = new T.CylinderGeometry(1, 1, 1, 14);
  const handset = new T.Group();
  scene.add(handset);
  const swivel = new T.Group();
  swivel.position.set(6.24, 0, 0.92);
  scene.add(swivel);
  let rotating = false;
  let moving = false;
  let ox = 0,
    oz = 0;
  function shape(g, x, y, z, w, h, d, m, ry = 0, rx = 0, rz = 0) {
    if (typeof m === "number") m = mat(m);
    const o = new T.Object3D();
    o.position.set(x + ox, y, z + oz);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz, "YXZ");
    o.updateMatrix();
    if (rotating) {
      const part = new T.Mesh(g, m);
      part.applyMatrix4(o.matrix);
      part.position.sub(swivel.position);
      part.castShadow = part.receiveShadow = true;
      swivel.add(part);
      return;
    }
    if (moving) {
      const mesh = new T.Mesh(g, m);
      mesh.applyMatrix4(o.matrix);
      mesh.position.sub(handset.position);
      mesh.castShadow = mesh.receiveShadow = true;
      handset.add(mesh);
      return;
    }
    const key = g.uuid + m.uuid;
    if (!batches.has(key)) batches.set(key, { g, m, a: [] });
    batches.get(key).a.push(o.matrix);
  }
  const box = (...a) => shape(unit, ...a),
    ball = (...a) => shape(round, ...a),
    tube = (...a) => shape(rod, ...a);
  const bevels = new Map();
  function soft(x, y, z, w, h, d, m, r = 0.02, ...rot) {
    const k = [w, h, d, r].join();
    if (!bevels.has(k)) bevels.set(k, new RoundedBoxGeometry(w, h, d, 1, r));
    shape(bevels.get(k), x, y, z, 1, 1, 1, m, ...rot);
  }
  const black = 0x17191b,
    steel = mat(0x858989, 2),
    ivory = mat(0xc2bfa9, 2),
    navy = mat(REMIX.office.chairColors[1], 1),
    led = lit(0xfe7127);
  const contactPlane = new T.PlaneGeometry(1, 1);
  function bakeSoft(parts) {
    const o = new T.Object3D();
    const geos = parts.map(
      ([x, y, z, w, h, d, r = 0.02, ry = 0, rx = 0, rz = 0]) => {
        const g = new RoundedBoxGeometry(w, h, d, 1, r);
        o.position.set(x, y, z);
        o.rotation.set(rx, ry, rz, "YXZ");
        o.updateMatrix();
        return g.applyMatrix4(o.matrix);
      },
    );
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    return merged;
  }
  function mergeGroup(group) {
    if (!group.children.length) return;
    const parts = new Map();
    for (const child of group.children) {
      const key = child.material.uuid + (child.geometry.index ? ":i" : ":n");
      if (!parts.has(key)) parts.set(key, { m: child.material, geos: [] });
      child.updateMatrix();
      parts
        .get(key)
        .geos.push(child.geometry.clone().applyMatrix4(child.matrix));
    }
    group.clear();
    for (const { m, geos } of parts.values()) {
      const merged = mergeGeometries(geos, false);
      for (const geo of geos) geo.dispose();
      const mesh = new T.Mesh(merged, m);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
    }
  }
  // Monitor case, keyboard base, and phone ivory body/saddle share one station batch.
  const stationIvory = bakeSoft([
    [-0.1, 1.018, -0.186, 0.405, 0.35, 0.38, 0.032],
    [-0.09, 0.776, 0.269, 0.48, 0.032, 0.165, 0.009],
    [-0.59, 0.798, 0.134, 0.257, 0.061, 0.24, 0.011],
    [-0.541, 0.834, 0.134, 0.15, 0.041, 0.234, 0.009, 0, 0.17],
    ...[-1, 1].flatMap((end) => {
      const seat = 0.135 + end * 0.099;
      return [
        [-0.674, 0.834, seat, 0.084, 0.017, 0.064, 0.006],
        ...[-1, 1].map((side) => [
          -0.674 + side * 0.042,
          0.846,
          seat,
          0.009,
          0.034,
          0.051,
          0.004,
        ]),
      ];
    }),
  ]);
  const stationBlack = bakeSoft([
    [-0.1, 1.035, 0.003, 0.377, 0.275, 0.022, 0.01],
    [-0.59, 0.764, 0.134, 0.246, 0.012, 0.229, 0.004],
    ...[-1, 1].map((end) => [
      -0.674,
      0.842,
      0.135 + end * 0.099,
      0.066,
      0.004,
      0.054,
      0.002,
    ]),
  ]);
  const restHandsetIvory = bakeSoft([
    [-0.674, 0.91, 0.135, 0.057, 0.045, 0.265, 0.022],
    ...[-1, 1].map((i) => [
      -0.674,
      0.879,
      0.135 + i * 0.099,
      0.077,
      0.07,
      0.078,
      0.02,
    ]),
  ]);
  const inputDevices = peripherals({
    canvas,
    shape,
    box,
    soft,
    tube,
    ivory,
    black,
  });
  function print(x, y, z, w, h, title, paper = false, angle = 0, wall = false) {
    const map = canvas(384, Math.round((384 * h) / w), (c) => {
      const H = c.canvas.height;
      c.fillStyle = paper
        ? x > 0.6
          ? "#d8d4c7"
          : x > 0
            ? "#c7c1a9"
            : "#d2d5c2"
        : "#172027";
      c.fillRect(0, 0, 384, H);
      c.fillStyle = paper ? "#252521" : "#eee";
      c.font = "bold " + (paper ? 24 : Math.min(70, H * 0.66)) + "px monospace";
      c.textAlign = "center";
      c.fillText(title, 192, paper ? 55 : H * 0.72, 350);
      if (paper) {
        c.font = "11px monospace";
        c.textAlign = "left";
        for (let i = 83; i < H - 25; i += 15) {
          c.fillStyle = i % 45 === 8 ? "#202624" : "#44443b";
          for (let j = 23; j < 334; j += 75) {
            const value = rand(),
              row = rand();
            c.fillText(
              j === 23
                ? "RD-" + Math.floor(1e5 * value)
                : j === 98
                  ? Math.floor(row * 12 + 1) + "/19/26"
                  : j === 173
                    ? ["PENDING", "SEALED", "MISSING"][Math.floor(3 * row)]
                    : j === 248
                      ? Math.floor(value * 5000)
                      : "--",
              j,
              i,
            );
            if (j === 23 && (i - 83) % 90 === 0) c.fillRect(21, i - 12, 341, 1);
          }
        }
        c.fillStyle = "#46352a18";
        c.fillRect(183, 0, 3, H);
        c.fillRect(0, H * 0.55, 384, 2);
        c.fillStyle = "#fbfff939";
        c.fillRect(186, 0, 3, H);
        c.textAlign = "center";
        c.font = "bold 24px monospace";
        c.strokeStyle = "#7d281fb0";
        c.lineWidth = 4;
        c.rotate(-0.18);
        c.strokeRect(99, H * 0.8, 148, 39);
        c.fillStyle = c.strokeStyle;
        c.fillText("REDACTED", 174, H * 0.8 + 28);
      }
    });
    const stock = new T.MeshStandardMaterial({ map });
    box(x, y, z, w, h, 0.004, stock, 0, 0, angle);
    // The aisle-facing holder reuses the interior station plate and material.
    if (!paper && !wall) {
      box(-1.204, 1.64, 0.68, 0.008, 0.119, 0.342, steel);
      box(-1.2095, 1.64, 0.68, w, h, 0.004, stock, -Math.PI / 2);
    }
  }
  const archiveLabel = new T.MeshStandardMaterial({
    map: canvas(384, 112, (c) => {
      c.fillStyle = "#d3cbb4";
      c.fillRect(0, 0, 384, 112);
      c.font = "bold 38px monospace";
      c.fillStyle = "#272728";
      c.fillText("R E C / 07", 33, 53);
      for (let i = 0; i < 90; i++)
        c.fillRect(33 + 3 * i, 66, 1 + Math.sin(i * 99), 22);
    }),
  });
  function cabinet(x, z, n, w) {
    let H = n * 0.319;
    box(x, H / 2, z, w, H, 0.61, steel);
    for (let i = 0; i < n; i++) {
      let y = 0.16 + i * 0.319;
      soft(x, y, z + 0.32, w - 0.012, 0.309, 0.033, ivory, 0.005);
      box(x, y + 0.065, z + 0.343, 0.137, 0.051, 0.014, steel);
      box(x, y + 0.065, z + 0.351, 0.118, 0.036, 0.002, archiveLabel);
      for (let s of [-1, 1])
        box(x + s * 0.084, y - 0.006, z + 0.36, 0.019, 0.024, 0.05, steel);
      tube(x, y - 0.006, z + 0.385, 0.012, 0.18, 0.012, steel, 0, 0, 1.57);
      ball(x - 0.144, y, z + 0.34, 0.013, 0.013, 0.006, black);
    }
  }
  const contact = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvas(128, 128, (c) => {
      const grad = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, "#000f");
      grad.addColorStop(0.56, "#000b");
      grad.addColorStop(1, "#0000");
      c.fillStyle = grad;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  // A film of water breaks up the strip light into beads on vinyl and
  // laminate. The grazing reflection follows the viewer around the desk.
  function wet(m, kind) {
    if (!mapsBaked || ox || oz) return m;
    const film = m.clone();
    film.customProgramCacheKey = () => kind;
    film.roughness = 0.34;
    film.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        time,
        flash,
        grainMap: { value: maps[0] },
      });
      shader.vertexShader =
        "varying vec3 wetPos;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
      #include <project_vertex>
      wetPos=(instanceMatrix*vec4(transformed,1.)).xyz;`,
        );
      shader.fragmentShader =
        "varying vec3 wetPos;uniform float time,flash;uniform sampler2D grainMap;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
      vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
      vec3 V=normalize(cameraPosition-wetPos);
      vec2 coords=wetPos.xz+vec2(.38,1.)*wetPos.y;
      float bead=texture2D(grainMap,coords*1.37).r;
      float streak=texture2D(grainMap,coords*.29+vec2(0.,time*.017)).r;
      float rim=pow(max(1.-abs(dot(N,V)),0.),3.);
      float sparkle=smoothstep(.77,.93,bead)*smoothstep(.53,.9,streak);
      vec3 reflected=reflect(-V,N);
      float skyLight=smoothstep(-.14,.5,reflected.y);
      outgoingLight+=vec3(.63,.81,1.)*(flash+1.)*(.16+skyLight)*(.14*rim+sparkle*.34);
      #include <opaque_fragment>`,
        );
    };
    return film;
  }
  // Spatially interpolate probes for objects, then recover small contact
  // shadows and area-light visibility from the surface-specific bake.
  function receiver(base, key) {
    if (!mapsBaked || ox || oz) return base;
    const m = base.clone(),
      top = key === "desk";
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.baked = { value: mapsBaked[key] };
      Object.assign(shader.uniforms, {
        time,
        flash,
        grainMap: { value: maps[0] },
      });
      shader.vertexShader =
        "varying vec3 localPoint;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
      #include <project_vertex>
      localPoint=(instanceMatrix*vec4(transformed,1.)).xyz;`,
        );
      shader.fragmentShader =
        "varying vec3 localPoint;uniform sampler2D baked,grainMap;uniform float time,flash;\n" +
        shader.fragmentShader.replace(
          "#include <aomap_fragment>",
          `
      #include <aomap_fragment>
      if(${top ? "localPoint.y>.751" : "localPoint.z>-.431"}){
        vec2 xy=${top ? "vec2(localPoint.x/2.29+.5,.5-localPoint.z/.835)" : "vec2(localPoint.x/2.37+.5,localPoint.y*.5)"};
        vec3 irradiance=texture2D(baked,xy).rgb;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*irradiance.b*irradiance.b*flash*vec3(.72,1.26,2.4);
        reflectedLight.directDiffuse*=mix(.09,1.,irradiance.x*irradiance.x);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*irradiance.y*vec3(.14,.18,.23);
        reflectedLight.indirectDiffuse*=irradiance.x;
        ${
          top
            ? `
          vec3 V=normalize(cameraPosition-localPoint);
          float fresnel=.024+.66*pow(max(1.-abs(V.y),0.),4.);
          float film=texture2D(grainMap,localPoint.xz*.71+vec2(0.,time*.028)).r;
          float bead=texture2D(grainMap,localPoint.xz*1.38).r;
          reflectedLight.directSpecular+=vec3(.59,.77,1.)*(1.+flash)*irradiance.x*
            (fresnel*(.08+.56*film)+.38*smoothstep(.81,.93,bead)*film);
        `
            : ""
        }
      }`,
        );
    };
    return m;
  }
  const keys = dialPad(canvas);
  const glass = crtGlass(mat(0x10151d, 2), time, flash);
  const finishes = partitionFinishes(canvas, maps[1]);
  function station(x, z, id) {
    const number = Number(id.slice(1));
    const alternate = (x === -2.86 && z === 0) || [1, 4, 12].includes(number);
    ox = x;
    oz = z;
    if (x || z || !mapsBaked)
      for (const [u, v, w, d] of [
        [-0.59, 0.14, 0.54, 0.44],
        [-0.1, -0.119, 0.77, 0.55],
        [-0.09, 0.264, 0.76, 0.265],
        [0.74, 0.15, 0.61, 0.36],
        [-0.95, -0.09, 0.46, 0.48],
        [0.85, -0.23, 0.52, 0.46],
      ]) {
        shape(
          contactPlane,
          u + (alternate && u < 0.5 && u > -0.8 ? 0.54 : 0),
          0.759,
          v,
          w,
          d,
          1,
          contact,
          0,
          -Math.PI / 2,
        );
      }
    partitions({ box, soft, ball, steel, black, receiver, finishes }, id);
    const dept = number < 5 ? "INTAKE" : number < 10 ? "OPS" : "CLAIMS";
    print(-0.96, 1.913, -0.411, 0.32, 0.097, id + " | " + dept);
    if (number !== 7) {
      const plaque = canvas(512, 128, (c) => {
        c.fillStyle = "#202226";
        c.fillRect(0, 0, 512, 128);
        c.fillStyle = "#e6e2d0";
        c.font = "bold 85px monospace";
        c.fillText(id, 20, 95);
        c.font = "bold 36px monospace";
        c.fillText(dept, 218, 76);
      });
      box(
        0.66,
        1.803,
        -0.527,
        0.73,
        0.18,
        0.012,
        new T.MeshStandardMaterial({ map: plaque }),
        Math.PI,
      );

      const spine = [0x844439, 0x39506a, 0x425a49][number % 3];
      // Distinct aisle-facing bulletin boards, hanging files and routing stripes.
      box(0, 1.805, -0.502, 2.33, 0.138, 0.016, spine);
      if (number % 3 === 0) {
        soft(0, 1.27, -0.525, 1.56, 0.78, 0.042, steel, 0.014);
        box(0, 1.27, -0.551, 1.5, 0.72, 0.018, 0x805c3c);
        for (let j = -2; j <= 2; j++) {
          const y = 1.27 + 0.123 * Math.sin(j * 4 + number);
          box(
            0.257 * j,
            y,
            -0.566,
            0.222,
            0.332,
            0.006,
            j === 1 ? 0xcabe8a : ivory,
            0,
            0,
            0.17 * Math.sin(j * 9),
          );
          ball(0.257 * j, y + 0.126, -0.573, 0.013, 0.013, 0.013, spine);
          for (let k = 0; k < 7; k++)
            box(
              0.257 * j,
              y + 0.081 - k * 0.026,
              -0.571,
              0.136,
              0.006,
              0.002,
              steel,
            );
        }
      } else if (number % 3 === 1) {
        for (let j = 0; j < 3; j++) {
          box(-0.58, 1.04 + j * 0.19, -0.54, 0.42, 0.22, 0.095, black);
          box(-0.58, 1.102 + j * 0.19, -0.563, 0.37, 0.2, 0.032, ivory);
          box(-0.58, 1.04 + j * 0.19, -0.597, 0.415, 0.132, 0.008, steel);
        }
      } else {
        for (let j = 0; j < 4; j++)
          box(0.72 - j * 0.106, 1.18, -0.504, 0.035, 1.04, 0.017, spine);
      }
      if (number % 2 === 0) {
        box(-1.009, 1.51, 0.078, 0.264, 0.038, 0.903, steel);
        for (let k = 0; k < 4 + (number % 4); k++) {
          const zz = -0.29 + k * 0.103;
          box(-1.015, 1.673, zz, 0.212, 0.287, 0.094, k % 2 ? spine : black);
          box(-0.907, 1.68, zz, 0.006, 0.135, 0.048, ivory);
        }
      }
    }
    for (let i of [-3, -2, 1, 2, 3]) {
      if (number !== 7 && (number + i) % 3 === 0) continue;
      let px = i * 0.29 + rand() * 0.062,
        py = 1.54 + rand() * 0.18 + (i === -2 || i === 3 ? 0.062 : 0);
      print(
        px,
        py,
        -0.406,
        i === -2 || i === 3 ? 0.136 : i === 1 ? 0.19 : 0.214,
        i === -2 || i === 3 ? 0.202 : 0.3,
        ["INTERNAL", "INCIDENT LOG", "TRANSFER"][Math.floor(rand() * 3)],
        true,
        rand() * 0.29 - 0.145,
      );
      ball(
        px,
        py + (i === -2 || i === 3 ? 0.083 : 0.126),
        -0.394,
        0.01,
        0.01,
        0.009,
        0x752917,
      );
    }
    soft(
      0,
      0.726,
      0,
      2.29,
      0.064,
      0.835,
      receiver(mat(REMIX.office.deskColor, 2), "desk"),
      0.012,
    );
    cabinet(-0.885, 0.015, 2, 0.466);
    box(0.99, 0.35, 0, 0.063, 0.7, 0.74, steel);
    if (alternate) ox += 0.54;
    // swivel base, case, inset CRT glass
    tube(-0.1, 0.79, -0.109, 0.164, 0.065, 0.164, ivory);
    shape(stationIvory, 0, 0, 0, 1, 1, 1, ivory);
    shape(stationBlack, 0, 0, 0, 1, 1, 1, black);
    soft(-0.1, 1.035, 0.014, 0.353, 0.251, 0.017, number === 7 ? glass : mat(0x10151d, 2), 0.008);
    for (let j = 0; j < 5; j++)
      box(0.013 + j * 0.013, 0.884, 0.008, 0.009, 0.012, 0.009, steel);
    box(0.072, 0.885, 0.011, 0.009, 0.005, 0.006, led);
    for (let j = 0; j < 12; j++)
      box(-0.298, 1.076, -0.105 - j * 0.014, 0.011, 0.097, 0.005, black);
    inputDevices(alternate);
    ox = x;
    for (let i = 0; i < 4; i++) {
      box(0.924 - i * 0.064, 0.92, -0.238, 0.06, 0.32, 0.249, black);
      box(0.924 - i * 0.064, 0.944, -0.111, 0.04, 0.155, 0.006, 0xd5cbbb);
      box(0.924 - i * 0.064, 0.876, -0.105, 0.03, 0.009, 0.005, steel);
    }
    for (let i = 0; i < 8; i++)
      box(
        0.737,
        0.765 + 0.008 * i,
        0.155,
        0.31,
        0.007,
        0.214,
        i % 3 ? 0xd0cec1 : 0x826543,
        rand() * 0.19,
      );
    if (alternate) ox += 0.54;
    // phone
    // Plinth, body, tilted dial deck, and saddle are baked into stationIvory/stationBlack.
    soft(-0.674, 0.829, 0.135, 0.061, 0.006, 0.108, 0x363733, 0.003);
    for (const end of [-1, 1])
      box(-0.674, 0.838, 0.135 + end * 0.038, 0.036, 0.014, 0.012, black);
    for (let j = 0; j < 6; j++)
      box(
        -0.48,
        0.868 - j * 0.0017,
        0.06 + j * 0.01,
        0.012,
        0.004,
        0.003,
        black,
      );

    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        box(
          -0.578 + j * 0.034,
          0.864 - i * 0.005,
          0.095 + i * 0.034,
          0.028,
          0.013,
          0.026,
          keys,
        );
    moving = !!mapsBaked && !x && !z;
    if (moving) {
      handset.position.set(-0.674, 0.91, 0.135);
      soft(-0.674, 0.91, 0.135, 0.057, 0.045, 0.265, ivory, 0.022);
      for (let i of [-1, 1])
        soft(-0.674, 0.879, 0.135 + i * 0.099, 0.077, 0.07, 0.078, ivory, 0.02);
      for (let k = 0; k < 8; k++)
        box(-0.69 + k * 0.005, 0.934, 0.057, 0.002, 0.001, 0.024, black);
      for (const sign of [-1, 1]) {
        const center = 0.135 + sign * 0.099;
        soft(-0.674, 0.858, center, 0.076, 0.032, 0.077, 0x555951, 0.015);
        for (let j = 0; j < 12; j++)
          tube(
            -0.674 + 0.02 * Math.sin(j * 0.524),
            0.842,
            center + 0.02 * Math.cos(j * 0.524),
            0.002,
            0.003,
            0.002,
            black,
          );
      }
      moving = false;
    } else {
      shape(restHandsetIvory, 0, 0, 0, 1, 1, 1, ivory);
      for (let i = 0; i < 27; i++) {
        const a = i / 26;
        ball(
          -0.686 - 0.074 * Math.sin(a * 3.14),
          0.904 - 0.131 * Math.sin(a * 2.05),
          0.029 - 0.22 * a,
          0.013,
          0.009,
          0.008,
          black,
        );
      }
    }
    ox = x;
    for (let i = 0; i < 18; i++)
      box(
        -0.958,
        0.764 + i * 0.005,
        -0.095,
        0.253,
        0.004,
        0.31,
        i % 5 ? 0xc7c3a8 : black,
        rand() * 0.12,
      );
    if (!x && !z) {
      const cords = [
        [
          [
            [0.28, 0.78, 0.19],
            [0.33, 0.765, 0.11],
            [0.38, 0.763, 0.02],
            [0.23, 0.763, -0.096],
            [0.13, 0.763, -0.12],
            [0.08, 0.825, -0.22],
          ],
          0.0034,
        ],
        [
          [
            [-0.13, 0.779, 0.19],
            [-0.24, 0.769, 0.14],
            [-0.39, 0.765, 0.12],
            [-0.407, 0.77, -0.1],
            [-0.28, 0.79, -0.32],
          ],
          0.0043,
        ],
        [
          [
            [0.79, 0.19, -0.32],
            [0.54, 0.028, -0.09],
            [0.22, 0.01, -0.13],
            [-0.12, 0.008, 0.18],
            [-0.44, 0.01, 0.07],
            [-0.46, 0.65, -0.22],
          ],
          0.009,
        ],
      ].map(
        ([points, r]) =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
            48,
            r,
            8,
            false,
          ),
      );
      shape(mergeGeometries(cords, false), 0, 0, 0, 1, 1, 1, black);
      for (const c of cords) c.dispose();
      // Pen, rubber grip, speaker vents and a stepped seam under the case.
      tube(-0.512, 0.767, 0.34, 0.006, 0.146, 0.006, 0x202428, 0, -0.11, 1.57);
      tube(-0.589, 0.767, 0.34, 0.005, 0.017, 0.005, steel, 0, -0.11, 1.57);
      for (let k = 0; k < 11; k++)
        box(-0.23 + k * 0.006, 0.882, 0.006, 0.003, 0.016, 0.006, black);
      if (!mapsBaked)
        for (let k = 0; k < 8; k++)
          box(-0.69 + k * 0.005, 0.934, 0.057, 0.002, 0.001, 0.024, black);
      box(-0.1, 0.863, -0.122, 0.35, 0.009, 0.25, black);
      box(-0.092, 0.883, 0.009, 0.061, 0.016, 0.005, steel);
      for (let i = 0; i < 4; i++) {
        const x = 0.924 - i * 0.064;
        ball(x, 0.815, -0.111, 0.011, 0.011, 0.005, steel);
        ball(x, 0.815, -0.106, 0.008, 0.008, 0.002, black);
        for (let k = 0; k < 4; k++)
          box(x, 0.994 - 0.009 * k, -0.107, 0.027, 0.002, 0.002, black);
      }
    }
    // chair
    const cx = 0.52,
      cz = 0.92;
    tube(cx, 0.243, cz, 0.036, 0.38, 0.036, black);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      box(
        cx + 0.15 * Math.sin(a),
        0.105,
        cz + 0.15 * Math.cos(a),
        0.04,
        0.045,
        0.33,
        black,
        a,
        0.13,
      );
      ball(
        cx + 0.298 * Math.sin(a),
        0.041,
        cz + 0.298 * Math.cos(a),
        0.035,
        0.04,
        0.04,
        black,
      );
    }
    const yaw = [
      -0.54, 0.24, -0.16, 0.68, -0.32, 0.59, 0, 1.03, 0, -0.27, 0.21, -0.53,
      0.63, -0.11, 0.44,
    ][number];
    const vinyl = wet(
      [
        mat(REMIX.office.chairColors[0], 1),
        navy,
        mat(REMIX.office.chairColors[2], 1),
        mat(REMIX.office.chairColors[3], 1),
      ][number === 7 ? 1 : number % 4],
      "vinyl",
    );
    const chair = (u, y, v, w, h, d, m, r = 0.012, tilt = 0) =>
      soft(
        cx + u * Math.cos(yaw) + v * Math.sin(yaw),
        y,
        cz + v * Math.cos(yaw) - u * Math.sin(yaw),
        w,
        h,
        d,
        m,
        r,
        yaw,
        tilt,
      );
    rotating = number === 9;
    chair(0, 0.472, 0, 0.49, 0.102, 0.47, vinyl, 0.048);
    const tall = number % 3 === 0 && number !== 6;
    chair(
      0,
      tall ? 0.865 : 0.783,
      0.247,
      0.482,
      tall ? 0.675 : 0.505,
      0.111,
      vinyl,
      0.055,
      0.13,
    );
    chair(0, 0.614, 0.312, 0.075, 0.39, 0.049, black);
    if (tall) chair(0, 1.193, 0.268, 0.332, 0.147, 0.124, vinyl, 0.046);
    if (number % 2 === 0 && number !== 8 && number !== 6)
      for (const side of [-1, 1]) {
        chair(side * 0.262, 0.561, 0, 0.034, 0.213, 0.058, steel);
        chair(side * 0.262, 0.675, 0, 0.072, 0.046, 0.329, black, 0.019);
      }
    if (number % 4 === 1)
      for (const y of [0.713, 0.782, 0.851])
        chair(0, y, 0.305, 0.407, 0.016, 0.023, black, 0.006);
    rotating = false;
  }
  for (let z of [0, -3.7, 5.6])
    for (let i = -2; i <= 2; i++)
      station(i * 2.86, z, "D" + (7 + i + (z === 0 ? 0 : z > 0 ? 5 : -5)));
  ox = oz = 0;
  mergeGroup(handset);
  mergeGroup(swivel);
  archives({
    box,
    soft,
    tube,
    steel,
    black,
    ivory,
    mat,
    sign: (...args) => print(...args, false, 0, true),
  });
  const folder = new T.Mesh(
    new RoundedBoxGeometry(0.398, 0.042, 0.286, 1, 0.006),
    mat(REMIX.office.folderColor, 1),
  );
  folder.position.set(0, 1.047, -7.284);
  folder.rotation.y = -0.11;
  const stamp = canvas(512, 320, (c) => {
    c.fillStyle = "#e5dcbf";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = "#222526";
    c.fillRect(0, 0, 512, 62);
    c.fillStyle = "#f4ecd4";
    c.font = "bold 32px monospace";
    c.fillText("RECORDS    /    D8", 24, 42);
    c.fillStyle = "#242122";
    c.font = "bold 98px monospace";
    c.fillText("0614", 24, 174);
    c.font = "bold 27px monospace";
    c.fillText("INCIDENT    01:27:05", 24, 221);
    for (let i = 0; i < 70; i++) c.fillRect(24 + 5 * i, 240, 1 + (i % 4), 46);
    c.fillStyle = "#852c22";
    c.fillRect(417, 67, 83, 253);
  });
  const tab = new T.Mesh(
    new T.PlaneGeometry(0.23, 0.144),
    new T.MeshStandardMaterial({ map: stamp }),
  );
  tab.position.set(-0.044, 0.0215, 0.017);
  tab.rotation.x = -Math.PI / 2;
  tab.matrixAutoUpdate = false;
  tab.updateMatrix();
  folder.add(tab);
  scene.add(folder);
  for (const x of [-2.4, -1.78, 1.78, 2.4]) cabinet(x, 3.44, 5, 0.61);
  cabinet(1.45, 0.008, 5, 0.435);
  for (let i = 0; i < 3; i++)
    box(
      1.45,
      1.62 + i * 0.039,
      0,
      0.335,
      0.038,
      0.381,
      i % 2 ? black : 0xbeb795,
      i * 0.11,
    );
  for (let s of [-1, 1]) {
    box(0, 2, s * 8, 17, 4, 0.14, REMIX.office.wallColor);
    box(s * 8, 2, 0, 0.14, 4, 16, REMIX.office.sideWallColor);
    for (let z = -7; z < 8; z += 2) {
      box(s * 7.91, 2, z, 0.05, 1.95, 1.85, black);
      for (let j = 0; j < 23; j++)
        box(
          s * 7.87,
          1.06 + j * 0.084,
          z,
          0.08,
          0.024,
          1.84,
          steel,
          0,
          0,
          0.43,
        );
    }
  }
  const circuit = [];
  // Bounce around the diffuser and rolled edge of the fixture.
  const spill = new T.PointLight(0xdaefff, 0.58, 1.7);
  spill.position.set(-2.5, 3.48, -1.62);
  spill.matrixAutoUpdate = false;
  spill.updateMatrix();
  if (mapsBaked) {
    scene.add(spill);
    const bounce = new T.PointLight(0xe1eef2, 2.37, 3.36);
    bounce.position.set(-2.48, 1.96, 0.87);
    bounce.matrixAutoUpdate = false;
    bounce.updateMatrix();
    scene.add(bounce);
    const edge = new T.PointLight(0xffdfbd, 0.93, 2.85);
    edge.position.set(1.7, 1.53, 1.81);
    edge.matrixAutoUpdate = false;
    edge.updateMatrix();
    scene.add(edge);
    circuit.push(spill, bounce, edge);
  }
  const glow = lit(new T.Color(2.7, 2.95, 3.3));
  // Integrate the louvres over each pixel even at grazing angles.
  glow.map = canvas(512, 320, (c) => {
    c.fillStyle = "#e5f0f7";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = "#2b3339";
    for (let i = 0; i <= 320; i += 40) c.fillRect(0, i - 5, 512, 10);
    for (let i = 0; i <= 512; i += 128) c.fillRect(i - 3, 0, 6, 320);
    c.fillStyle = "#17242b88";
    for (let i = 0; i <= 320; i += 40) c.fillRect(0, i + 5, 512, 5);
  });
  circuit.push(glow);
  const fixtures = [];
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) {
      box(i + 0.5, 3.87, j + 0.5, 0.993, 0.08, 0.993, 0x777975);
      if (i % 4 === -3 || (i % 4 === 2 && j !== 0))
        if (j % 4 === 0) {
          let x = i + 0.5,
            z = j + (i === -3 && j === 0 ? -1.62 : 0.5);
          box(x, 3.8, z, 0.85, 0.06, 0.55, steel);
          const on =
            (i === -3 && j === 0) ||
            j === 4 ||
            (j === -4 && i === -7) ||
            (i === -3 && j === -8);
          const near = Math.abs(x) < 3 && Math.abs(z) < 5;
          const bulb = on ? (near ? glow.clone() : glow) : mat(0x262d34);
          if (on && near) circuit.push(bulb);
          box(x, 3.765, z, 0.8, 0.02, 0.5, bulb);
          box(x, 3.74, z, 0.816, 0.05, 0.012, steel);
          const light = new T.PointLight(
            REMIX.office.lampColor,
            j === 0 ? 3.6 : 0.52,
            5,
          );
          light.position.set(x, 3.5, z);
          light.matrixAutoUpdate = false;
          light.updateMatrix();
          if ((!mapsBaked || on) && near) {
            scene.add(light);
            circuit.push(light);
            if (on) fixtures.push({ bulb, light, color: bulb.color.clone() });
          }
        }
    }
  const lowCount = new Map();
  for (const [key, { g, m, a }] of batches) {
    if (
      a.length <= 5 &&
      !g.index &&
      m.isMeshStandardMaterial &&
      m.onBeforeCompile === T.Material.prototype.onBeforeCompile
    ) {
      if (!lowCount.has(m.uuid)) lowCount.set(m.uuid, []);
      lowCount.get(m.uuid).push(key);
    }
  }
  const identity = new T.Matrix4();
  for (const keysToMerge of lowCount.values()) {
    if (keysToMerge.length < 2) continue;
    const geos = [];
    let material;
    for (const key of keysToMerge) {
      const { g, m, a } = batches.get(key);
      material = m;
      for (const matrix of a) geos.push(g.clone().applyMatrix4(matrix));
      batches.delete(key);
    }
    const merged = mergeGeometries(geos, false);
    for (const geo of geos) geo.dispose();
    batches.set("merged:" + material.uuid, {
      g: merged,
      m: material,
      a: [identity],
    });
  }
  for (const { g, m, a } of batches.values()) {
    const mesh = new T.InstancedMesh(g, m, a.length);
    a.forEach((v, i) => mesh.setMatrixAt(i, v));
    mesh.castShadow = mesh.receiveShadow = !m.isMeshBasicMaterial;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
  }
  const full = circuit.map((item) =>
    item.isLight ? item.intensity : item.color.clone(),
  );
  function restorePower() {
    circuit.forEach((item, i) => {
      if (item.isLight) item.intensity = full[i];
      else item.color.copy(full[i]);
    });
  }
  function cutPower() {
    for (const item of circuit) {
      if (item.isLight) item.intensity = 0;
      else item.color.setHex(0x11161a);
    }
  }
  return { fixtures, handset, cutPower, restorePower, swivel, folder };
}
