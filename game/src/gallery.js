// The six paintings in The Forger's Gallery.
//
// Every painting is drawn from scratch with canvas vector shapes in a
// 560 x 500 picture space. A painting function receives the set of forgery
// edits that are active in the suspect copy; the original is drawn with an
// empty set. Each edit also has a fixed centre and radius, which the game
// uses for hit-testing and for the rings drawn around found differences,
// so what the player sees and what the game accepts always agree.

export const PICTURE_W = 560;
export const PICTURE_H = 500;

// ---------- small drawing helpers ----------

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function circ(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function seg(c, x1, y1, x2, y2, stroke, width) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}

function box(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function sky(c, top, bottom, h = PICTURE_H) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, PICTURE_W, h);
}

// Deterministic pseudo-random stream, so decorative grain and sparkle are
// identical in the original and the copy (only the listed edits differ).
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function grain(c, seed, alpha = 0.05) {
  const rand = rng(seed + 77);
  c.save();
  for (let i = 0; i < 260; i++) {
    const x = rand() * PICTURE_W;
    const y = rand() * PICTURE_H;
    c.fillStyle = rand() > 0.5 ? `rgba(255,250,235,${alpha})` : `rgba(30,20,10,${alpha})`;
    c.fillRect(x, y, 2.2, 1.4);
  }
  c.restore();
}

function cloud(c, x, y, s, fill = 'rgba(255,255,255,0.92)') {
  ell(c, x, y, 34 * s, 15 * s, fill);
  ell(c, x - 26 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(c, x + 28 * s, y + 5 * s, 26 * s, 13 * s, fill);
  ell(c, x + 2 * s, y - 10 * s, 24 * s, 14 * s, fill);
}

function pine(c, x, y, s, dark = '#1f5c3d', light = '#2e7d52') {
  box(c, x - 3 * s, y - 14 * s, 6 * s, 16 * s, '#6b4630');
  poly(c, [[x, y - 92 * s], [x - 30 * s, y - 34 * s], [x + 30 * s, y - 34 * s]], dark);
  poly(c, [[x, y - 74 * s], [x - 36 * s, y - 12 * s], [x + 36 * s, y - 12 * s]], light);
  poly(c, [[x, y - 92 * s], [x - 13 * s, y - 62 * s], [x + 13 * s, y - 62 * s]], 'rgba(255,255,255,0.85)');
}

function gull(c, x, y, s, stroke = '#33506b') {
  c.beginPath();
  c.arc(x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95);
  c.strokeStyle = stroke;
  c.lineWidth = 2.6 * s;
  c.lineCap = 'round';
  c.stroke();
  c.beginPath();
  c.arc(x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85);
  c.stroke();
}

// ---------- painting 1: harbour at dawn ----------

function paintHarbour(c, v, seed) {
  sky(c, '#7fb2dd', '#f6cf9a', 330);
  // sun (edit: the forger painted it a deeper orange and dropped its rays)
  const sunCol = v.has('sun') ? '#e4572e' : '#ffd166';
  circ(c, 442, 84, 34, sunCol);
  circ(c, 442, 84, 46, 'rgba(255,209,102,0.25)');
  if (!v.has('sun')) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      seg(c, 442 + Math.cos(a) * 52, 84 + Math.sin(a) * 52,
        442 + Math.cos(a) * 66, 84 + Math.sin(a) * 66, '#ffdf8e', 4);
    }
  }
  cloud(c, 110, 70, 1);
  cloud(c, 300, 48, 0.75, 'rgba(255,244,230,0.9)');
  cloud(c, 505, 150, 0.6, 'rgba(255,244,230,0.85)');
  gull(c, 180, 118, 1);
  gull(c, 232, 96, 0.8);
  gull(c, 140, 150, 0.7);
  if (v.has('gull')) gull(c, 352, 128, 0.95); // edit: an extra gull
  // distant headland
  poly(c, [[0, 300], [90, 238], [210, 282], [320, 300], [0, 330]], '#5d7f95');
  poly(c, [[90, 238], [130, 262], [60, 268]], 'rgba(255,255,255,0.35)');
  // sea
  const sea = c.createLinearGradient(0, 300, 0, 500);
  sea.addColorStop(0, '#3d7ea6');
  sea.addColorStop(1, '#1d4e6e');
  c.fillStyle = sea;
  c.fillRect(0, 300, PICTURE_W, 200);
  const rand = rng(seed + 5);
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x = rand() * 540 + 8;
    const y = 312 + rand() * 150;
    const w = 12 + rand() * 26;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    c.stroke();
  }
  // sun path on the water
  c.fillStyle = 'rgba(255,205,110,0.35)';
  for (let i = 0; i < 9; i++) {
    const y = 312 + i * 18;
    const w = 26 + i * 9;
    rr(c, 442 - w / 2 + (i % 2 ? 7 : -7), y, w, 5, 3);
    c.fill();
  }
  // lighthouse on the right rocks (edit: stripes repainted navy)
  poly(c, [[452, 500], [470, 392], [540, 392], [560, 500]], '#4c4a52');
  poly(c, [[470, 392], [505, 368], [540, 392]], '#5d5a66');
  const stripe = v.has('lighthouse') ? '#27436e' : '#c0392b';
  poly(c, [[488, 392], [492, 300], [518, 300], [522, 392]], '#f4efe4');
  poly(c, [[490, 362], [520, 362], [521, 384], [489, 384]], stripe);
  poly(c, [[491, 326], [519, 326], [520, 346], [490, 346]], stripe);
  box(c, 488, 282, 34, 20, '#33313d');
  box(c, 494, 286, 22, 13, '#ffe08a');
  poly(c, [[484, 282], [505, 262], [526, 282]], '#33313d');
  box(c, 499, 366, 12, 26, '#33313d');
  // harbour house on the left (edit: the lit window went dark)
  box(c, 34, 330, 92, 74, '#e8dcc4');
  poly(c, [[26, 332], [80, 296], [134, 332]], '#9c4a32');
  box(c, 70, 362, 22, 42, '#6b4630');
  box(c, 44, 344, 18, 18, v.has('window') ? '#3c4a5a' : '#ffd166');
  box(c, 100, 344, 18, 18, '#ffd166');
  c.strokeStyle = '#8a7a5c';
  c.lineWidth = 2;
  c.strokeRect(44, 344, 18, 18);
  c.strokeRect(100, 344, 18, 18);
  // sailboats
  const boat = (x, y, s, sail, flag) => {
    poly(c, [[x - 34 * s, y], [x + 38 * s, y], [x + 26 * s, y + 18 * s], [x - 22 * s, y + 18 * s]], '#7a4a2b');
    box(c, x - 34 * s, y - 4 * s, 72 * s, 6 * s, '#96603a');
    seg(c, x, y - 2 * s, x, y - 78 * s, '#5b3a22', 3.4 * s);
    poly(c, [[x + 3 * s, y - 76 * s], [x + 3 * s, y - 8 * s], [x + 34 * s, y - 8 * s]], sail);
    poly(c, [[x - 3 * s, y - 70 * s], [x - 3 * s, y - 8 * s], [x - 26 * s, y - 8 * s]], '#f7f2e2');
    if (flag) poly(c, [[x, y - 78 * s], [x + 20 * s, y - 72 * s], [x, y - 65 * s]], '#c0392b');
    ell(c, x, y + 26 * s, 40 * s, 5 * s, 'rgba(255,255,255,0.35)');
  };
  // edit: the big boat's sail was repainted magenta
  boat(215, 392, 1.15, v.has('sail') ? '#d6336c' : '#2a9d8f', true);
  boat(352, 428, 0.85, '#e9c46a', !v.has('flag')); // edit: its flag vanished
  boat(120, 448, 0.7, '#f4a261', true);
  // buoy (edit: repainted green)
  const buoy = v.has('buoy') ? '#2e9e5b' : '#d64541';
  poly(c, [[408, 452], [424, 452], [420, 478], [412, 478]], buoy);
  box(c, 410, 462, 12, 6, '#f7f2e2');
  circ(c, 416, 446, 6, buoy);
  ell(c, 416, 484, 20, 4, 'rgba(255,255,255,0.4)');
  // dock foreground with barrels (edit: one barrel went missing)
  box(c, 0, 462, 300, 38, '#6e4a2f');
  for (let x = 8; x < 300; x += 36) box(c, x, 462, 3, 38, '#59391f');
  box(c, 0, 458, 300, 7, '#86603c');
  const barrel = (x, y) => {
    rr(c, x, y, 30, 40, 7);
    c.fillStyle = '#96603a';
    c.fill();
    box(c, x, y + 9, 30, 5, '#5b3a22');
    box(c, x, y + 26, 30, 5, '#5b3a22');
  };
  barrel(168, 420);
  barrel(202, 420);
  if (!v.has('barrel')) barrel(236, 420);
  // crates and a coiled rope
  box(c, 52, 424, 36, 36, '#b08954');
  c.strokeStyle = '#7a5a34';
  c.lineWidth = 3;
  c.strokeRect(52, 424, 36, 36);
  seg(c, 52, 424, 88, 460, '#7a5a34', 3);
  seg(c, 88, 424, 52, 460, '#7a5a34', 3);
  c.strokeStyle = '#d9c08a';
  c.lineWidth = 4;
  for (const r of [16, 11, 6]) {
    c.beginPath();
    c.ellipse(122, 448, r, r * 0.55, 0, 0, Math.PI * 2);
    c.stroke();
  }
  grain(c, seed);
}

