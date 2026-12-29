import * as T from "three";
import { pedestrian, type Encounter, type Weather } from "./routes";
type Pose = {
  x: number;
  seconds: number;
  distance: number;
  aid: number;
  heading: number;
  pitch: number;
};
export function streetScene(
  host: HTMLDivElement,
  events: Encounter[],
  lost: () => void,
  weather: Weather,
) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  const scene = new T.Scene(),
    sky =
      weather === "Clear" ? 0xb3ddf8 : weather === "Rain" ? 0x8194ad : 0xd9e1eb;
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(
    sky,
    weather === "Fog" ? 2 : 12,
    weather === "Fog" ? 18 : weather === "Clear" ? 54 : 34,
  );
  const rig = new T.Group(),
    camera = new T.PerspectiveCamera(75, 1, 0.025, 90);
  rig.add(camera);
  scene.add(rig);
  scene.add(new T.HemisphereLight(0xfffaf0, 0xb5c4d6, 2.1));
  const sunlight = new T.DirectionalLight(
    0xffe6be,
    weather === "Clear" ? 2.1 : 1.15,
  );
  sunlight.position.set(-6, 12, 5);
  scene.add(sunlight);
  const cube = new T.BoxGeometry(),
    crown = new T.IcosahedronGeometry(1, 0),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 12),
    ball = new T.SphereGeometry(0.5, 12, 8);
  const material = new T.MeshStandardMaterial({
    roughness: 0.89,
    flatShading: true,
  });
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: T.Color }[]
  >();
  const temp = new T.Object3D();
  function place(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    geo: T.BufferGeometry = cube,
    tilt = 0,
  ) {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(0, 0, tilt);
    temp.updateMatrix();
    const batch = batches.get(geo) ?? [];
    batch.push({ matrix: temp.matrix.clone(), color: new T.Color(color) });
    batches.set(geo, batch);
  }
  // Distances are world metres. The driver is the shared route clock.
  const asphalt = 0x465366,
    navy = 0x233145,
    white = 0xf2eee3,
    grass = 0x7ca26c;
  place(0, -0.17, -53, 160, 0.12, 190, grass);
  place(-6.3, -0.08, -53, 7, 0.13, 150, asphalt);
  place(
    0,
    -0.06,
    -53,
    5.6,
    0.12,
    150,
    weather === "Snow" ? 0xe6ecf2 : weather === "Rain" ? 0x929cab : 0xcec4af,
  );
  for (let i = 0; i < 36; i++) {
    const z = 8 - i * 4;
    place(-6.3, 0.001, z, 0.095, 0.01, 2, white);
    place(-2.7, 0.04, z, 0.2, 0.08, 3.98, white);
    place(0, 0.002, z, 5.6, 0.003, 0.022, 0x948f88);
    place(0, 0.002, z - 2, 5.6, 0.003, 0.022, 0x948f88);
    for (let j = 0; j < 4; j++)
      place(-0.85 + j * 0.075, 0.009, z, 0.04, 0.019, 3.96, 0xe9a33c);
  }
  const facades = [0xcb7451, 0xf4cb81, 0xa3bcbb, 0x899fc4, 0xecad91, 0x80afa6];
  for (const side of [-1, 1])
    for (let i = 0; i < 19; i++) {
      const z = 8 - i * 7.5,
        edge = side === 1 ? 4 : -11,
        levels = 2 + ((i * 7 + (side + 1)) % 4);
      const tone = facades[(i + (side + 1) * 2) % 6],
        h = levels * 2.7 + 2.7;
      place(edge + side * 3, h / 2, z, 6, h, 7.36, tone);
      place(edge + side * 3, h, z, 6.35, 0.24, 7.5, white);
      place(edge, 2.73, z, 0.26, 0.18, 7.42, white);
      for (let l = 0; l <= levels; l++)
        for (let j = -1; j < 2; j++) {
          const y = l * 2.7 + 1.38;
          place(
            edge - side * 0.04,
            y,
            z + j * 2.13,
            0.14,
            l ? 1.58 : 2.5,
            l ? 1.31 : 1.9,
            0x30465b,
          );
          place(
            edge - side * 0.12,
            y + 0.09,
            z + j * 2.13,
            0.05,
            l ? 1.15 : 1.68,
            l ? 1.12 : 1.68,
            0x658599,
          );
          place(
            edge - side * 0.13,
            y - 0.83,
            z + j * 2.13,
            0.31,
            0.095,
            1.43,
            white,
          );
          place(edge - side * 0.16, y, z + j * 2.13, 0.04, 1.4, 0.046, navy);
        }
      for (let j = 0; j < 13; j++)
        place(
          edge - side * 0.54,
          2.48,
          z + (j - 6) * 0.52,
          1.16,
          0.19,
          0.52,
          j % 2 ? white : i % 2 ? 0xa64a3b : 0x287a7c,
          cube,
          side * 0.26,
        );
      const treeX = side === 1 ? 2.45 : -2.22;
      place(treeX, 0.004, z, 1.11, 0.009, 1.46, 0x868579);
      place(treeX, 1.45, z, 0.25, 2.9, 0.25, 0x785746, round);
      place(treeX, 3.85, z, 1.58, 2, 1.7, i % 3 ? 0x4c9466 : 0xd67435, crown);
      place(
        treeX - side * 0.63,
        3.5,
        z - 0.43,
        1.1,
        1.28,
        1.02,
        i % 3 ? 0x7cb455 : 0xedaa37,
        crown,
      );
      place(
        treeX + 0.28,
        4.55,
        z + 0.44,
        1.18,
        1.52,
        1.16,
        i % 3 ? 0x85bc77 : 0xf4b94a,
        crown,
      );
      if (side === -1) {
        place(treeX, 1.76, z - 3, 0.092, 3.52, 0.092, navy, round);
        place(treeX, 3.55, z - 3, 0.35, 0.53, 0.35, 0xffdd94);
        place(treeX, 3.85, z - 3, 0.47, 0.12, 0.47, navy);
        place(treeX, 0.27, z - 3, 0.22, 0.52, 0.22, navy, round);
        if (i % 3 !== 0) {
          const car = [0xb64c3c, 0x587dab, white, 0xe6a13d][i % 4];
          place(-4, 0.55, z, 1.74, 0.65, 3.64, car);
          place(-4, 1.04, z, 1.49, 0.62, 2.2, 0x405265);
          place(-4, 1.38, z, 1.52, 0.12, 2.24, car);
          for (const f of [-1, 1]) {
            place(-4 + f * 0.57, 0.66, z + 1.83, 0.34, 0.15, 0.035, 0xf3d496);
            for (const a of [-1, 1])
              place(
                -4 + f * 0.83,
                0.29,
                z + 1.15 * a,
                0.2,
                0.59,
                0.63,
                navy,
                round,
                Math.PI / 2,
              );
          }
        }
      }
    }
  // Environmental objects are instantiated only from the seeded events.
  const walkers: {
    event: Encounter;
    root: T.Group;
    legs: T.Mesh[];
    arms: T.Mesh[];
  }[] = [];
  const materials = new Map<number, T.MeshStandardMaterial>();
  function piece(
    parent: T.Group,
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    let mat = materials.get(color);
    if (!mat) {
      mat = new T.MeshStandardMaterial({ color });
      materials.set(color, mat);
    }
    const body = new T.Mesh(geo, mat);
    body.scale.set(w, h, d);
    body.position.set(x, y, z);
    parent.add(body);
    return body;
  }
  for (const e of events) {
    const z = -e.m;
    if (e.kind === 0) {
      place(0, 0.051, z, 1.55, 0.105, 0.52, 0x626671);
      for (let i = -2; i <= 2; i++)
        place(i * 0.33, 0.11, z, 0.15, 0.012, 0.51, 0xefaa3d);
    } else if (e.kind === 1) {
      place(2.04, 1.22, z, 0.08, 2.44, 0.08, navy);
      place(0.86, 2.37, z, 2.42, 0.085, 0.085, navy);
      place(0.18, 2.06, z, 1.1, 0.55, 0.09, 0xb24e32);
      for (let i = -1; i <= 1; i++)
        place(
          0.18 + i * 0.28,
          2.06,
          z + 0.05,
          0.125,
          0.4,
          0.02,
          white,
          cube,
          -0.45,
        );
    } else {
      const root = new T.Group();
      scene.add(root);
      root.position.z = z;
      root.rotation.y = Math.PI / 2;
      const skin = [0xc88456, 0x73432a, 0xe8b583][e.m % 3],
        coat = [0xe99d2f, 0x197e7e, 0xb85951, 0x8977b7][e.m % 4];
      piece(root, round, 0, 1.12, 0, 0.47, 0.61, 0.32, coat);
      piece(root, ball, 0, 1.62, 0, 0.29, 0.35, 0.29, skin);
      piece(root, ball, 0, 1.72, -0.03, 0.32, 0.2, 0.34, navy);
      piece(root, cube, 0, 1.21, -0.202, 0.32, 0.42, 0.18, 0x544860);
      piece(root, round, 0, 1.45, 0, 0.15, 0.15, 0.14, skin);
      const legs = [],
        arms = [];
      for (const dir of [-1, 1]) {
        const leg = piece(
          root,
          round,
          0.105 * dir,
          0.89,
          0,
          0.165,
          0.86,
          0.165,
          navy,
        );
        const arm = piece(
          root,
          round,
          0.243 * dir,
          1.36,
          0,
          0.135,
          0.58,
          0.135,
          coat,
        );
        leg.geometry = leg.geometry.clone().translate(0, -0.5, 0);
        arm.geometry = arm.geometry.clone().translate(0, -0.5, 0);
        const shoe = piece(root, cube, 0, 0, 0, 0.16, 0.12, 0.285, 0x302a31);
        leg.attach(shoe);
        shoe.position.set(0, -0.94, 0.26);
        legs.push(leg);
        arms.push(arm);
      }
      walkers.push({ event: e, root, legs, arms });
    }
  }
  for (const [geo, items] of batches) {
    const meshes = new T.InstancedMesh(geo, material, items.length);
    items.forEach((v, i) => {
      meshes.setMatrixAt(i, v.matrix);
      meshes.setColorAt(i, v.color);
    });
    scene.add(meshes);
  }
  const devices = [new T.Group(), new T.Group(), new T.Group()];
  devices.forEach((g) => rig.add(g));
  for (const [i, g] of devices.entries()) {
    const handle = new T.Group();
    g.add(handle);
    handle.position.set(0.27, 0.96, -0.5);
    handle.rotation.order = "YXZ";
    handle.rotation.x = 0.76;
    piece(
      handle,
      round,
      0,
      -0.56,
      0,
      i === 2 ? 0.055 : 0.026,
      1.2,
      i === 2 ? 0.055 : 0.026,
      i === 2 ? navy : 0xfffefa,
    );
    piece(
      handle,
      round,
      0,
      -1.15,
      0,
      0.036,
      0.26,
      0.036,
      i === 2 ? navy : 0xcc3428,
    );
    piece(
      handle,
      round,
      0,
      0,
      0,
      i === 1 ? 0.097 : 0.052,
      0.36,
      i === 1 ? 0.097 : 0.052,
      0x212733,
    );
    // The wrist stays fixed while the cane sweeps around the grip.
    const hand = new T.Group();
    g.add(hand);
    hand.position.copy(handle.position);
    piece(hand, ball, 0.035, -0.01, 0, 0.15, 0.14, 0.14, 0xb97650);
    const sleeve = piece(
      hand,
      round,
      0.145,
      -0.085,
      0.14,
      0.143,
      0.35,
      0.143,
      0x25445f,
    );
    sleeve.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(0.22, -0.15, 0.28).normalize(),
    );
    if (i === 1) {
      piece(handle, cube, 0, 0.15, 0, 0.09, 0.078, 0.115, 0x259cba);
      piece(handle, ball, 0, 0.19, 0, 0.038, 0.015, 0.038, 0xe7fbff);
    }
    if (i === 2) {
      piece(g, cube, 0.18, 0.19, -1.4, 0.53, 0.18, 0.43, 0x207579);
      piece(g, cube, 0.18, 0.295, -1.4, 0.36, 0.065, 0.37, white);
      for (const x of [-0.11, 0.47])
        piece(g, round, x, 0.16, -1.4, 0.096, 0.32, 0.32, navy).rotation.z =
          Math.PI / 2;
    }
  }
  const drops =
    weather === "Rain" || weather === "Snow"
      ? new T.InstancedMesh(cube, material, 520)
      : null;
  if (drops) {
    drops.frustumCulled = false;
    scene.add(drops);
  }
  const current: Pose = {
    x: 0,
    seconds: 0,
    distance: 0,
    aid: 0,
    heading: 0,
    pitch: 0,
  };
  function draw() {
    const { distance: m, aid, heading, pitch, x, seconds } = current;
    rig.position.set(x, 0, -m);
    if (drops) {
      const snow = weather === "Snow";
      temp.rotation.set(0, 0, snow ? 0 : 0.14);
      temp.scale.setScalar(snow ? 0.035 : 0.012);
      if (!snow) temp.scale.y = 0.2;
      for (let i = 0; i < drops.count; i++) {
        const y = 7 - ((seconds * (snow ? 1.1 : 7) + i * 1.637) % 7);
        temp.position.set(
          ((i * 3.614) % 10) -
            5 +
            (snow ? 0.3 * Math.sin(seconds + i) : y * 0.14),
          y,
          -m - ((i * 2.761) % 14),
        );
        temp.updateMatrix();
        drops.setMatrixAt(i, temp.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    }
    if (!renderer.xr.isPresenting) {
      camera.position.set(0, 1.61, 0);
      camera.rotation.set(-0.46 + pitch, heading, 0, "YXZ");
    }
    devices.forEach((g, i) => {
      g.visible = aid === i;
      g.children[0].rotation.y =
        i === 2 ? 0.09 : 0.28 + 0.46 * Math.sin(m * 4.4 + 0.85);
    });
    for (const w of walkers) {
      const p = pedestrian(w.event, seconds, events);
      w.root.visible = !!p && Math.abs(p.m - m) < 36;
      if (!p || !w.root.visible) continue;
      w.root.position.set(p.x, 0, -p.m);
      const next = pedestrian(w.event, seconds + 0.05, events);
      w.root.rotation.y = next
        ? Math.atan2(next.x - p.x, p.m - next.m)
        : Math.atan2(w.event.vx, -w.event.vm);
      const step = Math.sin(seconds * 5.2 + w.event.m) * 0.38;
      for (let i = 0; i < 2; i++) {
        const swing = step * (i ? 1 : -1);
        w.legs[i].rotation.x = swing;
        w.arms[i].rotation.x = -swing;
      }
    }
    renderer.render(scene, camera);
  }
  const resize = () => {
    if (renderer.xr.isPresenting) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  canvas.addEventListener("webglcontextlost", lost);
  let disposed = false;
  return {
    update(p: Pose) {
      Object.assign(current, p);
      if (!renderer.xr.isPresenting) draw();
    },
    async enterVR() {
      const session = await navigator.xr!.requestSession("immersive-vr", {
        requiredFeatures: ["local-floor"],
      });
      if (disposed) {
        await session.end();
        return;
      }
      renderer.xr.enabled = true;
      session.addEventListener(
        "end",
        () => {
          renderer.setAnimationLoop(null);
          renderer.xr.enabled = false;
          if (!disposed) resize();
        },
        { once: true },
      );
      try {
        await renderer.xr.setSession(session);
        renderer.setAnimationLoop(draw);
      } catch (error) {
        await session.end();
        throw error;
      }
    },
    destroy() {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", lost);
      observer.disconnect();
      renderer.setAnimationLoop(null);
      void renderer.xr
        .getSession()
        ?.end()
        .catch(() => {});
      const geometries = new Set<T.BufferGeometry>([cube, round, ball, crown]);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) geometries.add(o.geometry);
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
