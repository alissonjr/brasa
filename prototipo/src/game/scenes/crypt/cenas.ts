import type { StandardMaterial, Vector3 } from "@babylonjs/core";
import type { PropOpts } from "./antessala/types";
import { guarnecer, type Ocupado } from "./guarnicao";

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
  lote(nome: string, o: { x: number; z: number; y?: number; rotY?: number; rotX?: number; rotZ?: number; scale?: number; collider?: boolean }, sombra?: boolean): void;
  cor(hex: string): StandardMaterial;
  caixa(cor: string, x: number, y: number, z: number, w: number, h: number, d: number, rot?: { x?: number; y?: number; z?: number }): void;
  cilindro(cor: string, x: number, y: number, z: number, h: number, dTopo: number, dBase: number, rot?: { x?: number; z?: number; y?: number }, lados?: number): void;
  solido(cx: number, cz: number, w: number, d: number, h?: number): void;
  chama(x: number, y: number, z: number, escala: number): void;
  poca(x: number, z: number, r: number, cor: string, alfa: number): void;
  ler(x: number, z: number, texto: string): void;
  /** Pilares e tochas da planta (a guarnição desvia deles). */
  pilares?: { x: number; z: number }[];
  tochas?: { x: number; z: number }[];
}
export type CenaPonto = Vector3;

/** Giro do modelo de cama para a cabeceira ficar a norte (+z). */
const CAMA_GIRO = 0;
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
/**
 * Cama pequena. Cada uma sai um pouco diferente (sorteio fixo pela posição): a maioria feita, algumas com
 * a manta puxada para o chão ou o travesseiro caído, uma ou outra só no estrado. Fileira de camas
 * idênticas lia como mostruário; assim lê como um quarto que alguém deixou.
 */
