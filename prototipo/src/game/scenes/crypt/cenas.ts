import type { StandardMaterial, Vector3 } from "@babylonjs/core";
import type { PropOpts } from "./antessala/types";

/**
 * CAMADA JOGO (Brasa). CENAS: a cenografia composta à mão de cada câmara e de cada sala esquecida.
 * Antes, toda sala de um mesmo tipo recebia os mesmos grupos de móveis (mesa, baú, caixões) espelhados.
 * Aqui cada lugar conta o que se fazia nele quando a luz recuou, e os textos lidos ([R]) completam o que
 * o cenário mostra. Tudo entra na fusão estática da sala (cor nos vértices): custo de desenho quase nulo.
 *
 * Regras de composição: a pista central (|x| < 4 entre a entrada e o altar) fica livre porque os mortos
 * andam em linha reta; a câmera alta vem do sudoeste, então o que é alto vai para norte e leste.
 */
export interface CenaKit {
  halfX: number;
  halfZ: number;
  /** z do altar. */
  az: number;
  prop(nome: string, o: PropOpts): void;
  lote(nome: string, o: { x: number; z: number; y?: number; rotY?: number; scale?: number; collider?: boolean }, sombra?: boolean): void;
  cor(hex: string): StandardMaterial;
  caixa(cor: string, x: number, y: number, z: number, w: number, h: number, d: number, rot?: { x?: number; y?: number; z?: number }): void;
  cilindro(cor: string, x: number, y: number, z: number, h: number, dTopo: number, dBase: number, rot?: { x?: number; z?: number; y?: number }, lados?: number): void;
  solido(cx: number, cz: number, w: number, d: number, h?: number): void;
  chama(x: number, y: number, z: number, escala: number): void;
  poca(x: number, z: number, r: number, cor: string, alfa: number): void;
  ler(x: number, z: number, texto: string): void;
}
export type CenaPonto = Vector3;

const PANO = "#a89a82", CORDA = "#7d6a48", MADEIRA = "#5b4029", TABUA = "#6f5236", FERRO = "#565a60", PEDRA = "#8d8a84", PEDRA_CLARA = "#b3ada2", PAPEL = "#cbbb97", COURO = "#4a3323", CARVAO = "#1d1b1b", LENCOL = "#c4b9a4", VERM = "#7a2c20", BRONZE = "#8a6a3c", OSSO = "#c9bda6";

// --- Peças que se repetem entre cenas ---
/** Corpo amortalhado, deitado ao longo de z (ou girado). `aberta`: a mortalha vazia de quem levantou. */
function mortalha(k: CenaKit, x: number, z: number, rotY = 0, y = 0, aberta = false, porte = 1): void {
  if (aberta) {
    k.caixa(PANO, x, y + 0.04, z, 0.95 * porte, 0.06, 1.9 * porte, { y: rotY });
    k.caixa(PANO, x + 0.35, y + 0.1, z - 0.3, 0.5, 0.14, 0.8, { y: rotY + 0.5, z: 0.2 });
    return;
  }
  k.cilindro(PANO, x, y + 0.24, z, 1.75 * porte, 0.36 * porte, 0.5 * porte, { x: Math.PI / 2, y: rotY }, 8);
  const s = Math.sin(rotY), c = Math.cos(rotY);
  for (const d of [-0.5, 0.05, 0.55]) k.cilindro(CORDA, x + s * d * porte, y + 0.24, z + c * d * porte, 0.07, 0.52 * porte, 0.52 * porte, { x: Math.PI / 2, y: rotY }, 8);
}
/** Laje baixa de repouso, com o corpo em cima. */
function leito(k: CenaKit, x: number, z: number, rotY = 0, aberta = false): void {
  k.caixa(PEDRA, x, 0.2, z, 1.2, 0.4, 2.3, { y: rotY });
  k.solido(x, z, Math.abs(Math.sin(rotY)) > 0.7 ? 2.1 : 1.1, Math.abs(Math.sin(rotY)) > 0.7 ? 1.1 : 2.1, 0.8);
  mortalha(k, x, z, rotY, 0.4, aberta);
}
function cama(k: CenaKit, x: number, z: number, cor = LENCOL): void {
  k.caixa(MADEIRA, x, 0.2, z, 0.95, 0.3, 1.6);
  k.caixa(cor, x, 0.4, z - 0.12, 0.88, 0.14, 1.25);
  k.caixa(LENCOL, x, 0.44, z + 0.58, 0.62, 0.16, 0.34);
  k.caixa(MADEIRA, x, 0.5, z + 0.82, 0.95, 0.7, 0.08);
  k.solido(x, z, 0.95, 1.6, 0.8);
}
function lanterninha(k: CenaKit, x: number, z: number, y = 0, acesa = false, r = 1): void {
  k.caixa(FERRO, x, y + 0.03 * r, z, 0.24 * r, 0.06 * r, 0.24 * r);
  k.caixa(acesa ? "#ffb95c" : "#3d4148", x, y + 0.2 * r, z, 0.17 * r, 0.28 * r, 0.17 * r);
  k.cilindro(FERRO, x, y + 0.4 * r, z, 0.12 * r, 0.03, 0.28 * r, undefined, 4);
}
function sino(k: CenaKit, x: number, z: number, h = 1.7): void {
  for (const s of [-1, 1]) k.caixa(MADEIRA, x + s * 0.75, h / 2, z, 0.14, h, 0.14);
  k.caixa(MADEIRA, x, h, z, 1.75, 0.14, 0.16);
  k.cilindro(BRONZE, x, h - 0.5, z, 0.7, 0.28, 0.72, undefined, 10);
  k.cilindro(BRONZE, x, h - 0.86, z, 0.08, 0.8, 0.8, undefined, 10);
  k.solido(x, z, 1.7, 0.5);
}
function pilhaDeLivros(k: CenaKit, x: number, z: number, n: number, y = 0): void {
  const cores = [COURO, VERM, "#3f4a44", "#5a4a33"];
  for (let i = 0; i < n; i++) k.caixa(cores[(i + Math.round(x * 3)) & 3]!, x + Math.sin(i * 2.4) * 0.05, y + 0.06 + i * 0.12, z, 0.44, 0.11, 0.32, { y: i * 0.7 });
}
function folhas(k: CenaKit, x: number, z: number, n: number, r = 1.2): void {
  for (let i = 0; i < n; i++) k.caixa(PAPEL, x + Math.cos(i * 2.4) * r * ((i % 5) / 4), 0.03 + (i % 3) * 0.008, z + Math.sin(i * 2.4) * r * ((i % 5) / 4), 0.3, 0.012, 0.42, { y: i * 1.3 });
}
function lapide(k: CenaKit, x: number, z: number, rotY = 0, h = 1.1, cor = PEDRA_CLARA): void {
  k.caixa(PEDRA, x, 0.09, z, 0.95, 0.18, 0.5, { y: rotY });
  k.caixa(cor, x, 0.18 + h / 2, z, 0.74, h, 0.18, { y: rotY });
  k.cilindro(cor, x, 0.18 + h, z, 0.18, 0.74, 0.74, { x: Math.PI / 2, y: rotY }, 14);
}

