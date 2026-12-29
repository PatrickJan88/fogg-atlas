// Original indexed-pixel scenery for Fogg Atlas. npm run art
const { PNG } = require("pngjs"),
  fs = require("fs");
let w,
  h,
  p,
  seed = 8;
const R = (n = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * n,
  I = (n) => Math.floor(R(n)),
  pick = (a) => a[I(a.length)],
  floor = Math.floor;
function init(W, H) {
  w = W;
  h = H;
  p = new PNG({ width: w, height: h });
}
function save(name) {
  fs.writeFileSync("public/" + name + ".png", PNG.sync.write(p));
}
function dot(x, y, c) {
  x = floor(x);
  y = floor(y);
  if (!c || x < 0 || y < 0 || x >= w || y >= h) return;
  let j = (x + y * w) * 4,
    t = parseInt(c, 16);
  p.data[j] = t >> 16;
  p.data[j + 1] = t >> 8;
  p.data[j + 2] = t;
  p.data[j + 3] = 255;
}
function b(x, y, a, d, c) {
  for (let j = 0; j < d; j++) for (let i = 0; i < a; i++) dot(x + i, y + j, c);
}
function line(x, y, u, v, c, t = 1) {
  let n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
  for (let i = 0; i <= n; i++)
    b(x + ((u - x) * i) / n, y + ((v - y) * i) / n, t, t, c);
}
function oval(x, y, a, d, c) {
  for (let j = -d; j <= d; j++) {
    let i = Math.round(a * Math.sqrt(1 - (j / d) ** 2));
    b(x - i, y + j, i * 2 + 1, 1, c);
  }
}
function poly(pts, c) {
  for (let y = 0; y < h; y++) {
    let xs = [];
    for (let i = 0; i < pts.length; i += 2) {
      let x1 = pts[i],
        y1 = pts[i + 1],
        x2 = pts[(i + 2) % pts.length],
        y2 = pts[(i + 3) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
        xs.push(Math.round(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k < xs.length; k += 2) b(xs[k], y, xs[k + 1] - xs[k], 1, c);
  }
}
const ink = "241d2a",
  white = "fff9e2",
  orange = "ff6d38",
  gold = "ffbe35";
function balloon(x, y, r, style = 0) {
  let colors = [
    ["a13027", "e33b1f", "ff6021", "ff9431", "ffbf53"],
    ["194260", "225792", "3387be", "57bfd1", "a9ecdb"],
    ["612947", "a33853", "e34856", "ff8080", "ffd68c"],
  ][style];
  let outline = r > 19 ? "5e3028" : "81332c";
  for (let j = 0; j <= 2.32 * r; j++) {
    let t = j / r,
      a = Math.round(
        r *
          (t < 1
            ? Math.sqrt(1 - (t - 1) ** 2)
            : 1 - 0.83 * ((t - 1) / 1.32) ** 1.68),
      );
    for (let i = -a; i <= a; i++) {
      let z = i / (a || 1),
        u = z + 0.18 * (1 - z * z),
        m = Math.asin(Math.max(-1, Math.min(1, u))) * 2.65 + 6.5,
        panel = floor(m),
        edge = m - panel;
      let band = t + 0.11 * z * z + 0.045 * Math.abs(edge - 0.5);
      let col =
        panel % 2 ? ["b6542a", "ee9650", "ffd990", "fff3cd", "fffbe0"] : colors;
      let tone =
        z < -0.73 ? 2 : z < -0.22 ? 4 : z < 0.38 ? 3 : z < 0.73 ? 2 : 1;
      if (t > 1.3) tone--;
      if (edge < 0.105) tone--;
      if (t < 0.34) tone++;
      if (band < 0.2 || band > 1.83 || (band > 1.55 && band < 1.73))
        col = colors;
      if (band > 1.86 && band < 1.96)
        col = ["b77624", "e09726", "ffbc20", "ffdb51", "ffea5f"];
      let c = col[Math.min(4, Math.max(0, tone))];
      if (Math.abs(i) === a) c = outline;
      dot(x + i, y + j, c);
    }
  }
  let l = Math.round(r * 0.24),
    d = Math.round(2.28 * r) + y;
  b(x - l, y - 1, l * 2 + 1, 2, outline);
  b(x - l + 1, y, l * 2 - 1, 1, orange);
  for (let s of [-1, 1]) {
    line(x + s * l, d - 2, x + s * l * 0.72, d + r * 0.37, ink);
    line(x + s * l * 0.5, d, x + s * l * 0.4, d + r * 0.37, "85402d");
  }
  b(x - l, d - 2, l * 2 + 1, 3, outline);
  b(x - l, d - 2, l * 2, 1, gold);
  d += floor(r * 0.35);
  b(x - l, d, l * 2 + 1, Math.ceil(r * 0.32), ink);
  b(x - l + 1, d + 1, 2 * l - 1, r * 0.22, "a74a20");
  b(x - l + 1, d + 1, l, r * 0.21, "e48631");
  b(x - l - 1, d, l * 2 + 3, 1, ink);
  b(x - l, d + 1, l * 2, 1, "ffcb55");
  if (r >= 18) {
    b(x - 2, d - 2, 4, 2, ink);
    b(x - 1, d - 4, 2, 2, "712f20");
    b(x - 2, d - 5, 4, 1, ink);
    b(x - 1, d - 6, 2, 1, ink);
  }
}
function cloud(x, y, n, c, shade) {
  let cx = x;
  for (let i = 0; i < 10; i++) {
    let size = n * (0.1 + R(0.3)) * Math.sin((Math.PI * (i + 1)) / 11);
    b(cx - size, y - size, size * 2 + 5, size, c);
    b(cx - size * 0.65, y - size - 2, size * 1.3 + 4, 3, c);
    cx += n * 0.13;
  }
  b(x - n * 0.3, y - 2, n * 1.9, 3, c);
  b(x, y + 1, n * 1.24, 2, shade);
  b(x + n * 0.3, y + 4, n * 0.62, 1, shade);
}
function hill(knots, rough) {
  let arr = [];
  for (let j = 2; j < knots.length; j += 2) {
    let [x1, y1, x2, y2] = knots.slice(j - 2, j + 2),
      v = 0;
    for (let x = x1; x < x2; x++) {
      v = 0.81 * v + (R(2) - 1) * rough;
      arr[x] = floor(y1 + ((x - x1) * (y2 - y1)) / (x2 - x1) + v);
    }
  }
  return arr;
}
function ridge(coords, c, s, rough = 1) {
  let ar = hill(coords, rough);
  for (let x = 0; x < w; x++) {
    let y = ar[x];
    b(x, y, 1, h - y, c);
    if (s) {
      let depth = Math.min(32, Math.max(1, (ar[x - 8] - y) * 1.5 + 5 + I(4)));
      for (let k = 0; k < depth; k++) dot(x - k * 0.83, y + k, s);
    }
  }
  return ar;
}
function pine(x, y, n, c, c2) {
  b(x, y - n, 1, n, c);
  for (let i = 2; i < n - 1; i++) {
    let a = floor(i * 0.22 + (i % Math.ceil(n / 4)) * 0.34);
    b(x - a, y - n + i, 2 * a + 1, 1, c);
    if (c2) b(x - a, y - n + i, I(a + 1) + 1, 1, c2);
  }
}
function tower(x, y, n) {
  let a = floor(n * 0.17);
  b(x - a, y - n, 2 * a, n, "a24d3c");
  b(x - a, y - n, a + 1, n, "ffe1a3");
  for (let j = 0; j < n - 3; j += 6) {
    b(x - a + 1, y - n + j + 2, 1, 3, "4c3542");
    b(x + 2, y - n + j + 2, 1, 3, "462937");
  }
  b(x - a - 1, y - n, 2 * a + 2, 2, "753c32");
  poly([x - a - 2, y - n, x, y - n * 1.6, x + a + 2, y - n], "533147");
  poly([x - a - 2, y - n, x, y - n * 1.6, x, y - n], "f2682c");
  b(x, y - n * 1.6 - 3, 1, 4, ink);
  b(x + 1, y - n * 1.6 - 3, 4, 2, "f33818");
}
function town(x, y, n) {
  for (let i = 0; i < n; i++) {
    let u = x + I(66),
      v = y + i * 0.58,
      d = 3 + I(6);
    b(u, v - d, 10, d, "f2a062");
    b(u, v - d, 6, d, pick(["ffe6ad", "fff6cf", "ffbd65"]));
    poly(
      [u - 1, v - d, u + 2, v - d - 4, u + 8, v - d - 4, u + 11, v - d],
      "a43529",
    );
    b(u + 2, v - d + 1, 2, 2, "594048");
    b(u + 6, v - d + 1, 2, 3, "594048");
  }
}
function train(x, y) {
  for (let i = x; i < x + 154; i++) {
    let a = i - x,
      j = a % 23,
      t = j - 11,
      d = 6 + Math.round(11 - Math.sqrt(Math.max(0, 100 - t * t)));
    b(i, y, 1, Math.abs(t) >= 10 ? 45 : d, "663749");
    b(i, y, 1, d - 2, "b96145");
    b(i, y, 1, 3, "362943");
    dot(i, y + 2, "f89144");
    if (j % 23 === 20) b(i, y + 3, 1, 38, "da7e4f");
  }
  for (let i = 0; i < 4; i++) {
    let u = x + 5 + i * 19;
    b(u, y - 7, 18, 6, "983132");
    b(u, y - 8, 18, 1, ink);
    b(u, y - 3, 18, 1, "ff8138");
    for (let j = 0; j < 5; j++) b(u + 2 + 3 * j, y - 6, 2, 2, "ffed96");
    b(u + 1, y - 1, 16, 1, ink);
  }
  let u = x + 81;
  b(u, y - 6, 17, 5, ink);
  b(u, y - 10, 7, 5, "b92b20");
  b(u + 1, y - 9, 3, 3, "ffe6a4");
  b(u - 1, y - 11, 9, 1, ink);
  b(u + 13, y - 10, 3, 5, ink);
  b(u + 12, y - 11, 5, 2, ink);
  b(u + 7, y - 4, 9, 1, "d45525");
  for (let i = 0; i < 4; i++) oval(u + 2 + i * 4, y - 2, 2, 2, "382031");
  for (let i = 0; i < 17; i++) {
    let r = 1 + I(2) + floor(i / 5);
    oval(u + 15 - i * 2, y - 13 - Math.sqrt(i) * 3 + I(3), r + 1, r, white);
  }
}
function landscape(mode) {
  init(540, 180);
  seed = 60 + mode;
  let [
    sky,
    cloudc,
    tint,
    far,
    mid,
    shadow,
    close,
    water,
    spark,
    grass,
    tree,
    dark,
  ] = [
    [
      "ffdda2",
      "fff8db",
      "ffc081",
      "e69677",
      "a87880",
      "846080",
      "534765",
      "66bfbb",
      "ffebad",
      "ffb331",
      "bf4629",
      "33243c",
    ],
    [
      "a6dbff",
      "fffdeb",
      "90cefa",
      "83accf",
      "548acc",
      "5362a0",
      "275b86",
      "2cb4cc",
      "bbfced",
      "acd941",
      "197960",
      "123448",
    ],
    [
      "d7c5ff",
      "fff3e6",
      "eeb8fa",
      "cc93cd",
      "9a68b1",
      "724c9d",
      "45367a",
      "9671ce",
      "ffcfac",
      "ff8370",
      "a53e73",
      "221d48",
    ],
  ][mode];
  b(0, 0, w, h, sky);
  for (let i = 0; i < 5; i++)
    b(
      0,
      28 + i * 16,
      w,
      16,
      [
        ["ffe3a9", "ffebbb", "ffefc0", "fff4c9", "ffe7a4"],
        ["b6e4ff", "c1ecff", "cdf1ff", "def7ff", "fffedf"],
        ["e7cbff", "f9cffa", "ffdaec", "ffe1cf", "fff0c1"],
      ][mode][i],
    );
  oval(92, 75, 27, 27, "fffad1");
  for (let [x, y, n] of [
    [-8, 29, 53],
    [97, 24, 30],
    [48, 61, 24],
    [112, 83, 30],
    [363, 37, 35],
    [484, 56, 52],
    [511, 18, 28],
    [419, 75, 30],
    [5, 78, 66],
    [210, 88, 60],
    [298, 88, 44],
  ])
    cloud(x, y, n, cloudc, tint);
  for (let i = 0; i < 40; i++) {
    let x = I(w),
      y = 8 + I(84);
    if (Math.abs(x - 270) > 125) b(x, y, 4 + I(15), 1, cloudc);
  }
  for (let [x, y] of [
    [92, 41],
    [103, 38],
    [109, 45],
    [413, 54],
    [426, 48],
    [389, 21],
    [70, 32],
    [77, 27],
  ]) {
    line(x - 3, y - 1, x, y + 1, shadow);
    line(x, y + 1, x + 3, y - 1, shadow);
  }
  ridge(
    [
      0, 72, 26, 60, 54, 82, 100, 69, 144, 99, 201, 87, 259, 119, 348, 85, 392,
      93, 444, 73, 468, 94, 520, 65, 540, 70,
    ],
    far,
    null,
    1.3,
  );
  ridge(
    [
      0, 62, 18, 54, 55, 83, 74, 79, 115, 100, 161, 82, 195, 104, 245, 123, 296,
      105, 317, 110, 394, 82, 414, 91, 463, 69, 483, 80, 540, 52,
    ],
    shadow,
    mid,
    1.45,
  );
  ridge(
    [
      0, 75, 16, 87, 39, 92, 79, 115, 101, 108, 140, 121, 186, 109, 245, 139,
      337, 115, 377, 121, 443, 95, 461, 100, 491, 79, 540, 88,
    ],
    close,
    shadow,
    1.4,
  );
  for (let i = 0; i < 3; i++) {
    let ar = ridge(
      [
        0,
        91 + i * 11,
        70,
        111 + i * 8,
        144,
        126 + i * 6,
        232,
        140 + i * 4,
        315,
        135 + i * 4,
        416,
        113 + i * 8,
        540,
        89 + i * 8,
      ],
      [shadow, close, tree][i],
      null,
      0.9,
    );
    for (let x = 0; x < w; x += 1 + I(3))
      pine(x, ar[x] + 3, 3 + I(6), [shadow, close, tree][i]);
  }
  b(0, 139, w, 41, water);
  for (let i = 0; i < 320; i++) {
    let y = I(41),
      x = I(w);
    b(x, 139 + y, 1 + I(13), 1, pick([spark, mid, water, water, cloudc]));
  }
  for (let i = 0; i < 100; i++) {
    let y = I(40);
    b(241 + I(35 + y * 2) - y, 139 + y, I(15), 1, spark);
  }
  if (mode === 0 || mode === 2) {
    tower(38, 120, 23);
    tower(53, 123, 32);
    tower(66, 121, 19);
    town(12, 117, 25);
    town(396, 125, 24);
    tower(444, 135, 21);
    town(446, 115, 17);
    train(18, 134);
  } else {
    for (let x of [70, 365, 410, 191, 155]) {
      let y = 142 + I(23);
      poly([x, y - 26, x, y - 3, x - 16, y - 3], white);
      poly([x + 2, y - 19, x + 2, y - 3, x + 11, y - 3], orange);
      b(x - 14, y - 2, 26, 2, ink);
    }
  }
  for (let j = 0; j < 2; j++) {
    let map = ridge(
      j
        ? [
            0, 125, 29, 137, 80, 159, 128, 169, 186, 181, 300, 194, 365, 176,
            410, 170, 482, 139, 540, 124,
          ]
        : [0, 117, 58, 140, 147, 161, 260, 197, 380, 155, 459, 139, 540, 104],
      j ? dark : tree,
      j ? tree : grass,
      1.15,
    );
    for (let i = 0; i < 130; i++) {
      let x = I(w);
      if (map[x] > 177 || (x > 36 && x < 122 && map[x] < 147)) continue;
      let n = 6 + I(x < 26 || x > 505 ? 39 : 19);
      pine(x, map[x] + 6, n, j ? dark : tree, j ? tree : grass);
    }
    for (let i = 0; i < 680; i++) {
      let x = I(w),
        y = map[x] + I(22);
      b(x, y, 1 + I(4), 1, pick([tree, grass, dark, orange]));
    }
  }
  for (let i = 0; i < 95; i++) {
    let x = I(w);
    if (x < 115 || x > 425) {
      let y = 160 + I(26);
      b(x, y, 1, 10, dark);
      b(x - 1, y, 3, 2, pick([white, gold, orange]));
      dot(x, y - 1, gold);
    }
  }
  if (mode === 0) {
    balloon(62, 23, 11, 0);
    balloon(128, 54, 6, 2);
    balloon(511, 63, 7, 1);
  }
  if (mode === 1) {
    balloon(82, 31, 15, 2);
    balloon(42, 66, 8, 1);
  }
  if (mode === 2) {
    balloon(65, 24, 13, 1);
    balloon(113, 64, 5, 0);
  }
  save("land" + mode);
}
for (let i = 0; i < 3; i++) {
  landscape(i);
  init(66, 99);
  balloon(33, 2, 30, i);
  save("balloon" + i);
}
init(34, 48);
balloon(17, 2, 14);
save("logo");

// Small hand-pixelled equipment and explorer portraits
const edge = "211c25",
  cream = "fff6cf",
  leather = "9c442d",
  blue = "5487ec";
function box(x, y, a, d, c) {
  b(x, y, a, d, edge);
  b(x + 1, y + 1, a - 2, d - 2, c);
}
function book(x, y, c, s) {
  poly(
    [
      x,
      y,
      x + 12,
      y - 5,
      x + 22,
      y - 1,
      x + 22,
      y + 5,
      x + 10,
      y + 10,
      x,
      y + 6,
    ],
    edge,
  );
  poly([x + 1, y + 1, x + 12, y - 4, x + 20, y - 1, x + 10, y + 4], c);
  poly([x + 1, y + 2, x + 10, y + 5, x + 10, y + 9, x + 1, y + 5], s);
  poly([x + 10, y + 5, x + 21, y + 1, x + 21, y + 4, x + 10, y + 8], cream);
  line(x + 3, y + 3, x + 3, y + 5, gold);
  line(x + 7, y + 5, x + 7, y + 7, gold);
}
init(36, 36);
book(6, 23, "528adc", "39428b");
book(9, 17, "ffda53", "e27a27");
book(5, 11, "ff6441", "b42823");
line(14, 11, 19, 9, cream, 2);
save("kit0");
init(36, 36);
for (let i = -1; i <= 1; i++) {
  line(17, 18, 17 + i * 9, 31, edge, 2);
  line(17, 19, 17 + i * 7, 29, leather);
}
for (let i = 0; i < 24; i++) {
  let n = floor(i / 7) + 2,
    y = 19 - floor(i * 0.47);
  b(i + 4, y - n, 1, n * 2 + 1, edge);
  if (![0, 4, 10, 16, 21, 23].includes(i)) {
    b(i + 4, y - n + 1, 1, n * 2 - 1, i < 6 ? "905033" : "e49427");
    b(i + 4, y - n + 1, 1, n, cream);
    dot(i + 4, y, gold);
  }
}
b(28, 5, 1, 7, edge);
box(15, 17, 5, 5, orange);
save("kit1");
init(36, 36);
poly([3, 5, 12, 8, 22, 4, 32, 8, 32, 31, 22, 28, 12, 32, 3, 28], edge);
poly([5, 7, 12, 10, 22, 6, 30, 9, 30, 29, 22, 26, 12, 30, 5, 27], cream);
poly([12, 10, 22, 6, 22, 26, 12, 30], "f4c278");
line(6, 17, 13, 13, "71aa87", 3);
line(15, 21, 22, 15, "67acd0", 2);
line(21, 15, 28, 13, "67acd0", 2);
for (let [x, y] of [
  [7, 25],
  [10, 24],
  [13, 24],
  [16, 23],
  [17, 20],
  [19, 17],
  [22, 14],
])
  b(x, y, 2, 2, edge);
line(22, 9, 27, 14, "eb4526", 2);
line(22, 14, 27, 9, "eb4526", 2);
save("kit2");
init(36, 36);
function sword(k, c) {
  let X = (i) => (k ? 33 - i : i);
  for (let i = 0; i <= 26; i++) {
    let x = X(4 + i),
      y = 4 + i,
      s = i < 2 ? i : i < 19 ? 3 : 2;
    b(x - s, y, 2 * s + 1, 1, edge);
    b(x - s + 1, y, 2 * s - 1, 1, i < 19 ? c : leather);
    if (i > 1 && i < 19) b(x - 1, y, 2, 1, white);
  }
  line(X(17) - 1, 26, X(26) - 1, 17, edge, 4);
  line(X(17), 27, X(26), 18, gold, 2);
  box(X(30) - 2, 29, 5, 5, gold);
}
sword(1, "8ec4ef");
sword(0, "bbc8ed");
save("kit3");
for (let j = 0; j < 6; j++) {
  init(32, 32);
  let suit = ["23313f", "a54b25", "673d99", "126364", "3353ab", "9b3960"][j],
    skin = ["f3a868", "e8a263", "bf6946", "ffba79", "a46045", "ffd199"][j];
  oval(16, 32, 13, 8, ink);
  oval(16, 33, 12, 8, suit);
  b(12, 24, 8, 5, cream);
  b(15, 26, 2, 6, "af3726");
  b(13, 26, 6, 2, "a32928");
  b(7, 11, 18, 10, ink);
  b(10, 18, 13, 7, ink);
  b(9, 12, 14, 9, skin);
  b(11, 17, 11, 6, skin);
  b(12, 13, 11, 6, "ffc789");
  b(7, 16, 3, 4, skin);
  b(13, 15, 2, 3, ink);
  b(20, 15, 2, 3, ink);
  b(11, 13, 4, 1, ink);
  b(19, 13, 4, 1, ink);
  b(16, 18, 3, 2, "c15e36");
  if (j % 2 === 0) {
    b(13, 20, 9, 2, ink);
    b(12, 21, 3, 2, ink);
    b(20, 21, 3, 2, ink);
    dot(17, 20, skin);
  } else {
    b(16, 21, 4, 1, ink);
    b(6, 12, 3, 13, ink);
  }
  if (!j) {
    box(8, 1, 16, 12, ink);
    b(10, 2, 2, 6, "42404b");
    b(9, 9, 14, 2, "bf4923");
    b(4, 11, 24, 2, ink);
  } else {
    oval(15, 10, 10, 7, ink);
    oval(15, 10, 9, 6, suit);
    b(5, 10, 23, 3, ink);
    b(6, 10, 20, 2, gold);
    b(12, 6, 6, 2, cream);
  }
  save("person" + j);
}

// A separate twilight port, with clock tower, tiled roofs and street lights.
function port() {
  init(540, 180);
  seed = 18;
  const night = "302149",
    roof = "502662",
    plum = "783976",
    rose = "c66083",
    light = "ffda83";
  for (let i = 0; i < 9; i++)
    b(
      0,
      i * 16,
      540,
      16,
      [
        "c0aff6",
        "cec0ff",
        "e4caff",
        "f4ccf4",
        "ffd2de",
        "ffbccc",
        "ffa6ad",
        "fa869b",
        "e67795",
      ][i],
    );
  for (let i = 0; i < 95; i++) {
    let x = I(w),
      y = I(82);
    if (Math.abs(x - 270) < 115) continue;
    dot(x, y, white);
    if (i % 6 === 0) {
      b(x - 1, y, 3, 1, white);
      b(x, y - 2, 1, 5, white);
    }
  }
  oval(83, 45, 24, 24, "fff3c9");
  for (const [x, y, n] of [
    [-3, 36, 37],
    [98, 22, 44],
    [60, 66, 34],
    [400, 42, 38],
    [502, 28, 30],
    [12, 87, 75],
    [367, 81, 39],
    [134, 60, 45],
  ])
    cloud(x, y, n, "ffe5e8", "f5b5e0");
  function roofline(y, base, dark) {
    for (let x = 0; x < w;) {
      let a = I(8) + 6,
        n = I(16) + 9,
        Y = y - n + floor(Math.sin(x / 90) * 6);
      b(x, Y, a, y + 10 - Y, base);
      b(x + a - 3, Y, 3, y + 10 - Y, dark);
      if (I(3)) poly([x - 1, Y, x + a / 2, Y - I(9) - 4, x + a + 1, Y], dark);
      if (I(2)) b(x + 2, Y - 4, 2, 6, dark);
      for (let j = 1; j < n; j += 5)
        for (let k = 2; k < a - 2; k += 3)
          b(x + k, Y + j, 1, 2, pick([light, dark, orange]));
      x += a + I(3) - 1;
    }
  }
  roofline(115, rose, "a35081");
  roofline(119, plum, "6f3270");
  for (let x of [115, 134, 418, 515]) {
    oval(x, 94, 9, 10, roof);
    b(x - 8, 94, 17, 30, plum);
    b(x, 80, 1, 6, night);
    for (let k = -7; k < 8; k += 3) b(x + k, 99, 2, 10, light);
  }
  roofline(132, roof, night);
  b(0, 135, w, 45, "7151a4");
  for (let j = 0; j < 800; j++) {
    let x = I(w),
      y = 135 + I(45);
    b(x, y, I(9), 1, pick(["9861b3", "e988b1", "be68b7", "dda2eb", roof]));
  }
  for (let i = 0; i < 10; i++) {
    let x = I(w);
    for (let k = 0; k < 16; k++)
      b(x + I(8), 136 + k * 3, 1 + I(8), 1, pick([gold, light, orange]));
  }
  function clock(x) {
    b(x - 10, 63, 21, 69, roof);
    b(x - 9, 65, 13, 66, rose);
    b(x - 10, 59, 21, 23, night);
    for (let q = -8; q < 5; q += 3) {
      b(x + q, 85, 2, 40, plum);
      b(x + q, 87, 1, 30, "ffa08b");
    }
    b(x - 8, 61, 17, 19, plum);
    oval(x, 70, 8, 8, night);
    oval(x, 70, 7, 7, light);
    line(x, 70, x - 4, 68, night);
    line(x, 70, x + 3, 66, night);
    b(x - 11, 81, 23, 2, night);
    b(x - 8, 49, 17, 10, night);
    for (let i = -6; i < 6; i += 3) b(x + i, 51, 2, 6, light);
    poly([x - 10, 50, x, 25, x + 11, 50], roof);
    poly([x - 9, 49, x, 25, x, 49], plum);
    b(x, 17, 1, 14, night);
    b(x - 2, 25, 5, 3, night);
    b(x - 11, 49, 23, 2, night);
    for (let q of [-9, 9]) b(x + q, 52, 1, 10, night);
  }
  clock(49);
  town(0, 111, 19);
  for (let x = 0; x < 152; x++) {
    let q = (x % 32) - 16,
      t = Math.abs(q) > 13 ? 40 : 19 - floor(Math.sqrt(196 - q * q));
    b(x, 126, 1, t, night);
    b(x, 126, 1, 2, rose);
    if (x % 16 === 0) {
      b(x, 120, 1, 6, night);
      b(x - 1, 119, 3, 3, light);
    }
  }
  for (let x of [26, 67, 449, 482, 513]) {
    b(x - 1, 57, 3, 110, night);
    b(x - 2, 91, 5, 73, plum);
    b(x - 3, 105, 7, 60, night);
    b(x - 6, 64, 13, 1, night);
    poly([x - 7, 65, x - 4, 80, x + 5, 80, x + 8, 65], night);
    poly([x - 5, 66, x - 3, 78, x + 4, 78, x + 6, 66], light);
    b(x, 66, 1, 13, orange);
    poly([x - 8, 64, x, 57, x + 9, 64], night);
  }
  for (let x of [131, 238, 319, 390]) {
    let y = 148 + I(19);
    b(x, y - 4, 31, 3, night);
    b(x + 5, y - 7, 21, 3, roof);
    for (let j = 0; j < 4; j++) b(x + 9 + 4 * j, y - 6, 2, 2, light);
    b(x + 6, y - 11, 4, 4, night);
    for (let j = 0; j < 5; j++) oval(x + 7 - j * 3, y - 13 - j, 2, 1, "ffdcdb");
  }
  for (let i = 0; i < 2; i++) {
    let top = ridge(
      [
        0,
        135 + 12 * i,
        60,
        153 + 12 * i,
        150,
        178 + 12 * i,
        238,
        204,
        372,
        179 + 10 * i,
        463,
        152 + 12 * i,
        540,
        130 + 12 * i,
      ],
      i ? night : roof,
      null,
      1,
    );
    for (let j = 0; j < 160; j++) {
      let x = I(w),
        y = top[x] + I(11);
      b(x, y, 2, 2, pick([orange, rose, light]));
    }
  }
  balloon(105, 33, 10, 0);
  save("land2");
}
port();

// Natural Earth 1:110m admin-0, public domain. Latitude-adjusted cylindrical grid.
function geography() {
  init(360, 165);
  const names = ["Americas", "Europe", "Africa", "Asia", "Oceania"];
  const color = ["f69a71", "bc97ff", "ffc83f", "75d09a", "ee8fb5"];
  for (const [name, region, polys] of require("./earth.json")) {
    const code =
      names.indexOf(region.endsWith("America") ? "Americas" : region) + 1;
    if (!code) throw Error("Missing map region " + region);
    for (const [ring] of polys) {
      const coords = ring.flatMap(([lon, lat]) => [
        lon + 180,
        Math.round((87 - lat) * 1.12),
      ]);
      poly(coords, "00000" + code);
      if (coords.length < 24) dot(coords[0], coords[1], "00000" + code);
    }
  }
  const grid = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const val = p.data[(x + y * w) * 4 + 2];
      // Approximate Europe–Asia split along the Urals and the Caucasus.
      if (
        val === 2 &&
        (x < 8 || x > 180 + (y < 35 ? 62 : y < 44 ? 58 : y < 49 ? 51 : 45))
      )
        return 4;
      return val;
    }),
  );
  const regions = names.map((name, i) => {
    const paths = ["", "", "", ""];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w;) {
        if (grid[y][x] !== i + 1) {
          x++;
          continue;
        }
        const style = (x) =>
          grid[y + 1]?.[x] !== i + 1
            ? 1
            : grid[y - 1]?.[x] !== i + 1
              ? 2
              : (Math.floor(x / 3) * 31 + Math.floor(y / 3) * 43) % 13 === 0
                ? 3
                : 0;
        const k = style(x),
          start = x;
        while (x < w && grid[y][x] === i + 1 && style(x) === k) x++;
        paths[k] +=
          "M" +
          start +
          " " +
          y +
          "h" +
          (x - start) +
          "v1h-" +
          (x - start) +
          "Z";
      }
    return { name, color: "#" + color[i], paths };
  });
  if (regions.some((r) => r.paths[0].length < 200))
    throw Error("Missing geography");
  fs.writeFileSync("lib/map.json", JSON.stringify(regions));
}
geography();
function flower(x, y, n, c, center = gold) {
  for (let a = 0; a < 6; a++)
    oval(
      x + Math.cos(a * 1.047) * n,
      y + Math.sin(a * 1.047) * n,
      Math.ceil(n * 0.7),
      Math.ceil(n * 0.65),
      c,
    );
  oval(x, y, Math.ceil(n * 0.65), Math.ceil(n * 0.65), center);
}
function motif(n) {
  init(66, 99);
  balloon(33, 2, 30, 0);
  const schemes = [
    ["6b1224", "ad1b22", "dc2922", "fa4624", "ff7f2e"],
    ["204898", "739ed0", "b3dcea", "eefcff", "fffef1"],
    ["8c2f40", "f1563d", "ff785c", "ffb25d", "ffd890"],
    ["691637", "b51c40", "e83242", "ff5550", "ff8966"],
    ["223856", "168195", "14afa6", "73deb3", "caf5ae"],
    ["302d78", "3149a0", "516ed6", "669df5", "8ee9fb"],
    ["1b703d", "4b9e36", "95cc33", "ede529", "fff67a"],
  ];
  for (let y = 2; y < 68; y++)
    for (let x = 3; x < 64; x++) {
      const k = (y * w + x) * 4;
      if (!p.data[k + 3] || p.data[k] === 94) continue;
      let t = (x - 33) / 30,
        a = floor((Math.asin(t) + 2) * 4);
      const i = Math.max(
        0,
        Math.min(
          4,
          4 -
            floor(3.2 * Math.abs(t + 0.26)) -
            (y > 44 ? 1 : 0) -
            (a % 2 === 0 ? 1 : 0),
        ),
      );
      const band = y + Math.round(4 * t * t);
      let c = schemes[n - 3][i];
      if (band < 10 || band > 55) c = band % 7 < 3 ? gold : ink;
      if (n === 4 && (band < 10 || band > 54))
        c = band % 4 === 0 ? white : "1547ac";
      if (n === 6 && band % 7 < 2 && (x + floor(band / 7) * 4) % 8 < 2)
        c = white;
      if (n === 8 && I(29) === 0) c = white;
      dot(x, y, c);
    }
  if (n === 3) {
    const path = [
      [15, 48],
      [18, 44],
      [29, 43],
      [45, 47],
      [49, 42],
      [45, 36],
      [33, 35],
      [29, 30],
      [37, 25],
      [46, 27],
      [45, 31],
    ];
    for (let [s, c] of [
      [9, "761416"],
      [7, "ffb827"],
      [4, "fff190"],
    ])
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1],
          [u, v] = path[i];
        line(x - s / 2, y - s / 2, u - s / 2, v - s / 2, c, s);
      }
    for (let i = 0; i < 6; i++) b(28 + i * 3, 40 + i * 0.33, 1, 3, "e67720");
    poly(
      [
        14, 31, 10, 26, 17, 27, 19, 21, 24, 24, 39, 13, 35, 23, 42, 19, 36, 29,
        39, 34, 27, 32, 25, 36, 15, 34, 21, 32, 21, 30,
      ],
      "ffc42d",
    );
    line(25, 23, 21, 15, white, 2);
    line(30, 22, 32, 14, white, 2);
    line(31, 19, 37, 16, white);
    b(22, 25, 5, 4, ink);
    b(22, 25, 3, 2, white);
    b(13, 28, 2, 1, ink);
    line(14, 32, 9, 38, "fff480");
    line(17, 30, 10, 29, "fff480");
    oval(13, 40, 3, 3, "ffffce");
  }
  if (n === 4) {
    for (let i = 0; i < 7; i++) {
      let x = i * 8 + 9;
      line(x, 47, x + 4, 50, "103fac", 2);
      line(x + 4, 50, x + 8, 47, "103fac", 2);
    }
    for (let s of [-1, 1]) {
      line(33, 44, 33 + s * 16, 28, "164b99", 2);
      for (let i of [1, 2, 3]) {
        let x = 33 + s * 6 * i,
          y = 42 - i * 5;
        oval(x, y, 3, 1, "12569c");
        oval(x - s * 3, y - 3, 1, 3, "164ba8");
      }
      flower(33 + s * 17, 23, 3, "1f65b5", white);
    }
    flower(33, 31, 7, "133f94", white);
    flower(33, 31, 4, "3483d1", white);
    oval(33, 31, 2, 2, "143d99");
    b(15, 13, 37, 1, "1f51b4");
  }
  if (n === 5) {
    oval(32, 38, 21, 11, "552133");
    oval(32, 37, 20, 10, "ffc995");
    oval(32, 35, 20, 10, white);
    for (let i = 0; i < 40; i++) b(18 + I(29), 34 + I(10), 2, 1, "efcb9e");
    oval(32, 30, 23, 10, ink);
    oval(32, 29, 22, 9, "ee4135");
    oval(32, 27, 21, 7, "ff8460");
    for (let x = 13; x < 48; x += 8) line(x, 25, x + 6, 32, cream, 2);
    b(27, 20, 10, 27, "152e35");
    b(28, 20, 2, 25, "3a5d50");
    b(38, 39, 2, 3, ink);
    b(22, 39, 2, 3, ink);
    b(18, 42, 4, 1, "ff806b");
    b(41, 42, 4, 1, "ff806b");
  }
  if (n === 6) {
    for (let a = 0; a < 35; a++) {
      let angle = (a - 17) * 0.079;
      line(
        33,
        49,
        33 + Math.sin(angle) * 24,
        49 - Math.cos(angle) * 25,
        a % 4 === 0 ? gold : ink,
        2,
      );
    }
    for (let j = 0; j < 15; j++)
      line(
        33,
        48,
        33 + 17 * Math.sin(j / 6 - 1.16),
        48 - 18 * Math.cos(j / 6 - 1.16),
        j % 2 ? "f63727" : "a91d32",
        2,
      );
    flower(26, 21, 5, "5d173b", "f9213a");
    flower(26, 21, 3, "f33229", gold);
    oval(37, 18, 4, 2, "253c23");
  }
  if (n === 7) {
    for (let j of [16, 28, 40])
      for (let s of [-1, 1])
        for (let i = 0; i < 4; i++)
          line(
            33,
            j + i * 3,
            33 + s * 22,
            j + i * 3 + (s > 0 ? 6 : 6),
            [ink, "ff913e", gold, white][i],
            3,
          );
  }
  if (n === 8) {
    for (let [x, y] of [
      [16, 23],
      [32, 15],
      [46, 28],
      [35, 43],
      [26, 33],
    ]) {
      line(x, y - 4, x, y + 4, white, 2);
      line(x - 3, y, x + 4, y, white, 2);
    }
  }
  if (n === 9) {
    poly([6, 32, 33, 15, 60, 32, 33, 50], "ffde36");
    oval(33, 32, 12, 12, "27459d");
    line(23, 29, 42, 35, white, 2);
    for (let i = 0; i < 7; i++) dot(27 + I(12), 34 + I(6), white);
  }
  save("balloon" + n);
}
for (let n = 3; n < 10; n++) motif(n);
init(32, 32);
poly([1, 12, 7, 5, 24, 5, 31, 12, 16, 29], ink);
poly([3, 12, 8, 7, 23, 7, 29, 12, 16, 26], "298395");
poly([4, 12, 9, 7, 22, 7, 28, 12], "9cffe7");
poly([4, 12, 16, 26, 12, 12], "2beace");
poly([12, 12, 16, 26, 21, 12], "72f9dd");
poly([12, 12, 16, 7, 21, 12], white);
b(24, 0, 2, 8, white);
b(21, 3, 8, 2, white);
save("gem");

