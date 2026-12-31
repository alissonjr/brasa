import type { CenaKit } from "./cenas";

/**
 * CAMADA JOGO (Brasa). GUARNIÇÃO: o que enche a sala depois que a cena principal (cenas.ts) foi montada.
 *
 * As cenas contam o fato central de cada lugar, mas deixavam as paredes nuas e o miolo vazio: poucos
 * objetos por função e muito chão. Aqui entram as coisas de USO de quem vivia ali, em três camadas:
 *
 *  1. PAREDES: prateleiras com louça, cabides com mantos, lenha, sacas, jarros, arcas, ferramentas
 *     encostadas, bancos compridos. Peças altas só a norte e a leste (a câmera alta vem do sudoeste).
 *  2. LARGADOS: pequenos grupos no chão, fora da pista central, cada um uma cena de dois segundos
 *     (uma refeição interrompida, um jogo de pedras, uma costura, uma vigília, uma fuga). Baixos e sem
 *     colisor: enriquecem sem tirar a leitura do combate.
 *  3. ESTRADO: esteira, manta, canecas e lenha em volta do fogo.
 *
 * Nada aqui é sorteado a cada partida: o sorteio é fixo pelo nome da sala. As peças só entram onde a
 * cena deixou livre (o `Ocupado` registra tudo o que a cena pôs) e tudo o que ocupa chão chama
 * `k.solido`, para a outra camada do jogo (objetos interativos) desviar.
 */

const MAD = "#5b4029", TAB = "#6f5236", MAD_CLARA = "#86683f", FERRO = "#565a60", BARRO = "#8a5a3c", BARRO_ESC = "#63402c",
  PANO = "#a89a82", LINHO = "#8f8672", CORDA = "#7d6a48", COURO = "#4a3323", OSSO = "#b9ad96", PALHA = "#8a7b55", CARVAO = "#1d1b1b",
  VIDRO = "#4f6a66", CERA = "#b7a98a";
const MANTOS = ["#5a2f28", "#3f4a44", "#4a4560", "#5d4a2c", "#39434f", "#56382f"];

export interface Ocupado { x: number; z: number; r: number }

