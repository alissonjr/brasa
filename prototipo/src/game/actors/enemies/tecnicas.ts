import type { SkeletonKind } from "./skeleton";

/**
 * CAMADA JOGO (Brasa). TÉCNICAS: o segundo gesto de cada morto, tirado do que fazia em vida. O golpe
 * comum é o de sempre; a técnica muda o que a heroína precisa ler. Só dados; a execução está em
 * `skeleton.ts` (corpo) e `combatDirector.ts` (brasa lançada, reza).
 *
 *  - investida: corre numa faixa reta e só para no fim dela. Sai-se para o lado.
 *  - pisao: um círculo em volta do corpo. Sai-se de perto.
 *  - leque: três lanças abertas. Passa-se entre elas ou corta-se a distância.
 *  - brasa: joga carvão aceso onde a heroína está; o chão arde.
 *  - reza: ergue o ânimo de quem está ferido em volta. Interrompe-se com um golpe.
 */
export type TipoTecnica = "investida" | "pisao" | "leque" | "brasa" | "reza";

export interface Tecnica {
  tipo: TipoTecnica;
  /** Faixa de distância (m) em que escolhe usar. */
  de: number;
  ate: number;
  startup: number;
  active: number;
  recovery: number;
  /** Segundos até poder repetir. */
  espera: number;
  /** Multiplica o dano do golpe comum. */
  dano: number;
  /** Alcance: comprimento da faixa ou raio do círculo. */
  tamanho: number;
  inquebravel?: boolean;
}

export const TECNICAS: Partial<Record<SkeletonKind, Tecnica>> = {
  warrior: { tipo: "investida", de: 3.2, ate: 6.5, startup: 0.7, active: 0.32, recovery: 0.95, espera: 6, dano: 1.25, tamanho: 5.5 },
  antigo: { tipo: "pisao", de: 0, ate: 2.6, startup: 0.95, active: 0.12, recovery: 1, espera: 7, dano: 1.2, tamanho: 3.4, inquebravel: true },
  heavy: { tipo: "investida", de: 3, ate: 7, startup: 0.95, active: 0.4, recovery: 1.2, espera: 8, dano: 1.1, tamanho: 6, inquebravel: true },
  sentinela: { tipo: "investida", de: 3, ate: 8, startup: 0.8, active: 0.38, recovery: 1.1, espera: 6, dano: 1.05, tamanho: 7, inquebravel: true },
  brutamonte: { tipo: "pisao", de: 0, ate: 3, startup: 1.05, active: 0.14, recovery: 1.2, espera: 6, dano: 1.1, tamanho: 4, inquebravel: true },
  espreitador: { tipo: "investida", de: 3.5, ate: 7.5, startup: 0.5, active: 0.28, recovery: 0.8, espera: 5, dano: 1.1, tamanho: 6 },
  arqueiro: { tipo: "leque", de: 3, ate: 9, startup: 1.05, active: 0.1, recovery: 0.8, espera: 7, dano: 1, tamanho: 0 },
  demonio: { tipo: "brasa", de: 3, ate: 9, startup: 0.7, active: 0.1, recovery: 0.6, espera: 6, dano: 0.8, tamanho: 1.6 },
  conjurador: { tipo: "reza", de: 0, ate: 30, startup: 1.7, active: 0.1, recovery: 0.8, espera: 9, dano: 0, tamanho: 9 },
};

/** Cura da reza, em fração da vida de cada um ao alcance. */
export const REZA_CURA = 0.3;
/** Quantos mortos atacam de perto ao mesmo tempo; os outros rondam e esperam a vez. */
export const TURNOS = (andar: number): number => (andar >= 3 ? 3 : andar >= 1 ? 2 : 1);