// Regional backdrops
function pagoda(x, y, size, red = "b9312c") {
  b(x - 6, y - 42, 13, 44, "913944");
  for (let j = 0; j < size; j++) {
    const u = y - j * 10,
      v = 17 - j * 2;
    b(x - v + 4, u - 10, v * 2 - 8, 11, red);
    b(x - v + 5, u - 9, v - 4, 9, "fa8354");
    for (let k = -v + 6; k < v - 4; k += 4) b(x + k, u - 6, 2, 5, "ffd181");
    poly(
      [
        x - v - 3,
        u - 12,
        x - v,
        u - 10,
        x - 3,
        u - 16,
        x + 4,
        u - 16,
        x + v,
        u - 10,
        x + v + 3,
        u - 12,
        x + v,
        u - 8,
        x - v,
        u - 8,
      ],
      "293045",
    );
    line(x - v, u - 10, x - 3, u - 16, "42707a");
    b(x - v + 1, u - 8, 2 * v - 2, 1, "ffaf53");
  }
  const a = y - size * 10;
  b(x, a - 14, 1, 9, ink);
  b(x - 1, a - 12, 3, 2, gold);
}
function arch(x, y, c) {
  for (let i = -44; i < 45; i++) {
    let d = Math.round(14 * Math.sqrt(1 - (i / 45) ** 2));
    b(x + i, y - d, 1, 5, c);
    b(x + i, y - d, 1, 1, "ffe8b5");
    dot(x + i, y - d - 5, c);
    if (i % 5 === 0) b(x + i, y - d - 6, 1, 7, c);
  }
}
function portCity(n) {
  init(540, 180);
  seed = 50 + n;
  const a = n === 3 || n === 4,
    pink = n === 5,
    sp = n === 6,
    sunny = n === 7 || n === 9;
  const [sky, sky2, far, mid, near, water, trim, shade] = [
    [
      "ffe3a2",
      "fff0c1",
      "e9ac68",
      "98986e",
      "376269",
      "6fb9a4",
      "ca4724",
      "44243a",
    ],
    [
      "b7e5ee",
      "f3f4dc",
      "89babc",
      "5497a9",
      "265875",
      "5cb0cb",
      "356fa3",
      "1f3358",
    ],
    [
      "ffcbdc",
      "fff1dd",
      "d6a0ad",
      "ad81a4",
      "734568",
      "72b8c6",
      "f67b9d",
      "4a2748",
    ],
    [
      "ffc590",
      "ffefbc",
      "e88b64",
      "b65b53",
      "843346",
      "58a6a4",
      "ff7c37",
      "442033",
    ],
    [
      "ffdd8f",
      "ffedb9",
      "c8885c",
      "a46752",
      "4a5650",
      "3ca99c",
      "f79532",
      "203644",
    ],
    [
      "b5cafa",
      "fdf0e5",
      "a78cc9",
      "6960aa",
      "313c71",
      "677abb",
      "ff9786",
      "232548",
    ],
    [
      "abeadf",
      "fff6ca",
      "82bdba",
      "428d90",
      "235e72",
      "46bace",
      "60aa45",
      "10344d",
    ],
  ][n - 3];
  b(0, 0, w, h, sky);
  b(0, 58, w, 90, sky2);
  oval(89, 66, 29, 29, "fffbd4");
  for (const [x, y, r] of [
    [5, 22, 32],
    [75, 35, 28],
    [119, 53, 24],
    [380, 31, 29],
    [480, 66, 49],
    [515, 17, 20],
    [32, 78, 43],
    [204, 95, 67],
  ])
    cloud(x, y, r, white, sky2);
  for (let [x, y] of [
    [76, 19],
    [85, 14],
    [97, 20],
    [401, 42],
    [409, 44],
    [385, 66],
    [143, 39],
  ]) {
    line(x - 2, y, x, y + 1, near);
    line(x, y + 1, x + 2, y, near);
  }
  ridge(
    [
      0, 72, 48, 96, 81, 69, 137, 104, 181, 77, 278, 132, 309, 94, 388, 114,
      453, 75, 540, 95,
    ],
    far,
    null,
    0.67,
  );
  if (pink) {
    poly([16, 111, 75, 73, 91, 54, 104, 54, 130, 81, 172, 111], mid);
    poly([98, 54, 104, 54, 130, 81, 175, 111, 119, 99], "81609a");
    poly(
      [
        70, 76, 91, 54, 104, 54, 126, 78, 107, 69, 108, 76, 94, 64, 76, 83, 84,
        69,
      ],
      white,
    );
  } else if (n === 7) {
    ridge(
      [
        0, 92, 24, 80, 48, 49, 116, 49, 153, 95, 260, 134, 435, 84, 512, 55,
        540, 88,
      ],
      mid,
      near,
      0.55,
    );
  } else if (a || n === 9) {
    for (let j = 0; j < 20; j++) {
      let x = j < 10 ? I(173) : 380 + I(160);
      let k = 14 + I(18),
        l = 30 + I(54);
      oval(x, 129, k, l, mid);
      oval(x + 5, 128, k - 5, l - 1, near);
      for (let z = 0; z < 20; z++) b(x + I(10), 135 - l + I(l), 1, 6, mid);
    }
  } else
    ridge(
      [0, 65, 56, 84, 165, 101, 253, 135, 421, 85, 480, 91, 540, 63],
      mid,
      far,
      0.8,
    );
  if (a)
    for (let [x, y, r] of [
      [12, 84, 85],
      [74, 103, 54],
      [406, 100, 66],
      [489, 78, 45],
    ]) {
      b(x, y, r, 2, sky2);
      b(x + 9, y - 2, r * 0.65, 2, sky2);
    }
  if (n === 8 || n === 9 || sp || n === 7) {
    for (let x = 0; x < w; x += 5 + I(7)) {
      let l = 6 + I(n === 8 ? 44 : 23);
      b(x, 135 - l, 9, l, near);
      b(x, 135 - l, 5, l, sp ? "fca46c" : mid);
      for (let k = 2; k < l; k += 4) b(x + 1, 135 - l + k, 2, 1, white);
    }
  }
  b(0, 135, w, 45, water);
  for (let i = 0; i < 720; i++) {
    let y = I(45),
      x = I(w);
    b(x, 135 + y, 1 + I(10), 1, pick([sky2, mid, water, water, white]));
  }
  if (a) {
    arch(110, 137, trim);
    pagoda(56, 131, 5, n === 4 ? "2b5071" : trim);
    pagoda(466, 135, 3);
    pagoda(505, 136, 5);
  }
  if (pink) {
    pagoda(489, 134, 5);
    for (let x of [34, 71]) {
      b(x, 91, 6, 50, "ae252e");
      b(x, 93, 2, 45, "fc6c3a");
      b(x, 127, 6, 13, ink);
    }
    b(24, 92, 63, 5, "dc3224");
    b(27, 103, 58, 4, "d03226");
    b(54, 96, 4, 8, "d94224");
    poly([20, 84, 31, 88, 77, 88, 92, 84, 88, 91, 83, 93, 26, 93], ink);
    arch(441, 140, trim);
  }
  if (sp) {
    town(16, 123, 26);
    town(415, 123, 27);
    for (let j = 0; j < 4; j++) {
      let y = 117 - j * 13,
        u = 11 - j * 2;
      b(55 - u, y - 15, u * 2, 16, near);
      b(55 - u, y - 15, u * 1.35, 16, "ffad5c");
      b(54 - u, y - 14, u * 2 + 2, 2, "ffe0a2");
      for (let i = -u + 1; i < u - 2; i += 4) b(55 + i, y - 10, 2, 7, shade);
    }
    oval(54, 61, 6, 6, gold);
    b(54, 48, 1, 14, ink);
    b(55, 49, 4, 2, trim);
    for (let i = 0; i < 6; i++) arch(i * 43 + 11, 145, near);
  }
  if (n === 8) {
    for (let i = 0; i < 4; i++) {
      let x = 34 + i * 22;
      poly(
        [x, 129, x - 16, 64 + i * 6, x + 12, 77 + i * 6, x + 31, 130],
        white,
      );
      poly([x + 4, 129, x + 12, 77 + i * 6, x + 31, 130], "96acd7");
    }
    b(5, 128, 134, 8, near);
  }
  for (let i = 0; i < 3; i++) {
    let x = 95 + i * 85 + I(37);
    b(x, 147 + i * 10, 19, 3, shade);
    poly(
      [x + 10, 146 + i * 10, x + 10, 131 + i * 10, x + 1, 146 + i * 10],
      cream,
    );
  }
  const ar = ridge(
    [0, 130, 80, 156, 202, 184, 345, 190, 475, 145, 540, 122],
    shade,
    near,
    1,
  );
  for (let i = 0; i < 100; i++) {
    let x = I(w),
      y = ar[x] + I(9);
    if (y > 176) continue;
    b(x, y - 6, 1, 8, shade);
    oval(x, y - 6, 5, 4, near);
    oval(x - 2, y - 7, 3, 2, trim);
  }
  for (let x of [0, 19, 521, 536]) {
    let y = ar[x];
    b(x, y - 67, 4, 71, shade);
    for (let i = 0; i < 9; i++) {
      let u = x + I(38) - 19,
        v = y - 40 - I(40);
      line(x, y - 21, u, v, shade, 2);
      if (sunny) {
        line(x, y - 56, u, y - 44 + I(14), near, 3);
        line(x, y - 56, u, y - 61 + I(8), shade, 3);
      } else {
        oval(u, v, 11, 8, pink ? "f987ab" : near);
        oval(u - 3, v - 4, 9, 6, pink ? "ffb3cf" : trim);
        for (let j = 0; j < 16; j++)
          b(u + I(13) - 8, v + I(9) - 9, 2, 2, pink ? white : sky);
      }
    }
  }
  for (let j = 0; j < 390; j++) {
    let x = I(w);
    b(x, ar[x] + I(19), 2, 1, pick([sky, trim, near, orange]));
  }
  if (a) {
    for (let x of [16, 39, 508, 528]) {
      let y = 80 + I(25);
      b(x, y - 23, 1, 30, shade);
      oval(x, y, 5, 7, "e63221");
      b(x - 2, y - 5, 2, 10, gold);
      b(x - 3, y + 6, 7, 2, ink);
      b(x, y + 8, 1, 4, orange);
    }
  }
  save("land" + n);
}
for (let n = 3; n < 10; n++) portCity(n);

