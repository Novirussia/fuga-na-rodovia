/* ---------- QR Code ----------
   Desenha um texto em maiúsculas (cobrança Lightning) para outro celular ler. Correção de erro nível L, versões 1 a 20 */
const QR_ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const QR_EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28];
const QR_BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];
function qrMatrix(text) {
  const words = (v) => {
    let n = (16 * v + 128) * v + 64;
    if (v > 1) {
      const k = Math.floor(v / 7) + 2;
      n -= (25 * k - 10) * k - 55;
      if (v > 6) n -= 36;
    }
    return n >> 3;
  };
  const lenBits = (v) => (v < 10 ? 9 : v < 27 ? 11 : 13),
    need = (v) => 4 + lenBits(v) + Math.floor(text.length / 2) * 11 + (text.length % 2) * 6;
  let v = 1;
  while (v <= 20 && need(v) > (words(v) - QR_EC[v] * QR_BLOCKS[v]) * 8) v++;
  if (v > 20) return null;
  /* dados */
  const bits = [],
    put = (x, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1);
    },
    room = (words(v) - QR_EC[v] * QR_BLOCKS[v]) * 8;
  put(2, 4);
  put(text.length, lenBits(v));
  for (let i = 0; i < text.length; i += 2)
    if (i + 1 < text.length) put(QR_ABC.indexOf(text[i]) * 45 + QR_ABC.indexOf(text[i + 1]), 11);
    else put(QR_ABC.indexOf(text[i]), 6);
  put(0, Math.min(4, room - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let p = 0xec; bits.length < room; p ^= 0xec ^ 0x11) put(p, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  /* correção de erro */
  const mul = (a, b) => {
      let r = 0;
      for (let i = 7; i >= 0; i--) r = (r << 1) ^ ((r >> 7) * 0x11d) ^ (((b >> i) & 1) * a);
      return r;
    },
    ec = QR_EC[v],
    gen = Array(ec).fill(0);
  gen[ec - 1] = 1;
  for (let i = 0, root = 1; i < ec; i++, root = mul(root, 2)) for (let j = 0; j < ec; j++) gen[j] = mul(gen[j], root) ^ (gen[j + 1] || 0);
  const count = QR_BLOCKS[v],
    small = Math.floor(words(v) / count) - ec,
    longer = words(v) % count,
    blocks = [];
  for (let i = 0, at = 0; i < count; i++) {
    const d = data.slice(at, (at += small + (i >= count - longer ? 1 : 0))),
      rest = Array(ec).fill(0);
    for (const b of d) {
      const f = b ^ rest.shift();
      rest.push(0);
      gen.forEach((g, j) => (rest[j] ^= mul(g, f)));
    }
    blocks.push([d, rest]);
  }
  const out = [];
  for (const part of [0, 1]) for (let i = 0; i <= Math.max(small, ec); i++) for (const b of blocks) if (i < b[part].length) out.push(b[part][i]);
  /* desenho fixo */
  const n = v * 4 + 17,
    m = Array.from({ length: n }, () => Array(n).fill(0)),
    fixed = Array.from({ length: n }, () => Array(n).fill(false)),
    set_ = (x, y, on) => {
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      m[y][x] = on ? 1 : 0;
      fixed[y][x] = true;
    };
  for (let i = 0; i < n; i++) {
    set_(6, i, i % 2 === 0);
    set_(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        set_(cx + x, cy + y, d !== 2 && d !== 4);
      }
  if (v > 1) {
    const k = Math.floor(v / 7) + 2,
      step = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2,
      at = [6];
    for (let i = 0; i < k - 1; i++) at.splice(1, 0, n - 7 - i * step);
    at.forEach((cy, i) =>
      at.forEach((cx, j) => {
        if ((!i && !j) || (!i && j === k - 1) || (i === k - 1 && !j)) return;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set_(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
      }),
    );
  }
  const format = (mask) => {
    const d = 8 | mask;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
    const f = ((d << 10) | r) ^ 0x5412,
      bit = (i) => (f >> i) & 1;
    for (let i = 0; i < 6; i++) set_(8, i, bit(i));
    set_(8, 7, bit(6));
    set_(8, 8, bit(7));
    set_(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set_(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set_(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set_(8, n - 15 + i, bit(i));
    set_(8, n - 8, 1);
  };
  format(0);
  if (v > 6) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
    const f = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3),
        b = Math.floor(i / 3);
      set_(a, b, (f >> i) & 1);
      set_(b, a, (f >> i) & 1);
    }
  }
  /* dados em ziguezague; a máscara 0 (xadrez) já espalha bem um texto aleatório como este */
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 2; j++) {
        const x = right - j,
          y = ((right + 1) & 2) === 0 ? n - 1 - k : k;
        if (fixed[y][x]) continue;
        const b = i < out.length * 8 ? (out[i >> 3] >> (7 - (i & 7))) & 1 : 0;
        m[y][x] = b ^ ((x + y) % 2 === 0 ? 1 : 0);
        i++;
      }
  }
  return m;
}
function drawQr(canvas, text) {
  const m = qrMatrix(text.toUpperCase());
  if (!m) return false;
  const px = 5,
    n = m.length + 8,
    g = canvas.getContext('2d');
  canvas.width = canvas.height = n * px;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, n * px, n * px);
  g.fillStyle = '#000';
  m.forEach((row, y) => row.forEach((on, x) => on && g.fillRect((x + 4) * px, (y + 4) * px, px, px)));
  return true;
}
