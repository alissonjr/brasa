import { narrar } from "./narrativa";
import type { MissaoId } from "../rpg/missoes";

/**
 * CAMADA JOGO (Brasa). OBJETOS VIVOS de cada sala: o que se quebra, empurra, derruba, acende, toca ou
 * vasculha. A cenografia fixa vive em `scenes/crypt/cenas.ts`; aqui só o que responde à heroína.
 * `u` e `v` são a posição pedida como fração da meia largura e da meia profundidade (de -1 a 1); a sala
 * desloca o objeto até o chão livre mais próximo. Só dados.
 */
export type TipoObjeto = "barril" | "candeeiro" | "caixote" | "tomba" | "vasculha" | "sino" | "fixo";
/** O desenho: o mesmo gesto com a cara do lugar. */
export type FormaTomba = "estante" | "lapide" | "coluna" | "lenha" | "varal";
export type FormaVasculha = "bau" | "cesto" | "trouxa" | "gaveteiro" | "pote";

/** Peça que a cena já montou; o objeto vivo só lhe dá resposta. `cama` usa u,v em metros; as outras ficam no centro do estrado. */
export type FormaFixa = "braseiro" | "caldeirao" | "cama";

export interface ObjetoDef {
  tipo: TipoObjeto;
  u: number;
  v: number;
  forma?: FormaTomba | FormaVasculha | FormaFixa;
  /** O que se lê ao vasculhar. */
  texto?: string;
  /** Cinza ganha ao vasculhar. */
  cinza?: number;
  /** Solta uma essência de cura. */
  cura?: boolean;
}
export type SalaId = "C1" | "C2" | "C3" | "C4" | "C5" | "C6" | "C7" | MissaoId;

const o = (tipo: TipoObjeto, u: number, v: number, extra: Partial<ObjetoDef> = {}): ObjetoDef => ({ tipo, u, v, ...extra });
const v = (forma: FormaVasculha, u: number, w: number, texto: string, cinza = 4, cura = false): ObjetoDef => ({ tipo: "vasculha", forma, u, v: w, texto, cinza, cura });

const cama = (x: number, z: number, texto: string, cinza = 2, cura = false): ObjetoDef => ({ tipo: "fixo", forma: "cama", u: x, v: z, texto, cinza, cura });
/** O braseiro comum de cada câmara: atiçado ou golpeado no meio da luta, cospe brasas. */
const BRASEIRO: ObjetoDef = { tipo: "fixo", forma: "braseiro", u: 0, v: 0 };