// The research campus, drawn on an orthogonal tile grid.
function campus(cards = false) {
  init(520, 209);
  seed = 51;
  b(0, 0, w, h, "69b9c9");
  for (let j = 0; j < 870; j++)
    b(I(w), I(h), I(9) + 1, 1, pick(["5196b1", "92d2cb", "ffebb4"]));
  let levels = [];
  for (let x = 0; x < w; x++) {
    let base = Math.abs(x - 260) / 260,
      a = base ** 4 * 105;
    let top =
      12 +
      floor((a + Math.sin(x * 0.042) * 5 + 3 * Math.sin(x * 0.075)) / 4) * 4;
    let low =
      198 -
      floor((a + Math.sin(x * 0.085) * 5 + Math.cos(x * 0.033) * 8) / 4) * 4;
    levels[x] = [top, low];
    if (low <= top) continue;
    b(x, top - 3, 1, low - top + 15, "faffd4");
    b(x, top - 2, 1, low - top + 12, "4b5750");
    b(x, top, 1, low - top + 7, x % 9 < 5 ? "b06647" : "d98f50");
    b(x, top, 1, low - top + 3, "388452");
    b(x, top, 1, low - top, "a1ce69");
  }
  for (let i = 0; i < 1900; i++) {
    let x = I(w),
      y = I(h);
    if (y > levels[x][0] && y < levels[x][1] - 3)
      b(x, y, 1 + I(4), 2, pick(["8bc761", "94bd56", "bbe071", "cce976"]));
  }
  function road(x, y, u, v) {
    for (let i = 0; i < 4; i++) {
      let t = 16 - i * 2;
      line(
        x - t / 2,
        y - t / 2,
        u - t / 2,
        v - t / 2,
        ["77ad50", "d59d57", "ffdc8d", "f5cd7c"][i],
        t,
      );
    }
  }
  road(119, 72, 401, 72);
  road(119, 173, 401, 173);
  road(118, 72, 118, 174);
  road(402, 72, 402, 174);
  road(260, 34, 260, 184);
  road(55, 114, 470, 114);
  for (let i = 0; i < 80; i++) {
    let x = 76 + I(370);
    b(x, 110 + I(7), 3, 1, "ffdfa0");
  }
  for (let r = 33; r > 0; r -= 2)
    oval(
      260,
      114,
      r,
      Math.ceil(r * 0.72),
      r === 33
        ? "52874f"
        : r === 31
          ? "c38d51"
          : r > 13
            ? "ffdb92"
            : r === 13
              ? "b26442"
              : "73635c",
    );
  // Rope landing pad and mooring masts
  for (let x of [241, 279]) {
    box(x - 1, 102, 4, 12, "df9b53");
    b(x - 1, 102, 4, 2, white);
  }
  for (let j = 0; j < 130; j++) {
    let x = I(w),
      y = I(h);
    if (
      y > levels[x][0] &&
      y < levels[x][1] &&
      Math.abs(x - 260) > 42 &&
      Math.abs(y - 114) > 14 &&
      (x < 77 || x > 441 || Math.abs(x - 260) < 81 || y < 28 || y > 190)
    ) {
      oval(x, y, 7, 3, "6aab56");
      b(x, y - 8, 2, 9, "884f2e");
      oval(x, y - 10, 7, 7, "34714b");
      oval(x - 1, y - 12, 6, 6, "469747");
      oval(x - 2, y - 14, 4, 4, "82c24e");
      if (I(3) === 0) {
        b(x, y - 14, 2, 2, orange);
        b(x - 4, y - 10, 2, 2, gold);
      }
    }
  }
  for (let i = 0; i < 70; i++) {
    let x = I(390) + 59,
      y = I(160) + 26;
    if (Math.abs(y - 114) > 12 && Math.abs(x - 260) > 44)
      flower(x, y, 1, pick([cream, orange, "ffb6bc"]));
  }
  function building(x, y, j) {
    const hue = ["d45435", "3b7ab0", "985998", "258b77"][j],
      pale = ["ff9f4f", "8bd1da", "df97bb", "86bf74"][j];
    const dark = "3d2c3f";
    oval(x, y + 1, 43, 7, "73a757");
    box(x - 34, y - 28, 69, 32, "c67241");
    b(x - 33, y - 26, 65, 26, "ffe2a6");
    for (let k = 0; k < 4; k++) {
      let u = x - 28 + k * 16;
      box(u, y - 20, 9, 13, dark);
      b(u + 2, y - 18, 5, 8, "44889a");
      b(u + 2, y - 18, 5, 3, "a6edec");
      b(u + 4, y - 18, 1, 8, dark);
      b(u + 1, y - 14, 7, 1, dark);
      b(u - 1, y - 7, 11, 2, hue);
    }
    for (let q of [-1, 1]) {
      b(x + q * 31, y - 22, 2, 23, "c78b4b");
      box(x + q * 35 - 2, y - 36, 6, 39, "ebba7e");
    }
    if (j === 0 || j === 2) {
      for (let v of [-25, -12]) {
        box(x + v, y - 51, 8, 24, "a8513c");
        for (let z = 0; z < 3; z++)
          b(x + v + 1, y - 48 + z * 6, 6, 3, "ffdda6");
        box(x + v - 1, y - 55, 10, 5, dark);
      }
      for (let i = 0; i < 3; i++) {
        let u = x - 38 + i * 25;
        poly([u, y - 26, u + 24, y - 43, u + 26, y - 25], dark);
        poly([u + 4, y - 27, u + 22, y - 40, u + 23, y - 27], hue);
        line(u + 8, y - 28, u + 20, y - 36, pale, 2);
      }
    } else {
      poly(
        [x - 40, y - 24, x - 28, y - 41, x + 28, y - 41, x + 40, y - 24],
        dark,
      );
      poly(
        [x - 37, y - 25, x - 27, y - 39, x + 27, y - 39, x + 37, y - 25],
        hue,
      );
      for (let i = 1; i < 4; i++)
        b(x - 25 - i * 3, y - 40 + i * 4, 51 + i * 6, 1, pale);
    }
    box(x - 39, y - 26, 79, 4, dark);
    b(x - 38, y - 25, 77, 1, pale);
    box(x - 13, y - 35, 27, 37, "ffeab7");
    if (j === 1) {
      oval(x, y - 36, 12, 11, dark);
      oval(x, y - 36, 10, 10, hue);
      b(x, y - 47, 2, 12, pale);
      line(x + 2, y - 42, x + 15, y - 53, dark, 5);
      b(x + 13, y - 55, 5, 8, ink);
    } else {
      poly([x - 16, y - 32, x, y - 48, x + 17, y - 32], dark);
      poly([x - 12, y - 33, x, y - 45, x + 13, y - 33], hue);
      b(x, y - 55, 1, 10, dark);
      b(x + 1, y - 55, 9, 5, orange);
    }
    oval(x, y - 26, 6, 6, dark);
    oval(x, y - 26, 4, 4, pale);
    b(x - 1, y - 30, 2, 8, white);
    b(x - 4, y - 27, 8, 2, white);
    box(x - 8, y - 16, 16, 19, dark);
    box(x - 6, y - 14, 12, 16, hue);
    b(x, y - 13, 1, 14, dark);
    b(x - 2, y - 7, 4, 1, gold);
    for (let i = 0; i < 3; i++)
      b(x - 9 - i, y + 2 + i * 2, 18 + i * 2, 2, i % 2 ? "98663e" : "ffebb7");
    for (let u of [x - 42, x + 39]) {
      box(u, y - 10, 6, 12, "9f503a");
      oval(u + 2, y - 10, 5, 5, "327646");
      oval(u + 1, y - 12, 4, 4, "74be51");
    }
  }
  if (cards) {
    for (let j = 0; j < 4; j++) {
      seed = 81 + j;
      init(210, 86);
      const [sky, haze, mountain, grass, leaf, light] = [
        ["ffd29d", "ffedad", "efa168", "e8aa58", "aa4540", "ff7938"],
        ["a9dbff", "def8ff", "759bc9", "79c0aa", "267773", "64b497"],
        ["9ce5d2", "f6ffcf", "69b7a4", "a8d461", "277052", "66b85e"],
        ["d3bdff", "ffe1f6", "9980ce", "bc8bc5", "754782", "d579b1"],
      ][j];
      b(0, 0, w, h, sky);
      b(0, 37, w, 45, haze);
      oval(j % 2 ? 168 : 41, 29, 14, 14, "fffcde");
      for (const x of [0, 39, 120, 165])
        cloud(x, 10 + I(23), 17 + I(30), white, haze);
      ridge(
        [0, 31, 20, 47, 50, 33, 86, 52, 128, 42, 158, 50, 192, 32, 210, 41],
        mountain,
        haze,
        1,
      );
      b(0, 64, w, 24, grass);
      for (let k = 0; k < 110; k++)
        b(I(w), 64 + I(21), 3 + I(6), 1, pick([light, haze]));
      poly([99, 65, 112, 65, 126, 86, 83, 86], cream);
      for (const x of [6, 21, 34, 48, 57, 152, 164, 177, 192, 206]) {
        let y = 58 + I(16);
        let r = 8 + I(9);
        b(x - 2, y - 24, 4, 26, "633c3e");
        oval(x, y - 20, r, r + 3, leaf);
        oval(x - 3, y - 24, r - 2, r - 2, light);
        for (let i = 0; i < 14; i++)
          b(x + I(15) - 9, y - 30 + I(14), 2, 2, grass);
      }
      building(105, 68, [0, 1, 3, 2][j]);
      for (let k = 0; k < 42; k++) {
        let x = I(w);
        if (Math.abs(x - 105) > 55)
          oval(x, 85 + I(8), 9, 7 + I(7), pick([leaf, light]));
      }
      for (let k = 0; k < 19; k++) {
        let x = I(w);
        if (Math.abs(x - 105) > 54) flower(x, 76 + I(9), 1, white);
      }
      save("hub" + j);
    }
    return;
  }
  building(119, 68, 0);
  building(401, 68, 1);
  building(119, 165, 3);
  building(401, 165, 2);
  save("campus");
}
campus();