// ---------- painting 2: alpine village ----------

function paintAlpine(c, v, seed) {
  sky(c, '#8ec9e8', '#e8f4fb', 360);
  circ(c, 84, 74, 30, '#ffd166');
  circ(c, 84, 74, 42, 'rgba(255,209,102,0.28)');
  cloud(c, 250, 62, 0.9);
  cloud(c, 460, 92, 0.7);
  // mountains
  poly(c, [[-20, 330], [140, 110], [300, 330]], '#7d94ad');
  poly(c, [[140, 110], [182, 168], [152, 182], [128, 160], [104, 178]], '#ffffff');
  poly(c, [[210, 330], [390, 86], [580, 330]], '#68819c');
  poly(c, [[390, 86], [440, 152], [404, 168], [378, 144], [348, 164]], '#ffffff');
  poly(c, [[330, 330], [480, 180], [580, 330]], '#7d94ad');
  poly(c, [[480, 180], [512, 222], [488, 232], [464, 216]], '#ffffff');
  // ski lift cable and cabin (edit: cabin repainted purple)
  seg(c, 300, 150, 560, 226, '#44586b', 2.5);
  seg(c, 300, 158, 560, 234, '#44586b', 1.6);
  seg(c, 428, 187, 428, 206, '#44586b', 3);
  rr(c, 404, 206, 48, 38, 6);
  c.fillStyle = v.has('cabin') ? '#7d3c98' : '#c0392b';
  c.fill();
  box(c, 410, 213, 36, 16, '#cfe8f5');
  box(c, 426, 213, 3, 16, '#44586b');
  // snow field
  const g = c.createLinearGradient(0, 320, 0, 500);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#d7e9f5');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, 336);
  c.quadraticCurveTo(180, 308, 340, 332);
  c.quadraticCurveTo(470, 350, 560, 334);
  c.lineTo(560, 500);
  c.lineTo(0, 500);
  c.closePath();
  c.fill();
  // pines (edit: one pine by the church was painted out)
  pine(c, 36, 392, 1.05);
  pine(c, 76, 404, 0.8);
  if (!v.has('pine')) pine(c, 318, 398, 0.95);
  pine(c, 522, 404, 1.0);
  pine(c, 486, 416, 0.75);
  // chalets
  const chalet = (x, y, s, roof, wall) => {
    box(c, x, y, 92 * s, 58 * s, wall);
    poly(c, [[x - 10 * s, y + 2 * s], [x + 46 * s, y - 36 * s], [x + 102 * s, y + 2 * s]], roof);
    poly(c, [[x + 20 * s, y - 20 * s], [x + 46 * s, y - 36 * s], [x + 74 * s, y - 19 * s], [x + 60 * s, y - 13 * s], [x + 46 * s, y - 20 * s], [x + 32 * s, y - 13 * s]], '#ffffff');
    box(c, x + 38 * s, y + 28 * s, 18 * s, 30 * s, '#5b3a22');
    box(c, x + 10 * s, y + 16 * s, 16 * s, 16 * s, '#ffd166');
    box(c, x + 66 * s, y + 16 * s, 16 * s, 16 * s, '#ffd166');
    c.strokeStyle = '#7a5a34';
    c.lineWidth = 2 * s;
    c.strokeRect(x + 10 * s, y + 16 * s, 16 * s, 16 * s);
    c.strokeRect(x + 66 * s, y + 16 * s, 16 * s, 16 * s);
  };
  chalet(104, 368, 1, v.has('roof') ? '#2e6e8e' : '#8e3b2f', '#e6d3ae'); // edit: roof colour
  chalet(398, 392, 0.82, '#8e3b2f', '#dcc7a0');
  // chimney smoke over the big chalet (edit: smoke erased)
  box(c, 164, 322, 14, 26, '#9b8b7a');
  if (!v.has('smoke')) {
    circ(c, 176, 306, 10, 'rgba(255,255,255,0.9)');
    circ(c, 190, 288, 14, 'rgba(255,255,255,0.8)');
    circ(c, 208, 266, 18, 'rgba(255,255,255,0.65)');
  }
  // church with clock (edit: the clock tells a different time)
  box(c, 248, 356, 62, 72, '#f0e6d2');
  poly(c, [[242, 358], [279, 326], [316, 358]], '#5d6d7e');
  box(c, 264, 286, 30, 74, '#f0e6d2');
  poly(c, [[258, 288], [279, 248], [300, 288]], '#3d5a73');
  circ(c, 279, 240, 5, '#e9c46a');
  circ(c, 279, 312, 15, '#ffffff');
  c.strokeStyle = '#3d5a73';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(279, 312, 15, 0, Math.PI * 2);
  c.stroke();
  if (v.has('clock')) {
    seg(c, 279, 312, 279, 301, '#333', 3.4);
    seg(c, 279, 312, 288, 316, '#333', 3);
  } else {
    seg(c, 279, 312, 271, 303, '#333', 3.4);
    seg(c, 279, 312, 279, 300, '#333', 3);
  }
  box(c, 270, 392, 18, 36, '#5b3a22');
  // snowman (edits: scarf colour, a missing button)
  circ(c, 150, 470, 26, '#ffffff');
  circ(c, 150, 428, 18, '#ffffff');
  circ(c, 150, 402, 13, '#ffffff');
  circ(c, 145, 399, 2.2, '#333');
  circ(c, 155, 399, 2.2, '#333');
  poly(c, [[150, 403], [168, 406], [150, 409]], '#e67e22');
  const scarf = v.has('scarf') ? '#2a9d8f' : '#c0392b';
  rr(c, 136, 412, 28, 8, 4);
  c.fillStyle = scarf;
  c.fill();
  box(c, 156, 418, 8, 20, scarf);
  circ(c, 150, 430, 2.6, '#333');
  if (!v.has('button')) circ(c, 150, 442, 2.6, '#333');
  seg(c, 134, 428, 112, 410, '#6b4630', 3.4);
  seg(c, 166, 428, 188, 408, '#6b4630', 3.4);
  // sled (edit: painted out entirely)
  if (!v.has('sled')) {
    c.strokeStyle = '#8e3b2f';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(330, 478);
    c.lineTo(392, 478);
    c.quadraticCurveTo(406, 478, 404, 464);
    c.stroke();
    box(c, 338, 462, 52, 7, '#b08954');
    box(c, 344, 452, 40, 10, '#c0392b');
    seg(c, 344, 469, 344, 478, '#6b4630', 3);
    seg(c, 384, 469, 384, 478, '#6b4630', 3);
  }
  // fence and footprints
  for (let x = 18; x < 120; x += 24) {
    box(c, x, 446, 5, 26, '#8a6a45');
  }
  seg(c, 14, 454, 122, 454, '#8a6a45', 4);
  const rand = rng(seed + 9);
  c.fillStyle = 'rgba(160,190,215,0.8)';
  for (let i = 0; i < 26; i++) {
    ell(c, 30 + rand() * 500, 430 + rand() * 62, 5, 2.6, 'rgba(160,190,215,0.7)');
  }
  grain(c, seed);
}