function cama(k: CenaKit, x: number, z: number, cor = LENCOL): void {
  const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  const lado = h > 0.5 ? 1 : -1;
  k.lote("d_bed_frame", { x, z, scale: 0.6, rotY: CAMA_GIRO }, true);
  k.solido(x, z, 0.95, 1.7, 0.8);
  if (h < 0.14) { k.lote("f_pillow_A", { x: x - lado * 0.8, z: z + 0.4, scale: 0.7, rotY: h * 20 }); return; } // cama como ficou; o travesseiro extra no chão
  if (h < 0.42) {
    // Manta puxada: metade na cama, metade escorrendo para o chão.
    k.caixa(cor, x + lado * 0.2, 0.47, z - 0.25, 0.6, 0.06, 0.9, { y: lado * 0.16 });
    k.caixa(cor, x + lado * 0.56, 0.24, z - 0.3, 0.08, 0.46, 0.8, { y: lado * 0.16, z: lado * 0.22 });
    k.caixa(cor, x + lado * 0.86, 0.04, z - 0.36, 0.5, 0.06, 0.7, { y: lado * 0.3 });
    return;
  }
  k.caixa(cor, x, 0.47, z - 0.45, 0.84, 0.07, 0.62, { y: (h - 0.6) * 0.2 }); // a manta dela, dobrada aos pés
  if (h > 0.86) k.lote("f_pillow_B", { x: x - lado * 0.8, z: z + 0.3, scale: 0.7, rotY: lado * 0.7 }); // travesseiro no chão
}
function lanterninha(k: CenaKit, x: number, z: number, y = 0, _acesa = false, r = 1): void {
  k.lote("h_lantern_hanging", { x, z, y, scale: 0.36 * r, rotY: x * 3 + z });
}
function sino(k: CenaKit, x: number, z: number, h = 1.7): void {
  for (const s of [-1, 1]) k.caixa(MADEIRA, x + s * 0.75, h / 2, z, 0.14, h, 0.14);
  k.caixa(MADEIRA, x, h, z, 1.75, 0.14, 0.16);
  k.cilindro(BRONZE, x, h - 0.5, z, 0.7, 0.28, 0.72, undefined, 10);
  k.cilindro(BRONZE, x, h - 0.86, z, 0.08, 0.8, 0.8, undefined, 10);
  k.solido(x, z, 1.7, 0.5);
}
function pilhaDeLivros(k: CenaKit, x: number, z: number, n: number, y = 0): void {
  for (let i = 0; i < n; i++) k.lote("f_book_single", { x: x + Math.sin(i * 2.4) * 0.05, z, y: y + 0.105 + i * 0.2, scale: 0.7, rotY: i * 0.7 + x, rotZ: Math.PI / 2 });
}
function folhas(k: CenaKit, x: number, z: number, n: number, r = 1.2): void {
  for (let i = 0; i < n; i++) k.caixa(PAPEL, x + Math.cos(i * 2.4) * r * ((i % 5) / 4), 0.03 + (i % 3) * 0.008, z + Math.sin(i * 2.4) * r * ((i % 5) / 4), 0.3, 0.012, 0.42, { y: i * 1.3 });
}
function lapide(k: CenaKit, x: number, z: number, rotY = 0, h = 1.1, branca = false): void {
  k.lote(branca ? "h_grave_B" : "gravestone", { x, z, rotY, scale: (branca ? 0.62 : 0.7) * h }, true);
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
    k.ler(-X + 5, 3.8, "Não couberam nos túmulos. Alguém os deitou de frente para o braseiro, em fila, com os pés aquecidos em pano dobrado.");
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
      k.lote("d_table_small", { x, z, scale: 0.9, rotY: (x + z) * 0.05 }, true); k.solido(x, z, 0.9, 0.9, 1);
      k.caixa(PAPEL, x, 0.915, z, 0.42, 0.02, 0.56, { y: (x - z) * 0.07 }); k.cilindro(CARVAO, x + 0.3, 0.97, z + 0.25, 0.14, 0.09, 0.12, undefined, 6);
      if ((Math.round(x + z) & 1) === 0) k.lote("d_candle_melted", { x: x - 0.32, z: z + 0.28, y: 0.9, scale: 0.3 });
      k.lote("d_stool", { x: x + ((Math.round(x * 3 + z) % 3) - 1) * 0.2, z: z - 0.95, scale: 0.8, rotY: x + z });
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
    [-1.2, 1.4, 4].forEach((z, i) => k.lote(i === 1 ? "r_pot_A_stew" : i ? "r_pot_large" : "r_pot_B", { x: X - 2, z, y: 1.0, scale: i === 2 ? 0.62 : 0.85, rotY: Math.PI / 2 + i * 0.4 }, true));
    k.lote("r_lid_large", { x: X - 2, z: 2.9, y: 1.0, scale: 0.6, rotY: 0.6 }); k.lote("r_pan_A", { x: X - 2.1, z: -2.6, y: 1.0, scale: 0.6, rotY: 2 }); k.lote("r_cuttingboard", { x: X - 1.9, z: 5.0, y: 1.0, scale: 0.5, rotY: 1.4 });
    k.caixa("#ff7a24", X - 2.93, 0.35, 1.4, 0.06, 0.3, 0.8); k.poca(X - 4.4, 1.4, 3, "#ff9a40", 0.45);
    // As mesas do refeitório, postas.
    for (const x of [-9.5, -5.4]) for (const z of [-5.5, 1.5]) {
      k.lote("d_table_long", { x, z, scale: 0.8, rotY: Math.PI / 2, collider: true }, true);
      for (const dx of [-1.1, -0.37, 0.37, 1.1]) for (const dz of [-0.4, 0.4]) {
        if ((Math.round(x + z + dx * 3 + dz * 5) & 3) === 0) continue; // lugar de quem levou o prato para a fila
        k.lote((Math.round(dx * 7 + z) & 1) ? "r_bowl" : "d_plate", { x: x + dx, z: z + dz, y: 0.8, scale: 0.3, rotY: dx * 3 });
      }
      for (const s of [-1, 1]) k.lote("h_bench", { x, z: z + s * 1.25, scale: 1.0, collider: true }, true);
    }
    // A fila: pratos no chão, um atrás do outro, até o fogão.
    for (let i = 0; i < 7; i++) k.lote(i % 3 === 2 ? "r_bowl" : "d_plate", { x: 5 + i * 1.35, z: -3.6 + Math.sin(i) * 0.2, y: 0.01, scale: 0.4, rotY: i });
    k.prop("keg", { x: -X + 1.8, z: 6, rotY: Math.PI / 2, collider: true });
    for (const z of [3.2, 4.4]) k.lote("barrel", { x: -X + 1.8, z, collider: true }, true);
    for (let i = 0; i < 5; i++) k.cilindro("#8a7a58", -X + 2.2 + (i % 2) * 0.8, 0.3, -8.6 + i * 0.35, 0.6, 0.3, 0.6, undefined, 8);
    k.lote("r_crate_onions", { x: -X + 1.8, z: 0.6, scale: 0.5, rotY: 0.1, collider: true }, true); k.lote("r_crate_potatoes", { x: -X + 1.9, z: -0.7, scale: 0.5, rotY: -0.15, collider: true }, true); k.lote("r_crate_carrots", { x: -X + 1.85, z: 0.0, y: 0.43, scale: 0.5, rotY: 0.3 });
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
    lapide(k, 4.8, Z - 6.4, -0.3, 1.3, true); k.poca(4.6, Z - 7.6, 2.6, "#ffd9a0", 0.55); k.lote("candle_triple", { x: 5.8, z: Z - 6.9 }); k.chama(5.8, 0.6, Z - 6.9, 0.26);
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
    const cores = ["#5f566a", "#56635a", "#6b5649", "#525e6e"]; // tecido velho e empoeirado, nao pastel limpo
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

/**
 * O ESTRADO de cada sala esquecida. Antes, as cinco repetiam o altar das câmaras (anel de caveiras, tocha,
 * candelabros, pilha de ossos), que domina o quadro e apagava a identidade da sala. Aqui o centro do
 * estrado é a peça que resume o lugar e guarda o achado da missão. `y0` é o topo do estrado.
 */
const ALTARES: Record<string, (k: CenaKit) => void> = {
  // A estante de leitura com o Livro das Portadoras aberto; a página que falta é a de cima.
  arquivo(k) {
    const z = k.az, y0 = 0.9;
    k.caixa(MADEIRA, 0, y0 + 0.5, z + 0.1, 0.22, 1.0, 0.22); k.caixa(MADEIRA, 0, y0 + 0.06, z + 0.1, 0.8, 0.12, 0.6);
    k.caixa(TABUA, 0, y0 + 1.08, z, 1.15, 0.08, 0.8, { x: -0.38 });
    k.caixa(COURO, 0, y0 + 1.14, z, 0.98, 0.06, 0.64, { x: -0.38 });
    k.caixa(PAPEL, -0.25, y0 + 1.18, z, 0.44, 0.03, 0.56, { x: -0.38 }); k.caixa(PAPEL, 0.2, y0 + 1.18, z + 0.04, 0.3, 0.03, 0.5, { x: -0.38, y: 0.08 }); // a da direita, rasgada: mais estreita
    k.caixa(VERM, 0.02, y0 + 1.1, z - 0.36, 0.06, 0.02, 0.36, { x: -0.38 });
    pilhaDeLivros(k, -1.9, z + 0.4, 5, y0); pilhaDeLivros(k, 1.8, z - 0.1, 3, y0); pilhaDeLivros(k, 2.5, z + 0.6, 6, y0);
    for (let i = 0; i < 7; i++) k.caixa(PAPEL, -1 + Math.sin(i * 2.3) * 1.6, y0 + 0.02, z - 1 + Math.cos(i * 1.7) * 0.7, 0.3, 0.02, 0.4, { y: i * 1.1 });
    k.lote("candle_triple", { x: -0.9, z: z + 0.7, y: y0, scale: 0.9 }); k.chama(-0.9, y0 + 0.62, z + 0.7, 0.22);
    k.poca(0, z - 2.4, 3.2, "#ffc880", 0.42);
    k.solido(0, z + 0.1, 1.2, 0.9, 2.4);
  },
  // O caldeirão de Lia sobre o tripé, a colher pendurada ao lado, as tigelas empilhadas à espera.
  cozinha(k) {
    const z = k.az, y0 = 0.9;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; k.caixa(FERRO, Math.cos(a) * 0.7, y0 + 0.4, z + Math.sin(a) * 0.7, 0.09, 0.9, 0.09, { z: -Math.cos(a) * 0.3, x: Math.sin(a) * 0.3 }); }
    k.lote("r_pot_large", { x: 0, z, y: y0 + 0.62, scale: 1.25, rotY: 0.2 }, true);
    k.cilindro("#7a5230", 0, y0 + 1.5, z, 0.03, 1.2, 1.2, undefined, 14);
    k.cilindro(CARVAO, 0, y0 + 0.08, z, 0.14, 1.1, 1.3, undefined, 9); k.chama(0.2, y0 + 0.3, z - 0.2, 0.26); k.chama(-0.25, y0 + 0.28, z + 0.15, 0.2);
    k.caixa(MADEIRA, 1.7, y0 + 0.9, z + 0.3, 0.12, 1.8, 0.12); k.caixa(MADEIRA, 1.35, y0 + 1.74, z + 0.3, 0.8, 0.1, 0.1);
    k.cilindro(BRONZE, 1.05, y0 + 1.3, z + 0.3, 0.8, 0.05, 0.05, undefined, 5); k.cilindro(BRONZE, 1.05, y0 + 0.86, z + 0.3, 0.1, 0.3, 0.16, undefined, 8);
    for (let i = 0; i < 6; i++) k.lote("r_bowl", { x: -1.8, z: z + 0.2, y: y0 + 0.08 + i * 0.07, scale: 0.4, rotY: i });
    for (let i = 0; i < 3; i++) k.lote("r_bowl", { x: -2.5 + i * 0.1, z: z - 0.5, y: y0 + 0.08 + i * 0.07, scale: 0.4, rotY: i * 2 });
    k.lote("r_lid_large", { x: 2.6, z: z - 0.6, y: y0 + 0.08, scale: 0.8, rotY: 0.7 });
    k.poca(0, z - 2.4, 3.4, "#ff9a40", 0.5);
    k.solido(0, z, 1.7, 1.7, 2.2);
  },
  // O bloco por cortar e, encostada nele, a lápide em branco de Caetano, com o malho largado em cima.
  pedreira(k) {
    const z = k.az, y0 = 0.9;
    k.caixa(PEDRA, 0.3, y0 + 0.6, z + 0.2, 2.0, 1.2, 1.3, { y: 0.1 });
    k.caixa("#8d877a", 0.5, y0 + 1.4, z + 0.3, 1.2, 0.4, 0.9, { y: 0.16 });
    for (let c = 0; c < 4; c++) k.caixa("#4a463f", -0.72 + c * 0.02, y0 + 0.62, z - 0.28 + c * 0.3, 0.05, 0.6, 0.06, { y: 0.1 }); // furos de cunha
    k.lote("h_grave_B", { x: -1.45, z: z - 0.5, y: y0 + 0.07, scale: 0.62, rotY: 0.3 }, true); // a lápide em branco, encostada
    k.cilindro(MADEIRA, 0.6, y0 + 1.66, z + 0.2, 0.6, 0.07, 0.07, { z: Math.PI / 2, y: 0.5 }, 6); k.caixa(FERRO, 0.86, y0 + 1.68, z + 0.06, 0.2, 0.16, 0.3, { y: 0.5 });
    k.cilindro(FERRO, -0.6, y0 + 0.04, z - 1.0, 0.44, 0.04, 0.07, { z: Math.PI / 2, y: 0.9 }, 5);
    for (let i = 0; i < 14; i++) k.caixa(PEDRA_CLARA, Math.sin(i * 3.1) * 2.4, y0 + 0.04, z - 0.9 + Math.cos(i * 1.9) * 1.0, 0.2, 0.08, 0.14, { y: i });
    k.lote("candle_triple", { x: -2.4, z: z + 0.6, y: y0 }); k.chama(-2.4, y0 + 0.62, z + 0.6, 0.22);
    k.poca(-0.6, z - 2.4, 3.2, "#ffd9a0", 0.45);
    k.solido(0.3, z + 0.2, 2.2, 1.4, 2.4);
  },
  // A última cama, a maior, com a manta de retalhos; o cavalinho e a vela de quem velava.
  dormitorio(k) {
    const z = k.az, y0 = 0.9;
    k.lote("d_bed_frame", { x: 0, z, y: y0 + 0.07, scale: 0.8, rotY: CAMA_GIRO - Math.PI / 2 }, true);
    const retalhos = ["#6b4a3a", "#56635a", "#7a6a3e", "#525e6e", "#7a3a30", "#5f566a"];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.caixa(retalhos[(i * 2 + j * 3) % 6]!, -0.2 + i * 0.36, y0 + 0.66 + ((i + j) % 2) * 0.012, z - 0.4 + j * 0.4, 0.35, 0.06, 0.39);
    for (let j = 0; j < 3; j++) k.caixa(retalhos[(j * 2 + 1) % 6]!, 1.26, y0 + 0.36, z - 0.4 + j * 0.4, 0.06, 0.6, 0.39, { z: -0.12 }); // a manta cai pelo pé da cama
    k.caixa(TABUA, 1.9, y0 + 0.3, z - 0.9, 0.56, 0.2, 0.16, { y: 0.5 }); k.caixa(TABUA, 2.12, y0 + 0.5, z - 1.02, 0.13, 0.28, 0.13, { y: 0.5, z: -0.3 }); // cavalinho
    k.lote("d_candle_melted", { x: -2.0, z: z + 0.5, y: y0 + 0.07, scale: 0.4 }); k.lote("d_stool", { x: -2.3, z: z - 0.7, y: y0 + 0.07, scale: 0.8, rotY: 0.4 }); // a vela apagada com os dedos, o banco de quem velava
    k.poca(0, z - 2.4, 3.2, "#cfd8ff", 0.3);
    k.solido(0, z, 2.3, 1.4, 1.6);
  },
  // O pedestal da encomenda de Marta: uma lanterna pequena, acesa, entre dois ganchos que ficaram vazios.
  lanternas(k) {
    const z = k.az, y0 = 0.9;
    k.cilindro(PEDRA, 0, y0 + 0.45, z, 0.9, 0.7, 0.95, undefined, 8); k.cilindro(PEDRA_CLARA, 0, y0 + 0.93, z, 0.08, 0.9, 0.9, undefined, 8);
    lanterninha(k, 0, z, y0 + 0.97, true, 1.5); k.chama(0, y0 + 1.36, z, 0.16);
    for (const s of [-1, 1]) {
      k.lote("h_post", { x: s * 2.0, z: z + 0.4, y: y0 + 0.07, scale: 0.62, rotY: s > 0 ? Math.PI / 2 : -Math.PI / 2 }, true); // poste de gancho vazio
    }
    lanterninha(k, -1.3, z - 0.8, y0 + 0.07, false, 1.1); k.lote("h_lantern_hanging", { x: 1.2, z: z - 0.9, y: y0 + 0.2, scale: 0.4, rotY: 0.6, rotZ: Math.PI / 2 }); // uma apagada de pé, outra tombada
    k.poca(0, z - 2.2, 4.2, "#ffb050", 0.6);
    k.solido(0, z, 1.0, 1.0, 2.4);
  },
};