// Cultural designs indexed by lib/stops.json. Each badge is drawn on the balloon fabric.
const stops = require("../lib/stops.json");
function badge(n) {
  init(66, 99);
  balloon(33, 2, 30, n % 3);
  const colors = [
    ["184563", "288ac6", "89d7eb"],
    ["764429", "c94723", "ffbe44"],
    ["334b38", "27785a", "7ae281"],
    ["62194b", "d9405a", "ffa394"],
    ["282052", "70458c", "c692ed"],
    ["633322", "d99b26", "fff478"],
  ][(n * 5 + 1) % 6];
  let [D, M, L] = colors,
    T = cream,
    A = "ee442f",
    G = "ffbd24",
    B = "2063ad",
    F = "48b580";
  for (let y = 4; y < 66; y++)
    for (let x = 3; x < 63; x++) {
      const k = (y * w + x) * 4;
      if (!p.data[k + 3] || p.data[k] === 94) continue;
      let t = (x - 33) / 30,
        z = 1 + Math.sin((Math.asin(t) + 1.55) * ((n % 3) + 5));
      let band = y + Math.round(t * t * 4),
        c = z > 0.85 ? L : M;
      if (x > 45 || y > 52) c = c === M ? D : M;
      if (band < 10 || band > 54) c = band % 7 < 3 ? G : D;
      if (band === 12 || band === 52) c = T;
      dot(x, y, c);
    }
  oval(33, 32, 20, 20, D);
  oval(33, 32, 19, 19, G);
  oval(33, 32, 18, 18, n % 2 ? T : "fff2bd");
  const ray = (r, a) => [33 + Math.cos(a) * r, 32 + Math.sin(a) * r];
  const sun = (c) => {
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927;
      line(...ray(9, a), ...ray(15, a), c, 2);
    }
    oval(33, 32, 10, 10, c);
    oval(33, 32, 7, 7, G);
  };
  const mast = (x, y) => {
    line(x, y, x + 2, y - 18, leather, 3);
    for (let i = -3; i <= 3; i++)
      line(x + 2, y - 16, x + 2 + i * 3, y - 24 + i * i, F, 3);
  };
  const trig = (x, y, a, c) => poly([x - a, y, x, y - a * 1.35, x + a, y], c);
  const arcs = (num, c) => {
    for (let i = 0; i < num; i++) {
      let x = 22 + 8 * i;
      oval(x, 35, 3, 4, c);
      b(x - 3, 35, 7, 7, c);
    }
  };
  function posts() {
    b(19, 41, 29, 3, ink);
    for (let i = 0; i < 5; i++) {
      b(20 + i * 6, 28, 3, 13, D);
      b(20 + i * 6, 28, 1, 13, G);
    }
    b(18, 26, 30, 3, ink);
  }
  function waves() {
    for (let y of [41, 44])
      for (let x = 21; x < 45; x++)
        dot(x, y + Math.round(Math.sin(x * 0.67)), B);
  }
  function mountain(x, y, k, c) {
    trig(x, y, k, c);
    trig(x, y - k * 0.85, k * 0.36, white);
  }
  function rosette(c, d, m = 8) {
    for (let j = 0; j < m; j++) {
      let a = (j * 6.283) / m;
      poly(
        [
          ...ray(2, a),
          ...ray(10, a - 0.34),
          ...ray(17, a),
          ...ray(10, a + 0.34),
        ],
        c,
      );
      line(...ray(4, a), ...ray(12, a), d);
    }
    oval(33, 32, 5, 5, d);
    oval(33, 32, 2, 2, c);
  }
  function sail(c, d) {
    b(21, 38, 25, 3, ink);
    line(32, 18, 32, 40, ink, 2);
    poly([29, 22, 29, 36, 19, 36], d);
    poly([35, 19, 35, 36, 46, 36], c);
    waves();
  }
  function spire(x, y, l, c) {
    box(x - 3, y - l, 8, l, c);
    trig(x + 1, y - l, 5, ink);
    b(x, y - l - 10, 1, 7, ink);
    b(x, y - l + 3, 2, 4, white);
  }
  function bridge(c) {
    for (let x of [23, 41]) b(x, 21, 3, 19, c);
    for (let i = 0; i < 25; i++)
      dot(21 + i, 22 + 8 * Math.sin((i / 24) * Math.PI), c);
    b(18, 35, 30, 3, c);
    waves();
  }
  switch (n) {
    case 1:
      poly(
        [
          33, 16, 37, 24, 41, 21, 39, 30, 46, 27, 45, 32, 49, 33, 40, 39, 41,
          42, 34, 41, 34, 48, 32, 48, 32, 41, 25, 42, 26, 39, 17, 33, 21, 31,
          20, 26, 27, 30, 25, 21, 29, 24,
        ],
        "df2418",
      );
      break;
    case 2:
      box(26, 26, 15, 20, leather);
      trig(33, 27, 9, ink);
      oval(33, 33, 5, 5, G);
      line(33, 33, 30, 31, ink);
      line(33, 33, 36, 30, ink);
      break;
    case 10:
      poly([26, 42, 30, 24, 36, 24, 40, 42], A);
      box(28, 21, 11, 7, ink);
      b(30, 22, 7, 4, G);
      b(28, 32, 10, 4, T);
      waves();
      break;
    case 11:
      flower(33, 32, 9, "ea671b");
      flower(33, 32, 5, G, A);
      break;
    case 12:
      sun("f39715");
      b(29, 30, 2, 2, ink);
      b(36, 30, 2, 2, ink);
      b(31, 35, 5, 1, ink);
      break;
    case 13:
      mountain(26, 42, 10, B);
      mountain(38, 42, 13, D);
      break;
    case 14:
      line(32, 18, 32, 30, ink, 3);
      line(32, 26, 23, 44, ink, 3);
      line(32, 26, 41, 44, ink, 3);
      b(26, 29, 15, 2, ink);
      b(23, 36, 21, 3, ink);
      b(21, 44, 7, 2, ink);
      b(38, 44, 7, 2, ink);
      break;
    case 15:
      posts();
      b(21, 22, 24, 3, leather);
      b(28, 19, 10, 3, D);
      break;
    case 16:
      poly([25, 45, 29, 23, 38, 23, 42, 45], B);
      for (let i = 0; i < 4; i++) {
        let a = i * 1.57 + 0.56;
        line(32, 29, 32 + Math.cos(a) * 13, 29 + Math.sin(a) * 13, D, 3);
      }
      oval(33, 30, 2, 2, white);
      break;
    case 17:
      poly(
        [
          19, 30, 33, 30, 37, 20, 39, 23, 43, 20, 45, 31, 40, 31, 39, 45, 35,
          45, 34, 38, 27, 38, 25, 45, 21, 45,
        ],
        A,
      );
      box(26, 30, 10, 7, B);
      b(27, 30, 8, 2, G);
      dot(40, 26, ink);
      break;
    case 18:
      oval(33, 32, 17, 17, "193d5e");
      for (let i = 0; i < 25; i++)
        b(21 + i, 26 + 4 * Math.sin(i / 6), 1, 5 + I(5), i % 4 ? F : "8bfbdf");
      mountain(32, 42, 9, ink);
      break;
    case 19:
      for (let i = 0; i < 3; i++) {
        let x = 20 + i * 9;
        box(x, 25 + i, 9, 16, [B, A, G][i]);
        trig(x + 4, 25 + i, 5, ink);
        b(x + 3, 29, 3, 4, T);
      }
      waves();
      break;
    case 20:
      sail(A, D);
      b(31, 23, 8, 12, "b23623");
      b(33, 23, 2, 12, T);
      break;
    case 21:
      poly([19, 28, 46, 21, 46, 43, 19, 43], leather);
      b(20, 29, 26, 12, "e19255");
      arcs(3, ink);
      break;
    case 22:
      rosette("a57845", white, 14);
      break;
    case 23:
      for (let i of [25, 38]) {
        oval(i, 39 - (i - 25) * 0.24, 5, 4, ink);
        b(i + 3, 22, 3, 16, ink);
      }
      line(28, 23, 41, 19, ink, 4);
      break;
    case 24:
      rosette(A, B, 6);
      flower(33, 32, 4, G, F);
      break;
    case 25:
      box(20, 19, 27, 27, B);
      rosette(T, "469bd8", 8);
      break;
    case 26:
      line(23, 22, 39, 44, leather, 3);
      line(40, 18, 39, 44, leather, 3);
      line(23, 22, 40, 18, D, 3);
      for (let i = 0; i < 4; i++) b(28 + i * 3, 23, 1, 4 + i * 4, G);
      break;
    case 27:
      posts();
      poly([17, 26, 33, 18, 49, 26], B);
      break;
    case 28:
      for (let i = 0; i < 3; i++) {
        let x = 23 + i * 10,
          y = i === 1 ? 25 : 32;
        box(x - 4, y, 9, 43 - y, leather);
        oval(x, y, 5, 5, [F, A, B][i]);
        trig(x, y, 5, G);
      }
      break;
    case 29:
      rosette("15756e", A, 10);
      flower(33, 32, 4, B, T);
      break;
    case 30:
      poly([21, 21, 45, 21, 40, 41, 26, 41], A);
      b(26, 40, 14, 3, ink);
      oval(33, 32, 4, 7, G);
      break;
    case 31:
      sail(A, A);
      b(34, 28, 9, 1, ink);
      b(34, 32, 11, 1, ink);
      break;
    case 32:
      flower(33, 32, 9, "aa4aaf");
      flower(33, 32, 5, "ed90df");
      break;
    case 33:
      oval(33, 30, 11, 13, "187159");
      oval(33, 30, 8, 10, G);
      oval(33, 28, 6, 6, B);
      oval(33, 27, 3, 3, ink);
      b(32, 36, 2, 12, F);
      break;
    case 34:
      for (let j = 0; j < 5; j++) b(28 - j * 2, 24 + 4 * j, 10 + j * 4, 3, F);
      oval(33, 24, 5, 5, G);
      b(32, 30, 2, 13, white);
      break;
    case 35:
      line(33, 29, 33, 45, F, 2);
      line(33, 40, 42, 33, F, 3);
      poly([24, 21, 31, 25, 33, 18, 36, 25, 42, 21, 39, 33, 28, 33], A);
      break;
    case 36:
      sail(leather, G);
      oval(23, 28, 4, 4, T);
      break;
    case 37:
      mast(32, 45);
      oval(33, 32, 3, 4, leather);
      break;
    case 38:
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          oval(33 + 6 * i, 32 + 6 * j, 6, 6, leather);
          oval(33 + 6 * i, 32 + 6 * j, 3, 3, G);
        }
      break;
    case 39:
      flower(33, 32, 9, A, G);
      line(33, 32, 45, 24, G, 2);
      break;
    case 40:
      rosette("e66995", G, 6);
      waves();
      break;
    case 41:
      for (let i = 0; i < 5; i++)
        trig(33, 44 - i * 5, 13 - i * 2, i % 2 ? leather : G);
      b(33, 15, 1, 10, D);
      break;
    case 42:
      rosette(B, A, 12);
      flower(33, 32, 4, F, G);
      break;
    case 43:
      rosette(B, F);
      rosette("156a89", G, 4);
      break;
    case 44:
      oval(35, 28, 12, 12, orange);
      b(30, 30, 4, 14, ink);
      oval(32, 29, 14, 5, ink);
      oval(32, 26, 11, 4, F);
      break;
    case 45:
      trig(26, 41, 10, leather);
      trig(38, 41, 12, G);
      poly([38, 24, 38, 41, 50, 41], "dc7122");
      break;
    case 46:
      oval(33, 32, 16, 16, "183f85");
      for (let i of [-7, 6])
        for (let j of [-6, 6]) flower(33 + i, 32 + j, 3, "82cbe8", white);
      break;
    case 47:
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 5; i++)
          b(21 + i * 5, 20 + j * 4, 5, 4, [ink, A, G, F][(i + j + i * j) % 4]);
      break;
    case 48:
      rosette("187958", B, 8);
      rosette("3ca689", G, 5);
      break;
    case 49:
      oval(33, 32, 17, 17, "153a33");
      line(23, 43, 42, 21, T, 2);
      for (let i = 0; i < 7; i++) {
        let x = 25 + 2 * i,
          y = 41 - i * 2;
        line(x, y, x - 1, y - 8, T);
        line(x, y, x + 7, y - 1, T);
      }
      break;
    case 50:
      mast(26, 45);
      mast(37, 43);
      break;
    case 51:
      bridge("f1a620");
      break;
    case 52:
      bridge(A);
      break;
    case 53:
      spire(32, 44, 19, leather);
      spire(23, 43, 12, G);
      spire(40, 43, 12, G);
      break;
    case 54:
      for (let j = 0; j < 3; j++) {
        let x = 20 + j * 9;
        box(x, 23 + j * 4, 8, 11, leather);
        line(x + 4, 30 + j * 4, x + 10, 34 + j * 4, D, 4);
      }
      break;
    case 55:
      oval(39, 26, 7, 7, A);
      mountain(32, 42, 15, B);
      break;
    case 56:
      oval(33, 32, 17, 17, "586f48");
      flower(33, 32, 8, white, G);
      break;
    case 57:
      for (let i = 0; i < 25; i += 5)
        for (let j = 0; j < 25; j += 5) {
          let x = 21 + i,
            y = 20 + j;
          poly([x, y, x + 5, y + 1, x + 1, y + 5], pick([A, B, F, G]));
        }
      break;
    case 58:
      oval(33, 32, 14, 14, "4b356a");
      oval(33, 31, 10, 10, "f9cdda");
      oval(30, 28, 4, 3, white);
      waves();
      break;
    case 60:
      poly([31, 45, 29, 30, 37, 30, 35, 45], F);
      b(25, 28, 16, 4, D);
      oval(33, 24, 5, 6, orange);
      oval(32, 26, 3, 4, G);
      break;
    case 61:
      box(19, 26, 28, 15, leather);
      box(26, 21, 14, 7, G);
      for (let x of [24, 33, 42]) {
        oval(x, 34, 3, 4, T);
        b(x - 3, 34, 7, 8, T);
      }
      break;
    case 62:
      b(32, 16, 3, 30, B);
      oval(33, 25, 4, 4, A);
      oval(33, 37, 7, 7, A);
      b(30, 33, 4, 2, G);
      waves();
      break;
    case 59:
      poly([25, 44, 30, 24, 37, 24, 41, 44], leather);
      for (let i = 0; i < 5; i++) {
        let x = 21 + i * 6;
        line(32, 33, x, 23, leather, 2);
        oval(x, 25 + I(4), 5, 4, "447238");
      }
      break;
  }
  save("balloon" + n);
}
for (const i of [1, 2, ...stops.map((_, j) => j).slice(10)]) badge(i);