const CENAS: Record<string, (k: CenaKit) => void> = {
  // C1. A guarda dos que chegaram por último: leitos em fila, um já vazio. O posto de Duarte à entrada.
  C1(k) {
    const { halfX: X, az } = k;
    [-3.4, 0.1, 3.6].forEach((z, i) => leito(k, X - 2.1, z, Math.PI / 2, i === 1));
    [-3.4, 0.1, 3.6].forEach((z) => leito(k, -X + 2.1, z, Math.PI / 2));
    [-3.4, 0.1, 3.6].forEach((z) => { lanterninha(k, X - 3.7, z + 0.7); lanterninha(k, -X + 3.7, z + 0.7); });
    // Os sapatos ao pé de cada leito, em pares.
    for (const z of [-3.4, 0.1, 3.6]) for (const s of [-1, 1]) for (const d of [-0.12, 0.12]) k.caixa(COURO, s * (X - 3.65), 0.06, z - 0.5 + d, 0.28, 0.12, 0.12);
    k.prop("bench", { x: -5.2, z: -9.6, rotY: 0.1, collider: true });
    k.prop("table", { x: 7.4, z: -9.4, rotY: Math.PI / 2, collider: true });
    pilhaDeLivros(k, 7.4, -9.0, 2, 0.95);
    k.lote("candle_triple", { x: 7.5, z: -9.9, y: 0.95, scale: 0.7 });
    k.prop("weapon_rack", { x: -8.4, z: -11.2, collider: true });
    for (const x of [-5.4, 5.4]) k.prop("lantern_standing", { x, z: az - 1.4 });
    k.poca(-5.4, az - 1.8, 2.4, "#ffb060", 0.3);
    k.poca(5.4, az - 1.8, 2.4, "#ffb060", 0.3);
    k.ler(X - 3.9, 0.2, "A mortalha do meio está aberta. De dentro para fora. Os sapatos continuam no lugar.");
    k.ler(6.6, -8.4, "Livro da ronda: “Sétima noite. Duarte de novo na porta, que ninguém veio render. Frio.” A letra seguinte é a mesma. E a seguinte.");
    k.ler(-X + 3.9, 0.2, "Uma etiqueta de pano no pulso: “Benta, tecelã. Gostava de janela.” Guida costurou uma para cada um.");
  },
  // C2. O acampamento das que desceram antes, e a carvoaria de Rui, que o aquecia.
  C2(k) {
    const { halfX: X } = k;
    // Fogueira fria, sacos de dormir e as mochilas das Acendedoras.
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.caixa(PEDRA, 7.6 + Math.cos(a) * 0.8, 0.12, -1.5 + Math.sin(a) * 0.8, 0.36, 0.26, 0.3, { y: a }); }
    for (let i = 0; i < 4; i++) k.cilindro(CARVAO, 7.6, 0.16, -1.5, 1.1, 0.13, 0.15, { x: Math.PI / 2, y: i * 0.8 }, 6);
    k.caixa(VERM, 9.6, 0.09, -0.2, 0.9, 0.16, 2.0, { y: 0.5 });
    k.caixa("#59624f", 7.4, 0.09, 1.0, 0.9, 0.16, 2.0, { y: 1.5 });
    k.caixa("#5a5d72", 6.0, 0.09, -3.2, 0.9, 0.16, 2.0, { y: -0.7 });
    k.caixa(COURO, 10.6, 0.3, -1.6, 0.6, 0.6, 0.45, { y: 0.4 });
    k.caixa(COURO, 5.7, 0.28, -4.6, 0.6, 0.55, 0.42, { y: -0.4 });
    for (let i = 0; i < 4; i++) k.cilindro(CORDA, 9.9, 0.06 + i * 0.09, -3.6, 0.08, 0.72 - i * 0.03, 0.74 - i * 0.03, undefined, 12);
    k.prop("bucket", { x: 8.6, z: -4.0 });
    // Carvoaria: o forno abobadado, os cestos e o carrinho.
    k.cilindro("#4b413b", -X + 3.4, 0.75, 4.2, 1.5, 1.5, 3.2, undefined, 12);
    k.cilindro("#3d3531", -X + 3.4, 1.65, 4.2, 0.5, 0.5, 1.4, undefined, 12);
    k.caixa(CARVAO, -X + 4.9, 0.4, 3.7, 0.6, 0.8, 0.9, { y: 0.3 });
    k.solido(-X + 3.4, 4.2, 3.0, 3.0, 2);
    for (const [x, z] of [[-X + 6.4, 5.4], [-X + 7.4, 4.4], [-X + 6.2, 2.2]] as const) { k.cilindro(TABUA, x, 0.35, z, 0.7, 0.8, 0.6, undefined, 9); k.cilindro(CARVAO, x, 0.74, z, 0.16, 0.5, 0.72, undefined, 7); }
    for (let i = 0; i < 16; i++) k.caixa(CARVAO, -X + 5 + Math.sin(i * 5.1) * 2.4, 0.08, 1.2 + Math.cos(i * 3.7) * 1.3, 0.2, 0.16, 0.18, { y: i });
    k.caixa(TABUA, -X + 3.2, 0.55, -3.4, 1.5, 0.12, 1.1, { z: 0.06 });
    for (const s of [-1, 1]) k.cilindro(MADEIRA, -X + 3.2, 0.36, -3.4 + s * 0.65, 0.1, 0.72, 0.72, { x: Math.PI / 2 }, 12);
    k.lote("crate", { x: X - 2, z: -8.5, rotY: 0.3, collider: true }, true);
    k.lote("crate", { x: X - 3.3, z: -9, rotY: -0.2, collider: true }, true);
    k.lote("barrel", { x: X - 2, z: 6.8, collider: true }, true);
    k.ler(8.3, -2.9, "Três sacos de dormir em volta de uma fogueira fria. Desceram juntas até aqui, então. Alguém dobrou os três.");
    k.ler(10.2, -2.4, "Na mochila, um bilhete: “Se achares isto vazio, foi porque deu certo. Se achares cheio, leva o pão.” O pão é pedra.");
    k.ler(-X + 5.8, 3.3, "Riscos de carvão no forno, um por fornada. O último está pela metade.");
  },
  // C3. A cisterna: os sinos que Inês tocava quando a água subia, os baldes em fila de mão em mão.
  C3(k) {
    const { halfX: X } = k;
    sino(k, X - 3, 3); sino(k, -X + 3, -5); sino(k, X - 3, -13);
    // A fila de baldes: do fundo até a saída, no chão, na ordem em que caíram.
    for (let i = 0; i < 9; i++) k.lote("bucket", { x: -5.4 + Math.sin(i * 1.9) * 0.35, z: -17 + i * 3.6, rotY: i * 1.3 });
    for (let i = 0; i < 4; i++) k.cilindro(TABUA, X - 2.2, 0.55, 9 + i * 1.5, 1.1, 0.85, 0.7, undefined, 9);
    k.solido(X - 2.2, 11.2, 1.0, 5.6, 1);
    // Tábuas de quem tentou fechar a rachadura.
    for (let i = 0; i < 5; i++) k.caixa(TABUA, -X + 2.6, 0.08 + i * 0.05, 8 + i * 0.7, 2.8, 0.08, 0.34, { y: 0.15 * (i - 2) });
    k.prop("chest", { x: -X + 2.2, z: 14, rotY: Math.PI / 2, collider: true });
    k.lote("pots", { x: X - 2, z: -8, rotY: 0.4 });
    k.lote("pots", { x: -X + 2, z: -15.5, rotY: 1.9 });
    // Roupa posta para secar: corda entre dois postes.
    for (const z of [0, 4.4]) k.caixa(MADEIRA, -X + 2.2, 0.9, z, 0.12, 1.8, 0.12);
    k.caixa(CORDA, -X + 2.2, 1.74, 2.2, 0.04, 0.04, 4.4);
    [0.8, 1.7, 2.7, 3.5].forEach((z, i) => k.caixa(i % 2 ? LENCOL : "#8a7f8a", -X + 2.2, 1.35, z, 0.04, 0.75 - (i % 3) * 0.12, 0.6));
    k.ler(X - 3.2, 1.6, "Gravado no bronze: “Um toque, água. Dois, muita água. Três, corram.” A corda deste sino está gasta até o fio.");
    k.ler(-4.6, -10, "Baldes de mão em mão, do fundo até a porta. Ninguém largou o seu antes do vizinho.");
    k.ler(-X + 3.4, 2.2, "Uma camisa pequena ainda no varal. Está rígida de gelo. Alguém passou a mão nela há pouco: há dedos marcados na geada.");
  },
  // C4. O salão das contas: a Ordem calculava aqui quantas vidas custava cada inverno.
  C4(k) {
    const { halfX: X } = k;
    // A mesa do contador e o ábaco de pedras.
    k.prop("table", { x: X - 2.2, z: -2, rotY: Math.PI / 2, collider: true });
    pilhaDeLivros(k, X - 2.2, -1.1, 4, 0.95);
    k.lote("candle_triple", { x: X - 2.2, z: -2.8, y: 0.95, scale: 0.7 });
    k.lote("coins", { x: X - 2.3, z: -2.1, y: 0.95 });
    // Quarenta velas numa parede de degraus: uma por Acendedora. Trinta e nove apagadas.
    for (let f = 0; f < 4; f++) {
      k.caixa(PEDRA, -X + 1.2 + f * 0.55, 0.62 - f * 0.18, 0.5, 0.56, 1.24 - f * 0.36, 6.4);
      for (let i = 0; i < 10; i++) k.cilindro(OSSO, -X + 1.2 + f * 0.55, 1.36 - f * 0.36, -2.4 + i * 0.64, 0.22 + ((i * 7 + f * 3) % 4) * 0.04, 0.1, 0.12, undefined, 6);
    }
    k.solido(-X + 1.9, 0.5, 2.4, 6.4, 1.3);
    k.chama(-X + 2.85, 0.62, 3.36, 0.3);
    k.poca(-X + 3.4, 3.2, 2.2, "#ffc070", 0.4);
    // Balança.
    k.cilindro(FERRO, X - 2.6, 0.8, 3.4, 1.6, 0.1, 0.3, undefined, 8);
    k.caixa(FERRO, X - 2.6, 1.55, 3.4, 0.08, 0.08, 2.0, { x: 0.22 });
    k.cilindro(BRONZE, X - 2.6, 0.78, 4.3, 0.08, 0.75, 0.5, undefined, 10);
    k.cilindro(BRONZE, X - 2.6, 1.25, 2.5, 0.08, 0.75, 0.5, undefined, 10);
    k.lote("skull", { x: X - 2.6, z: 4.3, y: 0.84, scale: 0.4 });
    folhas(k, X - 4, -3.6, 9);
    k.prop("chest_gold", { x: 6.3, z: -10.6, rotY: 0.2, collider: true });
    k.lote("crate", { x: -6.4, z: -10.6, rotY: 0.3, collider: true }, true);
    k.ler(X - 3.4, -1.4, "Livro de contas, última página: “Uma por geração. Setenta mil invernos-pessoa contra um. A conta fecha.” Embaixo, outra letra: “Era minha filha.”");
    k.ler(-X + 3.6, 1.2, "Quarenta velas em degraus. Trinta e nove apagadas. A última ainda queima, e tem o nome de Marta riscado na cera.");
    k.ler(X - 3.6, 3.3, "Num prato da balança, um crânio. No outro, nada. Está equilibrada.");
  },
  // C5. O santuário do luto: as macas de Berta, os que não couberam nos túmulos, as duas ossadas.
  C5(k) {
    const { halfX: X, az } = k;
    for (let i = 0; i < 4; i++) { mortalha(k, -X + 3 + i * 1.3, 5.2, 0, 0); mortalha(k, X - 3 - i * 1.3, 5.2, 0, 0); }
    for (let i = 0; i < 3; i++) { mortalha(k, -X + 3 + i * 1.3, -5.6, 0, 0, false, 0.9); mortalha(k, X - 3 - i * 1.3, -5.6, 0, 0, i === 1); }
    // As macas da carregadora, vazias, encostadas umas nas outras.
    for (let i = 0; i < 3; i++) { const x = X - 2.2, z = -0.8 + i * 1.0; for (const s of [-1, 1]) k.cilindro(MADEIRA, x + s * 0.34, 0.12 + i * 0.03, z, 2.4, 0.08, 0.08, { x: Math.PI / 2, y: 0.12 * i }, 6); k.caixa(PANO, x, 0.12 + i * 0.03, z, 0.66, 0.05, 1.9, { y: 0.12 * i }); }
    // Velas votivas em volta do lugar das duas.
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.lote("candle_triple", { x: -8 + Math.cos(a) * 1.9, z: 0 + Math.sin(a) * 1.4, scale: 0.8 }); }
    k.chama(-9.9, 0.55, 0, 0.28); k.chama(-6.1, 0.55, 0, 0.28); k.chama(-8, 0.55, 1.4, 0.28);
    k.poca(-8, 0, 3.4, "#ffd9a0", 0.42);
    k.lote("ribcage", { x: -8.4, z: 0.1, rotY: 0.6 }); k.lote("skull", { x: -8.8, z: 0.7, scale: 0.45, rotY: 0.4 });
    k.lote("ribcage", { x: -7.5, z: -0.1, rotY: -0.8 }); k.lote("skull", { x: -7.7, z: 0.6, scale: 0.42, rotY: -0.6 });
    k.caixa(VERM, -8, 0.05, -0.3, 1.9, 0.05, 1.1, { y: 0.1 });
    k.prop("shrine_candles", { x: 6.5, z: az + 0.4, rotY: 0.3, collider: true });
    k.ler(-8, -1.8, "Duas ossadas sob o mesmo manto. Uma segurava a outra. Não havia fagulha para as duas, e nenhuma quis escolher.");
    k.ler(X - 3.6, 0.2, "Três macas gastas no mesmo lado. Quem as levava era sempre a mesma pessoa, e não trocava de ombro.");
    k.ler(-X + 5, 3.8, "Não couberam nos túmulos. Alguém os deitou de frente para o altar, em fila, com os pés aquecidos em pano dobrado.");
  },
  // C6. A forja da Casa: aqui se fazia a lanterna de cada portadora. Os túmulos das que voltaram do meio.
  C6(k) {
    const { halfX: X, az } = k;
    // Forja leste.
    k.caixa("#55504c", X - 2, 0.5, 1, 2.6, 1.0, 3.0); k.caixa("#ff7a24", X - 2, 1.02, 1, 1.6, 0.08, 1.8);
    k.caixa("#46413e", X - 1.2, 1.5, 1, 1.0, 1.4, 3.0);
    k.solido(X - 2, 1, 2.6, 3, 2); k.chama(X - 2.2, 1.35, 0.6, 0.5); k.chama(X - 2, 1.35, 1.5, 0.4); k.poca(X - 4.4, 1, 4, "#ff8a3a", 0.5);
    // Bigorna e martelo.
    k.cilindro(MADEIRA, X - 5, 0.35, 0.4, 0.7, 0.75, 0.8, undefined, 9); k.caixa(FERRO, X - 5, 0.85, 0.4, 0.9, 0.3, 0.4); k.caixa(FERRO, X - 5, 0.64, 0.4, 0.4, 0.2, 0.3); k.solido(X - 5, 0.4, 0.8, 0.8, 1);
    k.cilindro(TABUA, X - 4.7, 1.04, 0.5, 0.6, 0.05, 0.05, { z: Math.PI / 2, y: 0.4 }, 6);
    // Bancada de lanternas por acabar.
    k.prop("table", { x: -X + 2.2, z: 1.5, rotY: Math.PI / 2, collider: true });
    for (let i = 0; i < 4; i++) lanterninha(k, -X + 2.2, 0.6 + i * 0.6, 0.95, i === 3, 0.9);
    for (let i = 0; i < 5; i++) k.cilindro(BRONZE, -X + 2 + (i % 2) * 0.4, 0.15 + i * 0.03, -1.4 - i * 0.3, 1.0, 0.09, 0.09, { x: Math.PI / 2, y: i }, 6);
    // Três túmulos das que voltaram do meio do caminho: um manto sobre cada.
    [-5.2, 5.2].forEach((x) => { leito(k, x, az - 0.4, 0); k.caixa(VERM, x, 0.74, az - 0.7, 0.75, 0.05, 1.3); });
    k.prop("weapon_rack", { x: X - 1.4, z: -9, rotY: -Math.PI / 2, collider: true });
    k.prop("sword_shield", { x: -X + 2, z: -9.5, rotY: 0.8, cast: false });
    k.lote("barrel", { x: X - 1.6, z: 5.2, collider: true }, true);
    k.lote("crate", { x: -X + 1.7, z: 6, rotY: 0.2, collider: true }, true);
    k.ler(X - 4.6, 1.8, "O metal ainda está mole. Vasco parou no meio de um golpe para atender a porta. Era Vésper.");
    k.ler(-X + 3.6, 1.5, "Quatro lanternas na bancada. A última tem um número arranhado na base: quarenta e um. Serve na tua mão.");
    k.ler(4.0, az - 2.6, "“Voltaram do meio.” Só isso na pedra. Nenhuma data, nenhuma honra. Mas os mantos foram postos com cuidado.");
  },
  // C7. O fundo. Quarenta lugares em volta do fogo, para quem viesse ajudar. Ninguém foi chamado.
  C7(k) {
    const { halfX: X, halfZ: Z } = k;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.16;
      const x = Math.cos(a) * (X - 3), z = Math.sin(a) * (Z - 3);
      if (z > Z - 7 && Math.abs(x) < 9) continue;
      if (z < -Z + 5 && Math.abs(x) < 4) continue;
      k.caixa(PEDRA, x, 0.24, z, 1.1, 0.48, 0.7, { y: -a + Math.PI / 2 });
      if (i % 3 !== 0) lanterninha(k, x * 0.93, z * 0.93, 0, false, 1.1);
    }
    k.ler(0, -Z + 7, "Bancos de pedra em volta do fogo, dezenas. Foi feito para muita gente sentar. Só o do fundo está gasto.");
    k.ler(-X + 5, 0, "Riscado no banco, com a unha, muitas vezes, uma letra só: A. Depois só o começo do A. Depois um risco.");
    k.ler(X - 5, 0, "Quarenta mantos dobrados em pilha, do mais velho ao mais novo. O de cima ainda tem cheiro de lenha. É o de Marta.");
  },

  // --- Salas esquecidas ---
  arquivo(k) {
    const { halfX: X, halfZ: Z } = k;
    for (const z of [-6, -2.5, 1, 4.5]) k.prop("bookcase", { x: X - 1.1, z, rotY: -Math.PI / 2, sv: [1, 0.62, 1], collider: true });
    for (const x of [-9, 9]) k.prop("bookcase", { x, z: Z - 1.2, rotY: Math.PI, sv: [1, 0.62, 1], collider: true });
    // Carteiras dos copistas, todas viradas para o altar, cada uma com sua folha em branco.
    for (const x of [-8.4, -5.8, 5.8]) for (const z of [-6.4, -2.6, 1.2]) {
      k.caixa(TABUA, x, 0.72, z, 1.3, 0.1, 0.9, { x: 0.18 }); k.caixa(MADEIRA, x, 0.36, z, 0.9, 0.7, 0.12); k.solido(x, z, 1.2, 0.8, 1);
      k.caixa(PAPEL, x, 0.81, z, 0.42, 0.02, 0.56, { x: 0.18 }); k.cilindro(CARVAO, x + 0.5, 0.86, z + 0.2, 0.14, 0.09, 0.12, undefined, 6);
      k.caixa(MADEIRA, x, 0.24, z - 0.95, 0.6, 0.46, 0.4);
    }
    [[-10.4, -9], [-10.2, 6.4], [10.2, -9.4], [3.9, 9.6]].forEach(([x, z], i) => pilhaDeLivros(k, x!, z!, 5 + i));
    folhas(k, -7, 5, 16, 2.4); folhas(k, 7, -9, 12, 1.8);
    k.chama(-5.4, 0.95, 1.2, 0.2); k.poca(-5.8, 1.2, 2.4, "#ffc880", 0.4);
    k.ler(-7.1, -4.4, "Folha após folha, a mesma palavra começada e largada na primeira letra. Eles tentam escrever os próprios nomes.");
    k.ler(X - 2.7, -0.7, "Livro das Portadoras. Três colunas: nome, desceu, voltou. A terceira tem duas marcas em quarenta linhas.");
    k.ler(4.2, 8.6, "Um recibo da Ordem: “Raspar a primeira linha. Motivo: que não haja pergunta.”");
  },
  cozinha(k) {
    const { halfX: X } = k;
    // Fogão comprido ao norte-leste, com as panelas.
    k.caixa("#5d534b", X - 2, 0.5, 1.5, 1.8, 1.0, 7.5); k.solido(X - 2, 1.5, 1.8, 7.5, 1.3);
    [-1.2, 1.4, 4].forEach((z, i) => { k.cilindro(FERRO, X - 2, 1.32, z, 0.62, 1.05, 0.85, undefined, 12); k.cilindro(i === 1 ? "#8a5a34" : "#33302e", X - 2, 1.62, z, 0.04, 0.92, 0.92, undefined, 12); });
    k.caixa("#ff7a24", X - 2.93, 0.35, 1.4, 0.06, 0.3, 0.8); k.poca(X - 4.4, 1.4, 3, "#ff9a40", 0.45);
    // As mesas do refeitório, postas.
    for (const x of [-9.5, -5.4]) for (const z of [-5.5, 1.5]) {
      k.prop("table", { x, z, collider: true });
      for (const dx of [-0.5, 0.5]) k.cilindro(OSSO, x + dx, 0.98, z, 0.05, 0.4, 0.28, undefined, 10);
      k.prop("bench", { x, z: z - 1.5, collider: true });
    }
    // A fila: pratos no chão, um atrás do outro, até o fogão.
    for (let i = 0; i < 7; i++) k.cilindro(OSSO, 5 + i * 1.35, 0.05, -3.6 + Math.sin(i) * 0.2, 0.06, 0.44, 0.3, undefined, 10);
    k.prop("keg", { x: -X + 1.8, z: 6, rotY: Math.PI / 2, collider: true });
    for (const z of [3.2, 4.4]) k.lote("barrel", { x: -X + 1.8, z, collider: true }, true);
    for (let i = 0; i < 5; i++) k.cilindro("#8a7a58", -X + 2.2 + (i % 2) * 0.8, 0.3, -8.6 + i * 0.35, 0.6, 0.3, 0.6, undefined, 8);
    k.ler(4.6, -2.6, "Pratos no chão, um atrás do outro, até o fogão. Ninguém furou a fila.");
    k.ler(X - 3.8, 4.0, "Rol na parede: “Benta sem cebola. Duarte repete. Rui, caldo ralo por causa do peito.” A panela do meio está morna.");
    k.ler(-7.4, -2, "Mesa posta para quarenta. Contas os lugares duas vezes. Quarenta e um.");
  },
  pedreira(k) {
    const { halfX: X, halfZ: Z } = k;
    // Blocos cortados em degraus.
    [[-X + 2.4, 10, 2.6, 1.6, 2.4], [-X + 2.2, 7, 2.2, 1.0, 2.0], [X - 2.4, 9.5, 2.6, 1.3, 3.2], [X - 2.2, -12, 2.4, 1.5, 2.2], [-X + 2.3, -12.5, 2.2, 0.9, 2.6]].forEach(([x, z, w, h, d], i) => {
      const giro = { y: 0.06 * (i - 2) };
      k.caixa(PEDRA, x!, h! * 0.3, z!, w!, h! * 0.6, d!, giro);
      k.caixa("#8d877a", x! + 0.18 * Math.sign(x!), h! * 0.8, z! - 0.3, w! * 0.66, h! * 0.4, d! * 0.55, giro);
      for (let c = 0; c < 4; c++) k.caixa("#4a463f", x! - Math.sign(x!) * (w! / 2 + 0.01), h! * 0.3, z! - d! * 0.34 + c * d! * 0.23, 0.04, h! * 0.5, 0.05, giro); // furos de cunha
      k.solido(x!, z!, w!, d!, h!);
    });
    // Lápides à espera de entrega, em fila; a em branco, sozinha, na luz.
    for (let i = 0; i < 5; i++) lapide(k, X - 2.1, -6 + i * 2.1, -Math.PI / 2, 0.95 + (i % 3) * 0.15);
    for (let i = 0; i < 4; i++) lapide(k, -X + 2.1, -6 + i * 2.1, Math.PI / 2, 1.0 + (i % 2) * 0.2);
    lapide(k, 4.8, Z - 6.4, -0.3, 1.5, "#cfc8ba"); k.poca(4.6, Z - 7.6, 2.6, "#ffd9a0", 0.55); k.lote("candle_triple", { x: 5.8, z: Z - 6.9 }); k.chama(5.8, 0.6, Z - 6.9, 0.26);
    // Cavalete, cinzéis, lascas.
    k.prop("table", { x: -X + 2.6, z: 3, rotY: Math.PI / 2, collider: true });
    for (let i = 0; i < 4; i++) k.cilindro(FERRO, -X + 2.6, 0.99, 2.3 + i * 0.4, 0.42, 0.04, 0.06, { z: Math.PI / 2 }, 5);
    for (let i = 0; i < 26; i++) k.caixa(PEDRA_CLARA, Math.sin(i * 4.7) * 9, 0.05, Math.cos(i * 2.9) * 13, 0.24, 0.1, 0.18, { y: i });
    k.ler(4.4, Z - 8, "Uma lápide em branco, polida de tanto passarem a mão. Marcas a carvão de quatro letras que ninguém gravou.");
    k.ler(X - 3.6, -1.8, "Lápides prontas, em fila, à espera de quem as leve. A mais recente diz só: “Caetano. Gravou os outros.”");
    k.ler(-X + 4, 3, "Os cinzéis estão em ordem de tamanho. Falta o do meio, que ele leva consigo desde menino. Não: está caído embaixo da mesa.");
  },
  dormitorio(k) {
    const { halfX: X, az } = k;
    const cores = ["#7d6f8a", "#6f8072", "#8a6f5e", "#6b7a8f"];
    for (let i = 0; i < 6; i++) { const x = 5.6 + i * 1.95; if (x < X - 1.2) { cama(k, x, 5.6, cores[i % 4]); cama(k, x, -5.4, cores[(i + 2) % 4]); } cama(k, -x < -X + 1.2 ? -X + 1.6 : -x, 5.6, cores[(i + 1) % 4]); }
    for (let i = 0; i < 5; i++) cama(k, -5.6 - i * 1.95, -5.4, cores[(i + 3) % 4]);
    // Brinquedos: bola de pano, cavalinho, blocos com letras, a cadeira de Guida com a vela apagada.
    k.cilindro(VERM, 5, 0.18, 1.2, 0.36, 0.2, 0.36, undefined, 8);
    for (let i = 0; i < 4; i++) k.caixa(cores[i]!, -5.2 + i * 0.38, 0.13, 1.4 + (i % 2) * 0.3, 0.26, 0.26, 0.26, { y: i * 0.8 });
    k.caixa(TABUA, 8.6, 0.42, 0.6, 0.7, 0.26, 0.2); k.caixa(TABUA, 8.98, 0.68, 0.6, 0.16, 0.36, 0.16, { z: -0.3 }); for (const s of [-1, 1]) k.caixa(MADEIRA, 8.6, 0.12, 0.6 + s * 0.14, 1.0, 0.06, 0.06);
    k.prop("chair", { x: -9, z: 0.8, rotY: 1.2, collider: true });
    k.lote("candle_triple", { x: -8, z: 0.4, scale: 0.8 });
    for (const x of [-X + 2, X - 2]) { k.prop("lantern_standing", { x, z: 0 }); k.poca(x, 0, 3, "#cfd8ff", 0.22); }
    k.poca(0, az - 4, 3, "#ffd9a0", 0.35);
    k.ler(-8.2, 2, "A cadeira de quem velava. A vela foi apagada com os dedos, não com o sopro, para não acordar ninguém.");
    k.ler(5.4, 2.6, "Blocos de madeira formam um nome pela metade no chão. Os pés que passaram por aqui desviaram para não desmanchar.");
    k.ler(9.4, 3.8, "Camas feitas, lençol esticado. Embaixo do travesseiro, um desenho: uma escada, uma mulher com uma luz, muitas mãos pequenas.");
  },
  lanternas(k) {
    const { halfX: X, halfZ: Z } = k;
    // Quarenta lanternas em duas estantes de pedra; só a primeira arde.
    for (const s of [-1, 1]) {
      k.caixa(PEDRA, s * (X - 1.6), 0.35, 0, 1.5, 0.7, 22); k.caixa(PEDRA, s * (X - 1.2), 0.9, 0, 0.7, 0.5, 22); k.solido(s * (X - 1.6), 0, 1.5, 22, 1.2);
      for (let i = 0; i < 20; i++) lanterninha(k, s * (X - (i % 2 ? 1.25 : 1.95)), -10 + i * 1.05, i % 2 ? 1.15 : 0.7, s > 0 && i === 19, 1.25);
    }
    k.chama(X - 1.25, 1.62, 9.95, 0.3); k.poca(X - 3, 9.9, 3.2, "#ffb050", 0.6);
    for (const s of [-1, 1]) for (const z of [-5, 3]) k.poca(s * (X - 3.4), z, 2.6, "#8fa4c8", 0.12);
    k.prop("table", { x: -6, z: Z - 7, rotY: 0.2, collider: true }); pilhaDeLivros(k, -6, Z - 7, 3, 0.95);
    k.caixa(VERM, 6.5, 0.06, -12.5, 1.6, 0.08, 1.0, { y: 0.3 }); k.prop("sword_shield", { x: -7, z: -13, rotY: 0.5, cast: false });
    k.ler(X - 3.4, 9, "A primeira lanterna. O vidro está morno. Na base, um número: um. Ninguém escreveu nome, e isso era para ser lembrado.");
    k.ler(-X + 3.4, 0, "Plaquinhas sob cada lanterna. “Voltou sem dono.” “Voltou sem dono.” “Voltou com dono, que não falou.” Esta é a de Marta.");
    k.ler(-5.2, Z - 8.6, "Encomenda: “Uma lanterna pequena, para mão de menina. Sem pressa. Marta.” Sem pressa está sublinhado.");
  },
};

export const temCena = (id: string): boolean => id in CENAS;
export function montarCena(id: string, k: CenaKit): void {
  CENAS[id]?.(k);
}