/**
 * O LAR de cada câmara. Não há o que adorar aqui: o que havia no fundo de cada andar era o braseiro
 * comum, onde a gente dali se sentava para se aquecer. Sai o altar (anel de caveiras, velas votivas,
 * placa) e entra o braseiro apagado sobre o estrado, com os bancos de quem ficava em volta e o que
 * cada um largou. A estilha de Brasa é o que sobrou aceso no fundo da bacia.
 */
function lar(k: CenaKit, n: number): void {
  const z = k.az, y0 = 0.9, chefe = n === 7, e = chefe ? 1.5 : 1;
  k.cilindro(PEDRA, 0, y0 + 0.25 * e, z, 0.5 * e, 0.9 * e, 1.15 * e, undefined, 10);
  k.cilindro(PEDRA, 0, y0 + 0.68 * e, z, 0.4 * e, 1.75 * e, 0.9 * e, undefined, 12);
  k.cilindro("#6f6c68", 0, y0 + 0.9 * e, z, 0.06 * e, 1.9 * e, 1.75 * e, undefined, 12);
  k.cilindro(CARVAO, 0, y0 + 0.92 * e, z, 0.04, 1.5 * e, 1.5 * e, undefined, 12);
  for (let i = 0; i < 5; i++) k.caixa(i === 2 ? "#ff7a2a" : "#3a2420", Math.sin(i * 2.1 + n) * 0.4 * e, y0 + 0.96 * e, z + Math.cos(i * 1.7 + n) * 0.35 * e, 0.2, 0.1, 0.16, { y: i + n }); // tições; um ainda vivo
  // Detalhe do braseiro: três pés de ferro, argolas de carregar, a fuligem que subiu pela borda e a grelha.
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; k.caixa(FERRO, Math.cos(a) * 0.62 * e, y0 + 0.2 * e, z + Math.sin(a) * 0.62 * e, 0.14 * e, 0.4 * e, 0.2 * e, { y: -a }); }
  for (const s of [-1, 1]) k.cilindro(FERRO, s * 0.95 * e, y0 + 0.72 * e, z, 0.05, 0.32 * e, 0.32 * e, { z: Math.PI / 2 }, 8);
  for (let i = 0; i < 7; i++) k.caixa("#2a2623", Math.cos(i * 0.9) * 0.94 * e, y0 + 0.93 * e, z + Math.sin(i * 0.9) * 0.94 * e, 0.2 * e, 0.03, 0.12 * e, { y: -i * 0.9 });
  for (let i = -2; i <= 2; i++) k.caixa(FERRO, i * 0.26 * e, y0 + 0.95 * e, z, 0.04, 0.03, Math.sqrt(1 - (i * 0.34) ** 2) * 1.4 * e);
  k.solido(0, z, 1.8 * e, 1.8 * e, 2.2);
  if (chefe) return; // o braseiro original: só ele e as raízes de brasa que saem do chão
  // Bancos de pedra dos dois lados; a cada andar, um detalhe diferente de quem se sentava ali.
  for (const s of [-1, 1]) {
    const tombado = (n + (s > 0 ? 1 : 0)) % 4 === 0;
    // Banco de laje sobre dois apoios (não um bloco): tampo gasto no meio, apoios recuados.
    if (tombado) { k.caixa("#434851", s * 2.9, y0 + 0.16, z + 0.1, 0.62, 0.14, 2.3, { z: s * 0.5, y: s * 0.2 }); k.caixa("#3a3e46", s * 2.75, y0 + 0.14, z + 0.9, 0.5, 0.28, 0.34, { y: 0.4 }); k.caixa("#3a3e46", s * 3.3, y0 + 0.14, z - 0.7, 0.5, 0.28, 0.34, { y: -0.3 }); }
    else { for (const d of [-0.8, 0.8]) k.caixa("#3a3e46", s * 2.9, y0 + 0.17, z + 0.1 + d, 0.5, 0.34, 0.34, { y: s * 0.06 }); k.caixa("#434851", s * 2.9, y0 + 0.4, z + 0.1, 0.64, 0.12, 2.3, { y: s * 0.06 }); k.caixa("#3d4149", s * 2.9, y0 + 0.465, z + 0.1, 0.4, 0.012, 0.9, { y: s * 0.06 }); }
  }
  const lado = n % 2 ? 1 : -1;
  if (n % 3 === 1) { k.caixa(PANO, lado * 2.9, y0 + 0.53, z + 0.5, 0.56, 0.1, 0.8, { y: 0.1 }); k.caixa(PANO, lado * 2.9, y0 + 0.6, z + 0.45, 0.5, 0.06, 0.5, { y: 0.4 }); } // manto dobrado no banco
  if (n % 3 === 2) for (let i = 0; i < 3; i++) k.lote(i === 1 ? "r_bowl_dirty" : "r_bowl", { x: lado * (2.2 - i * 0.42), z: z - 1.2 + (i % 2) * 0.25, y: y0 + 0.08, scale: 0.34, rotY: i }); // tigelas pousadas na borda
  if (n % 3 === 0) { k.lote("d_stool", { x: lado * 1.9, z: z - 1.3, y: y0 + 0.07, scale: 0.75, rotY: 0.5 }); k.cilindro(MADEIRA, -lado * 2.0, y0 + 0.07, z - 1.4, 0.9, 0.08, 0.08, { z: Math.PI / 2, y: 0.7 }, 6); } // banquinho e atiçador
  for (let i = 0; i < 9; i++) k.caixa(CARVAO, Math.sin(i * 3.7 + n) * 1.7, y0 + 0.02, z - 0.6 + Math.cos(i * 2.3 + n) * 1.3, 0.14, 0.04, 0.1, { y: i }); // cinza e carvão espalhados
}
for (let n = 1; n <= 7; n++) ALTARES["C" + n] = (k) => lar(k, n);