// The Knowledge Club's clock house, separate from the four workshops.
function clubHouse() {
  const stone = "e5ae72",
    roof = "284054",
    glass = "46819a",
    trim = "86353a";
  oval(260, 90, 54, 8, "64924d");
  for (const x of [219, 285]) {
    box(x, 36, 13, 22, trim);
    box(x - 1, 34, 15, 4, stone);
  }
  box(211, 55, 98, 36, stone);
  b(212, 58, 96, 29, "fee5b0");
  poly([206, 57, 216, 40, 304, 40, 314, 57], ink);
  poly([209, 55, 217, 42, 303, 42, 311, 55], roof);
  for (let i = 0; i < 4; i++)
    b(218 - i * 2, 43 + i * 3, 84 + i * 4, 1, "477978");
  box(206, 54, 108, 5, stone);
  for (let x of [216, 232, 278, 294]) {
    box(x, 45, 7, 9, cream);
    b(x + 2, 47, 3, 5, glass);
    box(x - 1, 62, 10, 20, trim);
    b(x + 1, 63, 6, 16, glass);
    b(x + 1, 63, 6, 7, gold);
    b(x + 4, 62, 1, 18, ink);
    b(x, 71, 8, 1, ink);
    b(x - 2, 82, 12, 2, stone);
  }
  box(244, 49, 33, 43, stone);
  box(249, 60, 23, 30, trim);
  box(253, 66, 15, 24, roof);
  for (let x of [242, 249, 268, 275]) {
    box(x, 58, 5, 31, cream);
    b(x + 1, 61, 1, 25, stone);
    box(x - 1, 57, 7, 4, stone);
  }
  b(260, 67, 1, 22, ink);
  b(258, 80, 5, 2, gold);
  for (let i = 0; i < 3; i++)
    box(242 - i * 2, 88 + i * 3, 38 + i * 4, 4, cream);
  poly([237, 56, 260, 32, 284, 56], ink);
  poly([241, 54, 260, 35, 280, 54], trim);
  box(238, 54, 45, 4, cream);
  b(260, 18, 1, 17, ink);
  b(261, 19, 14, 8, orange);
  b(261, 20, 9, 2, gold);
  oval(260, 44, 10, 10, ink);
  oval(260, 44, 9, 9, gold);
  oval(260, 44, 7, 7, cream);
  b(259, 39, 2, 6, ink);
  line(260, 44, 264, 46, ink, 2);
  for (let x of [210, 310]) {
    box(x - 3, 82, 8, 10, trim);
    oval(x, 79, 6, 10, "245747");
    oval(x - 1, 76, 4, 7, "52a759");
  }
}
campus();
clubHouse();
save("club");