export const OBJETOS: Record<SalaId, ObjetoDef[]> = narrar({
  C1: [
    o("candeeiro", -0.42, -0.3), o("candeeiro", 0.42, 0.18), o("barril", 0.5, -0.45), o("caixote", -0.5, 0.05), o("caixote", 0.4, -0.2),
    o("tomba", -0.5, 0.35, { forma: "lapide" }),
    v("trouxa", 0.55, 0.42, "Roupa dobrada de quem se deitou aqui. No bolso, um botão sobressalente e linha."),
    v("cesto", -0.52, -0.55, "Pão de guarda, duro como telha. Alguém guardou metade para quem viesse render.", 3, true),
    BRASEIRO,
  ],
  C2: [
    o("barril", -0.4, -0.1), o("barril", -0.3, 0.3), o("candeeiro", 0.26, 0.3), o("candeeiro", -0.3, -0.5), o("caixote", 0.34, -0.5), o("caixote", 0.28, -0.05),
    o("tomba", -0.5, 0.1, { forma: "lenha" }), o("tomba", 0.6, 0.3, { forma: "lenha" }),
    v("trouxa", 0.52, 0.15, "Mochila de Acendedora. Dentro, uma meia por remendar e a agulha ainda enfiada.", 6),
    v("cesto", -0.6, -0.4, "Um cesto de carvão. No fundo, embrulhado em pano, um cavalinho para a filha de alguém.", 4),
    v("bau", 0.7, -0.4, "Provisões das que desceram juntas. Três canecas. Uma delas nunca foi usada.", 6, true),
    BRASEIRO,
  ],
  C3: [
    o("sino", 0.4, -0.45), o("sino", -0.42, 0.2), o("barril", 0.45, -0.15), o("candeeiro", -0.4, -0.35), o("candeeiro", 0.4, 0.3),
    o("caixote", -0.4, -0.1), o("caixote", 0.42, 0.08), o("tomba", -0.45, 0.42, { forma: "varal" }), o("tomba", 0.5, -0.65, { forma: "coluna" }),
    v("pote", 0.55, 0.4, "Água limpa, guardada para o fim. Ninguém bebeu, porque ninguém quis ser o que bebeu.", 3, true),
    v("trouxa", -0.5, -0.65, "Botas secas, várias, amarradas pelos cadarços. Tamanhos pequenos também.", 5),
    BRASEIRO,
  ],
  C4: [
    o("candeeiro", -0.36, -0.4), o("candeeiro", 0.38, 0.35), o("barril", 0.42, -0.4), o("caixote", -0.35, 0.3), o("tomba", 0.5, 0.1, { forma: "estante" }),
    o("tomba", -0.42, -0.1, { forma: "coluna" }), o("tomba", 0.35, -0.05, { forma: "coluna" }),
    v("gaveteiro", 0.6, -0.5, "Fichas de pedra, uma por casa do reino. As que apagaram estão viradas para baixo. Quase todas.", 8),
    v("bau", -0.55, 0.45, "O tesouro da Ordem: recibos. No meio deles, um desenho de criança com o nome recortado.", 10),
    BRASEIRO,
  ],
  C5: [
    o("candeeiro", -0.26, -0.3), o("candeeiro", 0.26, -0.3), o("candeeiro", 0.3, 0.25), o("barril", 0.55, -0.05), o("caixote", -0.6, -0.05),
    o("tomba", -0.4, 0.3, { forma: "lapide" }), o("tomba", 0.42, 0.1, { forma: "lapide" }), o("sino", -0.28, 0.12),
    v("cesto", 0.35, -0.55, "Tiras de pano fervidas e enroladas, prontas. Berta deixou preparado mais do que precisava.", 4, true),
    v("trouxa", -0.45, -0.5, "Os pertences dos que vieram na última leva, com etiqueta. Sem dono, mas com nome.", 6),
    BRASEIRO,
  ],
  C6: [
    o("barril", 0.42, -0.3), o("barril", 0.35, 0.3), o("barril", -0.45, -0.35), o("candeeiro", -0.38, 0.1), o("candeeiro", 0.4, -0.55), o("caixote", -0.4, 0.4), o("caixote", 0.38, 0.05),
    o("tomba", -0.5, -0.12, { forma: "estante" }), o("tomba", 0.5, 0.45, { forma: "lenha" }),
    v("gaveteiro", -0.55, 0.28, "Pavios separados por tamanho, e o molde de uma mão pequena. A tua cabe nele.", 8),
    v("bau", 0.55, -0.62, "Mantos vermelhos dobrados, novos. A Ordem encomendou dez de cada vez.", 8, true),
    BRASEIRO,
  ],
  C7: [
    o("candeeiro", -0.42, -0.3), o("candeeiro", 0.42, -0.3), o("candeeiro", -0.42, 0.25), o("candeeiro", 0.42, 0.25),
    v("trouxa", 0.5, 0.05, "Uma caneca, um pente, um banco gasto. Foi tudo o que ela trouxe para ficar para sempre.", 6, true),
  ],
  arquivo: [
    o("tomba", 0.38, 0.3, { forma: "estante" }), o("tomba", -0.5, 0.25, { forma: "estante" }), o("candeeiro", 0.4, -0.55), o("candeeiro", -0.35, -0.72), o("caixote", 0.36, 0),
    v("gaveteiro", 0.6, -0.1, "Etiquetas em ordem alfabética. A gaveta do A foi arrancada com as corrediças.", 8),
    v("cesto", -0.42, 0.42, "Bolas de papel, dezenas. Em todas, a mesma letra tentada e riscada.", 4),
  ],
  cozinha: [
    o("barril", -0.5, 0.35), o("candeeiro", 0.3, -0.5), o("candeeiro", -0.2, 0.35), o("caixote", 0.42, -0.45), o("caixote", 0.36, 0.2), o("tomba", 0.5, 0.35, { forma: "estante" }),
    v("pote", -0.62, -0.45, "Sal grosso, com a marca dos dedos de Lia ainda funda.", 3, true),
    v("cesto", 0.32, 0.4, "Cebolas de pedra e uma lista: “Quarenta e um. Contei. É quarenta e um.”", 4, true),
    v("gaveteiro", 0.6, -0.55, "Colheres de pau de todos os tamanhos. Falta a que mexia a panela maior.", 5),
    { tipo: "fixo", forma: "caldeirao", u: 0, v: 0, cura: true, texto: "A sopa de Lia ainda está quente. Ela nunca deixou de mexer: só esqueceu para quem." },
  ],
  pedreira: [
    o("tomba", -0.42, -0.3, { forma: "lapide" }), o("tomba", 0.42, 0.05, { forma: "lapide" }), o("tomba", -0.4, 0.2, { forma: "coluna" }), o("tomba", 0.45, -0.5, { forma: "coluna" }),
    o("candeeiro", 0.4, 0.32), o("candeeiro", -0.4, -0.55), o("barril", -0.45, 0.02), o("caixote", 0.38, -0.25),
    v("bau", -0.5, 0.42, "Letras de bronze soltas. Há muitos A, e nenhum foi usado.", 8),
  ],
  dormitorio: [
    o("candeeiro", -0.24, 0.1), o("candeeiro", 0.24, 0.1), o("candeeiro", 0, -0.62), o("caixote", -0.42, 0.05),
    v("bau", 0.42, 0.1, "Brinquedos guardados por ordem de tamanho. Em cima, um bilhete: “Volto antes de vocês acordarem.”", 6),
    v("trouxa", -0.6, 0.05, "Casaquinhos. Os cotovelos remendados com o mesmo retalho vermelho.", 4, true),
    v("cesto", 0.62, 0.05, "Dentes de leite num saquinho, cada um com o nome bordado.", 4),
    cama(7.55, 5.6, "Embaixo do travesseiro, uma carta sem selo: “Mãe, aqui é quente. Pode demorar.”", 3),
    cama(-7.55, 5.6, "Alguém escondeu metade de um biscoito no lençol, para dividir de manhã.", 2, true),
    cama(-7.55, -5.4, "Riscos no estrado, um por noite. Param no meio de uma fileira."),
  ],
  lanternas: [
    o("barril", 0.42, 0.1), o("barril", -0.42, -0.35), o("candeeiro", -0.4, 0.2), o("candeeiro", 0.4, -0.4), o("caixote", -0.38, -0.05), o("tomba", 0.5, 0.32, { forma: "estante" }), o("tomba", -0.5, -0.6, { forma: "estante" }),
    v("gaveteiro", 0.55, -0.2, "Quarenta moldes de vidro, um por mão. O mais novo tem o teu tamanho e a data de amanhã.", 10),
    v("bau", -0.55, 0.38, "Pavios e óleo bom. Vasco escreveu na tampa: “Sobrou. Graças.”", 6, true),
  ],
});
