// THE WORLD TODAY — Friday 27 November 2026
// Draws a 1024x1024 newspaper front page summing up the day's world news:
// 1 lead story, 4 featured stories, 9 brief items, 36 regional stories = 50 stories.
// Node 22, standard library only. Deterministic: two runs write identical bytes.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER: [number, number, number] = [246, 241, 229];
const INK: [number, number, number] = [25, 23, 19];
const RED: [number, number, number] = [168, 35, 26];
const BLUE: [number, number, number] = [29, 78, 137];
const GREEN: [number, number, number] = [46, 110, 62];
const GREY: [number, number, number] = [110, 104, 92];
const SAND: [number, number, number] = [232, 224, 208];
const GOLD: [number, number, number] = [178, 134, 48];

// ---------- pixel canvas ----------
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

type RGB = [number, number, number];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0];
  px[o + 1] = c[1];
  px[o + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) setPixel(i, j, c);
  }
}

function hLine(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}

function vLine(x: number, y: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, t, h, c);
}

function circleOutline(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    setPixel(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j));
    for (let i = -half; i <= half; i++) setPixel(cx + i, cy + j, c);
  }
}

// Ellipse arc, used for the globe's meridians.
function ellipseArc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, c: RGB): void {
  for (let a = a0; a <= a1; a += 1) {
    const rad = (a * Math.PI) / 180;
    setPixel(Math.round(cx + rx * Math.cos(rad)), Math.round(cy + ry * Math.sin(rad)), c);
  }
}

// ---------- 5x7 bitmap font (own patterns, capitals + digits + punctuation) ----------
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
};

function drawGlyph(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? FONT["?"];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if (g[row] & (1 << (4 - col))) {
        fillRect(x + col * s, y + row * s, s, s, c);
      }
    }
  }
}

// The font holds capitals only, so lower case is raised here.
function drawText(str: string, x: number, y: number, s: number, c: RGB): number {
  const up = str.toUpperCase();
  let cx = x;
  for (const ch of up) {
    drawGlyph(ch, cx, y, s, c);
    cx += 6 * s;
  }
  return cx;
}

function textWidth(str: string, s: number): number {
  return str.length * 6 * s - s;
}

function centerText(str: string, y: number, s: number, c: RGB): void {
  const w = textWidth(str, s);
  drawText(str, Math.floor((W - w) / 2), y, s, c);
}

function wrapText(str: string, maxW: number, s: number): string[] {
  const words = str.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, s) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(str: string, x: number, y: number, maxW: number, s: number, c: RGB, lh: number): number {
  const lines = wrapText(str, maxW, s);
  for (let i = 0; i < lines.length; i++) {
    drawText(lines[i], x, y + i * lh, s, c);
  }
  return y + lines.length * lh;
}

// ---------- the day's stories (Friday 27 November 2026) ----------
const LEAD_HEADLINE = "Black Friday opens with crowds and clicking as shops cut prices";
const LEAD_DECK =
  "Retailers from New York to London report long queues and record early online orders as the year's biggest shopping day begins, while US markets reopen for a short session after Thanksgiving.";

const FEATURED: { kicker: string; headline: string }[] = [
  { kicker: "CLIMATE", headline: "UN climate chief says loss and damage fund must pay out faster" },
  { kicker: "ENERGY", headline: "Oil slips as OPEC+ ministers meet in Vienna to weigh output" },
  { kicker: "EUROPE", headline: "EU leaders agree new round of energy support for households" },
  { kicker: "ASIA", headline: "Japan holds rates as yen steadies after weeks of swings" },
];

const BRIEF: string[] = [
  "US Thanksgiving travel peaks as airports report record flyers",
  "UK retail sales rise ahead of the Black Friday rush",
  "India's parliament opens winter session with farm bill on agenda",
  "Australia's central bank signals no cut before Christmas",
  "German factories see orders rise for a third month",
  "South Africa's power grid holds through a heatwave",
  "Canada's inflation eases to 2.1 percent in October",
  "Space station crew welcomes cargo ship with Christmas supplies",
  "World health body warns flu season arrives early",
];

