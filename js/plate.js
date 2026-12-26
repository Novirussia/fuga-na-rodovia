/* ---------- placa com o apelido ----------
   Letras de 5 por 7 pontos, em relevo, na frente e atrás do carro */
const PLATE_FONT = Object.fromEntries(
  ('A:EHHVHHH B:UHHUHHU C:EHGGGHE D:UHHHHHU E:VGGUGGV F:VGGUGGG G:EHGNHHF H:HHHVHHH I:E44444E J:72222IC K:HIKOKIH L:GGGGGGV M:HRLLHHH ' +
    'N:HHPLJHH O:EHHHHHE P:UHHUGGG Q:EHHHLID R:UHHUKIH S:FGGE11U T:V444444 U:HHHHHHE V:HHHHHA4 W:HHHLLLA X:HHA4AHH Y:HHHA444 Z:V1248GV ' +
    '0:EHJLPHE 1:4C4444E 2:EH1248V 3:V2421HE 4:26AIV22 5:VGU11HE 6:68GUHHE 7:V124888 8:EHHEHHE 9:EHHF12C -:000V000')
    .split(' ')
    .map((g) => [g[0], [...g.slice(2)].map((c) => parseInt(c, 32))]),
);
const plateText = (name) =>
  name
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, '')
    .trim()
    .slice(0, 10) || 'FUGA 26';
const plates = new Map();
function plateMesh(name) {
  const text = plateText(name);
  if (!plates.has(text)) {
    if (plates.size > 12) plates.clear();
    plates.set(
      text,
      new Mesh((m) => {
        const w = 14,
          h = 5,
          dot = Math.min(0.42, (w - 1.4) / (text.length * 6 - 1)),
          tall = 0.42,
          left = ((text.length * 6 - 1) * dot) / 2;
        m.box(0, -h / 2, 0, 0.5, h, w, '#10141d', SATIN);
        m.box(0.22, -h / 2 + 0.3, 0, 0.3, h - 0.6, w - 0.6, '#f4f6fa', SATIN);
        m.box(0.3, h / 2 - 1.15, 0, 0.3, 0.85, w - 0.6, '#1d4fc4', SATIN);
        [...text].forEach((c, n) =>
          (PLATE_FONT[c] || []).forEach((row, y) => {
            /* pontos vizinhos viram uma barra só */
            for (let x = 0; x < 5; x++) {
              if (!((row >> (4 - x)) & 1)) continue;
              const from = x;
              while (x < 4 && (row >> (3 - x)) & 1) x++;
              m.box(0.42, 0.95 - (y + 1) * tall, left - (n * 6 + (from + x + 1) / 2) * dot, 0.22, tall, (x - from + 1) * dot, '#10141d', SATIN);
            }
          }),
        );
      }),
    );
  }
  return plates.get(text);
}
/* prende as duas placas ao carro, acompanhando a inclinação */
function putPlates(o, mesh, x, y, z, a, pitch, roll, flash) {
  if (!o.plates) return;
  const ca = Math.cos(a),
    sa = Math.sin(a);
  for (const p of o.plates) {
    const back = p.x < 0,
      px = p.x - p.y * pitch,
      pz = p.y * roll;
    put(mesh, x + ca * px - sa * pz, y + p.y + p.x * Math.sin(pitch), z + sa * px + ca * pz, back ? a + Math.PI : a, { s: p.s || 1, pitch: back ? -pitch : pitch, roll: back ? -roll : roll, flash });
  }
}