// ---------- painting 3: desert caravan ----------

function paintDesert(c, v, seed) {
  sky(c, '#f2b879', '#fde8c8', 320);
  // sun (edit: a ring was added around it)
  circ(c, 96, 82, 36, '#ffdf8e');
  circ(c, 96, 82, 52, 'rgba(255,190,90,0.3)');
  if (v.has('sunring')) {
    c.strokeStyle = '#e4572e';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(96, 82, 50, 0, Math.PI * 2);
    c.stroke();
  }
  cloud(c, 330, 66, 0.8, 'rgba(255,240,220,0.9)');
  cloud(c, 486, 116, 0.6, 'rgba(255,240,220,0.85)');
  gull(c, 420, 150, 0.8, '#8a5a3a');
  gull(c, 466, 132, 0.65, '#8a5a3a');
  // dunes
  poly(c, [[0, 300], [160, 226], [360, 292], [560, 240], [560, 500], [0, 500]], '#e8b06e');
  poly(c, [[0, 370], [200, 300], [420, 362], [560, 322], [560, 500], [0, 500]], '#dda356');
  poly(c, [[0, 440], [240, 384], [560, 430], [560, 500], [0, 500]], '#d19443');
  c.strokeStyle = 'rgba(160,105,45,0.55)';
  c.lineWidth = 3;
  for (const [x, y, w] of [[60, 356, 120], [330, 330, 140], [120, 428, 160], [400, 414, 120]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w / 2, y - 14, x + w, y - 2);
    c.stroke();
  }
  // oasis pond
  ell(c, 452, 446, 86, 26, '#57b8c9');
  ell(c, 452, 442, 70, 19, '#7fd0dd');
  ell(c, 424, 440, 26, 6, 'rgba(255,255,255,0.55)');
  // palms (edit: the tall palm lost its dates)
  const palm = (x, y, s, dates) => {
    c.strokeStyle = '#8a5a34';
    c.lineWidth = 9 * s;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 10 * s, y - 60 * s, x + 26 * s, y - 108 * s);
    c.stroke();
    const tx = x + 26 * s;
    const ty = y - 108 * s;
    c.strokeStyle = '#2e7d52';
    c.lineWidth = 5 * s;
    for (const a of [-2.7, -2.1, -1.5, -0.9, -0.35]) {
      c.beginPath();
      c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + Math.cos(a) * 44 * s, ty + Math.sin(a) * 34 * s - 12 * s,
        tx + Math.cos(a) * 66 * s, ty + Math.sin(a) * 52 * s + 16 * s);
      c.stroke();
    }
    if (dates) {
      for (const [dx, dy] of [[-8, 12], [2, 16], [12, 11], [-2, 24], [8, 23]]) {
        circ(c, tx + dx * s, ty + dy * s, 5.4 * s, '#e4572e');
      }
    }
    circ(c, tx - 4 * s, ty + 4 * s, 6 * s, '#6b4630');
    circ(c, tx + 8 * s, ty + 5 * s, 6 * s, '#6b4630');
  };
  palm(398, 448, 1.12, !v.has('dates'));
  palm(512, 452, 0.85, true);
  // tent with banner (edits: stripe colour, one banner flag colour)
  poly(c, [[52, 428], [140, 322], [228, 428]], '#f0e0c0');
  poly(c, [[52, 428], [140, 322], [112, 428]], '#e2cda2');
  poly(c, [[112, 428], [140, 366], [168, 428]], '#5b3a22');
  const stripe = v.has('tent') ? '#2a7f9e' : '#c0392b';
  poly(c, [[84, 388], [196, 388], [208, 404], [72, 404]], stripe);
  seg(c, 140, 322, 140, 292, '#6b4630', 4);
  poly(c, [[140, 292], [172, 300], [140, 310]], '#e9c46a');
  // string of flags from tent to a pole
  seg(c, 140, 330, 292, 372, '#6b4630', 2);
  const flagCols = ['#c0392b', '#e9c46a', '#2a9d8f', '#e76f51', '#4361ee'];
  for (let i = 0; i < 5; i++) {
    const t = 0.14 + i * 0.18;
    const x = 140 + (292 - 140) * t;
    const y = 330 + (372 - 330) * t + Math.sin(t * Math.PI) * 10;
    const col = i === 2 && v.has('banner') ? '#9b5de5' : flagCols[i];
    poly(c, [[x - 9, y], [x + 9, y + 2], [x, y + 20]], col);
  }
  seg(c, 292, 372, 292, 448, '#6b4630', 4);
  // camels (edits: saddle blanket colour, a missing bell)
  const camel = (x, y, s, blanket, bell) => {
    c.fillStyle = '#c68b4e';
    ell(c, x, y, 52 * s, 27 * s, '#c68b4e');
    ell(c, x - 16 * s, y - 26 * s, 20 * s, 16 * s, '#c68b4e');
    ell(c, x + 18 * s, y - 25 * s, 19 * s, 15 * s, '#bd8145');
    // neck and head
    c.strokeStyle = '#c68b4e';
    c.lineWidth = 15 * s;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + 44 * s, y - 12 * s);
    c.quadraticCurveTo(x + 66 * s, y - 34 * s, x + 62 * s, y - 58 * s);
    c.stroke();
    ell(c, x + 70 * s, y - 60 * s, 15 * s, 9 * s, '#c68b4e', -0.25);
    circ(c, x + 66 * s, y - 63 * s, 2.4 * s, '#333');
    poly(c, [[x + 56 * s, y - 68 * s], [x + 60 * s, y - 78 * s], [x + 64 * s, y - 67 * s]], '#b57a3e');
    // legs
    c.strokeStyle = '#b57a3e';
    c.lineWidth = 8 * s;
    for (const dx of [-38, -22, 26, 42]) {
      c.beginPath();
      c.moveTo(x + dx * s, y + 18 * s);
      c.lineTo(x + dx * s + (dx < 0 ? -3 : 3) * s, y + 62 * s);
      c.stroke();
    }
    // tail
    c.strokeStyle = '#a06a34';
    c.lineWidth = 4 * s;
    c.beginPath();
    c.moveTo(x - 52 * s, y - 8 * s);
    c.quadraticCurveTo(x - 62 * s, y + 16 * s, x - 56 * s, y + 34 * s);
    c.stroke();
    // saddle blanket
    rr(c, x - 26 * s, y - 34 * s, 52 * s, 30 * s, 5 * s);
    c.fillStyle = blanket;
    c.fill();
    box(c, x - 26 * s, y - 14 * s, 52 * s, 5 * s, '#f4e3b2');
    for (let i = 0; i < 5; i++) circ(c, x - 18 * s + i * 9 * s, y - 24 * s, 2.6 * s, '#f4e3b2');
    if (bell) {
      circ(c, x + 56 * s, y - 38 * s, 6 * s, '#e9c46a');
      circ(c, x + 56 * s, y - 35 * s, 2 * s, '#8a6a1f');
    }
  };
  camel(316, 392, 1.02, v.has('blanket') ? '#4361ee' : '#c0392b', !v.has('bell'));
  camel(168, 452, 0.72, '#2a9d8f', true);
  // clay pots by the tent (edit: one pot painted out)
  const pot = (x, y, s, col) => {
    poly(c, [[x - 13 * s, y], [x + 13 * s, y], [x + 9 * s, y + 26 * s], [x - 9 * s, y + 26 * s]], col);
    box(c, x - 15 * s, y - 6 * s, 30 * s, 7 * s, col);
    box(c, x - 11 * s, y + 10 * s, 22 * s, 4 * s, 'rgba(255,240,210,0.7)');
  };
  pot(66, 446, 1, '#b5563c');
  if (!v.has('pot')) pot(102, 452, 0.85, '#9c4a32');
  pot(134, 446, 1.05, '#c96f4a');
  // cactus (edit: it flowered in the copy)
  const cx = 512;
  rr(c, cx - 11, 300, 22, 74, 10);
  c.fillStyle = '#2e7d52';
  c.fill();
  rr(c, cx - 32, 322, 14, 34, 7);
  c.fill();
  box(c, cx - 32, 348, 22, 12, '#2e7d52');
  rr(c, cx + 18, 312, 14, 30, 7);
  c.fill();
  box(c, cx + 8, 334, 24, 12, '#2e7d52');
  if (v.has('flower')) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ell(c, cx + Math.cos(a) * 9, 292 + Math.sin(a) * 7, 7, 5, '#ef6f9c', a);
    }
    circ(c, cx, 292, 5, '#ffd166');
  }
  // rocks and tufts
  ell(c, 250, 478, 30, 12, '#b98a5a');
  ell(c, 282, 484, 20, 9, '#a87a4c');
  c.strokeStyle = '#7a9e4f';
  c.lineWidth = 3;
  for (const x of [356, 372, 486]) {
    for (const dx of [-7, 0, 7]) seg(c, x + dx, 478, x + dx * 1.8, 458, '#7a9e4f', 3);
  }
  grain(c, seed);
}

