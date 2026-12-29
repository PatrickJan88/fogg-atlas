// Original 32px explorer portraits. Slot 0 belongs to the top-hatted Director.
const fs = require("node:fs"),
  { PNG } = require("pngjs");
const ink = "231e30",
  gold = "ffbf42",
  ivory = "fff4cc",
  red = "c9313e";
const complexions = [
  ["ffd3a0", "ea9564", "b75337"],
  ["9a4935", "72372b", "5b2526"],
  ["ce754c", "a34c3c", "833536"],
  ["ffb783", "e6875a", "b14c37"],
  ["efab67", "c76b44", "984030"],
];
// silhouette, complexion, hair, highlight, coat, trim, accessory
const people = [
  ["bun", 0, "6f2c2d", "bd5031", "126353", "ffd159", "round"], // Librarian
  ["quiff", 2, "31303b", "6a6471", "243775", "e89b3a", "beard"], // Theorist
  ["wrap", 1, "723277", "ae54a4", "324484", "72c8bc", "stud"], // Methodologist
  ["wave", 0, "dfd3bf", "fff4d8", "245d6a", "bd4d27", "specs"], // Critic
  ["braids", 4, "342436", "6a4140", "227767", "ffeaca", "ribbon"], // Advocate
  ["curls", 2, "392133", "763f42", "233d73", "fb5546", "pin"], // Head of PM
  ["cap", 4, "272338", "575369", "1b4e87", "72cbda", "moustache"], // DeepSeek
  ["beret", 0, "9d3829", "f47034", "206072", "e83e3d", "freckles"], // Mistral
  ["bob", 0, "211e34", "484167", "64366c", "fdc03c", "clip"], // Kimi
  ["pilot", 3, "60312a", "a75631", "86402f", "eac264", "goggles"], // Grok
  ["silver", 1, "c5c6db", "fff7ed", "512653", "55b6ae", "square"], // Claude
  ["operator", 3, "742739", "da5735", "075368", "fc6139", "headset"], // OpenRouter
];
people.forEach(([style, tone, hair, shine, coat, trim, acc], index) => {
  const skin = complexions[tone],
    [light, mid, shadow] = skin,
    p = new PNG({ width: 32, height: 32 });
  const box = (x, y, w, h, c) => {
    const rgb = parseInt(c, 16);
    for (let j = Math.max(0, y); j < Math.min(y + h, 32); j++)
      for (let i = Math.max(x, 0); i < Math.min(x + w, 32); i++) {
        const k = (j * 32 + i) * 4;
        p.data[k] = rgb >> 16;
        p.data[k + 1] = rgb >> 8;
        p.data[k + 2] = rgb;
        p.data[k + 3] = 255;
      }
  };
  const oval = (x, y, a, b, c) => {
    for (let j = -b; j <= b; j++) {
      const dx = Math.round(a * Math.sqrt(1 - (j * j) / (b * b)));
      box(x - dx, y + j, dx * 2 + 1, 1, c);
    }
  };
  const ball = (x, y, a, b, c) => {
    oval(x, y, a, b, ink);
    oval(x, y, a - 1, b - 1, c);
  };
  const lady = ["bun", "wrap", "braids", "curls", "beret", "bob", "operator"].includes(style);
  if (style === "operator") {
    ball(9, 18, 6, 9, hair);
    ball(23, 18, 5, 9, hair);
    box(5, 19, 2, 5, shine);
    box(24, 19, 2, 5, shine);
  }
  if (style === "bun") {
    ball(11, 6, 6, 5, hair);
    box(8, 3, 5, 1, shine);
    box(6, 7, 10, 2, gold);
  }
  if (style === "bob" || style === "beret") {
    ball(15, 16, 11, 12, hair);
    box(4, 16, 23, 9, ink);
    box(5, 15, 21, 9, hair);
    box(6, 15, 2, 7, shine);
    box(24, 16, 1, 6, shine);
  }
  if (style === "wrap") {
    ball(15, 15, 11, 13, hair);
    ball(9, 24, 7, 6, hair);
    box(6, 18, 3, 9, shine);
  }
  if (style === "curls") {
    for (const [x, y, a] of [
      [6, 17, 5],
      [25, 18, 5],
      [8, 10, 6],
      [24, 9, 6],
      [14, 7, 6],
      [19, 6, 5],
      [8, 22, 4],
      [25, 22, 4],
    ]) {
      ball(x, y, a, a, hair);
      box(x - 2, y - a + 1, 3, 2, shine);
    }
  }
  // Coat, high collar, clasp.
  ball(16, 33, 14, 9, coat);
  box(12, 21, 9, 7, ink);
  box(13, 22, 7, 6, mid);
  for (let i = 0; i < 5; i++) {
    box(10 + i, 26 + i, 4, 2, ivory);
    box(19 - i, 26 + i, 4, 2, ivory);
  }
  box(15, 28, 3, 4, trim);
  box(13, 28, 7, 2, trim);
  box(16, 28, 2, 2, gold);
  if (style === "pilot" || style === "wrap") {
    box(8, 25, 16, 3, trim);
    box(10, 28, 5, 4, trim);
    box(9, 25, 9, 1, ivory);
  }
  ball(16, 14, 10, 10, hair);
  box(8, 12, 17, 9, ink);
  box(10, 19, 13, 5, ink);
  box(13, 23, 8, 2, ink);
  box(9, 11, 15, 9, mid);
  box(11, 18, 11, 5, mid);
  box(13, 22, 7, 2, mid);
  box(12, 11, 12, 8, light);
  box(13, 18, 10, 3, light);
  box(15, 20, 6, 2, light);
  box(7, 15, 3, 4, mid);
  box(8, 16, 1, 2, shadow);
  // Eyebrows, lashes, cheeks.
  for (const x of [12, 20]) {
    box(x - 1, 13, 4, 1, hair);
    box(x, 15, 2, 3, ink);
    if (lady) {
      box(x === 12 ? x - 1 : x + 1, 15, 2, 1, ink);
      box(x - 1, 18, 3, 1, tone === 1 ? "c05d49" : "f28567");
    }
  }
  box(17, 17, 1, 2, mid);
  box(17, 19, 2, 1, shadow);
  box(15, 21, 5, 1, lady ? "982943" : ink);
  box(19, 20, 1, 1, lady ? "982943" : ink);
  if (lady) {
    box(7, 19, 2, 3, gold);
    box(7, 19, 1, 1, ivory);
  }
  if (style === "wrap") {
    oval(15, 8, 10, 4, hair);
    box(9, 5, 10, 2, shine);
    box(7, 9, 9, 2, shine);
    box(6, 11, 4, 5, hair);
    box(22, 9, 3, 3, shine);
    box(9, 10, 3, 2, gold);
  } else {
    box(8, 9, 16, 2, hair);
    box(9, 8, 12, 2, shine);
    box(8, 10, 4, 3, hair);
    box(8, 12, 2, 4, hair);
    box(23, 10, 2, 4, hair);
  }
  if (style === "curls") {
    for (const [x, y] of [
      [9, 11],
      [12, 9],
      [17, 8],
      [21, 8],
      [24, 11],
    ]) {
      oval(x, y, 3, 2, hair);
      box(x - 1, y - 2, 2, 1, shine);
    }
    box(6, 9, 4, 2, red);
    box(7, 8, 2, 4, red);
    box(7, 9, 2, 2, gold);
  }
  if (style === "braids") {
    for (const x of [6, 24]) {
      for (let j = 0; j < 4; j++) ball(x + (j % 2), 16 + j * 3, 2, 2, hair);
      box(x - 1, 24, 4, 2, red);
    }
    box(7, 7, 17, 2, red);
    box(17, 10, 6, 2, hair);
    box(9, 10, 4, 2, hair);
  }
  if (style === "bun") {
    box(10, 10, 5, 2, hair);
    box(8, 12, 3, 2, hair);
    box(20, 8, 3, 1, gold);
  }
  if (style === "bob") {
    box(9, 9, 15, 4, hair);
    box(15, 11, 2, 2, light);
    box(7, 7, 3, 3, red);
    box(6, 8, 5, 1, gold);
    box(8, 6, 1, 5, ivory);
  }
  if (style === "beret") {
    ball(14, 7, 12, 5, "b21f3a");
    box(13, 1, 2, 2, ink);
    box(6, 5, 11, 2, "ee4953");
    box(7, 10, 17, 2, ink);
    box(6, 12, 3, 3, hair);
    box(9, 19, 4, 1, shadow);
    box(21, 19, 2, 1, shadow);
  }
  if (style === "quiff" || style === "wave" || style === "silver") {
    ball(18, 7, 8, 4, hair);
    box(9, 6, 14, 4, hair);
    box(13, 5, 9, 2, shine);
    box(10, 7, 5, 2, shine);
    if (style === "wave") {
      box(8, 11, 3, 4, hair);
      box(20, 8, 4, 3, hair);
    }
    if (style === "silver") {
      box(9, 10, 4, 2, hair);
      box(19, 9, 4, 3, hair);
    }
  }
  if (acc === "round" || acc === "specs" || acc === "square") {
    const frame = acc === "round" ? "462434" : ink;
    for (const x of [13, 21]) {
      box(x - 3, 13, 6, 1, frame);
      box(x - 3, 18, 6, 1, frame);
      box(x - 4, 14, 1, 4, frame);
      box(x + 3, 14, 1, 4, frame);
      box(x - 2, 14, 1, 1, ivory);
      if (acc !== "round") {
        box(x - 4, 13, 8, 1, frame);
        box(x - 4, 18, 8, 1, frame);
      }
    }
    box(16, 15, 2, 1, frame);
  }
  if (acc === "beard") {
    box(9, 18, 3, 4, hair);
    box(11, 20, 4, 4, hair);
    box(13, 22, 9, 3, hair);
    box(21, 19, 3, 4, hair);
    box(14, 20, 8, 1, hair);
    box(16, 21, 4, 1, ivory);
    box(15, 23, 4, 1, shine);
  }
  if (style === "cap") {
    ball(16, 7, 11, 5, coat);
    box(6, 8, 21, 4, ink);
    box(6, 8, 19, 2, trim);
    box(14, 5, 4, 3, gold);
    box(14, 20, 8, 2, hair);
    box(12, 21, 3, 2, hair);
    box(21, 21, 2, 2, hair);
    box(17, 20, 1, 1, mid);
  }
  if (style === "pilot") {
    // Close-fitting flight cap, cropped sideburns and a chestnut beard.
    ball(16, 7, 10, 6, hair);
    box(10, 4, 12, 3, shine);
    box(15, 2, 2, 5, mid);
    box(11, 12, 12, 1, light);
    box(15, 13, 4, 1, light);
    box(9, 14, 2, 6, hair);
    box(23, 14, 2, 6, hair);
    box(9, 19, 3, 3, ink);
    box(22, 19, 3, 3, ink);
    box(10, 21, 14, 3, ink);
    box(12, 23, 10, 2, ink);
    box(10, 19, 3, 3, hair);
    box(21, 19, 3, 3, hair);
    box(12, 21, 10, 3, hair);
    box(14, 20, 8, 2, ink);
    box(13, 21, 2, 1, ink);
    box(16, 22, 4, 1, ivory);
    box(14, 23, 2, 1, shine);
    box(6, 7, 21, 3, ink);
    for (const x of [11, 21]) {
      ball(x, 8, 4, 4, gold);
      oval(x, 8, 2, 2, "264965");
      box(x - 1, 7, 2, 2, "96e2f5");
      box(x - 1, 7, 1, 1, ivory);
    }
    box(5, 13, 3, 7, ink);
    box(5, 14, 2, 4, gold);
  }
  if (style === "operator") {
    // Telegraph operator with a peaked cap, winged brass badge and receiver.
    ball(15, 7, 11, 6, coat);
    box(9, 4, 12, 2, "19869a");
    box(7, 6, 5, 2, "19869a");
    box(6, 8, 20, 2, ink);
    box(8, 9, 17, 1, gold);
    box(10, 10, 18, 2, ink);
    box(14, 10, 12, 1, coat);
    box(12, 5, 10, 1, ivory);
    box(13, 6, 8, 1, gold);
    ball(17, 6, 2, 2, gold);
    box(17, 5, 1, 2, ivory);
    box(6, 11, 2, 6, ink);
    ball(6, 17, 4, 4, ink);
    oval(6, 17, 3, 3, gold);
    oval(6, 17, 2, 2, coat);
    box(5, 16, 2, 1, ivory);
    box(6, 20, 2, 3, ink);
    box(7, 22, 6, 1, ink);
    box(11, 21, 3, 3, ink);
    box(12, 22, 1, 1, gold);
    box(10, 25, 13, 2, trim);
    box(11, 25, 6, 1, gold);
  }
  fs.writeFileSync("public/crew-" + (index + 1) + ".png", PNG.sync.write(p));
});
