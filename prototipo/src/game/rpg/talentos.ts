import { narrar } from "../content/narrativa";
import type { Bonus } from "./bonus";

/**
 * CAMADA JOGO (Brasa). RPG: TALENTOS. Três Linhas (as mesmas da Sabedoria: Lâmina, Fogo,
 * Contragolpe), quatro degraus cada. Um degrau só abre com o anterior aprendido. O quarto degrau de
 * cada Linha muda uma regra do combate (`regra`), não só um número. Só dados.
 */
export type Linha = "lamina" | "fogo" | "contragolpe";
export const LINHAS: readonly Linha[] = ["lamina", "fogo", "contragolpe"];

/** Efeitos que não cabem num `Bonus`: lidos pelo `main.ts`. */
export type Regra = "execucao_longa" | "resposta" | "erupcao_faminta" | "segunda_chama";

export interface Talento {
  id: string;
  linha: Linha;
  degrau: 1 | 2 | 3 | 4;
  nome: string;
  efeito: string;
  bonus?: Partial<Bonus>;
  regra?: Regra;
}

export const TALENTOS: Talento[] = narrar([
  { id: "l1", linha: "lamina", degrau: 1, nome: "Pulso firme", efeito: "Os golpes de lâmina causam 10% a mais de dano.", bonus: { dano: 0.1 } },
  { id: "l2", linha: "lamina", degrau: 2, nome: "Passo longo", efeito: "O golpe alcança 0,3 m a mais.", bonus: { alcance: 0.3 } },
  { id: "l3", linha: "lamina", degrau: 3, nome: "Onde dói", efeito: "15% de chance de um golpe certeiro, com 60% a mais de dano.", bonus: { critico: 0.15 } },
  { id: "l4", linha: "lamina", degrau: 4, nome: "Devolver ao sono", efeito: "Executar um morto em vacilo cura mais 20% da vida e devolve toda a Fagulha.", regra: "execucao_longa" },
  { id: "f1", linha: "fogo", degrau: 1, nome: "Sopro", efeito: "O fogo causa 15% a mais de dano.", bonus: { fogo: 0.15 } },
  { id: "f2", linha: "fogo", degrau: 2, nome: "Brasa teimosa", efeito: "A Queimadura dura 2 s a mais e acumula mais uma vez.", bonus: { queimaSec: 2, queimaPilha: 1 } },
  { id: "f3", linha: "fogo", degrau: 3, nome: "Peito aceso", efeito: "A Fagulha volta 50% mais depressa.", bonus: { fagulha: 0.5 } },
  { id: "f4", linha: "fogo", degrau: 4, nome: "Erupção faminta", efeito: "A barra de Brasa enche 50% mais depressa e a Erupção cura 25% da vida.", regra: "erupcao_faminta" },
  { id: "c1", linha: "contragolpe", degrau: 1, nome: "Guarda firme", efeito: "Mais 20 de fôlego.", bonus: { folego: 20 } },
  { id: "c2", linha: "contragolpe", degrau: 2, nome: "Pele de cinza", efeito: "Recebe 10% a menos de dano.", bonus: { reducao: 0.1 } },
  { id: "c3", linha: "contragolpe", degrau: 3, nome: "Resposta", efeito: "Aparar na hora certa ou esquivar por um triz dá 35% de dano por 4 s.", regra: "resposta" },
  { id: "c4", linha: "contragolpe", degrau: 4, nome: "Segunda chama", efeito: "Uma vez por câmara, um golpe que mataria deixa a Acendedora com 30% da vida.", regra: "segunda_chama" },
]);

const POR_ID = new Map(TALENTOS.map((t) => [t.id, t]));
export const talento = (id: string): Talento | undefined => POR_ID.get(id);
export const talentosDa = (l: Linha): Talento[] => TALENTOS.filter((t) => t.linha === l);