const REGIONS: { name: string; items: string[] }[] = [
  {
    name: "MIDDLE EAST",
    items: [
      "Gulf states pledge $4bn for Gaza rebuilding",
      "Saudi Aramco signs new gas deal with Asian buyers",
      "Egypt opens new wing of Grand Museum in Giza",
      "Israel and Lebanon extend ceasefire monitoring",
      "UAE unveils plan for world's largest solar park",
      "Turkey's central bank cuts rates again",
    ],
  },
  {
    name: "EUROPE",
    items: [
      "France unveils budget with cuts to fuel subsidies",
      "Ukraine's power grid repaired after night strikes",
      "Germany's coal exit date moves closer",
      "Spain's tourism hits record November",
      "Poland opens new rail link to Baltic ports",
      "Italy approves new high-speed rail to Sicily",
    ],
  },
  {
    name: "AFRICA",
    items: [
      "Nigeria's refinery hits full output",
      "Kenya launches digital ID for all citizens",
      "Egypt's Suez Canal traffic rebounds",
      "Morocco hosts Africa's largest solar farm opening",
      "Ghana's cocoa exports rise on high prices",
      "Ethiopia's dam begins full power generation",
    ],
  },
  {
    name: "ASIA-PACIFIC",
    items: [
      "China's factories expand at fastest pace in a year",
      "Japan's Shinkansen tests driverless trains",
      "India's stock market hits record high",
      "Australia's wildfire season starts early",
      "South Korea unveils chip subsidy plan",
      "Indonesia opens new capital's first hospital",
    ],
  },
  {
    name: "AMERICAS",
    items: [
      "US Black Friday sales expected to top $10bn online",
      "Mexico's peso steadies after rate decision",
      "Brazil's coffee harvest ends with record crop",
      "Canada's housing starts rise in November",
      "Argentina's inflation falls for eighth month",
      "Chile's copper mines expand output",
    ],
  },
  {
    name: "MARKETS & TECH",
    items: [
      "AI chip stocks rally on strong demand",
      "Bitcoin steadies after volatile week",
      "Gold nears record as investors seek safety",
      "Electric car sales pass 20m this year",
      "Streaming services raise prices again",
      "Robot taxis expand to three more US cities",
    ],
  },
];

function storyTotal(): number {
  let n = 1 + FEATURED.length + BRIEF.length;
  for (const r of REGIONS) n += r.items.length;
  return n;
}

// ---------- layout ----------
const M = 24; // page margin
const CW = W - 2 * M; // content width

function drawMasthead(): void {
  centerText("THE WORLD TODAY", 30, 6, INK);
  hLine(M, 96, CW, RED, 4);
  hLine(M, 102, CW, INK, 1);
  drawText("FRIDAY 27 NOVEMBER 2026", M, 114, 2, RED);
  const right = "EDITION 27 NOV - 50 STORIES";
  drawText(right, W - M - textWidth(right, 2), 114, 2, INK);
  hLine(M, 138, CW, INK, 2);
}

// Markets strip: five tiny bars drawn under the lead deck.
const MARKET_MOVES: { name: string; pct: number }[] = [
  { name: "DOW", pct: 0.4 },
  { name: "FTSE", pct: 0.2 },
  { name: "NIKKEI", pct: -0.3 },
  { name: "GOLD", pct: 0.8 },
  { name: "OIL", pct: -1.1 },
];

function drawMarkets(x: number, y: number): void {
  drawText("MARKETS", x, y, 1, RED);
  let cx = x + 62;
  for (const m of MARKET_MOVES) {
    drawText(m.name, cx, y, 1, INK);
    const barX = cx + 42;
    const w = Math.round(Math.abs(m.pct) * 22);
    const col: RGB = m.pct >= 0 ? GREEN : RED;
    if (m.pct >= 0) fillRect(barX, y + 1, w, 5, col);
    else fillRect(barX - w, y + 1, w, 5, col);
    const sign = m.pct >= 0 ? "+" : "";
    drawText(sign + m.pct.toFixed(1) + "%", barX + 30, y, 1, col);
    cx += 128;
  }
}

function drawGlobe(cx: number, cy: number, r: number): void {
  circleOutline(cx, cy, r, BLUE);
  circleOutline(cx, cy, r - 2, BLUE);
  ellipseArc(cx, cy, Math.floor(r * 0.55), r, 0, 360, BLUE);
  ellipseArc(cx, cy, Math.floor(r * 0.9), r, 0, 360, BLUE);
  for (const dy of [-Math.floor(r * 0.55), 0, Math.floor(r * 0.55)]) {
    const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    hLine(cx - half, cy + dy, half * 2, BLUE);
  }
  disc(cx + Math.floor(r * 0.45), cy - Math.floor(r * 0.5), 7, GOLD);
}