function semente(s: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Peça em coordenadas locais: `lx` ao longo da parede, `lz` para dentro da sala, girada por `a`. */
function peca(k: CenaKit, x: number, z: number, a: number) {
  const c = Math.cos(a), s = Math.sin(a);
  const wx = (lx: number, lz: number): number => x + lx * c + lz * s;
  const wz = (lx: number, lz: number): number => z - lx * s + lz * c;
  return {
    cx(cor: string, lx: number, y: number, lz: number, w: number, h: number, d: number, rot?: { x?: number; y?: number; z?: number }): void {
      k.caixa(cor, wx(lx, lz), y, wz(lx, lz), w, h, d, { x: rot?.x, y: a + (rot?.y ?? 0), z: rot?.z });
    },
    cil(cor: string, lx: number, y: number, lz: number, h: number, dt: number, db: number, lados = 8, rot?: { x?: number; y?: number; z?: number }): void {
      k.cilindro(cor, wx(lx, lz), y, wz(lx, lz), h, dt, db, rot ? { x: rot.x, y: a + (rot.y ?? 0), z: rot.z } : undefined, lados);
    },
    /** MODELO do kit (kitExtra.ts ou kit antigo): base apoiada em `y`, centro em (lx, lz), escala `e`. */
    m(nome: string, lx: number, y: number, lz: number, e = 1, giro = 0, tomba?: { x?: number; z?: number }, sombra = false): void {
      k.lote(nome, { x: wx(lx, lz), z: wz(lx, lz), y, rotY: a + giro, rotX: tomba?.x, rotZ: tomba?.z, scale: e }, sombra);
    },
    solido(w: number, d: number, h = 1.2, lz = 0): void {
      const gira = Math.abs(s) > 0.7;
      k.solido(wx(0, lz), wz(0, lz), gira ? d : w, gira ? w : d, h);
    },
  };
}
type Peca = ReturnType<typeof peca>;
const sorteia = <T,>(rnd: () => number, l: readonly T[]): T => l[Math.floor(rnd() * l.length)]!;

// ------------------------------------------------------------------------------------------------
// Miúdos reutilizados (modelos do kit; o que o kit não tem segue feito à mão: pano, corda, couro)
// ------------------------------------------------------------------------------------------------
const tigela = (p: Peca, lx: number, y: number, lz: number, e = 1, suja = false): void => p.m(suja ? "r_bowl_dirty" : "r_bowl", lx, y, lz, 0.34 * e, lx * 7);
const caneca = (p: Peca, lx: number, y: number, lz: number, cor = BARRO): void => { p.cil(cor, lx, y + 0.08, lz, 0.16, 0.13, 0.11, 7); p.cx(cor, lx + 0.09, y + 0.08, lz, 0.05, 0.09, 0.03); };
const TALHAS = ["r_jar_B_large", "r_jar_C_large", "r_jar_D_large", "r_jar_C_medium", "r_jar_D_small", "r_jar_B_small"] as const;
const jarro = (p: Peca, lx: number, y: number, lz: number, e = 1, n = 0): void => p.m(TALHAS[n % TALHAS.length]!, lx, y, lz, 0.9 * e, lx * 5);
const GARRAFAS = ["d_bottle_A_labeled_brown", "d_bottle_C_green", "d_bottle_B_brown", "d_bottle_A_brown"] as const;
const frasco = (p: Peca, lx: number, y: number, lz: number, n = 0): void => p.m(GARRAFAS[n % GARRAFAS.length]!, lx, y, lz, 0.36, lx * 3);
const VELAS = ["d_candle_melted", "d_candle", "h_candle_melted", "d_candle_thin"] as const;
const vela = (p: Peca, lx: number, y: number, lz: number, n = 0): void => p.m(VELAS[n % VELAS.length]!, lx, y, lz, 0.3);
const mantaDobrada = (p: Peca, lx: number, y: number, lz: number, cor: string, giro = 0): void => { p.cx(cor, lx, y + 0.06, lz, 0.6, 0.12, 0.44, { y: giro }); p.cx(cor, lx + 0.02, y + 0.16, lz, 0.54, 0.08, 0.38, { y: giro + 0.12 }); };
/** Livro deitado (o modelo nasce de pé: tomba 90° e sobe meia espessura). */
const livroDeitado = (p: Peca, lx: number, y: number, lz: number, giro = 0): void => p.m("f_book_single", lx, y + 0.09, lz, 0.6, giro, { z: Math.PI / 2 });
const sandalias = (p: Peca, lx: number, lz: number, giro = 0): void => { for (const d of [-0.11, 0.11]) p.cx(COURO, lx + d, 0.035, lz + d * 0.4, 0.12, 0.05, 0.28, { y: giro + d }); };

// ------------------------------------------------------------------------------------------------
// PEÇAS DE PAREDE (altas: só norte e leste)
// ------------------------------------------------------------------------------------------------
type Recheio = "louca" | "livros" | "frascos" | "lanternas" | "ferramentas";
/** O que vai num vão de prateleira, conforme o que a sala guardava. */
function recheia(p: Peca, rnd: () => number, recheio: Recheio, lx: number, y: number, lz: number): void {
  const r = rnd(), n = Math.floor(rnd() * 4);
  if (recheio === "louca") {
    if (r < 0.34) { const q = 1 + Math.floor(rnd() * 3); for (let j = 0; j < q; j++) tigela(p, lx, y + j * 0.06, lz, 0.9); }
    else if (r < 0.56) p.m("d_plate_stack", lx, y, lz, 0.34, n);
    else if (r < 0.72) jarro(p, lx, y, lz, 0.55, 3 + n);
    else if (r < 0.86) p.m(n % 2 ? "r_pot_A" : "r_pot_B", lx, y, lz, 0.3, n);
    else caneca(p, lx, y, lz, n % 2 ? BARRO : BARRO_ESC);
  } else if (recheio === "livros") {
    if (r < 0.55) p.m("f_book_set", lx, y, lz, 0.62, n % 2 ? Math.PI : 0);
    else if (r < 0.8) { p.m("f_book_single", lx - 0.1, y, lz, 0.62); p.m("f_book_single", lx + 0.08, y, lz, 0.56, 0, { z: 0.32 }); }
    else if (r < 0.92) for (let j = 0; j < 2 + (n % 2); j++) livroDeitado(p, lx, y + j * 0.18, lz, j * 0.4);
    else vela(p, lx, y, lz, n);
  } else if (recheio === "frascos") {
    if (r < 0.62) { frasco(p, lx - 0.07, y, lz, n); if (rnd() < 0.5) frasco(p, lx + 0.1, y, lz + 0.05, n + 1); }
    else if (r < 0.86) jarro(p, lx, y, lz, 0.5, 3 + n);
    else { p.cx(LINHO, lx, y + 0.09, lz, 0.26, 0.18, 0.22); p.cx(CORDA, lx, y + 0.19, lz, 0.1, 0.04, 0.1); }
  } else if (recheio === "lanternas") {
    if (r < 0.7) p.m(n % 2 ? "h_lantern_hanging" : "lantern_standing", lx, y, lz, n % 2 ? 0.38 : 0.5, n);
    else frasco(p, lx, y, lz, 2);
  } else {
    if (r < 0.3) p.m("r_pan_A", lx, y, lz, 0.3, n);
    else if (r < 0.5) p.m("d_box_small", lx, y, lz, 0.28, n * 0.3);
    else if (r < 0.7) p.cil(MAD_CLARA, lx, y + 0.05, lz, 0.36, 0.07, 0.07, 6, { z: Math.PI / 2, y: rnd() });
    else if (r < 0.85) p.m("d_keyring_hanging", lx, y, lz, 0.4, 0, { x: Math.PI / 2 });
    else p.cx(FERRO, lx, y + 0.06, lz, 0.22, 0.12, 0.14, { y: rnd() });
  }
}
/** Cômoda com uma prateleira de parede em cima, e o que se guardava nelas. ~1,8 m de frente. */
function prateleira(p: Peca, rnd: () => number, recheio: Recheio): void {
  p.m("f_cabinet_medium", 0, 0, 0.5, 0.9, 0, undefined, true);
  p.m("d_shelf_large", 0, 1.0, 0.27, 0.9);
  [0.9, 1.405].forEach((y, n) => {
    for (let i = 0; i < 4; i++) {
      if (rnd() < 0.15) continue; // vãos: prateleira usada, não mostruário
      recheia(p, rnd, recheio, -0.6 + i * 0.4 + (rnd() - 0.5) * 0.08, y, n === 0 ? 0.62 + (rnd() - 0.5) * 0.2 : 0.27);
    }
  });
  p.solido(1.9, 0.95, 1.6, 0.5);
}
/** Régua de cabides com mantos pendurados e, embaixo, o que cada um deixava ao chegar. */
function cabide(p: Peca, rnd: () => number): void {
  p.cx(MAD, 0, 1.5, 0.1, 2.3, 0.14, 0.08);
  for (const s of [-1, 1]) p.cx(MAD, s * 1.05, 0.75, 0.1, 0.1, 1.5, 0.1);
  for (let i = 0; i < 5; i++) {
    const lx = -0.88 + i * 0.44;
    p.cil(FERRO, lx, 1.46, 0.18, 0.16, 0.04, 0.04, 5, { x: Math.PI / 2 });
    if (rnd() < 0.28) continue; // gancho vazio
    const cor = MANTOS[Math.floor(rnd() * MANTOS.length)]!, comp = 0.8 + rnd() * 0.4;
    p.cx(cor, lx, 1.42 - comp / 2, 0.24, 0.34, comp, 0.12, { z: (rnd() - 0.5) * 0.08 });
    p.cx(cor, lx, 1.36, 0.26, 0.26, 0.16, 0.16); // capuz/gola
    if (rnd() < 0.5) sandalias(p, lx, 0.5, rnd());
  }
  if (rnd() < 0.6) p.cil(MAD_CLARA, 1.25, 0.8, 0.22, 1.6, 0.05, 0.06, 6, { z: 0.12 }); // cajado encostado
  if (rnd() < 0.5) p.m("d_trunk_small_A", -0.5, 0, 0.55, 0.8, 0.1);
  p.solido(2.3, 0.4, 1.6, 0.15);
}
/** Lenha empilhada entre dois esteios, com o cepo e o machado. */
function lenha(p: Peca, rnd: () => number, baixa = false): void {
  const fiadas = baixa ? 2 : 4;
  for (const s of [-1, 1]) p.cx(MAD, s * 0.95, fiadas * 0.12 + 0.1, 0.3, 0.09, fiadas * 0.24 + 0.2, 0.09);
  for (let f = 0; f < fiadas; f++) for (let i = 0; i < 7 - (f === fiadas - 1 ? 2 : 0); i++)
    p.cil(rnd() < 0.5 ? TAB : MAD_CLARA, -0.75 + i * 0.25 + (f % 2) * 0.12, 0.12 + f * 0.23, 0.3, 0.7 + rnd() * 0.12, 0.2 + rnd() * 0.05, 0.22, 6, { x: Math.PI / 2 });
  p.cil(MAD, 1.5, 0.2, 0.55, 0.4, 0.5, 0.56, 9); // cepo
  p.cil(MAD_CLARA, 1.5, 0.62, 0.55, 0.7, 0.05, 0.05, 6, { z: 0.5 }); p.cx(FERRO, 1.34, 0.42, 0.55, 0.2, 0.16, 0.05, { z: 0.5 });
  for (let i = 0; i < 6; i++) p.cx(MAD_CLARA, 1.2 + rnd() * 0.9, 0.02, 0.4 + rnd() * 0.8, 0.14, 0.03, 0.05, { y: rnd() * 3 }); // lascas
  p.solido(2.0, 0.7, baixa ? 0.6 : 1.1, 0.3);
}
/** Sacas de grão empilhadas, uma aberta e derramando, e o caixote de batatas. */
function sacas(p: Peca, rnd: () => number): void {
  const pos: [number, number, number][] = [[-0.5, 0.2, 0.35], [0.25, 0.2, 0.3], [-0.12, 0.56, 0.32]];
  pos.forEach(([lx, y, lz], i) => { p.cil(i % 2 ? LINHO : PANO, lx, y, lz, 0.4, 0.56, 0.66, 8, { y: rnd() }); p.cil(CORDA, lx, y + 0.22, lz, 0.05, 0.2, 0.34, 6); });
  p.m(sorteia(rnd, ["r_crate_potatoes", "r_crate_onions", "r_crate_carrots"]), 1.15, 0, 0.55, 0.46, 0.2, undefined, true);
  p.cil(PANO, -1.2, 0.16, 0.75, 0.7, 0.4, 0.5, 8, { x: Math.PI / 2, y: 0.5 }); // saca tombada
  for (let i = 0; i < 9; i++) p.cx(PALHA, -1.6 + rnd() * 0.5, 0.02, 0.9 + rnd() * 0.5, 0.08, 0.03, 0.08, { y: rnd() * 3 });
  p.solido(2.2, 0.9, 0.9, 0.4);
}
/** Talhas e potes de barro de três tamanhos, a tampa ao lado, o balde de água. */
function jarros(p: Peca, rnd: () => number): void {
  jarro(p, -0.55, 0, 0.4, 1.9, 0); jarro(p, 0.25, 0, 0.36, 1.5, 1); jarro(p, 0.8, 0, 0.7, 1.15, 2);
  if (rnd() < 0.6) jarro(p, -0.05, 0, 0.9, 1.0, 4);
  p.m("r_lid_A", 1.3, 0.11, 0.45, 0.5, 0, { x: -0.5 });
  p.m("bucket", -1.25, 0, 0.45, 1, rnd() * 3);
  p.cil(MAD_CLARA, -1.1, 0.5, 0.47, 0.46, 0.04, 0.04, 5, { z: 0.9 }); // concha
  p.solido(2.4, 0.9, 0.9, 0.4);
}
/** Arca de ferragens com a manta em cima e um baú menor ao lado. */
function arca(p: Peca, rnd: () => number): void {
  p.m("d_trunk_large_B", 0, 0, 0.5, 0.85, 0, undefined, true);
  mantaDobrada(p, -0.15, 0.82, 0.5, MANTOS[Math.floor(rnd() * 6)]!, 0.2);
  if (rnd() < 0.6) p.m("d_trunk_small_B", 1.05, 0, 0.5, 0.9, 0.3);
  else p.m("f_pillow_B", 1.0, 0, 0.55, 0.8, 0.5);
  p.solido(1.4, 0.9, 0.8, 0.5);
}
/** Ferramentas de cabo comprido encostadas na parede, e um balde. */
function encostados(p: Peca, rnd: () => number): void {
  [-0.5, -0.15, 0.25, 0.6].forEach((lx, i) => {
    const alt = 1.5 + rnd() * 0.3;
    p.cil(MAD_CLARA, lx, alt / 2, 0.2 + i * 0.03, alt, 0.05, 0.05, 6, { x: -0.16, z: (rnd() - 0.5) * 0.14 });
    if (i === 0) p.cx(FERRO, lx, 0.14, 0.32, 0.26, 0.3, 0.04, { x: -0.16 }); // pá
    if (i === 1) p.cx(PALHA, lx, 0.2, 0.3, 0.3, 0.38, 0.12, { x: -0.16 }); // vassoura
    if (i === 2) for (let d = 0; d < 4; d++) p.cil(FERRO, lx - 0.14 + d * 0.09, 0.12, 0.31, 0.22, 0.02, 0.02, 4, { x: -0.16 }); // forcado
  });
  p.m("bucket", 1.1, 0, 0.45, 1, rnd() * 3);
  p.cx(LINHO, 1.1, 0.5, 0.45, 0.3, 0.05, 0.5, { y: 0.4, z: 0.1 }); // pano de chão sobre o balde
  p.solido(1.9, 0.6, 1.3, 0.25);
}
/** Banco comprido de madeira com o que ficou em cima. */
function bancoLongo(p: Peca, rnd: () => number): void {
  p.m("h_bench", 0, 0, 0.45, 1.05, 0, undefined, true);
  mantaDobrada(p, -0.6, 0.53, 0.45, MANTOS[Math.floor(rnd() * 6)]!, 0.1);
  if (rnd() < 0.7) { tigela(p, 0.3, 0.53, 0.47); p.cil(MAD_CLARA, 0.42, 0.62, 0.45, 0.26, 0.03, 0.03, 5, { z: 1.1 }); }
  if (rnd() < 0.7) caneca(p, 0.75, 0.53, 0.4);
  if (rnd() < 0.5) p.m("f_pillow_A", -0.05, 0.53, 0.45, 0.7, 0.3);
  sandalias(p, 0.2, 1.0, 0.2);
  p.solido(2.2, 0.8, 0.6, 0.45);
}
/** Esteiras enroladas e um caixote baixo com panos. Baixo: serve nas paredes do lado da câmera. */
function esteiras(p: Peca, rnd: () => number): void {
  for (let i = 0; i < 3; i++) p.cil(i % 2 ? PALHA : "#77693f", -0.5 + i * 0.16, 0.16 + (i === 2 ? 0.26 : 0), 0.3 + (i === 2 ? 0.08 : i * 0.3), 1.5, 0.3, 0.3, 8, { z: Math.PI / 2 });
  p.m("r_crate", 1.0, 0, 0.5, 0.42, 0.15, undefined, true);
  p.cx(MANTOS[Math.floor(rnd() * 6)]!, 1.0, 0.3, 0.5, 0.5, 0.12, 0.44, { y: rnd() });
  p.m("f_pillow_B", 1.05, 0.36, 0.45, 0.6, rnd() * 3);
  p.solido(2.0, 0.8, 0.6, 0.35);
}
/** Barril em pé servindo de mesa (caneca, vela) e os barriletes empilhados. */
function adega(p: Peca, rnd: () => number): void {
  p.m("d_barrel_large", -0.6, 0, 0.55, 0.52, rnd() * 3, undefined, true);
  caneca(p, -0.7, 1.04, 0.5); vela(p, -0.45, 1.04, 0.62, Math.floor(rnd() * 4));
  p.m("d_barrel_small_stack", 0.65, 0, 0.5, 0.62, 0, undefined, true);
  if (rnd() < 0.6) frasco(p, 1.45, 0, 0.75, 3);
  p.cx("#2a2320", 0.6, 0.01, 1.1, 0.4, 0.02, 0.3); // mancha do que pingou
  p.solido(2.1, 0.9, 1.0, 0.5);
}
/** Caixotes de mantimento: o de cima aberto, a tampa encostada. */
function despensa(p: Peca, rnd: () => number): void {
  const cx = ["r_crate_potatoes", "r_crate_onions", "r_crate_carrots", "r_crate_cheese"];
  const o = Math.floor(rnd() * 4);
  p.m(cx[o % 4]!, -0.55, 0, 0.55, 0.5, 0.05, undefined, true);
  p.m(cx[(o + 1) % 4]!, 0.55, 0, 0.55, 0.5, -0.08, undefined, true);
  p.m(cx[(o + 2) % 4]!, 0.0, 0.42, 0.52, 0.5, 0.2);
  p.m("r_crate_lid", 1.2, 0.44, 0.3, 0.5, 0, { x: -1.15 });
  if (rnd() < 0.6) jarro(p, -1.3, 0, 0.5, 1.2, 2);
  p.solido(2.2, 1.0, 0.9, 0.5);
}
/** Mesa encostada com a louça como ficou e dois banquinhos, um afastado. */
function mesa(p: Peca, rnd: () => number): void {
  p.m(rnd() < 0.5 ? "d_table_medium_decorated_A" : "d_table_medium_tablecloth_decorated_B", 0, 0, 0.75, 0.72, rnd() < 0.5 ? 0 : Math.PI / 2, undefined, true);
  p.m("d_stool", -1.15, 0, 0.8, 0.8, 0.3); p.m("d_stool", 0.5, 0, 1.75, 0.8, 0.9);
  if (rnd() < 0.5) p.m("d_stool", 1.2, 0, 0.7, 0.8, 0, { z: Math.PI / 2 });
  p.solido(1.5, 1.5, 0.9, 0.75);
}
/** Caixotes de carga empilhados, um barrilete, a tampa de um aberta. */
function caixotes(p: Peca, rnd: () => number): void {
  p.m("d_crates_stacked", -0.35, 0, 0.7, 0.6, rnd() * 0.3, undefined, true);
  p.m(rnd() < 0.5 ? "d_box_small" : "d_barrel_small", 0.95, 0, 0.55, 0.7, rnd(), undefined, true);
  if (rnd() < 0.5) p.m("d_box_small", 0.9, 0.7, 0.55, 0.5, rnd());
  p.solido(2.2, 1.3, 1.1, 0.65);
}
/** Criado-mudo com livro e vela, e o baú de quem dormia ao lado. */
function comoda(p: Peca, rnd: () => number): void {
  p.m("f_cabinet_small", -0.4, 0, 0.5, 0.85, 0, undefined, true);
  vela(p, -0.6, 0.85, 0.5, Math.floor(rnd() * 4)); livroDeitado(p, -0.2, 0.85, 0.5, 0.5);
  p.m("d_trunk_medium_A", 0.7, 0, 0.5, 0.9, 0.1, undefined, true);
  p.solido(2.0, 0.9, 0.9, 0.5);
}

const ALTAS = { prateleira, cabide, lenha, sacas, jarros, arca, encostados, bancoLongo, esteiras, adega, despensa, mesa, caixotes, comoda };
type NomeAlta = keyof typeof ALTAS;
const BAIXAS: NomeAlta[] = ["sacas", "jarros", "arca", "esteiras", "bancoLongo", "despensa", "comoda"];

// ------------------------------------------------------------------------------------------------
// LARGADOS: grupos baixos no chão, sem colisor
// ------------------------------------------------------------------------------------------------
type Largado = "refeicao" | "jogo" | "costura" | "vigilia" | "fuga" | "brinquedos" | "oficio" | "dormida" | "escrita" | "lanterna";
const LARGADOS: Record<Largado, (p: Peca, rnd: () => number) => void> = {
  // Um pano no chão, tigelas, a panela com o resto, a garrafa virada: comiam quando parou.
  refeicao(p, rnd) {
    p.cx(LINHO, 0, 0.012, 0, 1.5, 0.02, 1.1, { y: 0.1 });
    tigela(p, -0.45, 0.02, -0.15); tigela(p, 0, 0.02, 0.2, 1, true); tigela(p, 0.45, 0.02, -0.2, 0.8);
    p.m("r_pot_A_stew", -0.1, 0.02, -0.55, 0.36, rnd() * 3);
    p.m("d_plate_food_B", 0.5, 0.02, 0.3, 0.34, rnd() * 3);
    p.m("d_bottle_A_brown", -0.75, 0.07, 0.45, 0.36, rnd() * 3, { z: Math.PI / 2 });
    p.cil(MAD_CLARA, 0.2, 0.04, 0.42, 0.26, 0.03, 0.03, 5, { z: Math.PI / 2, y: rnd() * 3 });
    jarro(p, 0.95, 0, 0.3, 0.75, 3);
  },
  // Mesa baixa com o tabuleiro riscado, pedras claras e escuras, dois banquinhos: um jogo no meio.
  jogo(p) {
    p.m("f_table_low", 0, 0, 0, 0.42);
    const y = 0.21;
    for (let i = 1; i < 4; i++) { p.cx(CARVAO, -0.28 + i * 0.14, y + 0.004, 0, 0.012, 0.005, 0.5); p.cx(CARVAO, 0, y + 0.004, -0.25 + i * 0.125, 0.56, 0.005, 0.012); }
    [[-0.21, -0.06], [-0.07, 0.19], [0.07, -0.19], [0.21, 0.06], [0.07, 0.06]].forEach(([lx, lz], i) => p.cil(i % 2 ? OSSO : CARVAO, lx!, y + 0.02, lz!, 0.03, 0.09, 0.11, 6));
    p.m("d_stool", -0.95, 0, 0, 0.7, 0.2); p.m("d_stool", 0.95, 0, 0.1, 0.7, 1.1);
    p.cil(OSSO, 0.6, 0.02, 0.6, 0.03, 0.09, 0.11, 6); p.cil(CARVAO, 0.7, 0.02, 0.52, 0.03, 0.09, 0.11, 6);
  },
  // Caixote de costura, novelos, a almofada de quem sentava, um pano pela metade.
  costura(p, rnd) {
    p.m("r_crate", 0, 0, 0, 0.3, 0.2);
    for (let i = 0; i < 3; i++) p.cil(MANTOS[(i * 2) % 6]!, -0.12 + i * 0.12, 0.2, -0.06 + (i % 2) * 0.12, 0.14, 0.16, 0.16, 6);
    p.cil(MAD_CLARA, 0.75, 0.03, 0.25, 0.04, 0.6, 0.6, 12); p.cil(LINHO, 0.75, 0.045, 0.25, 0.03, 0.52, 0.52, 12);
    p.cx(MANTOS[Math.floor(rnd() * 6)]!, -0.6, 0.02, 0.45, 0.8, 0.03, 0.5, { y: 0.5 });
    p.m("f_chair_stool_wood", -0.75, 0, -0.5, 0.75, rnd()); p.m("f_pillow_A", -0.75, 0.37, -0.5, 0.6, rnd());
  },
  // Banquinho, toco de vela, livro no chão, manta nos ombros de ninguém: alguém ficou acordado.
  vigilia(p, rnd) {
    p.m("d_stool", 0, 0, 0, 0.75, rnd());
    p.cx(MANTOS[Math.floor(rnd() * 6)]!, 0.1, 0.03, 0.6, 0.9, 0.05, 0.6, { y: 0.7 });
    vela(p, 0.65, 0, -0.2, 0); p.cx(CERA, 0.71, 0.01, -0.12, 0.2, 0.012, 0.16, { y: 0.4 });
    livroDeitado(p, -0.55, 0, 0.35, rnd() * 3);
    caneca(p, -0.5, 0, -0.25);
  },
  // Banco virado, trouxa caída, prato emborcado, sandálias cada uma para um lado: saíram correndo.
  fuga(p, rnd) {
    p.m("d_stool", 0, 0.28, 0, 0.75, rnd() * 3, { z: Math.PI / 2 });
    p.cil(PANO, 0.9, 0.16, 0.4, 0.3, 0.3, 0.44, 8); p.cil(CORDA, 0.9, 0.32, 0.4, 0.05, 0.12, 0.2, 6);
    p.m("d_plate", -0.7, 0.04, -0.5, 0.34, 0, { x: Math.PI }); tigela(p, -0.2, 0, -0.9, 0.9, true);
    p.cx(COURO, -0.5, 0.035, 0.6, 0.12, 0.05, 0.28, { y: rnd() * 3 }); p.cx(COURO, 0.3, 0.035, -0.7, 0.12, 0.05, 0.28, { y: rnd() * 3 });
    for (let i = 0; i < 4; i++) p.cil(OSSO, 1.2 + i * 0.16, 0.02, 0.9 + (i % 2) * 0.14, 0.03, 0.08, 0.1, 6); // o que rolou da trouxa
  },
  // Boneca de pano, pião, blocos, um carrinho de madeira, a almofada.
  brinquedos(p, rnd) {
    p.cx(LINHO, 0, 0.05, 0, 0.16, 0.1, 0.4, { y: 0.4 }); p.cil(LINHO, -0.07, 0.07, -0.22, 0.14, 0.14, 0.14, 6); p.cx(MANTOS[0]!, 0.02, 0.06, 0.06, 0.2, 0.1, 0.2, { y: 0.4 });
    p.cil(MAD_CLARA, 0.6, 0.07, 0.2, 0.14, 0.02, 0.16, 6, { z: 0.6 });
    for (let i = 0; i < 4; i++) p.cx(MANTOS[(i + 2) % 6]!, -0.6 + (i % 2) * 0.2, 0.07 + (i > 1 ? 0.14 : 0), 0.5, 0.14, 0.14, 0.14, { y: rnd() });
    p.cx(TAB, 0.5, 0.1, -0.5, 0.36, 0.1, 0.2, { y: 0.3 }); for (const s of [-1, 1]) for (const d of [-0.11, 0.11]) p.cil(MAD, 0.5 + d, 0.06, -0.5 + s * 0.11, 0.03, 0.12, 0.12, 7, { x: Math.PI / 2 });
    p.m("f_pillow_B", -0.5, 0, -0.5, 0.75, rnd() * 3);
  },
  // Caixa de ferramentas, uma peça por acabar, serragem.
  oficio(p, rnd) {
    p.m("d_box_small", 0, 0, 0, 0.42, rnd());
    p.cil(MAD_CLARA, -0.6, 0.03, 0.4, 0.34, 0.04, 0.04, 6, { z: Math.PI / 2, y: 0.6 }); p.cx(FERRO, -0.44, 0.04, 0.5, 0.12, 0.07, 0.07, { y: 0.6 });
    p.cx(FERRO, 0.6, 0.02, 0.3, 0.3, 0.03, 0.04, { y: 1.1 }); p.cx(MAD_CLARA, 0.5, 0.05, -0.5, 0.5, 0.1, 0.24, { y: 0.3 });
    for (let i = 0; i < 8; i++) p.cx(MAD_CLARA, 0.3 + rnd() * 0.6, 0.012, -0.8 + rnd() * 0.6, 0.1, 0.02, 0.04, { y: rnd() * 3 });
    p.m("d_stool", -0.8, 0, -0.5, 0.7, rnd());
  },
  // Colchão no chão com a manta e o travesseiro, sandálias ao lado: alguém dormia aqui.
  dormida(p, rnd) {
    p.m("d_bed_floor", 0, 0, 0, 0.68);
    sandalias(p, 0.8, 0.3, 0.3); caneca(p, -0.75, 0, 0.6); vela(p, -0.78, 0, 0.25, Math.floor(rnd() * 4));
  },
  // Livros no chão, um aberto, folhas, tinteiro virado e a mancha.
  escrita(p, rnd) {
    p.m("f_book_set", 0, 0, 0, 0.6, rnd());
    livroDeitado(p, 0.55, 0, -0.3, rnd() * 3); livroDeitado(p, 0.6, 0.18, -0.26, rnd() * 3);
    for (let i = 0; i < 6; i++) p.cx("#b4a585", -0.3 + rnd() * 1.2, 0.012 + i * 0.004, 0.3 + rnd() * 0.7, 0.26, 0.008, 0.36, { y: rnd() * 3 });
    p.cil(CARVAO, 0.5, 0.05, 0.3, 0.1, 0.08, 0.1, 6, { x: Math.PI / 2 }); p.cil("#141218", 0.66, 0.012, 0.34, 0.01, 0.4, 0.4, 9);
    p.cil(OSSO, -0.2, 0.03, 0.4, 0.3, 0.015, 0.02, 4, { z: Math.PI / 2, y: 0.5 }); // pena
    vela(p, -0.6, 0, -0.2, 1);
  },
  // Lanterna tombada, o vidro partido, o óleo derramado.
  lanterna(p, rnd) {
    p.m("h_lantern_hanging", 0, 0.14, 0, 0.5, rnd() * 3, { z: Math.PI / 2 });
    for (let i = 0; i < 5; i++) p.cx(VIDRO, -0.2 + rnd() * 0.5, 0.012, 0.25 + rnd() * 0.4, 0.07, 0.01, 0.05, { y: rnd() * 3 });
    p.cil("#1a1713", -0.3, 0.008, -0.2, 0.008, 0.7, 0.7, 10);
    mantaDobrada(p, 0.8, 0, -0.4, MANTOS[Math.floor(rnd() * 6)]!, 0.6);
  },
};

// ------------------------------------------------------------------------------------------------
// O que cada sala guarda
// ------------------------------------------------------------------------------------------------
interface Receita { paredes: [NomeAlta, Recheio?][]; largados: Largado[] }
const RECEITAS: Record<string, Receita> = {
  C1: { paredes: [["cabide"], ["prateleira", "louca"], ["mesa"], ["bancoLongo"], ["arca"], ["jarros"], ["lenha"], ["comoda"], ["esteiras"]], largados: ["vigilia", "dormida", "refeicao", "fuga", "costura"] },
  C2: { paredes: [["lenha"], ["despensa"], ["encostados"], ["adega"], ["cabide"], ["prateleira", "ferramentas"], ["caixotes"], ["sacas"], ["mesa"]], largados: ["refeicao", "dormida", "jogo", "oficio", "lanterna"] },
  C3: { paredes: [["jarros"], ["encostados"], ["prateleira", "louca"], ["cabide"], ["adega"], ["mesa"], ["bancoLongo"], ["caixotes"], ["esteiras"]], largados: ["fuga", "costura", "refeicao", "lanterna", "fuga"] },
  C4: { paredes: [["prateleira", "livros"], ["comoda"], ["prateleira", "frascos"], ["mesa"], ["cabide"], ["arca"], ["prateleira", "livros"], ["bancoLongo"]], largados: ["escrita", "jogo", "vigilia", "escrita", "lanterna"] },
  C5: { paredes: [["cabide"], ["prateleira", "frascos"], ["comoda"], ["jarros"], ["bancoLongo"], ["arca"], ["lenha"], ["esteiras"]], largados: ["vigilia", "costura", "dormida", "vigilia", "refeicao"] },
  C6: { paredes: [["prateleira", "ferramentas"], ["caixotes"], ["prateleira", "lanternas"], ["lenha"], ["adega"], ["encostados"], ["cabide"], ["despensa"]], largados: ["oficio", "refeicao", "lanterna", "oficio", "jogo"] },
  C7: { paredes: [["cabide"], ["lenha"], ["bancoLongo"], ["jarros"], ["esteiras"], ["cabide"], ["arca"]], largados: ["vigilia", "dormida", "refeicao", "lanterna", "vigilia"] },
  arquivo: { paredes: [["prateleira", "livros"], ["prateleira", "frascos"], ["comoda"], ["mesa"], ["cabide"], ["prateleira", "livros"], ["arca"], ["bancoLongo"]], largados: ["escrita", "escrita", "vigilia", "lanterna", "jogo"] },
  cozinha: { paredes: [["prateleira", "louca"], ["despensa"], ["jarros"], ["adega"], ["mesa"], ["prateleira", "frascos"], ["lenha"], ["sacas"], ["caixotes"]], largados: ["refeicao", "refeicao", "fuga", "jogo", "refeicao"] },
  pedreira: { paredes: [["encostados"], ["prateleira", "ferramentas"], ["bancoLongo"], ["caixotes"], ["cabide"], ["jarros"], ["lenha"], ["sacas"]], largados: ["oficio", "refeicao", "oficio", "dormida", "lanterna"] },
  dormitorio: { paredes: [["cabide"], ["comoda"], ["prateleira", "louca"], ["arca"], ["bancoLongo"], ["comoda"], ["jarros"], ["esteiras"]], largados: ["brinquedos", "costura", "brinquedos", "vigilia", "dormida"] },
  lanternas: { paredes: [["prateleira", "lanternas"], ["prateleira", "ferramentas"], ["caixotes"], ["encostados"], ["adega"], ["prateleira", "lanternas"], ["bancoLongo"], ["arca"]], largados: ["oficio", "lanterna", "vigilia", "lanterna", "refeicao"] },
};

/** Em volta do fogo, no estrado: esteira, manta, canecas, lenha miúda, a chaleira. */
function emVoltaDoFogo(k: CenaKit, rnd: () => number, comLar: boolean): void {
  const p = peca(k, 0, k.az, 0), y0 = 0.9;
  // Esteira gasta sob o fogo, com a borda desfiada.
  p.cx("#4d4638", 0, y0 + 0.075, -0.9, 5.2, 0.02, 1.5); p.cx("#5d543f", 0, y0 + 0.085, -0.9, 4.8, 0.012, 1.1);
  for (let i = 0; i < 12; i++) p.cx("#5d543f", -2.5 + i * 0.45, y0 + 0.078, -1.72, 0.05, 0.012, 0.16, { y: (rnd() - 0.5) * 0.5 });
  if (!comLar) return;
  // Chaleira na trempe, canecas na borda, lenha miúda e o atiçador.
  const lado = rnd() < 0.5 ? 1 : -1;
  for (let i = 0; i < 3; i++) p.cil(FERRO, lado * 1.35 + Math.cos(i * 2.1) * 0.2, y0 + 0.16, -0.9 + Math.sin(i * 2.1) * 0.2, 0.34, 0.03, 0.03, 4, { z: Math.cos(i * 2.1) * 0.3, x: -Math.sin(i * 2.1) * 0.3 });
  p.m("r_pot_B", lado * 1.35, y0 + 0.3, -0.9, 0.36, rnd() * 3); p.m("r_lid_A", lado * 1.35, y0 + 0.47, -0.9, 0.27);
  caneca(p, -lado * 0.9, y0, -1.2); caneca(p, -lado * 1.3, y0, -1.05, BARRO_ESC); tigela(p, -lado * 1.75, y0 + 0.08, -1.3); p.m("d_plate_stack", -lado * 2.15, y0 + 0.08, -1.05, 0.32);
  for (let i = 0; i < 5; i++) p.cil(i % 2 ? TAB : MAD_CLARA, -lado * 1.5 + (i % 3) * 0.13, y0 + 0.06 + Math.floor(i / 3) * 0.11, 1.4, 0.6, 0.11, 0.12, 6, { z: Math.PI / 2, y: 0.2 });
  p.cil(FERRO, lado * 0.4, y0 + 0.03, -1.5, 0.9, 0.03, 0.03, 5, { z: Math.PI / 2, y: 0.3 });
  mantaDobrada(p, lado * 2.9, y0 + 0.5, 0.7, MANTOS[Math.floor(rnd() * 6)]!, 0.1);
}

// ------------------------------------------------------------------------------------------------
// ALÇAPÃO: a mesma tampa em toda sala lia como peça de fábrica. Cada sala deixa em volta dela a marca
// de como aquela gente lidava com a descida. Tudo baixo, sem colisor, e o lado sul (a chegada) livre.
// ------------------------------------------------------------------------------------------------
type Descida = "escada" | "corda" | "tabuas" | "velas" | "corrente" | "lanterna" | "cinza";
const DESCIDAS: Record<string, Descida> = {
  C1: "escada", C2: "corda", C3: "tabuas", C4: "velas", C5: "corrente", C6: "lanterna", C7: "cinza",
  arquivo: "velas", cozinha: "corda", pedreira: "tabuas", dormitorio: "corrente", lanternas: "lanterna",
};
function emVoltaDoAlcapao(k: CenaKit, id: string, rnd: () => number): void {
  const tipo = DESCIDAS[id];
  if (!tipo) return;
  const p = peca(k, 0, k.az - 3.2, 0), B = 1.52, topo = 0.35; // B: eixo da borda de pedra; topo: altura dela
  // Cantos de pedra desiguais e uma laje solta: a borda deixa de ser quatro vigas iguais.
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], i) => {
    const h = 0.4 + rnd() * 0.22;
    p.cx(i % 2 ? "#41474f" : "#363b43", sx! * B, h / 2, sz! * B, 0.56 + rnd() * 0.1, h, 0.56 + rnd() * 0.1, { y: (rnd() - 0.5) * 0.2 });
  });
  p.cx("#3d434b", -B - 0.5, 0.12, 0.9 - rnd() * 1.6, 0.7, 0.14, 0.5, { z: 0.34, y: rnd() });
  const lado = rnd() < 0.5 ? 1 : -1;
  if (tipo === "escada") {
    // Escada de mão deitada ao lado, uma ponta apoiada na borda: era por ela que se descia.
    const x0 = lado * (B + 0.75);
    for (const d of [-0.24, 0.24]) p.cx(MAD_CLARA, x0 + d, 0.2, 0.1, 0.08, 0.08, 3.0, { x: -0.09, y: lado * 0.1 });
    for (let i = 0; i < 7; i++) p.cx(TAB, x0 + lado * (i - 3) * 0.042, 0.2 - (i - 3) * 0.04, 0.1 + (i - 3) * 0.42, 0.56, 0.05, 0.07, { y: lado * 0.1 });
    p.m("d_torch_mounted", -lado * (B + 0.6), 0.06, -0.3, 0.7, rnd() * 3, { z: Math.PI / 2 });
  } else if (tipo === "corda") {
    // Rolo de corda, a ponta passando por cima da borda para dentro do poço, o gancho ao lado.
    const x0 = lado * (B + 0.9);
    for (let i = 0; i < 4; i++) p.cil(i % 2 ? CORDA : "#6c5a3c", x0, 0.05 + i * 0.085, 0.3, 0.09, 0.86 - i * 0.12, 0.9 - i * 0.12, 12);
    p.cx(CORDA, lado * (B + 0.3), 0.2, 0.3, 0.9, 0.07, 0.07, { z: -lado * 0.42 }); p.cx(CORDA, lado * (B - 0.1), topo + 0.04, 0.3, 0.5, 0.07, 0.07);
    p.cx(FERRO, x0 + lado * 0.5, 0.04, -0.6, 0.3, 0.05, 0.06, { y: 0.7 }); p.cil(FERRO, x0 + lado * 0.62, 0.04, -0.72, 0.05, 0.2, 0.2, 6);
    p.m("bucket", -lado * (B + 0.7), 0, 0.5, 1, rnd() * 3);
  } else if (tipo === "tabuas") {
    // Tentaram fechar: tábuas pregadas que alguém arrancou e encostou, pregos, o malho.
    for (let i = 0; i < 3; i++) p.cx(i % 2 ? TAB : MAD, lado * (B + 0.42 + i * 0.1), 0.34 + i * 0.03, -0.5 + i * 0.55, 0.12, 0.06, 2.4 - i * 0.3, { z: lado * (0.95 - i * 0.12), y: (rnd() - 0.5) * 0.3 });
    p.cx(TAB, -lado * (B + 0.7), 0.035, 0.4, 0.34, 0.06, 2.2, { y: 0.5 + rnd() * 0.4 }); p.cx(MAD, -lado * (B + 1.0), 0.035, -0.5, 0.3, 0.06, 1.5, { y: -0.3 });
    p.cil(MAD_CLARA, -lado * (B + 0.5), 0.05, 1.3, 0.6, 0.06, 0.06, 6, { z: Math.PI / 2, y: 0.4 }); p.cx(FERRO, -lado * (B + 0.75), 0.08, 1.42, 0.2, 0.16, 0.26, { y: 0.4 });
    for (let i = 0; i < 6; i++) p.cx(FERRO, -lado * (B + 0.3 + rnd() * 0.9), 0.012, -1.2 + rnd() * 2.2, 0.1, 0.02, 0.02, { y: rnd() * 3 });
  } else if (tipo === "velas") {
    // Despedida: tocos de vela na borda, a cera escorrida, um pano dobrado de quem desceu.
    for (let i = 0; i < 7; i++) {
      const naBorda = i < 5, lx = naBorda ? -1.1 + i * 0.55 + (rnd() - 0.5) * 0.2 : (i === 5 ? -1 : 1) * (B + 0.02), lz = naBorda ? B : 0.4 + rnd() * 0.7;
      vela(p, lx, topo, lz, i); p.cx(CERA, lx + 0.06, topo + 0.006, lz + 0.03, 0.2, 0.012, 0.16, { y: rnd() * 3 });
    }
    mantaDobrada(p, lado * (B + 0.8), 0, 0.2, MANTOS[Math.floor(rnd() * 6)]!, 0.3); sandalias(p, lado * (B + 0.8), -0.5, 0.2);
  } else if (tipo === "corrente") {
    // Fechada por fora: a corrente vai da borda a uma argola no chão, o molho de chaves largado.
    const x0 = lado * (B + 0.25);
    for (let i = 0; i < 9; i++) p.cx(FERRO, x0 + lado * i * 0.13, Math.max(0.03, topo - i * 0.06), -0.4 + Math.sin(i * 0.9) * 0.08, 0.16, i % 2 ? 0.05 : 0.1, i % 2 ? 0.1 : 0.05, { z: -lado * 0.3 });
    p.cil(FERRO, x0 + lado * 1.25, 0.04, -0.4, 0.05, 0.3, 0.3, 8); p.cx("#3d434b", x0 + lado * 1.25, 0.03, -0.4, 0.5, 0.06, 0.5, { y: 0.3 });
    p.m("d_keyring_hanging", -lado * (B + 0.7), 0.05, 0.6, 0.5, rnd() * 3, { x: Math.PI / 2 });
    p.m("d_trunk_small_A", -lado * (B + 0.8), 0, -0.5, 0.8, rnd());
  } else if (tipo === "lanterna") {
    // A lanterna de descer, pousada no canto da borda, o caixote de pavios e o óleo.
    p.m("lantern_standing", lado * B, topo + 0.2, B, 0.7, rnd() * 3);
    p.m("d_box_small", -lado * (B + 0.75), 0, 0.5, 0.5, rnd()); frasco(p, -lado * (B + 0.3), 0, 1.1, 2); frasco(p, -lado * (B + 0.75), 0.5, 0.5, 0);
    p.cil("#1a1713", -lado * (B + 0.5), 0.008, 1.2, 0.008, 0.6, 0.6, 10);
  } else {
    // O andar da Primeira: a borda chamuscada, carvão e cinza soprados de baixo para fora.
    for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = B + 0.3 + rnd() * 1.3; if (Math.sin(a) < -0.6) continue; p.cx(i % 3 ? CARVAO : "#3a2420", Math.cos(a) * r, 0.02, Math.sin(a) * r, 0.16 + rnd() * 0.2, 0.04, 0.1 + rnd() * 0.12, { y: a }); }
  }
}