function vehicles() {
  const coal = "353346",
    navy = "28364d",
    red = "c43d2d",
    maroon = "862f31",
    brass = "e89036",
    sky = "98d4db";
  function smoke(x, y) {
    for (let i = 0; i < 13; i++) {
      let r = 2 + floor(i * 0.38),
        u = x - i * 3,
        v = y - floor(Math.sqrt(i) * 5);
      oval(u, v, r + 1, r, "a4b6c4");
      oval(u, v - 1, r, r, "f8efde");
      oval(u, v - 2, r - 1, r - 2, "fffef4");
    }
  }
  function wheel(x, y, r, c = red) {
    oval(x, y, r, r, ink);
    oval(x, y, r - 1, r - 1, c);
    oval(x, y, r - 2, r - 2, coal);
    for (let j = 0; j < 8; j++)
      line(
        x,
        y,
        x + Math.cos((j * Math.PI) / 4) * (r - 1),
        y + Math.sin((j * Math.PI) / 4) * (r - 1),
        c,
      );
    oval(x, y, 2, 2, ink);
    b(x - 1, y - 1, 3, 3, gold);
  }
  function windows(x, y, n, gap) {
    for (let i = 0; i < n; i++) {
      let u = x + i * gap;
      box(u, y, gap - 2, 9, sky);
      b(u + 1, y + 1, gap - 4, 2, cream);
      b(u + 1, y + 6, gap - 4, 2, "427795");
      b(u + 2, y, 1, 8, ink);
    }
  }
  // Locomotive and passenger car
  init(134, 64);
  smoke(113, 25);
  box(3, 30, 52, 22, "205c55");
  box(1, 28, 56, 5, coal);
  b(5, 34, 48, 1, gold);
  windows(6, 36, 6, 8);
  b(4, 47, 50, 1, brass);
  box(4, 50, 119, 5, maroon);
  for (let x of [11, 21, 39, 49, 115, 124]) wheel(x, 58, 5, "88869a");
  box(60, 25, 24, 26, red);
  box(57, 23, 29, 5, navy);
  b(59, 25, 25, 1, "62717d");
  windows(63, 30, 2, 10);
  b(63, 42, 18, 6, maroon);
  b(68, 44, 8, 2, gold);
  box(109, 27, 8, 11, coal);
  box(106, 25, 14, 5, coal);
  b(107, 28, 12, 1, brass);
  oval(94, 35, 5, 6, ink);
  oval(94, 35, 4, 5, brass);
  b(92, 30, 2, 5, gold);
  box(83, 35, 39, 16, navy);
  b(84, 38, 37, 3, "567187");
  b(84, 38, 37, 1, sky);
  for (let x of [86, 101, 115]) {
    b(x, 35, 2, 16, brass);
    b(x, 37, 2, 6, gold);
  }
  box(119, 34, 5, 18, coal);
  box(122, 36, 5, 7, gold);
  b(125, 37, 2, 4, white);
  box(60, 49, 69, 5, red);
  b(61, 50, 67, 1, gold);
  for (let x of [69, 85, 101]) wheel(x, 55, 8);
  line(68, 56, 101, 56, ink, 3);
  line(68, 56, 101, 56, "e0c5a5", 2);
  poly([125, 53, 133, 63, 125, 63], maroon);
  save("rail");
  // Twin-funnel ocean liner and sailing packet
  for (let sail of [false, true]) {
    init(128, 78);
    let xs = sail ? [28, 60, 91] : [24, 99];
    for (let x of xs) {
      line(x, 52, x, 6, ink, 2);
      line(x, 7, x - 18, 53, navy);
      line(x + 1, 7, x + 21, 52, navy);
      poly([x, 4, x - 14, 6, x, 9], red);
      if (sail) {
        for (let j = 0; j < 3; j++) {
          const y = 12 + j * 13,
            a = 10 + j * 2;
          line(x - a - 1, y, x + a, y, ink, 2);
          poly(
            [
              x - a,
              y + 1,
              x + a,
              y + 1,
              x + a + 3,
              y + 7,
              x + a + 1,
              y + 13,
              x - a - 2,
              y + 13,
              x - a + 1,
              y + 6,
            ],
            maroon,
          );
          poly(
            [
              x - a + 1,
              y + 2,
              x + a - 1,
              y + 2,
              x + a + 2,
              y + 7,
              x + a,
              y + 12,
              x - a,
              y + 12,
              x - a + 2,
              y + 6,
            ],
            cream,
          );
          b(x - a + 2, y + 3, 2 * a - 3, 2, white);
          b(x - a + 1, y + 10, 2 * a, 2, "efb97a");
        }
      }
    }
    if (!sail) {
      for (let x of [51, 76]) {
        smoke(x, 24);
        box(x - 5, 24, 12, 23, red);
        b(x - 4, 29, 3, 11, orange);
        box(x - 6, 23, 14, 6, coal);
        b(x - 4, 34, 10, 2, gold);
      }
      box(21, 40, 78, 12, cream);
      box(19, 39, 83, 4, maroon);
      windows(27, 43, 9, 8);
    } else {
      line(90, 11, 125, 54, ink);
      poly([108, 34, 122, 51, 110, 51], white);
    }
    box(11, 51, 96, 9, cream);
    for (let i = 0; i < 15; i++) b(16 + i * 6, 53, 3, 4, navy);
    poly([3, 56, 86, 57, 125, 51, 106, 73, 18, 73], ink);
    poly([7, 58, 87, 59, 121, 53, 105, 71, 20, 71], navy);
    line(10, 59, 89, 59, gold);
    line(88, 59, 119, 54, gold);
    for (let i = 0; i < 15; i++) b(18 + i * 6, 62, 2, 2, white);
    b(19, 68, 88, 4, red);
    b(22, 68, 84, 1, orange);
    for (let i = 0; i < 34; i++)
      b(I(116), 72 + I(5), 3 + I(8), 1, pick([white, sky, "5fbac7"]));
    save(sail ? "clipper" : "steamer");
  }
  // Horse-drawn city omnibus
  init(123, 64);
  box(5, 23, 54, 28, maroon);
  b(6, 26, 52, 22, red);
  box(3, 20, 58, 5, coal);
  windows(10, 27, 5, 9);
  box(9, 38, 42, 8, cream);
  b(13, 40, 32, 1, brass);
  b(16, 43, 26, 1, brass);
  box(10, 15, 44, 6, "685045");
  box(12, 9, 16, 9, leather);
  box(33, 8, 18, 10, brass);
  for (let x of [15, 23, 36, 46]) b(x, 9, 2, 9, ink);
  box(56, 35, 16, 5, leather);
  box(63, 42, 10, 3, ink);
  line(61, 24, 64, 33, navy, 5);
  line(63, 33, 69, 34, ink, 4);
  b(69, 35, 3, 8, ink);
  oval(65, 21, 3, 4, "df9965");
  b(61, 13, 7, 6, ink);
  b(59, 18, 12, 2, ink);
  line(63, 26, 71, 29, navy, 3);
  line(70, 30, 113, 35, ink);
  line(56, 47, 100, 42, ink, 2);
  wheel(16, 53, 10, brass);
  wheel(48, 55, 8, brass);
  for (const [x, k] of [
    [85, -1],
    [89, 1],
    [98, -1],
    [100, 1],
  ]) {
    line(x, 42, x + 4 * k, 52, ink, 3);
    line(x + 4 * k, 52, x + 6 * k, 61, ink, 2);
    b(x + 6 * k, 60, 4, 3, ink);
  }
  line(85, 36, 76, 51, ink, 4);
  oval(93, 39, 13, 8, ink);
  oval(93, 39, 12, 7, leather);
  poly(
    [96, 38, 104, 23, 111, 19, 116, 29, 121, 34, 116, 38, 109, 33, 103, 44],
    ink,
  );
  poly(
    [98, 38, 106, 24, 111, 22, 115, 30, 119, 34, 116, 36, 108, 31, 102, 43],
    leather,
  );
  b(111, 19, 2, 6, ink);
  b(111, 26, 2, 2, ink);
  b(116, 34, 4, 2, ink);
  line(101, 32, 106, 42, gold, 2);
  line(85, 40, 105, 40, ink, 2);
  b(92, 32, 2, 12, brass);
  save("omnibus");
  init(540, 36);
  for (let x = 0; x < w; x++) {
    let z = (x % 42) - 21,
      d = 10 + floor(18 - Math.sqrt(Math.max(0, 324 - z * z)));
    b(x, 0, 1, Math.abs(z) >= 18 ? 36 : d, "482d3a");
    b(x, 0, 1, d - 3, "bd6946");
    b(x, 3, 1, 2, "e4965b");
    b(x, 0, 1, 3, ink);
    dot(x, 1, "a6abb8");
    if (x % 42 === 41) b(x, 6, 1, 30, "eb9d66");
  }
  save("viaduct");
  init(540, 36);
  for (let y = 0; y < 36; y++)
    b(0, y, 540, 1, ["79d4d1", "4ea6b9", "317293", "24496a"][floor(y / 9)]);
  for (let i = 0; i < 620; i++)
    b(
      I(540),
      I(36),
      I(10) + 1,
      1,
      pick([sky, "509aac", "74cbc7", "49869f", white]),
    );
  save("harbor");
}
vehicles();
campus(true);

