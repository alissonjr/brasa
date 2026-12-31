import { narrar } from "../content/narrativa";
import type { Bonus } from "./bonus";

/**
 * CAMADA JOGO (Brasa). RPG: EQUIPAMENTO. Três lugares no corpo (lâmina, manto, relíquia). Nenhuma peça
 * é anônima: cada uma foi de alguém do reino, e `historia` diz de quem. Só dados.
 */
export type Lugar = "lamina" | "manto" | "reliquia";
export const LUGARES: readonly Lugar[] = ["lamina", "manto", "reliquia"];

export interface Item {
  id: string;
  lugar: Lugar;
  nome: string;
  bonus: Partial<Bonus>;
  historia: string;
  /** Manto: variante de textura do modelo (`MANTOS`), para a peça aparecer no corpo. */
  veste?: string;
  /** Lâmina: cor do metal (hex) no modelo da espada. */
  metal?: string;
}

export const ITENS: Item[] = narrar([
  // De partida
  { id: "bronze_da_ordem", lugar: "lamina", nome: "Bronze da Ordem", bonus: {}, metal: "#b98a4a",
    historia: "Toda Acendedora desce com uma. Marta afiou esta na véspera, com as mãos tremendo de frio, e não disse nada." },
  { id: "manto_de_viagem", lugar: "manto", nome: "Manto de descida", bonus: {},
    historia: "Lã grossa, capuz fundo, remendo no ombro. O remendo é da descida anterior." },
  // Dos mortos com nome
  { id: "fio_da_ronda", lugar: "lamina", nome: "Fio da Última Ronda", bonus: { dano: 0.08, critico: 0.05 }, metal: "#c9cdd2",
    historia: "Era de Duarte. Há setenta e um riscos no cabo, um por noite de guarda sem ninguém para render." },
  { id: "avental_de_carvao", lugar: "manto", nome: "Avental de Carvoeiro", bonus: { fogo: 0.2, vida: 10 }, veste: "ferro",
    historia: "Couro curtido em fumaça. Rui dizia que o fogo respeita quem já se queimou uma vez." },
  { id: "sino_dagua", lugar: "reliquia", nome: "Sino d'Água", bonus: { folego: 20, critico: 0.05 },
    historia: "Inês tocava um toque para água limpa e dois para água ruim. No fim tocou três, e ninguém sabia o que eram três." },
  { id: "selo_do_contador", lugar: "reliquia", nome: "Selo do Contador", bonus: { cinza: 0.35, xp: 0.15 },
    historia: "Aldo carimbava os nomes das escolhidas com ele. Limou a própria inicial até sumir." },
  { id: "cintas_de_carga", lugar: "manto", nome: "Cintas de Carga", bonus: { vida: 30, reducao: 0.08 }, veste: "ferro",
    historia: "Berta desceu os mortos da peste nas costas, um por um. As cintas ainda guardam a forma dos ombros dela." },
  { id: "lamina_de_vesper", lugar: "lamina", nome: "Lâmina de Vésper", bonus: { dano: 0.18, alcance: 0.25 }, metal: "#d8dfe8",
    historia: "O bronze está gasto de um lado só. Ela lutou de costas para uma porta por muito tempo." },
  // Das salas esquecidas
  { id: "pagina_arrancada", lugar: "reliquia", nome: "Página Arrancada", bonus: { fagulha: 0.4, fogo: 0.08 },
    historia: "Odete a arrancou para que ninguém lesse. Guardou para que ninguém esquecesse." },
  { id: "colher_de_lia", lugar: "reliquia", nome: "Colher de Lia", bonus: { sede: 0.03, vida: 15 },
    historia: "Mexeu o caldo de um reino inteiro. A madeira ainda cheira a alho." },
  { id: "cinzel_de_caetano", lugar: "lamina", nome: "Cinzel de Caetano", bonus: { dano: 0.12, critico: 0.12 }, metal: "#8d949c",
    historia: "Não foi feito para lutar. Foi feito para que a pedra lembrasse." },
  { id: "manta_de_retalhos", lugar: "manto", nome: "Manta de Retalhos", bonus: { vida: 20, folego: 15, reducao: 0.05 }, veste: "noite",
    historia: "Cada retalho é de uma criança. Guida costurou à noite, para as pequenas não verem de quem era o pano." },
  { id: "lanterna_da_primeira", lugar: "reliquia", nome: "Lanterna da Primeira", bonus: { fogo: 0.25, queimaSec: 2, queimaPilha: 1 },
    historia: "Vasco a poliu por quarenta anos sem saber de quem era. O fogo dentro dela nunca apagou de todo." },
  { id: "manto_de_vesper", lugar: "manto", nome: "Manto de Vésper", bonus: { dano: 0.08, folego: 20, reducao: 0.06 }, veste: "cinza",
    historia: "Rasgado no peito, onde a fagulha saiu. Alguém tentou costurar com a mão esquerda." },
]);

const POR_ID = new Map(ITENS.map((i) => [i.id, i]));
export const item = (id: string): Item | undefined => POR_ID.get(id);
export const ITENS_INICIAIS = ["bronze_da_ordem", "manto_de_viagem"] as const;