// ------------------------------------------------------------------------------------------------
// PISTA: o corredor central fica livre para o combate, mas não precisa ficar nu. Só coisa RASA (ninguém
// tropeça, nada tapa): a passadeira gasta, a palha, as folhas, o arrasto, as grelhas do piso.
// ------------------------------------------------------------------------------------------------
type Pista = "passadeira" | "palha" | "folhas" | "arrasto" | "grelhas";
const PISTAS: Record<string, Pista> = {
  C1: "passadeira", C2: "palha", C3: "arrasto", C4: "folhas", C5: "passadeira", C6: "grelhas",
  arquivo: "folhas", cozinha: "palha", pedreira: "arrasto", dormitorio: "passadeira", lanternas: "grelhas",
};
function pista(k: CenaKit, id: string, rnd: () => number): void {
  const tipo = PISTAS[id];
  if (!tipo) return;
  const z0 = -(k.halfZ - 4.2), z1 = k.az - 6.4; // da chegada até antes do alçapão
  if (z1 - z0 < 3) return;
  if (tipo === "passadeira") {
    // Passadeira tecida, comprida e estreita: gasta no meio, com falhas, um trecho arrastado de lado.
    const [fundo, barra, motivo] = id === "C5" ? ["#3e2a2e", "#5c4a36", "#6b3a34"] : id === "dormitorio" ? ["#343c46", "#55503f", "#4d5a66"] : ["#43352a", "#5f5238", "#5a3a2c"];
    const L = 2.3, W = 1.5;
    for (let z = z0 + 1.2; z < z1 - 0.6; z += L + 0.02) {
      if (rnd() < 0.14) { z += 0.5; continue; } // trecho que apodreceu e alguém tirou
      const torto = rnd() < 0.18, cx = torto ? (rnd() - 0.5) * 1.4 : (rnd() - 0.5) * 0.1, giro = torto ? (rnd() - 0.5) * 0.6 : (rnd() - 0.5) * 0.04;
      const p = peca(k, cx, z, giro);
      p.cx(fundo, 0, 0.018, 0, W, 0.02, L);
      for (const s of [-1, 1]) p.cx(barra, s * (W / 2 - 0.1), 0.03, 0, 0.08, 0.012, L);
      for (let i = -1; i <= 1; i++) p.cx(motivo, 0, 0.03, i * 0.72, 0.34, 0.012, 0.34, { y: Math.PI / 4 });
      if (rnd() < 0.5) p.cx("#382d25", (rnd() - 0.5) * 0.6, 0.031, (rnd() - 0.5) * 1.4, 0.5 + rnd() * 0.4, 0.012, 0.6 + rnd() * 0.5, { y: rnd() }); // o gasto de tanto passarem
      if (torto || rnd() < 0.3) for (let i = 0; i < 9; i++) p.cx(barra, -W / 2 + 0.1 + i * 0.165, 0.014, L / 2 + 0.08, 0.03, 0.012, 0.18, { y: (rnd() - 0.5) * 0.5 }); // franja
    }
  } else if (tipo === "palha") {
    for (let z = z0; z < z1; z += 1.1) {
      const n = 4 + Math.floor(rnd() * 7), cx = (rnd() - 0.5) * 5;
      for (let i = 0; i < n; i++) k.caixa(i % 3 ? PALHA : "#77693f", cx + (rnd() - 0.5) * 1.8, 0.012 + rnd() * 0.01, z + (rnd() - 0.5) * 1.2, 0.5 + rnd() * 0.4, 0.014, 0.035, { y: rnd() * Math.PI });
    }
  } else if (tipo === "folhas") {
    for (let z = z0; z < z1; z += 0.8) {
      const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) k.caixa(rnd() < 0.2 ? "#9a8d70" : "#b4a585", (rnd() - 0.5) * 6.4, 0.012 + rnd() * 0.01, z + (rnd() - 0.5) * 0.8, 0.26, 0.008, 0.36, { y: rnd() * Math.PI });
    }
    for (let z = z0 + 3; z < z1; z += 6 + rnd() * 3) k.lote("f_book_single", { x: (rnd() - 0.5) * 5, z, y: 0.09, scale: 0.6, rotY: rnd() * 3, rotZ: Math.PI / 2 });
  } else if (tipo === "arrasto") {
    // Dois sulcos paralelos do que foi puxado até o fundo, com o que caiu pelo caminho.
    const dx = (rnd() - 0.5) * 1.5;
    for (let z = z0; z < z1; z += 0.9) {
      if (rnd() < 0.12) continue;
      const des = Math.sin(z * 0.35) * 0.5 + dx;
      for (const s of [-0.45, 0.45]) k.caixa("#23262b", des + s, 0.008, z, 0.09 + rnd() * 0.05, 0.008, 0.95, { y: Math.cos(z * 0.35) * 0.17 });
      if (rnd() < 0.3) k.caixa(rnd() < 0.5 ? "#8d8a84" : CORDA, des + (rnd() - 0.5) * 1.6, 0.04, z + rnd() * 0.5, 0.2, 0.08, 0.14, { y: rnd() * 3 });
    }
  } else {
    // Grelhas de escoamento no eixo da sala, uma com a grade fora do lugar.
    let n = 0;
    for (let z = z0 + 2.5; z < z1 - 1; z += 6.2) {
      k.lote(n++ === 1 ? "d_floor_tile_big_grate_open" : "d_floor_tile_big_grate", { x: 0, z, y: -0.012, scale: 0.5 });
      for (let i = 0; i < 5; i++) k.caixa("#1c1f24", (rnd() - 0.5) * 2.6, 0.007, z + (rnd() - 0.5) * 2.6, 0.5 + rnd() * 0.6, 0.006, 0.06, { y: rnd() * 3 }); // o escorrido em volta
    }
  }
}