// Draw evening versions from the same indexed city primitives.
function evening(n) {
  const tones = {
    5: ["10183b", "292656", "453b7a", "875281", "cc7585", "ffe5ac"],
    2: ["141631", "24234d", "41306a", "704478", "d26c74", "f4ab87"],
    8: ["0c1838", "142651", "234679", "486bae", "8074ba", "e7a5cd"],
    9: ["09172a", "0a2941", "0f455d", "28687e", "4494a1", "ffb588"],
    3: ["1b1330", "352051", "632d6a", "933e6b", "d55c65", "ffad6e"],
  }[n];
  function colorAt(x, y) {
    return p.data.readUInt32BE((y * w + x) * 4) >>> 8;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = colorAt(x, y),
        r = c >> 16,
        g = (c >> 8) & 255,
        bl = c & 255;
      let color;
      if ((n === 2 && c === 0xfff3c9) || (n !== 2 && c === 0xfffbd4))
        color = "fff2c0";
      else if (
        n !== 2 &&
        y >= 102 &&
        [0xfff0c1, 0xfdf0e5, 0xfff6ca].includes(c)
      )
        color = tones[5];
      else if (y < (n === 2 ? 99 : 102) && r > 164 && g > 153 && bl > 143) {
        const base = tones[Math.min(5, floor(y / 19))];
        color =
          c === 0xfff9e2 || c === 0xffe5e8 || c === 0xf5b5e0
            ? tones[Math.min(4, floor(y / 19) + 1)]
            : base;
      } else if (n === 8 && c === 0xfff9e2 && x < 139 && y < 130)
        color = "c8dbff";
      else if (
        (r > 228 && g > 185 && y > 65 && y < 135) ||
        (n === 2 && r > 237 && g > 195 && bl < 160)
      )
        color = pick(["ffad55", "fff7ad", "ffda84"]);
      else if (r > 200 && g < 133) color = "ee6045";
      else if (y >= 135 && r > 220 && g > 200)
        color = pick([tones[4], tones[2], "ffc773"]);
      else color = tones[Math.min(4, floor((r + g + bl) / 147))];
      dot(x, y, color);
    }
  for (let j = 0; j < 175; j++) {
    const x = I(w),
      y = I(72);
    if (colorAt(x, y) !== parseInt(tones[floor(y / 19)], 16)) continue;
    dot(x, y, "e4dcff");
    if (j % 9 === 0) {
      b(x - 1, y, 3, 1, "fff1d2");
      b(x, y - 2, 1, 5, white);
    }
  }
  save("night" + n);
}
for (const n of [2, 3, 8, 9]) {
  if (n === 2) port();
  else portCity(n);
  evening(n);
}

