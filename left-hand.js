import * as T from "three";

// Receiver coordinates. Fingers reach along +X with the index and thumb on +Z.
export function leftHand(glove, leather) {
  const sides = 16;
  // Sweep elliptical sections through the wrist, knuckles and each bent digit.
  function surface(n) {
    const g = new T.BufferGeometry(),
      pos = new T.Float32BufferAttribute(new Float32Array(n * sides * 3), 3),
      idx = [];
    for (let i = 1; i < n; i++)
      for (let j = 0; j < sides; j++) {
        const a = (i - 1) * sides + j,
          b = (i - 1) * sides + ((j + 1) % sides);
        idx.push(a, b, a + sides, b, b + sides, a + sides);
      }
    g.setAttribute("position", pos);
    g.setIndex(idx);
    const uv = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < sides; j++) uv.push(j / sides, i / (n - 1));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const mesh = new T.Mesh(g, leather);
    mesh.castShadow = mesh.receiveShadow = true;
    glove.add(mesh);
    return (sections) => {
      sections.forEach(([x, y, z, r, d, angle = 0], i) => {
        for (let j = 0; j < sides; j++) {
          const a = (j * 2 * Math.PI) / sides,
            h = r * Math.cos(a);
          pos.setXYZ(
            i * sides + j,
            (x - h * Math.sin(angle)) * 0.001,
            (y + h * Math.cos(angle)) * 0.001,
            (z + d * Math.sin(a)) * 0.001,
          );
        }
      });
      pos.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    };
  }
  surface(8)([
    [-103, 32, 53, 1, 1],
    [-94, 34, 46, 25, 32],
    [-76, 39, 32, 24, 35],
    [-56, 41, 19, 22, 40],
    [-35, 42, 9, 22, 46],
    [-12, 41, 2, 19, 47],
    [5, 39, 0, 16, 44],
    [16, 42, 0, 1, 33],
  ]);
  const fingers = Array.from({ length: 4 }, () => surface(12));
  const thumb = surface(7);
  // Raised leather gussets over the four metacarpals.
  const trim = leather.clone();
  trim.color.multiplyScalar(0.68);
  for (let i = 0; i < 4; i++) {
    const pad = new T.Mesh(new T.SphereGeometry(1, 20, 12), trim);
    pad.scale.set(0.023, 0.005, 0.009);
    pad.position.set(-0.012, [0.056, 0.059, 0.06, 0.057][i], (i - 1.5) * 0.021);
    pad.rotation.z = -0.105;
    glove.add(pad);
  }
  let lastGrip;
  return (grip) => {
    if (lastGrip === grip) return;
    lastGrip = grip;
    fingers.forEach((draw, i) => {
      const z = (i - 1.5) * 22,
        r = [9, 10.5, 11, 10][i];
      let x = 3,
        y = [36, 39, 40, 38][i];
      const rings = [
        [x - 12, y, z, 14, r],
        [x, y, z, 14, r + 1],
      ];
      function bend(length, a, b, thickness) {
        const close = T.MathUtils.smoothstep(grip, i * 0.045, 0.86 + i * 0.045);
        const angle = T.MathUtils.lerp(a - 0.047 * (3 - i), b, close);
        x += length * Math.cos(angle);
        y += length * Math.sin(angle);
        rings.push([
          x,
          y,
          z + z * 0.004 * x * (1 - grip),
          thickness,
          (r * thickness) / 11,
          angle,
        ]);
      }
      bend(17, -0.06, -0.115, 11);
      bend(10, -0.12, -0.42, 10);
      bend(8, -0.22, -0.89, 11);
      bend(10, -0.32, -1.34, 10);
      bend(13, -0.41, -1.54, 9);
      bend(9, -0.52, -1.69, 9);
      bend([12, 17, 19, 16][i], -0.68, -2.09, 8);
      bend(4, -0.74, -2.38, 7);
      bend(3, -0.78, -2.56, 5);
      bend(2, -0.83, -2.63, 0);
      draw(rings);
    });
    const s = 1 - grip;
    thumb([
      [-73, 39, 40, 8, 8],
      [-56, 35, 44, 17, 16, -0.65],
      [-44, 21, 43 + 6 * s, 15, 14, -1.1],
      [-41, 6 + 5 * s, 40 + 10 * s, 12, 13, -1.4],
      [-39, -8 + 11 * s, 34 + 14 * s, 12, 12, -1.22],
      [-29, -21 + 17 * s, 27 + 18 * s, 11, 10, -0.65],
      [-19, -26 + 22 * s, 21 + 22 * s, 1, 1, -0.24],
    ]);
  };
}