// ---------- painting 4: the greenhouse ----------

function paintGreenhouse(c, v, seed) {
  sky(c, '#bfe6d8', '#eef7e4');
  // glass arch
  c.save();
  c.beginPath();
  c.moveTo(30, 500);
  c.lineTo(30, 190);
  c.quadraticCurveTo(30, 30, 280, 26);
  c.quadraticCurveTo(530, 30, 530, 190);
  c.lineTo(530, 500);
  c.closePath();
  c.clip();
  const glass = c.createLinearGradient(0, 0, 0, 500);
  glass.addColorStop(0, '#d8f2e4');
  glass.addColorStop(1, '#a8d8b8');
  c.fillStyle = glass;
  c.fillRect(0, 0, 560, 500);
  circ(c, 452, 92, 30, 'rgba(255,225,140,0.9)');
  cloud(c, 150, 84, 0.8, 'rgba(255,255,255,0.75)');
  // panes
  c.strokeStyle = 'rgba(70,120,95,0.55)';
  c.lineWidth = 4;
  for (const x of [110, 195, 280, 365, 450]) {
    c.beginPath();
    c.moveTo(x, 500);
    c.lineTo(x, 60);
    c.stroke();
  }
  for (const y of [150, 250, 350]) {
    c.beginPath();
    c.moveTo(20, y);
    c.lineTo(540, y);
    c.stroke();
  }
  c.beginPath();
  c.arc(280, 190, 250, Math.PI, 0);
  c.stroke();
  c.restore();
  c.strokeStyle = '#3d6b52';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(30, 500);
  c.lineTo(30, 190);
  c.quadraticCurveTo(30, 30, 280, 26);
  c.quadraticCurveTo(530, 30, 530, 190);
  c.lineTo(530, 500);
  c.stroke();
  // floor path
  poly(c, [[228, 500], [262, 372], [298, 372], [336, 500]], '#d9c49a');
  for (let i = 0; i < 4; i++) {
    const y = 396 + i * 28;
    seg(c, 252 - i * 6, y, 310 + i * 7, y, '#b89a6c', 3);
  }
  box(c, 0, 470, 560, 30, '#8fbf7a');
  // leafy plant helper
  const plant = (x, y, s, colA, colB) => {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      const lx = x + Math.cos(a) * 34 * s;
      const ly = y + Math.sin(a) * 40 * s;
      ell(c, lx, ly, 20 * s, 9 * s, i % 2 ? colA : colB, a + 0.5);
    }
    circ(c, x, y - 8 * s, 9 * s, colB);
  };
  const potPlant = (x, y, s, flower) => {
    plant(x, y - 26 * s, s, '#2e7d52', '#43a05f');
    poly(c, [[x - 24 * s, y], [x + 24 * s, y], [x + 17 * s, y + 38 * s], [x - 17 * s, y + 38 * s]], '#b5563c');
    box(c, x - 27 * s, y - 8 * s, 54 * s, 10 * s, '#9c4a32');
    if (flower) {
      for (const [dx, dy] of [[-24, -52], [0, -66], [24, -50], [-12, -38], [14, -40]]) {
        circ(c, x + dx * s, y + dy * s, 8 * s, flower);
        circ(c, x + dx * s, y + dy * s, 3.2 * s, '#fff3c4');
      }
    }
  };
  // edit: the left flowers were repainted violet
  potPlant(96, 420, 1.15, v.has('flowers') ? '#9b5de5' : '#ef6f9c');
  potPlant(466, 420, 1.15, '#f4a261');
  potPlant(176, 452, 0.9, '#e9c46a');
  potPlant(392, 452, 0.9, '#ef6f9c');
  plant(52, 356, 1.3, '#1f5c3d', '#2e7d52');
  plant(512, 356, 1.3, '#1f5c3d', '#2e7d52');
  // hanging baskets (edit: the left basket vanished)
  const basket = (x, y) => {
    seg(c, x, 60, x, y - 26, '#6b7a5a', 3);
    poly(c, [[x - 30, y], [x + 30, y], [x + 20, y + 26], [x - 20, y + 26]], '#8a5a34');
    plant(x, y - 8, 0.85, '#2e7d52', '#57b06e');
    for (const dx of [-26, 0, 26]) circ(c, x + dx, y - 22, 6, '#ef6f9c');
  };
  if (!v.has('basket')) basket(128, 168);
  basket(432, 168);
  // fountain with a duck (edit: the duck was painted out)
  ell(c, 280, 392, 74, 20, '#7fb6c9');
  ell(c, 280, 386, 74, 20, '#a8d8e8');
  box(c, 268, 330, 24, 58, '#9db8c4');
  ell(c, 280, 332, 40, 12, '#a8d8e8');
  ell(c, 280, 328, 40, 12, '#cdeef7');
  circ(c, 280, 308, 10, '#9db8c4');
  c.strokeStyle = 'rgba(120,200,235,0.9)';
  c.lineWidth = 3.4;
  for (const dx of [-34, -16, 16, 34]) {
    c.beginPath();
    c.moveTo(280, 304);
    c.quadraticCurveTo(280 + dx, 322, 280 + dx * 1.5, 384);
    c.stroke();
  }
  if (!v.has('duck')) {
    ell(c, 238, 378, 15, 10, '#ffd166');
    circ(c, 250, 368, 8, '#ffd166');
    poly(c, [[256, 368], [266, 371], [256, 374]], '#e67e22');
    circ(c, 252, 366, 1.8, '#333');
  }
  // bench with cushion (edit: cushion colour)
  box(c, 56, 300, 104, 10, '#7a5a34');
  box(c, 56, 322, 104, 10, '#7a5a34');
  box(c, 60, 282, 8, 56, '#6b4630');
  box(c, 148, 282, 8, 56, '#6b4630');
  box(c, 56, 286, 104, 8, '#8a6a45');
  rr(c, 76, 304, 64, 16, 6);
  c.fillStyle = v.has('cushion') ? '#4361ee' : '#c0392b';
  c.fill();
  // watering can (edit: repainted orange)
  const can = v.has('can') ? '#e67e22' : '#2a9d8f';
  rr(c, 448, 322, 46, 36, 6);
  c.fillStyle = can;
  c.fill();
  poly(c, [[448, 332], [420, 312], [414, 322], [446, 346]], can);
  circ(c, 416, 316, 8, can);
  c.strokeStyle = can;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(498, 340, 14, -1.2, 1.2);
  c.stroke();
  // butterflies (edits: one changed colour, an extra one appeared)
  const butterfly = (x, y, s, col) => {
    ell(c, x - 11 * s, y - 6 * s, 12 * s, 8 * s, col, -0.6);
    ell(c, x + 11 * s, y - 6 * s, 12 * s, 8 * s, col, 0.6);
    ell(c, x - 9 * s, y + 7 * s, 9 * s, 6 * s, col, 0.5);
    ell(c, x + 9 * s, y + 7 * s, 9 * s, 6 * s, col, -0.5);
    ell(c, x, y, 3.4 * s, 11 * s, '#33313d');
    seg(c, x, y - 10 * s, x - 8 * s, y - 20 * s, '#33313d', 1.8 * s);
    seg(c, x, y - 10 * s, x + 8 * s, y - 20 * s, '#33313d', 1.8 * s);
  };
  butterfly(196, 210, 1.1, v.has('butterfly') ? '#4361ee' : '#f39c12');
  butterfly(372, 240, 0.9, '#9b5de5');
  if (v.has('extra-butterfly')) butterfly(300, 150, 1.0, '#ef6f9c');
  // wooden sign (edit: its arrow flipped)
  box(c, 492, 428, 8, 44, '#6b4630');
  rr(c, 452, 402, 88, 30, 5);
  c.fillStyle = '#b08954';
  c.fill();
  c.fillStyle = '#5b3a22';
  c.font = 'bold 15px Georgia, serif';
  c.textAlign = 'center';
  c.fillText(v.has('sign') ? '← ROSES' : 'ROSES →', 496, 422);
  grain(c, seed);
}