export const temCena = (id: string): boolean => id in CENAS;
/** true quando a sala tem estrado próprio (o altar comum das câmaras não deve ser montado por baixo). */
export const temAltarProprio = (id: string): boolean => id in ALTARES;
export function montarCena(id: string, k: CenaKit): void {
  // A cena e o marco do estrado registram onde puseram coisas; a guarnição entra só no que sobrou livre.
  const ocupado: Ocupado[] = [];
  const marca = (x: number, z: number, r: number): void => { ocupado.push({ x, z, r }); };
  const k2: CenaKit = {
    ...k,
    prop: (nome, o) => { marca(o.x, o.z, 1.5); k.prop(nome, o); },
    lote: (nome, o, sombra) => { marca(o.x, o.z, 0.9); k.lote(nome, o, sombra); },
    caixa: (cor, x, y, z, w, h, d, rot) => { if (y < 2.6) marca(x, z, Math.max(w, d) / 2 + 0.15); k.caixa(cor, x, y, z, w, h, d, rot); },
    cilindro: (cor, x, y, z, h, dt, db, rot, lados) => { if (y < 2.6) marca(x, z, Math.max(dt, db, rot ? h : 0) / 2 + 0.15); k.cilindro(cor, x, y, z, h, dt, db, rot, lados); },
    solido: (cx, cz, w, d, h) => { marca(cx, cz, Math.max(w, d) / 2 + 0.2); k.solido(cx, cz, w, d, h); },
    ler: (x, z, t) => { marca(x, z, 0.8); k.ler(x, z, t); },
  };
  CENAS[id]?.(k2);
  ALTARES[id]?.(k2);
  guarnecer(id, k, ocupado, k.pilares ?? [], k.tochas ?? []);
}
