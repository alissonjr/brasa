import { narrar } from "../content/narrativa";
/**
 * CAMADA JOGO (Brasa). RPG: MISSÕES. Cada Lembrado (os mortos que guardaram o nome, ver `gente.ts`)
 * pede uma coisa que ficou numa sala esquecida ao lado da descida. Trazê-la dá uma peça, uma pista do
 * nome da Primeira e uma escolha: deixar a pessoa descansar, ou pedir que fique e ajude a carregar o
 * fogo. A soma dessas escolhas decide quais finais existem. Só dados.
 */
export type MissaoId = "arquivo" | "cozinha" | "pedreira" | "dormitorio" | "lanternas";

export interface Missao {
  id: MissaoId;
  /** Andar (0..6) da antessala onde está quem pede. */
  andar: number;
  quem: string;
  titulo: string;
  pedido: string;
  /** Texto do diário depois de achar. */
  achado: string;
  /** Pista do nome da Primeira. */
  pista: string;
  item: string;
  descansou: string;
  ficou: string;
}

export const PISTAS_PARA_O_NOME = 3;
export const NOME_DA_PRIMEIRA = "Alva";

export const MISSOES: Missao[] = narrar([
  {
    id: "arquivo", andar: 1, quem: "odete", titulo: "A página que falta",
    pedido: "Odete, a escrivã, arrancou uma página do livro das portadoras e a escondeu no Arquivo. Quer que alguém a leia antes que a tinta suma.",
    achado: "A página traz a lista das que desceram. A primeira linha foi raspada com faca.",
    pista: "Na linha raspada sobrou a primeira letra, um A, e uma nota: “nascida ao clarear do dia”.",
    item: "pagina_arrancada",
    descansou: "Odete fechou o livro e dormiu sobre ele.",
    ficou: "Odete ficou. Está copiando de novo todos os nomes, desta vez sem pular nenhum.",
  },
  {
    id: "cozinha", andar: 2, quem: "lia", titulo: "O último caldo",
    pedido: "Lia deixou uma panela no fogo na noite em que a luz recuou. Pede a colher dela, que ficou na Cozinha Grande.",
    achado: "A colher estava pendurada ao lado do rol de quem comia ali, com os gostos de cada um.",
    pista: "No alto do rol, em letra de criança: “Al_a, sem sal”. A terceira letra virou gordura.",
    item: "colher_de_lia",
    descansou: "Lia provou o ar, disse que faltava sal e dormiu.",
    ficou: "Lia ficou. Diz que fogo repartido é igual a pão: rende.",
  },
  {
    id: "pedreira", andar: 3, quem: "caetano", titulo: "A pedra em branco",
    pedido: "Caetano gravou o nome de todos os mortos do reino, menos um. Pede o cinzel que largou na Pedreira, diante de uma lápide sem nome.",
    achado: "A lápide em branco tem marcas a carvão de onde iriam as letras. São quatro.",
    pista: "Quatro letras. A primeira e a última são iguais.",
    item: "cinzel_de_caetano",
    descansou: "Caetano deitou ao lado da própria pedra. Já estava gravada.",
    ficou: "Caetano ficou. Deixou um espaço na parede, do tamanho de quatro letras.",
  },
  {
    id: "dormitorio", andar: 4, quem: "guida", titulo: "Quem apagou a vela",
    pedido: "Guida amortalhava os mortos e cuidava das crianças que sobravam. Pede que se veja se elas ainda dormem, no Dormitório dos Pequenos.",
    achado: "As camas estão vazias e arrumadas. Sobre a última, uma manta de retalhos.",
    pista: "Bordada na barra, uma cantiga: “dorme, Alva, dorme, que a manhã és tu”.",
    item: "manta_de_retalhos",
    descansou: "Guida deitou na cama do canto, a menor, e coube.",
    ficou: "Guida ficou. Diz que passou a vida cobrindo gente e que sabe manter uma coisa quente.",
  },
  {
    id: "lanternas", andar: 5, quem: "vasco", titulo: "Quarenta lanternas",
    pedido: "Vasco fazia uma lanterna para cada Acendedora. Uma voltou sem dono. Pede que se busque a mais antiga no Cofre das Lanternas.",
    achado: "Quarenta lanternas em fila. A primeira ainda está morna.",
    pista: "No fundo do vidro, gravado com unha: ALVA. Ela escreveu para não esquecer.",
    item: "lanterna_da_primeira",
    descansou: "Vasco soprou a lanterna dele, a de número quarenta e um, que tinha feito para ti.",
    ficou: "Vasco ficou. Está fazendo lanternas pequenas, uma por pessoa.",
  },
]);

const POR_ID = new Map(MISSOES.map((m) => [m.id, m]));
export const missao = (id: MissaoId): Missao => POR_ID.get(id)!;
export const missaoDoAndar = (andar: number): Missao | undefined => MISSOES.find((m) => m.andar === andar);
