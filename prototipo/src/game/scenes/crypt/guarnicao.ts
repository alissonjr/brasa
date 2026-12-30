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
  BRONZE = "#8a6a3c", VIDRO = "#4f6a66", CERA = "#b7a98a";
const MANTOS = ["#5a2f28", "#3f4a44", "#4a4560", "#5d4a2c", "#39434f", "#56382f"];
const LIVROS = ["#4a3323", "#6b2a22", "#3f4a44", "#5a4a33"];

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
    solido(w: number, d: number, h = 1.2, lz = 0): void {
      const gira = Math.abs(s) > 0.7;
      k.solido(wx(0, lz), wz(0, lz), gira ? d : w, gira ? w : d, h);
    },
  };
}
type Peca = ReturnType<typeof peca>;

// ------------------------------------------------------------------------------------------------
// Miúdos reutilizados
// ------------------------------------------------------------------------------------------------
const tigela = (p: Peca, lx: number, y: number, lz: number, e = 1): void => { p.cil(OSSO, lx, y + 0.04 * e, lz, 0.08 * e, 0.34 * e, 0.2 * e, 9); p.cil("#6e6453", lx, y + 0.075 * e, lz, 0.02, 0.28 * e, 0.28 * e, 9); };
const caneca = (p: Peca, lx: number, y: number, lz: number, cor = BARRO): void => { p.cil(cor, lx, y + 0.08, lz, 0.16, 0.13, 0.11, 7); p.cx(cor, lx + 0.09, y + 0.08, lz, 0.05, 0.09, 0.03); };
const jarro = (p: Peca, lx: number, y: number, lz: number, e = 1, cor = BARRO): void => {
  p.cil(cor, lx, y + 0.2 * e, lz, 0.4 * e, 0.46 * e, 0.3 * e, 9); p.cil(cor, lx, y + 0.47 * e, lz, 0.14 * e, 0.24 * e, 0.44 * e, 9); p.cil(BARRO_ESC, lx, y + 0.57 * e, lz, 0.06 * e, 0.3 * e, 0.26 * e, 9);
};
const frasco = (p: Peca, lx: number, y: number, lz: number, cor = VIDRO): void => { p.cil(cor, lx, y + 0.1, lz, 0.2, 0.14, 0.16, 6); p.cil(CORDA, lx, y + 0.23, lz, 0.06, 0.07, 0.07, 5); };
const vela = (p: Peca, lx: number, y: number, lz: number, h = 0.2): void => { p.cil(BRONZE, lx, y + 0.015, lz, 0.03, 0.2, 0.2, 8); p.cil(CERA, lx, y + 0.03 + h / 2, lz, h, 0.07, 0.09, 6); };
const mantaDobrada = (p: Peca, lx: number, y: number, lz: number, cor: string, giro = 0): void => { p.cx(cor, lx, y + 0.06, lz, 0.6, 0.12, 0.44, { y: giro }); p.cx(cor, lx + 0.02, y + 0.16, lz, 0.54, 0.08, 0.38, { y: giro + 0.12 }); };
const sandalias = (p: Peca, lx: number, lz: number, giro = 0): void => { for (const d of [-0.11, 0.11]) p.cx(COURO, lx + d, 0.035, lz + d * 0.4, 0.12, 0.05, 0.28, { y: giro + d }); };