/** Enche a sala `id` por cima da cena já montada. `ocupado` é tudo o que a cena pôs no chão. */
export function guarnecer(id: string, k: CenaKit, ocupado: Ocupado[], pilares: { x: number; z: number }[], tochas: { x: number; z: number }[]): void {
  const receita = RECEITAS[id];
  if (!receita) return;
  const rnd = semente("guarnicao:" + id);
  const X = k.halfX, Z = k.halfZ, AZ = k.az;
  const tomado: Ocupado[] = [...ocupado, ...pilares.map((p) => ({ x: p.x, z: p.z, r: 1.5 })), ...tochas.map((t) => ({ x: t.x, z: t.z, r: 1.1 }))];
  tomado.push({ x: 0, z: AZ, r: 5.2 }, { x: 0, z: AZ - 3.4, r: 3.2 }); // estrado e alçapão
  tomado.push({ x: 2, z: -Z, r: 3.2 }, { x: 0, z: -(Z - 3), r: 2.6 }); // porta e chegada
  const livre = (x: number, z: number, r: number): boolean => tomado.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);

  // 1. PAREDES. Vagas a norte e leste (peças altas) e a oeste e sul (só baixas).
  interface Vaga { x: number; z: number; a: number; alta: boolean }
  const vagas: Vaga[] = [];
  for (let x = 5.4; x <= X - 2.0; x += 2.7) for (const s of [-1, 1]) vagas.push({ x: s * x, z: Z - 0.95, a: Math.PI, alta: true });
  for (let z = Z - 3.0; z >= -(Z - 2.4); z -= 2.8) vagas.push({ x: X - 0.95, z, a: -Math.PI / 2, alta: true });
  for (let z = Z - 3.4; z >= -(Z - 2.6); z -= 3.6) vagas.push({ x: -X + 0.95, z, a: Math.PI / 2, alta: false });
  for (let x = -(X - 2.4); x <= X - 2.4; x += 3.4) if (Math.abs(x - 2) > 3.6) vagas.push({ x, z: -Z + 0.95, a: 0, alta: false });
  let iAlta = 0, iBaixa = 0;
  for (const v of vagas) {
    const cx = v.x + Math.sin(v.a) * 0.45, cz = v.z + Math.cos(v.a) * 0.45;
    if (!livre(cx, cz, 1.1)) continue;
    if (rnd() < (v.alta ? 0.05 : 0.18)) continue; // respiro: nem toda vaga é ocupada
    let nome: NomeAlta, recheio: Recheio | undefined;
    if (v.alta) { [nome, recheio] = receita.paredes[iAlta++ % receita.paredes.length]!; }
    else { const cand = receita.paredes.map((r) => r[0]).filter((n) => BAIXAS.includes(n)); nome = (cand.length ? cand : BAIXAS)[iBaixa++ % (cand.length || BAIXAS.length)]!; }
    const p = peca(k, v.x, v.z, v.a);
    if (nome === "prateleira") prateleira(p, rnd, recheio ?? "louca");
    else if (nome === "lenha") lenha(p, rnd, !v.alta);
    else ALTAS[nome](p, rnd);
    tomado.push({ x: cx, z: cz, r: 1.3 });
  }

  // 2. LARGADOS. Fora da pista central (|x| >= 4,6), a mais de 2 m das paredes, espalhados em z.
  const alvo = Math.round((X * Z) / 24);
  let postos = 0;
  for (let t = 0; t < 160 && postos < alvo; t++) {
    const lado = (postos + t) % 2 ? 1 : -1;
    const x = lado * (4.8 + rnd() * (X - 7.6)), z = -(Z - 4.5) + rnd() * (2 * Z - 11);
    if (!livre(x, z, 1.5)) continue;
    LARGADOS[receita.largados[postos % receita.largados.length]!](peca(k, x, z, rnd() * Math.PI * 2), rnd);
    tomado.push({ x, z, r: 2.1 }); // largados não se amontoam
    postos++;
  }

  // 3. ESTRADO.
  emVoltaDoFogo(k, rnd, /^C[1-6]$/.test(id));

  // 4. ALÇAPÃO e 5. PISTA central (sorteios próprios: mexer num não embaralha o resto da sala).
  emVoltaDoAlcapao(k, id, semente("alcapao:" + id));
  pista(k, id, semente("pista:" + id));
}