// ---------- painting 5: the toy shop window ----------

function paintToyshop(c, v, seed) {
  sky(c, '#5d4a7a', '#8a6fae');
  // window frame and awning
  box(c, 18, 18, 524, 464, '#3d2f52');
  box(c, 34, 34, 492, 432, '#f7e8d0');
  for (let i = 0; i < 8; i++) {
    poly(c, [[18 + i * 66, 18], [84 + i * 66, 18], [76 + i * 66, 62], [26 + i * 66, 62]],
      i % 2 ? '#f4efe4' : '#c0392b');
  }
  // shelves
  for (const y of [196, 322, 448]) {
    box(c, 44, y, 472, 12, '#8a5a34');
    box(c, 44, y + 12, 472, 5, '#6b4630');
  }
  // teddy bear (edit: bow colour)
  const tx = 118;
  const ty = 150;
  circ(c, tx - 24, ty - 34, 14, '#b08954');
  circ(c, tx + 24, ty - 34, 14, '#b08954');
  circ(c, tx - 24, ty - 34, 7, '#e6cfa8');
  circ(c, tx + 24, ty - 34, 7, '#e6cfa8');
  ell(c, tx, ty + 26, 34, 32, '#b08954');
  ell(c, tx, ty + 30, 20, 22, '#e6cfa8');
  circ(c, tx, ty - 16, 27, '#b08954');
  ell(c, tx, ty - 6, 13, 9, '#e6cfa8');
  circ(c, tx - 10, ty - 22, 3.2, '#333');
  circ(c, tx + 10, ty - 22, 3.2, '#333');
  ell(c, tx, ty - 10, 5, 3.6, '#5b3a22');
  ell(c, tx - 36, ty + 18, 12, 20, '#b08954', 0.5);
  ell(c, tx + 36, ty + 18, 12, 20, '#b08954', -0.5);
  ell(c, tx - 24, ty + 54, 15, 10, '#b08954');
  ell(c, tx + 24, ty + 54, 15, 10, '#b08954');
  const bow = v.has('bow') ? '#2a9d8f' : '#d6336c';
  poly(c, [[tx, ty + 8], [tx - 18, ty - 2], [tx - 18, ty + 18]], bow);
  poly(c, [[tx, ty + 8], [tx + 18, ty - 2], [tx + 18, ty + 18]], bow);
  circ(c, tx, ty + 8, 5, bow);
  // kite (edit: a tail bow went missing)
  poly(c, [[262, 84], [306, 130], [262, 196], [218, 130]], '#e76f51');
  poly(c, [[262, 84], [306, 130], [262, 130]], '#e9c46a');
  poly(c, [[262, 130], [218, 130], [262, 196]], '#2a9d8f');
  seg(c, 262, 84, 262, 196, 'rgba(90,50,20,0.5)', 2);
  seg(c, 218, 130, 306, 130, 'rgba(90,50,20,0.5)', 2);
  c.strokeStyle = '#6b4630';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(262, 196);
  c.quadraticCurveTo(240, 232, 266, 258);
  c.quadraticCurveTo(288, 280, 272, 306);
  c.stroke();
  const tailBows = [[254, 222], [262, 252], [276, 282]];
  tailBows.forEach(([x, y], i) => {
    if (i === 1 && v.has('kitebow')) return;
    poly(c, [[x, y], [x - 13, y - 7], [x - 13, y + 7]], '#4361ee');
    poly(c, [[x, y], [x + 13, y - 7], [x + 13, y + 7]], '#4361ee');
  });
  // robot (edit: eye colour)
  const rx = 420;
  rr(c, rx - 34, 118, 68, 62, 10);
  c.fillStyle = '#9db8c4';
  c.fill();
  rr(c, rx - 26, 76, 52, 44, 9);
  c.fillStyle = '#b8ccd6';
  c.fill();
  seg(c, rx, 76, rx, 58, '#7a94a4', 4);
  circ(c, rx, 54, 7, '#e4572e');
  const eye = v.has('roboteye') ? '#e4572e' : '#2a9d8f';
  circ(c, rx - 13, 96, 7, eye);
  circ(c, rx + 13, 96, 7, eye);
  circ(c, rx - 13, 96, 2.6, '#123');
  circ(c, rx + 13, 96, 2.6, '#123');
  box(c, rx - 14, 108, 28, 5, '#5d6d7e');
  circ(c, rx - 16, 140, 8, '#e9c46a');
  circ(c, rx + 2, 140, 8, '#e76f51');
  circ(c, rx + 18, 140, 6, '#2a9d8f');
  box(c, rx - 24, 158, 48, 10, '#7a94a4');
  seg(c, rx - 34, 130, rx - 54, 158, '#7a94a4', 11);
  seg(c, rx + 34, 130, rx + 54, 104, '#7a94a4', 11);
  circ(c, rx - 56, 162, 8, '#9db8c4');
  circ(c, rx + 56, 100, 8, '#9db8c4');
  box(c, rx - 26, 180, 16, 16, '#7a94a4');
  box(c, rx + 10, 180, 16, 16, '#7a94a4');
  // toy train (edit: the middle car changed colour)
  const trainY = 292;
  const carCols = ['#c0392b', v.has('train') ? '#9b5de5' : '#2a9d8f', '#e9c46a'];
  carCols.forEach((col, i) => {
    const x = 76 + i * 92;
    rr(c, x, trainY - 34, 78, 36, 5);
    c.fillStyle = col;
    c.fill();
    box(c, x + 8, trainY - 26, 18, 16, '#eaf6fb');
    box(c, x + 34, trainY - 26, 18, 16, '#eaf6fb');
    circ(c, x + 18, trainY + 8, 11, '#33313d');
    circ(c, x + 60, trainY + 8, 11, '#33313d');
    circ(c, x + 18, trainY + 8, 4.5, '#c9c9c9');
    circ(c, x + 60, trainY + 8, 4.5, '#c9c9c9');
    if (i < 2) seg(c, x + 78, trainY - 12, x + 92, trainY - 12, '#5d6d7e', 4);
  });
  box(c, 84, trainY - 58, 16, 26, '#33313d');
  circ(c, 92, trainY - 66, 9, 'rgba(255,255,255,0.85)');
  circ(c, 104, trainY - 80, 12, 'rgba(255,255,255,0.7)');
  // drum (edit: stripe colour)
  ell(c, 428, 252, 46, 14, '#f4efe4');
  box(c, 382, 252, 92, 52, '#c0392b');
  ell(c, 428, 304, 46, 14, '#a93226');
  const drumStripe = v.has('drum') ? '#2a9d8f' : '#e9c46a';
  for (let i = 0; i < 4; i++) {
    const x = 392 + i * 24;
    poly(c, [[x, 256], [x + 12, 278], [x, 300], [x - 6, 278]], drumStripe);
  }
  seg(c, 396, 246, 362, 206, '#b08954', 5);
  circ(c, 360, 203, 7, '#e6cfa8');
  seg(c, 452, 244, 486, 210, '#b08954', 5);
  circ(c, 488, 207, 7, '#e6cfa8');
  // alphabet blocks (edit: one letter changed)
  const blocks = [
    [84, 404, 'A', '#e76f51'], [128, 404, 'B', '#2a9d8f'],
    [106, 362, v.has('block') ? 'R' : 'C', '#4361ee'],
  ];
  for (const [x, y, letter, col] of blocks) {
    rr(c, x, y, 42, 42, 5);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 2.4;
    c.strokeRect(x + 6, y + 6, 30, 30);
    c.fillStyle = '#ffffff';
    c.font = 'bold 26px Georgia, serif';
    c.textAlign = 'center';
    c.fillText(letter, x + 21, y + 31);
  }
  // rocking horse (edit: mane colour)
  const hx = 268;
  const hy = 392;
  ell(c, hx, hy, 52, 26, '#c98d5a');
  poly(c, [[hx + 38, hy - 14], [hx + 66, hy - 44], [hx + 84, hy - 34], [hx + 58, hy - 2]], '#c98d5a');
  ell(c, hx + 76, hy - 38, 17, 11, '#c98d5a', 0.4);
  circ(c, hx + 72, hy - 42, 3, '#333');
  poly(c, [[hx + 58, hy - 52], [hx + 64, hy - 66], [hx + 70, hy - 50]], '#a06a34');
  const mane = v.has('mane') ? '#4361ee' : '#8e3b2f';
  for (let i = 0; i < 5; i++) {
    ell(c, hx + 44 + i * 6, hy - 34 + i * 7, 9, 15, mane, 0.5);
  }
  rr(c, hx - 20, hy - 28, 42, 24, 6);
  c.fillStyle = '#2a9d8f';
  c.fill();
  seg(c, hx - 36, hy + 18, hx - 44, hy + 44, '#a06a34', 9);
  seg(c, hx + 34, hy + 18, hx + 44, hy + 44, '#a06a34', 9);
  c.strokeStyle = mane;
  c.lineWidth = 8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(hx - 50, hy - 8);
  c.quadraticCurveTo(hx - 72, hy + 14, hx - 62, hy + 40);
  c.stroke();
  c.strokeStyle = '#8a5a34';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(hx - 78, hy + 40);
  c.quadraticCurveTo(hx, hy + 66, hx + 80, hy + 38);
  c.stroke();
  // balloons (edit: one balloon vanished)
  const balloon = (x, y, col) => {
    ell(c, x, y, 24, 30, col);
    ell(c, x - 8, y - 10, 7, 11, 'rgba(255,255,255,0.5)', -0.4);
    poly(c, [[x - 5, y + 30], [x + 5, y + 30], [x, y + 38]], col);
    c.strokeStyle = '#8a7a5c';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y + 38);
    c.quadraticCurveTo(x - 8, y + 58, x + 2, y + 76);
    c.stroke();
  };
  balloon(452, 372, '#e4572e');
  if (!v.has('balloon')) balloon(498, 396, '#4361ee');
  balloon(420, 414, '#e9c46a');
  // price tag (edit: the price changed)
  c.save();
  c.translate(196, 452);
  c.rotate(-0.12);
  rr(c, -42, -16, 84, 32, 6);
  c.fillStyle = '#fff8e6';
  c.fill();
  c.strokeStyle = '#c9a86a';
  c.lineWidth = 2;
  c.stroke();
  circ(c, -32, 0, 4, '#e8dcc4');
  c.fillStyle = '#8e3b2f';
  c.font = 'bold 19px Georgia, serif';
  c.textAlign = 'center';
  c.fillText(v.has('price') ? '£9' : '£5', 6, 7);
  c.restore();
  grain(c, seed);
}