// ------------------------------------------------------------------------------------------------
// PEÇAS DE PAREDE (altas: só norte e leste)
// ------------------------------------------------------------------------------------------------
type Recheio = "louca" | "livros" | "frascos" | "lanternas" | "ferramentas";
/** Estante aberta de três tábuas, com o que se guardava nela. ~2,2 m de frente. */
function prateleira(p: Peca, rnd: () => number, recheio: Recheio): void {
  for (const s of [-1, 1]) p.cx(MAD, s * 1.05, 0.85, 0.3, 0.1, 1.7, 0.5);
  p.cx(MAD, 0, 0.85, 0.07, 2.1, 1.7, 0.05); // fundo
  [0.28, 0.86, 1.44].forEach((y, n) => {
    p.cx(TAB, 0, y, 0.3, 2.2, 0.07, 0.56);
    for (let i = 0; i < 5; i++) {
      if (rnd() < 0.22) continue; // vãos: prateleira usada, não mostruário
      const lx = -0.82 + i * 0.41 + (rnd() - 0.5) * 0.08, lz = 0.3 + (rnd() - 0.5) * 0.16, yy = y + 0.035;
      if (recheio === "louca") { if (rnd() < 0.5) { const m = 1 + Math.floor(rnd() * 3); for (let j = 0; j < m; j++) tigela(p, lx, yy + j * 0.06, lz, 0.9); } else if (rnd() < 0.6) caneca(p, lx, yy, lz, rnd() < 0.5 ? BARRO : BARRO_ESC); else jarro(p, lx, yy, lz, 0.6); }
      else if (recheio === "livros") { if (rnd() < 0.7) for (let j = 0; j < 3; j++) p.cx(LIVROS[Math.floor(rnd() * 4)]!, lx - 0.12 + j * 0.11, yy + 0.19, lz, 0.09, 0.38 - rnd() * 0.08, 0.3, { z: j === 2 && rnd() < 0.4 ? 0.3 : 0 }); else for (let j = 0; j < 3; j++) p.cx(LIVROS[(j + n) % 4]!, lx, yy + 0.05 + j * 0.09, lz, 0.32, 0.085, 0.26, { y: j * 0.3 }); }
      else if (recheio === "frascos") { if (rnd() < 0.65) frasco(p, lx, yy, lz, rnd() < 0.5 ? VIDRO : "#6a5a3a"); else { p.cx(LINHO, lx, yy + 0.09, lz, 0.26, 0.18, 0.22); p.cx(CORDA, lx, yy + 0.19, lz, 0.1, 0.04, 0.1); } }
      else if (recheio === "lanternas") { p.cx(FERRO, lx, yy + 0.02, lz, 0.2, 0.04, 0.2); p.cx("#3d4148", lx, yy + 0.17, lz, 0.15, 0.26, 0.15); p.cil(FERRO, lx, yy + 0.34, lz, 0.1, 0.03, 0.22, 4); }
      else { if (rnd() < 0.5) p.cil(MAD_CLARA, lx, yy + 0.05, lz, 0.36, 0.07, 0.07, 6, { z: Math.PI / 2, y: rnd() }); else p.cx(FERRO, lx, yy + 0.06, lz, 0.22, 0.12, 0.14, { y: rnd() }); }
    }
  });
  p.solido(2.3, 0.7, 1.8, 0.3);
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
/** Sacas de grão empilhadas, uma aberta e derramando. */
function sacas(p: Peca, rnd: () => number): void {
  const pos: [number, number, number][] = [[-0.5, 0.2, 0.35], [0.25, 0.2, 0.3], [-0.12, 0.56, 0.32], [0.95, 0.2, 0.5]];
  pos.forEach(([lx, y, lz], i) => { p.cil(i % 2 ? LINHO : PANO, lx, y, lz, 0.4, 0.56, 0.66, 8, { y: rnd() }); p.cil(CORDA, lx, y + 0.22, lz, 0.05, 0.2, 0.34, 6); });
  p.cil(PANO, 1.5, 0.16, 0.75, 0.7, 0.4, 0.5, 8, { x: Math.PI / 2, y: 0.5 }); // saca tombada
  for (let i = 0; i < 9; i++) p.cx(PALHA, 1.85 + rnd() * 0.5, 0.02, 0.9 + rnd() * 0.5, 0.08, 0.03, 0.08, { y: rnd() * 3 });
  p.solido(1.9, 0.9, 0.9, 0.35);
}
/** Jarros e talhas de barro, de três tamanhos, um com a tampa ao lado. */
function jarros(p: Peca, rnd: () => number): void {
  jarro(p, -0.55, 0, 0.36, 1.5); jarro(p, 0.2, 0, 0.3, 1.1, BARRO_ESC); jarro(p, 0.72, 0, 0.62, 0.8);
  if (rnd() < 0.6) jarro(p, -0.05, 0, 0.82, 0.7, BARRO_ESC);
  p.cil(BARRO_ESC, 1.2, 0.03, 0.4, 0.05, 0.34, 0.34, 9); // tampa no chão
  p.cil(TAB, -1.15, 0.3, 0.4, 0.6, 0.62, 0.5, 9); p.cil("#2c3a44", -1.15, 0.58, 0.4, 0.03, 0.54, 0.54, 9); // tina com água
  p.cil(MAD_CLARA, -1.0, 0.72, 0.42, 0.46, 0.04, 0.04, 5, { z: 0.9 }); // concha
  p.solido(2.4, 0.9, 0.9, 0.4);
}
/** Arca de tábuas com ferragens, a tampa entreaberta e um pano saindo. */
function arca(p: Peca, rnd: () => number): void {
  p.cx(TAB, 0, 0.3, 0.38, 1.3, 0.6, 0.66); p.cx(MAD, 0, 0.66, 0.34, 1.34, 0.12, 0.7, { x: -0.22 });
  for (const s of [-0.45, 0.45]) { p.cx(FERRO, s, 0.3, 0.72, 0.1, 0.62, 0.03); p.cx(FERRO, s, 0.67, 0.36, 0.1, 0.14, 0.72, { x: -0.22 }); }
  p.cx(FERRO, 0, 0.42, 0.73, 0.16, 0.18, 0.04);
  p.cx(MANTOS[Math.floor(rnd() * 6)]!, 0.3, 0.6, 0.7, 0.4, 0.06, 0.3, { x: 0.5 });
  p.solido(1.4, 0.8, 0.8, 0.38);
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
  p.cil(TAB, 1.1, 0.2, 0.45, 0.4, 0.42, 0.34, 9); p.cil(FERRO, 1.1, 0.34, 0.45, 0.04, 0.45, 0.45, 9);
  p.cx(LINHO, 1.1, 0.42, 0.45, 0.3, 0.05, 0.5, { y: 0.4, z: 0.1 }); // pano de chão sobre o balde
  p.solido(1.9, 0.6, 1.3, 0.25);
}
/** Banco comprido de madeira (tampo, pés, travessa) com o que ficou em cima. */
function bancoLongo(p: Peca, rnd: () => number): void {
  p.cx(TAB, 0, 0.46, 0.4, 2.2, 0.08, 0.44);
  for (const s of [-0.9, 0.9]) { p.cx(MAD, s, 0.22, 0.4, 0.1, 0.44, 0.4); }
  p.cx(MAD, 0, 0.16, 0.4, 1.8, 0.06, 0.06);
  mantaDobrada(p, -0.6, 0.5, 0.4, MANTOS[Math.floor(rnd() * 6)]!, 0.1);
  if (rnd() < 0.7) { tigela(p, 0.3, 0.5, 0.42); p.cil(MAD_CLARA, 0.42, 0.56, 0.4, 0.26, 0.03, 0.03, 5, { z: 1.1 }); }
  if (rnd() < 0.7) caneca(p, 0.75, 0.5, 0.36);
  sandalias(p, 0.2, 0.85, 0.2);
  p.solido(2.2, 0.5, 0.6, 0.4);
}
/** Esteiras enroladas e um cesto de vime com panos. Baixo: serve nas paredes do lado da câmera. */
function esteiras(p: Peca, rnd: () => number): void {
  for (let i = 0; i < 3; i++) p.cil(i % 2 ? PALHA : "#77693f", -0.5 + i * 0.16, 0.16 + (i === 2 ? 0.26 : 0), 0.3 + (i === 2 ? 0.08 : i * 0.3), 1.5, 0.3, 0.3, 8, { z: Math.PI / 2 });
  p.cil(PALHA, 0.95, 0.2, 0.5, 0.4, 0.62, 0.48, 9); p.cil("#77693f", 0.95, 0.41, 0.5, 0.04, 0.66, 0.66, 9);
  p.cx(MANTOS[Math.floor(rnd() * 6)]!, 0.95, 0.44, 0.5, 0.4, 0.1, 0.34, { y: rnd() });
  p.solido(2.0, 0.8, 0.6, 0.35);
}
/** Barril em pé com tampa servindo de mesa (caneca, vela) e um barrilete deitado no cavalete. */
function adega(p: Peca, rnd: () => number): void {
  p.cil(TAB, -0.5, 0.45, 0.42, 0.9, 0.62, 0.62, 10); for (const y of [0.18, 0.72]) p.cil(FERRO, -0.5, y, 0.42, 0.05, 0.68, 0.68, 10);
  caneca(p, -0.6, 0.9, 0.36); vela(p, -0.36, 0.9, 0.5, 0.12 + rnd() * 0.1);
  for (const s of [-0.3, 0.3]) p.cx(MAD, 0.6 + s, 0.16, 0.42, 0.08, 0.32, 0.6);
  p.cil(TAB, 0.6, 0.52, 0.42, 0.9, 0.56, 0.56, 10, { z: Math.PI / 2 }); for (const s of [-0.28, 0.28]) p.cil(FERRO, 0.6 + s, 0.52, 0.42, 0.05, 0.6, 0.6, 10, { z: Math.PI / 2 });
  p.cil(BRONZE, 0.6, 0.4, 0.74, 0.14, 0.04, 0.04, 5, { x: Math.PI / 2 });
  p.cx("#2a2320", 0.6, 0.01, 0.95, 0.4, 0.02, 0.3); // mancha do que pingou
  p.solido(1.9, 0.8, 1.0, 0.4);
}

const ALTAS = { prateleira, cabide, lenha, sacas, jarros, arca, encostados, bancoLongo, esteiras, adega };
type NomeAlta = keyof typeof ALTAS;
const BAIXAS: NomeAlta[] = ["sacas", "jarros", "arca", "esteiras", "bancoLongo"];

// ------------------------------------------------------------------------------------------------
// LARGADOS: grupos baixos no chão, sem colisor
// ------------------------------------------------------------------------------------------------
type Largado = "refeicao" | "jogo" | "costura" | "vigilia" | "fuga" | "brinquedos" | "oficio" | "dormida" | "escrita" | "lanterna";
const LARGADOS: Record<Largado, (p: Peca, rnd: () => number) => void> = {
  // Um pano no chão, tigelas, uma colher caída, a caneca virada: comiam quando parou.
  refeicao(p, rnd) {
    p.cx(LINHO, 0, 0.012, 0, 1.5, 0.02, 1.1, { y: 0.1 });
    for (let i = 0; i < 3; i++) tigela(p, -0.45 + i * 0.45, 0.02, -0.15 + (i % 2) * 0.3);
    p.cil(MAD_CLARA, 0.2, 0.04, 0.42, 0.26, 0.03, 0.03, 5, { z: Math.PI / 2, y: rnd() * 3 });
    p.cil(BARRO, -0.5, 0.07, 0.4, 0.16, 0.13, 0.11, 7, { x: Math.PI / 2, y: rnd() * 3 });
    p.cx("#6b4a2a", 0.5, 0.06, -0.35, 0.3, 0.1, 0.2, { y: 0.4 }); // pão
    jarro(p, 0.85, 0, 0.3, 0.6);
  },
  // Tabuleiro riscado com pedras claras e escuras, dois assentos: um jogo no meio.
  jogo(p) {
    p.cx(TAB, 0, 0.03, 0, 0.7, 0.05, 0.7);
    for (let i = 1; i < 4; i++) { p.cx(CARVAO, -0.35 + i * 0.175, 0.058, 0, 0.012, 0.005, 0.66); p.cx(CARVAO, 0, 0.058, -0.35 + i * 0.175, 0.66, 0.005, 0.012); }
    [[-0.26, -0.09], [-0.09, 0.26], [0.09, -0.26], [0.26, 0.09], [0.09, 0.09]].forEach(([lx, lz], i) => p.cil(i % 2 ? OSSO : CARVAO, lx!, 0.075, lz!, 0.03, 0.09, 0.11, 6));
    for (const s of [-1, 1]) p.cil(MAD, s * 0.85, 0.14, 0, 0.28, 0.4, 0.44, 8);
    p.cil(OSSO, 0.6, 0.02, 0.5, 0.03, 0.09, 0.11, 6); p.cil(CARVAO, 0.7, 0.02, 0.42, 0.03, 0.09, 0.11, 6);
  },
  // Cesto de costura, novelos, um pano pela metade no bastidor.
  costura(p, rnd) {
    p.cil(PALHA, 0, 0.14, 0, 0.28, 0.56, 0.44, 9);
    for (let i = 0; i < 3; i++) p.cil(MANTOS[(i * 2) % 6]!, -0.12 + i * 0.12, 0.3, -0.06 + (i % 2) * 0.12, 0.14, 0.16, 0.16, 6);
    p.cil(MAD_CLARA, 0.7, 0.03, 0.2, 0.04, 0.6, 0.6, 12); p.cil(LINHO, 0.7, 0.045, 0.2, 0.03, 0.52, 0.52, 12);
    p.cx(MANTOS[Math.floor(rnd() * 6)]!, -0.6, 0.02, 0.4, 0.8, 0.03, 0.5, { y: 0.5 });
    p.cil(MAD, -0.7, 0.13, -0.5, 0.26, 0.36, 0.4, 8); // banquinho
  },
  // Banquinho, toco de vela, manta nos ombros de ninguém: alguém ficou acordado.
  vigilia(p, rnd) {
    p.cil(MAD, 0, 0.15, 0, 0.06, 0.4, 0.4, 8); for (let i = 0; i < 3; i++) p.cil(MAD, Math.cos(i * 2.1) * 0.13, 0.07, Math.sin(i * 2.1) * 0.13, 0.14, 0.05, 0.05, 5);
    p.cx(MANTOS[Math.floor(rnd() * 6)]!, 0.1, 0.03, 0.5, 0.9, 0.05, 0.6, { y: 0.7 });
    vela(p, 0.6, 0, -0.2, 0.06); p.cx(CERA, 0.66, 0.01, -0.12, 0.16, 0.012, 0.12, { y: 0.4 });
    caneca(p, -0.45, 0, -0.2);
  },
  // Banco virado, trouxa caída, sandálias cada uma para um lado: saíram correndo.
  fuga(p, rnd) {
    p.cil(MAD, 0, 0.2, 0, 0.06, 0.4, 0.4, 8, { x: Math.PI / 2 }); for (let i = 0; i < 3; i++) p.cil(MAD, 0.1, 0.2 + Math.cos(i * 2.1) * 0.13, Math.sin(i * 2.1) * 0.13, 0.14, 0.05, 0.05, 5, { z: Math.PI / 2 });
    p.cil(PANO, 0.9, 0.16, 0.4, 0.3, 0.3, 0.44, 8); p.cil(CORDA, 0.9, 0.32, 0.4, 0.05, 0.12, 0.2, 6);
    p.cx(COURO, -0.5, 0.035, 0.6, 0.12, 0.05, 0.28, { y: rnd() * 3 }); p.cx(COURO, 0.3, 0.035, -0.7, 0.12, 0.05, 0.28, { y: rnd() * 3 });
    for (let i = 0; i < 4; i++) p.cil(OSSO, 1.2 + i * 0.16, 0.02, 0.9 + (i % 2) * 0.14, 0.03, 0.08, 0.1, 6); // o que rolou da trouxa
  },
  // Boneca de pano, pião, blocos, um carrinho de madeira.
  brinquedos(p, rnd) {
    p.cx(LINHO, 0, 0.05, 0, 0.16, 0.1, 0.4, { y: 0.4 }); p.cil(LINHO, -0.07, 0.07, -0.22, 0.14, 0.14, 0.14, 6); p.cx(MANTOS[0]!, 0.02, 0.06, 0.06, 0.2, 0.1, 0.2, { y: 0.4 });
    p.cil(MAD_CLARA, 0.6, 0.07, 0.2, 0.14, 0.02, 0.16, 6, { z: 0.6 });
    for (let i = 0; i < 4; i++) p.cx(MANTOS[(i + 2) % 6]!, -0.6 + (i % 2) * 0.2, 0.07 + (i > 1 ? 0.14 : 0), 0.5, 0.14, 0.14, 0.14, { y: rnd() });
    p.cx(TAB, 0.5, 0.1, -0.5, 0.36, 0.1, 0.2, { y: 0.3 }); for (const s of [-1, 1]) for (const d of [-0.11, 0.11]) p.cil(MAD, 0.5 + d, 0.06, -0.5 + s * 0.11, 0.03, 0.12, 0.12, 7, { x: Math.PI / 2 });
  },
  // Caixa de ferramentas aberta, uma peça por acabar, serragem.
  oficio(p, rnd) {
    p.cx(TAB, 0, 0.1, 0, 0.7, 0.2, 0.34); p.cx(MAD, 0, 0.26, 0, 0.6, 0.04, 0.04);
    p.cil(MAD_CLARA, -0.6, 0.03, 0.4, 0.34, 0.04, 0.04, 6, { z: Math.PI / 2, y: 0.6 }); p.cx(FERRO, -0.44, 0.04, 0.5, 0.12, 0.07, 0.07, { y: 0.6 });
    p.cx(FERRO, 0.6, 0.02, 0.3, 0.3, 0.03, 0.04, { y: 1.1 }); p.cx(MAD_CLARA, 0.5, 0.05, -0.5, 0.5, 0.1, 0.24, { y: 0.3 });
    for (let i = 0; i < 8; i++) p.cx(MAD_CLARA, 0.3 + rnd() * 0.6, 0.012, -0.8 + rnd() * 0.6, 0.1, 0.02, 0.04, { y: rnd() * 3 });
  },
  // Esteira, manta amarrotada, travesseiro de palha, sandálias ao lado: alguém dormia aqui.
  dormida(p, rnd) {
    p.cx(PALHA, 0, 0.02, 0, 0.9, 0.04, 1.9); p.cx(MANTOS[Math.floor(rnd() * 6)]!, 0.08, 0.07, -0.25, 0.8, 0.08, 1.1, { y: 0.14 });
    p.cx(LINHO, 0, 0.09, 0.72, 0.5, 0.12, 0.3, { y: -0.2 });
    sandalias(p, 0.7, 0.3, 0.3); caneca(p, -0.65, 0, 0.6); vela(p, -0.68, 0, 0.3, 0.08);
  },
  // Tábua de escrever no chão, folhas, tinteiro virado e a mancha.
  escrita(p, rnd) {
    p.cx(TAB, 0, 0.04, 0, 0.7, 0.05, 0.5, { z: 0.04 });
    for (let i = 0; i < 6; i++) p.cx("#b4a585", -0.3 + rnd() * 1.2, 0.07 + i * 0.004, -0.3 + rnd() * 0.9, 0.26, 0.008, 0.36, { y: rnd() * 3 });
    p.cil(CARVAO, 0.5, 0.05, 0.1, 0.1, 0.08, 0.1, 6, { x: Math.PI / 2 }); p.cil("#141218", 0.66, 0.012, 0.14, 0.01, 0.4, 0.4, 9);
    p.cil(OSSO, -0.2, 0.08, 0.1, 0.3, 0.015, 0.02, 4, { z: Math.PI / 2, y: 0.5 }); // pena
  },
  // Lanterna tombada, o vidro partido, o óleo derramado.
  lanterna(p, rnd) {
    p.cx(FERRO, 0, 0.1, 0, 0.2, 0.2, 0.36, { y: rnd() * 3 }); p.cil(FERRO, 0.24, 0.1, 0.1, 0.1, 0.03, 0.22, 4, { z: Math.PI / 2 });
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
  C1: { paredes: [["cabide"], ["prateleira", "louca"], ["esteiras"], ["bancoLongo"], ["arca"], ["jarros"], ["lenha"]], largados: ["vigilia", "dormida", "refeicao", "fuga", "costura"] },
  C2: { paredes: [["lenha"], ["sacas"], ["encostados"], ["adega"], ["cabide"], ["prateleira", "ferramentas"], ["jarros"]], largados: ["refeicao", "dormida", "jogo", "oficio", "lanterna"] },
  C3: { paredes: [["jarros"], ["encostados"], ["prateleira", "louca"], ["cabide"], ["adega"], ["esteiras"], ["bancoLongo"]], largados: ["fuga", "costura", "refeicao", "lanterna", "fuga"] },
  C4: { paredes: [["prateleira", "livros"], ["arca"], ["prateleira", "frascos"], ["bancoLongo"], ["cabide"], ["sacas"], ["prateleira", "livros"]], largados: ["escrita", "jogo", "vigilia", "escrita", "lanterna"] },
  C5: { paredes: [["cabide"], ["prateleira", "frascos"], ["esteiras"], ["jarros"], ["bancoLongo"], ["arca"], ["lenha"]], largados: ["vigilia", "costura", "dormida", "vigilia", "refeicao"] },
  C6: { paredes: [["prateleira", "ferramentas"], ["encostados"], ["prateleira", "lanternas"], ["lenha"], ["adega"], ["sacas"], ["cabide"]], largados: ["oficio", "refeicao", "lanterna", "oficio", "jogo"] },
  C7: { paredes: [["cabide"], ["lenha"], ["bancoLongo"], ["jarros"], ["esteiras"], ["cabide"], ["arca"]], largados: ["vigilia", "dormida", "refeicao", "lanterna", "vigilia"] },
  arquivo: { paredes: [["prateleira", "livros"], ["prateleira", "frascos"], ["arca"], ["bancoLongo"], ["cabide"], ["prateleira", "livros"], ["esteiras"]], largados: ["escrita", "escrita", "vigilia", "lanterna", "jogo"] },
  cozinha: { paredes: [["prateleira", "louca"], ["sacas"], ["jarros"], ["adega"], ["lenha"], ["prateleira", "frascos"], ["encostados"]], largados: ["refeicao", "refeicao", "fuga", "jogo", "refeicao"] },
  pedreira: { paredes: [["encostados"], ["prateleira", "ferramentas"], ["bancoLongo"], ["jarros"], ["cabide"], ["sacas"], ["lenha"]], largados: ["oficio", "refeicao", "oficio", "dormida", "lanterna"] },
  dormitorio: { paredes: [["cabide"], ["arca"], ["prateleira", "louca"], ["esteiras"], ["bancoLongo"], ["arca"], ["jarros"]], largados: ["brinquedos", "costura", "brinquedos", "vigilia", "dormida"] },
  lanternas: { paredes: [["prateleira", "lanternas"], ["prateleira", "ferramentas"], ["arca"], ["encostados"], ["adega"], ["prateleira", "lanternas"], ["bancoLongo"]], largados: ["oficio", "lanterna", "vigilia", "lanterna", "refeicao"] },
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
  p.cil(FERRO, lado * 1.35, y0 + 0.42, -0.9, 0.22, 0.26, 0.34, 8); p.cil(FERRO, lado * 1.35, y0 + 0.56, -0.9, 0.04, 0.16, 0.16, 6); p.cx(FERRO, lado * 1.53, y0 + 0.44, -0.9, 0.14, 0.04, 0.04, { z: 0.5 });
  caneca(p, -lado * 0.9, y0, -1.2); caneca(p, -lado * 1.3, y0, -1.05, BARRO_ESC); tigela(p, -lado * 1.75, y0, -1.3);
  for (let i = 0; i < 5; i++) p.cil(i % 2 ? TAB : MAD_CLARA, -lado * 1.5 + (i % 3) * 0.13, y0 + 0.06 + Math.floor(i / 3) * 0.11, 1.4, 0.6, 0.11, 0.12, 6, { z: Math.PI / 2, y: 0.2 });
  p.cil(FERRO, lado * 0.4, y0 + 0.03, -1.5, 0.9, 0.03, 0.03, 5, { z: Math.PI / 2, y: 0.3 });
  mantaDobrada(p, lado * 2.9, y0 + 0.5, 0.7, MANTOS[Math.floor(rnd() * 6)]!, 0.1);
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
}