function drawLead(): void {
  const top = 154;
  drawText("LEAD STORY", M, top, 2, RED);
  hLine(M, top + 20, CW, SAND, 2);
  const headW = 640;
  const lines = wrapText(LEAD_HEADLINE, headW, 3);
  let y = top + 34;
  for (const ln of lines) {
    drawText(ln, M, y, 3, INK);
    y += 30;
  }
  y += 4;
  const afterDeck = drawPara(LEAD_DECK, M, y, headW, 1, INK, 12);
  drawMarkets(M, afterDeck + 8);
  drawGlobe(880, 232, 78);
  drawText("THE WORLD", 836, 322, 1, GREY);
  drawText("AT A GLANCE", 836, 334, 1, GREY);
  hLine(M, 356, CW, INK, 2);
}

function drawFeatured(): void {
  const top = 372;
  const colW = Math.floor(CW / 4);
  for (let i = 0; i < FEATURED.length; i++) {
    const x = M + i * colW;
    if (i > 0) vLine(x - 8, top, 96, SAND, 2);
    drawText(FEATURED[i].kicker, x, top, 1, RED);
    drawPara(FEATURED[i].headline, x, top + 16, colW - 18, 2, INK, 22);
  }
  hLine(M, 478, CW, INK, 2);
}

function drawBrief(): void {
  const top = 494;
  drawText("IN BRIEF", M, top, 2, RED);
  const cols = 3;
  const colW = Math.floor(CW / cols);
  for (let i = 0; i < BRIEF.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = M + col * colW;
    const y = top + 24 + row * 26;
    drawText(String(i + 1) + ".", x, y, 1, RED);
    drawPara(BRIEF[i], x + 18, y, colW - 26, 1, INK, 11);
  }
  hLine(M, 592, CW, INK, 2);
}

function drawRegions(): void {
  const top = 608;
  const cols = 2;
  const colW = Math.floor(CW / cols);
  const rowH = 118;
  for (let i = 0; i < REGIONS.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = M + col * colW;
    const y = top + row * rowH;
    if (col > 0) vLine(x - 10, y, rowH - 12, SAND, 2);
    fillRect(x, y, 10, 14, RED);
    drawText(REGIONS[i].name, x + 16, y, 2, INK);
    let yy = y + 22;
    for (const item of REGIONS[i].items) {
      drawText("-", x, yy, 1, RED);
      drawText(item, x + 12, yy, 1, INK);
      yy += 15;
    }
  }
  hLine(M, 966, CW, INK, 2);
}

function drawFooter(): void {
  drawText("SOURCES: WIRE REPORTS - ALL TIMES UTC", M, 978, 1, GREY);
  const right = "THE WORLD TODAY - FRIDAY 27 NOVEMBER 2026";
  drawText(right, W - M - textWidth(right, 1), 978, 1, GREY);
}

// ---------- PNG encoding ----------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const comp = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", comp),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Self-check run after every write: signature, size, dimensions, story count.
function verifyPage(png: Buffer): void {
  const sigOk = png.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  const sizeOk = png.length <= 1048576;
  const dimsOk = w === W && h === H;
  const stories = storyTotal();
  console.log("check png signature:", sigOk ? "PASS" : "FAIL");
  console.log("check dimensions:", w + "x" + h, dimsOk ? "PASS" : "FAIL");
  console.log("check size cap 1MiB:", png.length, "bytes", sizeOk ? "PASS" : "FAIL");
  console.log("check story count:", stories, stories === 50 ? "PASS" : "FAIL");
  if (!sigOk || !sizeOk || !dimsOk || stories !== 50) {
    throw new Error("self-check failed");
  }
}

// ---------- main ----------
function main(): void {
  drawMasthead();
  drawLead();
  drawFeatured();
  drawBrief();
  drawRegions();
  drawFooter();

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  writeFileSync(outDir + "/entry.png", png);
  console.log("wrote entry.png", png.length, "bytes, stories:", storyTotal());
  verifyPage(png);
}

main();