// ---------- painting 6: the coral reef ----------

function paintReef(c, v, seed) {
  const water = c.createLinearGradient(0, 0, 0, 500);
  water.addColorStop(0, '#3fa7c9');
  water.addColorStop(0.6, '#1d6e96');
  water.addColorStop(1, '#144a6e');
  c.fillStyle = water;
  c.fillRect(0, 0, 560, 500);
  // light rays
  c.fillStyle = 'rgba(255,255,220,0.13)';
  for (const x of [60, 170, 300, 430]) {
    poly(c, [[x, 0], [x + 46, 0], [x + 110, 500], [x + 10, 500]], 'rgba(255,255,220,0.10)');
  }
  // sandy floor
  poly(c, [[0, 438], [160, 414], [380, 436], [560, 420], [560, 500], [0, 500]], '#e8d29a');
  ell(c, 120, 462, 70, 12, 'rgba(190,160,100,0.6)');
  ell(c, 430, 470, 84, 13, 'rgba(190,160,100,0.6)');
  // seaweed
  const weed = (x, y, s, col) => {
    c.strokeStyle = col;
    c.lineWidth = 8 * s;
    c.lineCap = 'round';
    for (const dx of [-14, 0, 14]) {
      c.beginPath();
      c.moveTo(x + dx * s, y);
      c.bezierCurveTo(x + (dx - 16) * s, y - 40 * s, x + (dx + 16) * s, y - 76 * s, x + dx * s, y - 112 * s);
      c.stroke();
    }
  };
  weed(48, 452, 1, '#2e8b6e');
  weed(522, 448, 1.1, '#27795e');
  weed(486, 456, 0.8, '#35a07c');
  // coral branches
  const coral = (x, y, s, col) => {
    c.strokeStyle = col;
    c.lineCap = 'round';
    const branch = (bx, by, ang, len, w, depth) => {
      if (depth === 0 || len < 8) { circ(c, bx, by, w * 0.9, col); return; }
      const ex = bx + Math.cos(ang) * len;
      const ey = by + Math.sin(ang) * len;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(ex, ey);
      c.stroke();
      branch(ex, ey, ang - 0.45, len * 0.72, w * 0.72, depth - 1);
      branch(ex, ey, ang + 0.4, len * 0.7, w * 0.7, depth - 1);
    };
    branch(x, y, -Math.PI / 2, 44 * s, 11 * s, 4);
  };
  coral(104, 452, 1, '#ef6f9c');
  coral(160, 458, 0.75, '#f49ac1');
  coral(452, 454, 0.9, '#e76f51');
  // anemone
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI - Math.PI;
    seg(c, 330 + Math.cos(a) * 8, 448, 330 + Math.cos(a) * 30, 448 + Math.sin(a) * 30, '#9b5de5', 6);
    circ(c, 330 + Math.cos(a) * 30, 448 + Math.sin(a) * 30, 4.4, '#c39bf0');
  }
  // fish helper
  const fish = (x, y, s, col, fin, flip = 1) => {
    c.save();
    c.translate(x, y);
    c.scale(flip * s, s);
    poly(c, [[-26, 0], [-44, -16], [-44, 16]], fin);
    ell(c, 0, 0, 30, 17, col);
    poly(c, [[-4, -15], [8, -26], [14, -13]], fin);
    ell(c, 6, 6, 10, 7, fin, 0.5);
    circ(c, 18, -4, 3.6, '#ffffff');
    circ(c, 19, -4, 2, '#123');
    c.strokeStyle = 'rgba(0,0,0,0.25)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(8, 0, 12, -1.1, 1.1);
    c.stroke();
    c.restore();
  };
  // school (edit: one fish changed colour)
  fish(120, 120, 0.9, '#f4a261', '#e76f51');
  fish(196, 92, 0.75, '#f4a261', '#e76f51');
  fish(262, 126, 0.85, v.has('fish') ? '#4361ee' : '#f4a261', '#e76f51');
  fish(170, 168, 0.65, '#f4a261', '#e76f51');
  fish(330, 84, 0.7, '#f4a261', '#e76f51');
  // striped angelfish (edit: a stripe went missing)
  fish(452, 150, 1.25, '#ffd166', '#33313d', -1);
  c.save();
  c.translate(452, 150);
  c.scale(-1.25, 1.25);
  box(c, -16, -16, 8, 32, '#33313d');
  if (!v.has('stripe')) box(c, 2, -17, 8, 34, '#33313d');
  c.restore();
  // turtle (edit: a shell spot vanished)
  const turtle = (x, y) => {
    ell(c, x - 44, y + 16, 20, 10, '#57a773', 0.6);
    ell(c, x + 40, y + 20, 20, 10, '#57a773', -0.6);
    ell(c, x - 40, y - 20, 17, 9, '#57a773', -0.5);
    ell(c, x, y, 54, 36, '#2e7d52');
    ell(c, x, y, 44, 28, '#3f9e66');
    const spots = [[-24, -12], [0, -18], [24, -10], [-14, 8], [14, 10], [0, -2]];
    spots.forEach(([dx, dy], i) => {
      if (i === 4 && v.has('turtle')) return;
      ell(c, x + dx, y + dy, 10, 8, '#2e7d52');
    });
    circ(c, x + 62, y - 8, 14, '#57a773');
    circ(c, x + 67, y - 12, 2.6, '#123');
    c.strokeStyle = '#2e5c3d';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(x + 66, y - 2, 6, 0.2, 1.6);
    c.stroke();
  };
  turtle(196, 262);
  // octopus (edit: it gained a bow)
  const ox = 428;
  const oy = 300;
  c.strokeStyle = '#e07a9a';
  c.lineWidth = 13;
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const dx = -44 + i * 22;
    c.beginPath();
    c.moveTo(ox + dx * 0.6, oy + 30);
    c.quadraticCurveTo(ox + dx, oy + 58, ox + dx + (i % 2 ? 14 : -14), oy + 66);
    c.stroke();
  }
  ell(c, ox, oy, 46, 42, '#ef8fab');
  ell(c, ox - 14, oy - 18, 16, 12, 'rgba(255,255,255,0.35)', -0.4);
  circ(c, ox - 16, oy + 2, 6, '#ffffff');
  circ(c, ox + 16, oy + 2, 6, '#ffffff');
  circ(c, ox - 16, oy + 3, 3.2, '#123');
  circ(c, ox + 16, oy + 3, 3.2, '#123');
  ell(c, ox - 30, oy + 16, 8, 5, 'rgba(230,90,120,0.6)');
  ell(c, ox + 30, oy + 16, 8, 5, 'rgba(230,90,120,0.6)');
  c.strokeStyle = '#a63d5c';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(ox, oy + 12, 9, 0.25, Math.PI - 0.25);
  c.stroke();
  if (v.has('bow')) {
    poly(c, [[ox + 26, oy - 38], [ox + 8, oy - 48], [ox + 8, oy - 28]], '#ffd166');
    poly(c, [[ox + 26, oy - 38], [ox + 44, oy - 48], [ox + 44, oy - 28]], '#ffd166');
    circ(c, ox + 26, oy - 38, 5, '#e9a13b');
  }
  // treasure chest (edit: it closed in the copy)
  const chx = 252;
  const chy = 448;
  box(c, chx - 42, chy - 34, 84, 38, '#7a4a2b');
  box(c, chx - 42, chy - 34, 84, 8, '#96603a');
  if (v.has('chest')) {
    c.beginPath();
    c.arc(chx, chy - 34, 42, Math.PI, 0);
    c.fillStyle = '#8a5a34';
    c.fill();
    box(c, chx - 6, chy - 76, 12, 44, '#5d6d7e');
  } else {
    c.save();
    c.translate(chx - 42, chy - 34);
    c.rotate(-0.9);
    c.beginPath();
    c.arc(42, 0, 42, Math.PI, 0);
    c.fillStyle = '#8a5a34';
    c.fill();
    c.restore();
    for (const [dx, dy, col] of [[-26, -40, '#ffd166'], [-8, -48, '#ef6f9c'], [12, -46, '#7fd0dd'], [28, -38, '#ffd166'], [0, -38, '#c39bf0']]) {
      circ(c, chx + dx, chy + dy, 8, col);
    }
    ell(c, chx, chy - 34, 40, 10, '#e9c46a');
  }
  box(c, chx - 6, chy - 36, 12, 40, '#5d6d7e');
  rr(c, chx - 10, chy - 24, 20, 22, 4);
  c.fillStyle = '#e9c46a';
  c.fill();
  circ(c, chx, chy - 15, 4, '#8a6a1f');
  // starfish (edit: colour) and shell with pearl (edit: pearl gone)
  const star = (x, y, s, col) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 13 * s : 30 * s;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = col;
    c.fill();
    for (const [dx, dy] of [[0, 0], [-10, 6], [10, 6], [0, -14]]) {
      circ(c, x + dx * s, y + dy * s, 2.6 * s, 'rgba(255,255,255,0.65)');
    }
  };
  star(84, 452, 1, v.has('starfish') ? '#9b5de5' : '#f4843c');
  ell(c, 386, 462, 30, 16, '#f2c4ce');
  c.strokeStyle = '#d88ca0';
  c.lineWidth = 3;
  for (const dx of [-18, -6, 6, 18]) seg(c, 386, 462, 386 + dx, 446, '#d88ca0', 3);
  if (!v.has('pearl')) {
    circ(c, 386, 448, 9, '#ffffff');
    circ(c, 383, 445, 3, 'rgba(200,225,240,0.9)');
  }
  // bubbles (edit: one bubble stream lost its biggest bubble)
  const bubbles = (x, y, big) => {
    const list = [[0, 0, 7], [12, -30, 5], [-8, -58, 6], [6, -92, 4.4]];
    if (big) list.push([-2, -128, 10]);
    for (const [dx, dy, r] of list) {
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      c.stroke();
      circ(c, x + dx - r * 0.35, y + dy - r * 0.35, r * 0.28, 'rgba(255,255,255,0.8)');
    }
  };
  bubbles(96, 330, !v.has('bubble'));
  bubbles(500, 250, true);
  bubbles(330, 210, false);
  grain(c, seed, 0.04);
}