function cityscape(id, alternate = false) {
  init(540, 180);
  seed = id * 21;
  const night = (id === 41 || id === 17 || id === 62) !== alternate,
    modern = id === 60 || id === 62;
  const [sky, haze, sun, far, mid, near, sea, lit, leaf] =
    id === 17
      ? night
        ? [
            "101535",
            "724873",
            "fff1bc",
            "434466",
            "393453",
            "151936",
            "182e52",
            "ffde85",
            "183e49",
          ]
        : [
            "8cc5ec",
            "ffe1ba",
            "fff4d6",
            "969fb5",
            "7d7380",
            "463b56",
            "498bb0",
            "fff0c8",
            "366267",
          ]
      : alternate
        ? {
            60: [
              "0a1639",
              "5c508d",
              "fff1c8",
              "463c72",
              "253068",
              "121b40",
              "152e58",
              "ffd586",
              "194455",
            ],
            14: [
              "161433",
              "744670",
              "ffeabc",
              "6e496b",
              "51305b",
              "241632",
              "353468",
              "ffc366",
              "b15543",
            ],
            61: [
              "14142d",
              "9c4458",
              "fff4d2",
              "873e59",
              "5e3050",
              "311731",
              "263154",
              "ffcd78",
              "ae5431",
            ],
            41: [
              "99dcf1",
              "ffebbf",
              "fff4d7",
              "c08975",
              "b1554f",
              "533245",
              "388d9c",
              "ffcb6c",
              "328674",
            ],
            62: [
              "96cbff",
              "ffe1c1",
              "fffbea",
              "a39ac1",
              "736692",
              "3a375d",
              "4782ab",
              "fe9390",
              "33736c",
            ],
          }[id]
        : {
            14: [
              "91d6f1",
              "ffebbf",
              "fffef1",
              "bd98a1",
              "bf6b56",
              "502f44",
              "549db9",
              "ffc572",
              "da7542",
            ],
            60: [
              "88c7ff",
              "ffe1b9",
              "fffbe1",
              "9fabc2",
              "5878a2",
              "2d3f66",
              "508caa",
              "ffdf8a",
              "37675c",
            ],
            61: [
              "ffb384",
              "ffe8a5",
              "fff3c7",
              "d98757",
              "ae4b3b",
              "54253c",
              "288e9c",
              "ffd57a",
              "da5832",
            ],
            41: [
              "101838",
              "944271",
              "ffe4a8",
              "653563",
              "41255a",
              "191737",
              "253457",
              "ffba5d",
              "1f4855",
            ],
            62: [
              "131639",
              "83467c",
              "fbe4cd",
              "553978",
              "353267",
              "171837",
              "242752",
              "ff848d",
              "1c4361",
            ],
          }[id];
  const gradient = (a, d, t) =>
    [0, 2, 4]
      .map((i) =>
        floor(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(d.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  for (let i = 0; i < 14; i++)
    b(0, i * 10, w, 10, gradient(sky, haze, Math.min(1, i / 10)));
  if (night)
    for (let k = 0; k < 200; k++) {
      let x = I(w),
        y = I(90);
      dot(x, y, cream);
      if (k % 15 === 0) {
        b(x - 1, y, 3, 1, white);
        b(x, y - 2, 1, 5, white);
      }
    }
  oval(100, 45, 19, 19, sun);
  for (let x of [3, 67, 140, 357, 443, 502])
    cloud(x, 10 + I(55), 20 + I(36), night ? far : white, night ? mid : cream);
  for (let j = 0; j < 2; j++)
    for (let x = 0; x < w;) {
      const height = 10 + I(modern ? (j ? 48 : 68) : 29),
        r = 9 + I(12),
        y = 139 - height,
        c = j ? mid : far;
      b(x, y, r, height, c);
      b(x, y, 4, height, j ? near : mid);
      if (modern) {
        b(x + 3, y - 5, r - 5, 6, c);
        b(x + 4, y - 11, 1, 8, c);
      } else {
        b(x - 1, y - 3, r + 2, 4, j ? near : mid);
        b(x + 1, y - 5, r - 2, 3, j ? near : mid);
      }
      for (let i = x + 5; i < x + r - 1; i += 4)
        for (let k = y + 3; k < 136; k += 5)
          b(i, k, 2, 2, pick([near, lit, lit, c]));
      x += r + I(3);
    }
  b(0, 138, w, 42, sea);
  for (let k = 0; k < 680; k++)
    b(
      I(w),
      138 + I(42),
      1 + I(12),
      1,
      pick([mid, far, night ? lit : white, sea]),
    );
  if (id === 14) {
    for (let j = 0; j < 5; j++) arch(25 + 48 * j, 146, near);
    for (let y = 19; y < 139; y++) {
      const a = 1 + Math.round(34 * ((y - 19) / 120) ** 2.5);
      for (const side of [-1, 1]) {
        let x = 65 + side * a;
        b(x - 1, y, 3, 1, near);
        b(x - side * floor(a * 0.26) - 1, y, 2, 1, mid);
        if (y % 5 === 0) line(x, y, x - side * floor(a * 0.26), y + 5, near);
      }
    }
    for (let y of [65, 94, 115]) {
      let a = 4 + floor(34 * ((y - 19) / 120) ** 2.5);
      box(65 - a, y, a * 2, 5, mid);
    }
    for (let y = 120; y < 137; y++) {
      let d = floor(Math.sqrt(17 ** 2 - (137 - y) ** 2));
      b(65 - d - 2, y, 3, 1, near);
      b(65 + d, y, 3, 1, near);
    }
    b(65, 8, 1, 14, near);
    box(61, 20, 9, 5, mid);
  }
  if (id === 60) {
    for (let x of [50, 476]) {
      for (let j = 0; j < 4; j++)
        box(x + j * 4, 78 - j * 13, 36 - j * 8, 65 + j * 13, far);
      for (let j = 3; j < 34; j += 4)
        b(x + j, 43 + Math.abs(18 - j) * 3, 2, 97 - Math.abs(18 - j) * 3, mid);
      b(x + 17, 14, 2, 28, near);
      b(x + 14, 32, 8, 14, near);
    }
    for (let x of [28, 110, 408, 510]) {
      box(x, 92, 12, 48, mid);
      b(x + 4, 98, 4, 36, near);
      for (let k = -38; k < 39; k++) {
        let y = 94 + floor(Math.sqrt(Math.abs(k)) * 5);
        dot(x + 6 + k, y, near);
        if (k % 4 === 0) b(x + 6 + k, y, 1, 131 - y, near);
      }
    }
    b(0, 129, w, 4, near);
  }
  if (id === 61) {
    box(9, 88, 117, 51, "e29869");
    box(39, 73, 58, 18, "fbca8b");
    for (let y of [71, 85, 96]) {
      let t = y === 71 ? 36 : 4;
      box(t, y, 135 - t * 2, 5, lit);
    }
    for (let x of [24, 45, 67, 89, 110]) {
      oval(x, 113, 8, 11, near);
      b(x - 8, 113, 17, 26, near);
      for (let t of [x - 10, x + 9]) {
        b(t, 100, 3, 39, cream);
        box(t - 1, 132, 5, 7, lit);
      }
      box(x - 3, 90, 7, 6, mid);
    }
    for (let x of [15, 34, 48, 67, 83, 100, 117]) {
      oval(x, 69 + (x < 36 || x > 99 ? 13 : 0), 3, 5, near);
    }
  }
  if (id === 62) {
    for (let k of [-1, 1]) line(64, 92, 64 + k * 29, 139, mid, 6);
    b(61, 23, 7, 114, "7092df");
    b(64, 10, 2, 114, lit);
    for (let [y, r] of [
      [37, 5],
      [60, 11],
      [103, 17],
    ]) {
      oval(64, y, r, r, near);
      oval(64, y, r - 2, r - 2, "c33983");
      oval(61, y - 3, r - 4, r - 4, lit);
      for (let j = -1; j < 2; j++)
        b(65 - r, y + 2 + j * 4, r * 2 - 2, 1, "f6b6ff");
    }
    for (let x of [21, 93, 460, 487]) {
      let y = 40 + I(41);
      poly([x, 138, x, y + 12, x + 16, y, x + 22, 138], near);
      for (let j = y + 15; j < 138; j += 4)
        b(x + 1, j, 16, 1, pick([lit, "4ae4ff", "806cf3"]));
    }
  }
  if (id === 17) {
    // Gamla Stan waterfront, Storkyrkan spire and City Hall across the water.
    const copper = night ? "478888" : "438881",
      brick = night ? "873e47" : "bb5840";
    for (const [x, y] of [
      [85, 48],
      [464, 68],
    ]) {
      b(x - 7, y + 24, 15, 56, brick);
      b(x - 8, y + 24, 17, 3, lit);
      poly(
        [x, y - 20, x - 2, y + 7, x - 9, y + 22, x + 9, y + 22, x + 2, y + 7],
        copper,
      );
      b(x, y - 26, 1, 10, near);
      oval(x, y + 32, 4, 4, lit);
      line(x, y + 32, x + 2, y + 30, near);
    }
    for (let x = 0; x < 540;) {
      const w = 13 + I(12),
        y = 93 + I(20),
        c = pick(
          night
            ? ["aa6540", "914655", "88553d", "b0804e"]
            : ["de9464", "eaaf5e", "f6cf92", "c77258"],
        );
      b(x, y, w, 139 - y, c);
      b(x + w - 3, y, 3, 139 - y, mid);
      poly([x - 1, y, x + 4, y - 8, x + w - 5, y - 8, x + w, y], near);
      b(x + 4, y - 10, 3, 7, near);
      b(x, y, w, 1, lit);
      for (let j = x + 3; j < x + w - 3; j += 5)
        for (let k = y + 4; k < 135; k += 7) {
          b(j, k, 2, 4, near);
          if (I(3)) b(j, k, 2, 3, lit);
        }
      for (let k = 0; k < 8; k++)
        b(x + I(w), 141 + I(36), I(5) + 1, 1, pick([c, lit, sea]));
      x += w;
    }
    b(1, 111, 72, 28, brick);
    b(1, 108, 74, 5, near);
    for (let x = 4; x < 70; x += 7) {
      b(x, 124, 4, 15, near);
      oval(x + 2, 124, 2, 3, near);
      b(x, 116, 3, 3, lit);
    }
    b(26, 53, 24, 85, brick);
    b(43, 53, 7, 85, mid);
    b(24, 52, 28, 4, near);
    b(26, 49, 24, 3, copper);
    for (let x = 28; x < 50; x += 6) {
      b(x, 39, 3, 11, copper);
      b(x, 60, 2, 6, lit);
    }
    poly([23, 40, 31, 32, 34, 21, 42, 21, 45, 32, 53, 40], copper);
    b(37, 13, 2, 9, near);
    for (let [x, y] of [
      [34, 10],
      [41, 10],
      [38, 6],
    ]) {
      b(x - 2, y, 5, 3, gold);
      b(x - 2, y - 1, 1, 1, gold);
      b(x + 2, y - 1, 1, 1, gold);
    }
    b(0, 138, 540, 2, near);
  }
  if (id === 41) {
    for (let [x, h] of [
      [19, 66],
      [48, 86],
      [78, 119],
      [108, 76],
      [462, 77],
      [509, 88],
    ]) {
      b(x, 138 - h, 1, h, gold);
      for (let j = 1; j <= 12; j++) {
        let r = 1 + floor(j * 1.25),
          y = 138 - h + floor((j * h) / 13),
          d = Math.ceil(h / 13);
        b(x - r, y, 2 * r, d, near);
        b(x - r, y, 2 * r, 1, gold);
        b(x - r + 1, y + 1, 2, Math.max(d - 2, 1), orange);
        b(x - 1, y, 3, d, lit);
        if (j > 6) {
          line(x - r, y, x - r - 3, y - 3, gold);
          line(x + r, y, x + r + 3, y - 3, gold);
        }
      }
      for (let j = 0; j < 16; j++)
        b(x + I(12) - 6, 138 + I(41), 2 + I(10), 1, pick([lit, mid, orange]));
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 62; i++) {
      let x = s === -1 ? i : 539 - i,
        y = 142 + floor(i * 0.6);
      oval(x, y, 8, 9, near);
      oval(x, y - 5, 7, 5, i % 6 === 0 ? leaf : near);
      b(x, y - 7, 1, 1, lit);
    }
  if (alternate) return save("city-" + id + (night ? "-night" : "-day"));
  save(
    {
      14: "paris",
      60: "land10",
      61: "land11",
      41: "bangkok",
      17: "stockholm",
      62: "night12",
    }[id],
  );
  if (id === 62) save("land12");
}
for (const n of [14, 60, 61, 41, 62, 17]) cityscape(n);
init(122, 50);
for (let x = 27; x <= 91; x += 16) {
  b(x, 13, 3, 25, ink);
  b(x + 1, 15, 1, 20, gold);
}
poly([16, 16, 29, 4, 89, 4, 101, 16], ink);
poly([20, 14, 30, 6, 88, 6, 97, 14], "dc4d2a");
for (let j of [7, 11, 15]) b(35 - j, j, 49 + j * 2, 2, gold);
poly([3, 24, 16, 32, 97, 32, 119, 15, 111, 34, 94, 46, 22, 46], ink);
poly([7, 29, 16, 34, 97, 34, 116, 21, 109, 33, 93, 43, 23, 43], leather);
b(22, 37, 77, 2, gold);
b(27, 41, 67, 2, orange);
for (let x of [36, 52, 68, 84]) {
  oval(x, 21, 4, 5, orange);
  b(x - 2, 18, 3, 6, gold);
}
for (let j = 0; j < 23; j++)
  b(I(112), 45 + I(5), 6, 1, pick([white, "85cbd9"]));
save("riverboat");
// Add complementary palettes without changing the existing sequence of seeded drawings.
for (const n of [14, 60, 61, 41, 62, 17]) cityscape(n, true);
portCity(5);
evening(5);