// ---------- the casebook ----------

export const CASES = [
  {
    id: 'harbour',
    title: 'Harbour at Dawn',
    artist: 'after M. Verano',
    time: 170,
    paint: paintHarbour,
    diffs: [
      { id: 'sun', x: 442, y: 84, r: 44, label: 'the sun lost its rays' },
      { id: 'gull', x: 352, y: 128, r: 30, label: 'an extra gull appeared' },
      { id: 'lighthouse', x: 505, y: 345, r: 40, label: 'lighthouse stripes repainted' },
      { id: 'window', x: 53, y: 353, r: 26, label: 'a lit window went dark' },
      { id: 'sail', x: 240, y: 350, r: 42, label: 'the big sail changed colour' },
      { id: 'flag', x: 362, y: 360, r: 28, label: 'a boat flag vanished' },
      { id: 'buoy', x: 416, y: 462, r: 30, label: 'the buoy was repainted' },
      { id: 'barrel', x: 251, y: 440, r: 32, label: 'a barrel went missing' },
    ],
  },
  {
    id: 'alpine',
    title: 'Alpine Village',
    artist: 'after H. Brunner',
    time: 165,
    paint: paintAlpine,
    diffs: [
      { id: 'cabin', x: 428, y: 225, r: 38, label: 'the lift cabin changed colour' },
      { id: 'smoke', x: 192, y: 284, r: 38, label: 'the chimney smoke was erased' },
      { id: 'clock', x: 279, y: 312, r: 28, label: 'the church clock tells another time' },
      { id: 'roof', x: 150, y: 348, r: 40, label: 'a chalet roof was repainted' },
      { id: 'pine', x: 318, y: 356, r: 42, label: 'a pine tree was painted out' },
      { id: 'scarf', x: 150, y: 414, r: 24, label: "the snowman's scarf changed colour" },
      { id: 'button', x: 150, y: 444, r: 20, label: 'a snowman button is missing' },
      { id: 'sled', x: 368, y: 468, r: 42, label: 'the sled vanished' },
    ],
  },
  {
    id: 'desert',
    title: 'The Desert Caravan',
    artist: 'after S. Amrani',
    time: 160,
    paint: paintDesert,
    diffs: [
      { id: 'sunring', x: 96, y: 82, r: 46, label: 'a ring was added round the sun' },
      { id: 'dates', x: 427, y: 344, r: 34, label: 'the palm lost its dates' },
      { id: 'tent', x: 140, y: 396, r: 42, label: 'the tent stripe changed colour' },
      { id: 'banner', x: 216, y: 366, r: 30, label: 'a banner flag changed colour' },
      { id: 'blanket', x: 316, y: 368, r: 42, label: 'a saddle blanket was repainted' },
      { id: 'bell', x: 373, y: 353, r: 28, label: "the camel's bell vanished" },
      { id: 'pot', x: 102, y: 464, r: 30, label: 'a clay pot went missing' },
      { id: 'flower', x: 512, y: 292, r: 30, label: 'the cactus flowered' },
    ],
  },
  {
    id: 'greenhouse',
    title: 'The Greenhouse',
    artist: 'after E. Lindqvist',
    time: 155,
    paint: paintGreenhouse,
    diffs: [
      { id: 'basket', x: 128, y: 162, r: 42, label: 'a hanging basket vanished' },
      { id: 'butterfly', x: 196, y: 210, r: 34, label: 'a butterfly changed colour' },
      { id: 'extra-butterfly', x: 300, y: 150, r: 34, label: 'an extra butterfly appeared' },
      { id: 'duck', x: 246, y: 374, r: 30, label: 'the fountain duck was painted out' },
      { id: 'flowers', x: 96, y: 360, r: 42, label: 'the left flowers were repainted' },
      { id: 'cushion', x: 108, y: 312, r: 36, label: 'the bench cushion changed colour' },
      { id: 'can', x: 462, y: 338, r: 40, label: 'the watering can was repainted' },
      { id: 'sign', x: 496, y: 417, r: 38, label: 'the sign arrow flipped' },
    ],
  },
  {
    id: 'toyshop',
    title: 'The Toy Shop Window',
    artist: 'after R. Okafor',
    time: 150,
    paint: paintToyshop,
    diffs: [
      { id: 'bow', x: 118, y: 158, r: 32, label: "the teddy's bow changed colour" },
      { id: 'kitebow', x: 262, y: 252, r: 30, label: 'a kite-tail bow went missing' },
      { id: 'roboteye', x: 420, y: 96, r: 32, label: "the robot's eyes changed colour" },
      { id: 'train', x: 207, y: 272, r: 42, label: 'a train car was repainted' },
      { id: 'drum', x: 428, y: 278, r: 44, label: 'the drum pattern changed colour' },
      { id: 'block', x: 127, y: 383, r: 34, label: 'a letter block changed its letter' },
      { id: 'mane', x: 322, y: 364, r: 38, label: "the rocking horse's mane was repainted" },
      { id: 'balloon', x: 498, y: 396, r: 38, label: 'a balloon vanished' },
      { id: 'price', x: 196, y: 452, r: 36, label: 'the price tag was altered' },
    ],
  },
  {
    id: 'reef',
    title: 'The Coral Reef',
    artist: 'after L. Moreau',
    time: 145,
    paint: paintReef,
    diffs: [
      { id: 'fish', x: 262, y: 126, r: 40, label: 'one fish in the school changed colour' },
      { id: 'stripe', x: 446, y: 150, r: 36, label: 'the angelfish lost a stripe' },
      { id: 'turtle', x: 210, y: 272, r: 40, label: 'a turtle shell spot vanished' },
      { id: 'bow', x: 454, y: 262, r: 32, label: 'the octopus gained a bow' },
      { id: 'chest', x: 252, y: 416, r: 46, label: 'the treasure chest was shut' },
      { id: 'starfish', x: 84, y: 452, r: 38, label: 'the starfish changed colour' },
      { id: 'pearl', x: 386, y: 452, r: 32, label: 'the pearl was taken' },
      { id: 'bubble', x: 94, y: 202, r: 32, label: 'the biggest bubble is missing' },
    ],
  },
];
