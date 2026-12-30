/**
 * CAMADA JOGO (Brasa). RPG: a moeda comum de tudo que fortalece a Acendedora. Atributos, talentos,
 * equipamento e dom somam `Bonus`; o `main.ts` aplica a soma uma vez sobre o herói-base
 * (`HeroCombat.aplicarFicha`). Módulo puro: sem motor, sem DOM, testado por tools/test_rpg.mjs.
 */
export interface Bonus {
  /** Fração somada ao dano da lâmina (0,1 = +10%). */
  dano: number;
  /** Fração somada ao dano do Golpe de Fogo, da Queimadura e da Erupção. */
  fogo: number;
  /** Metros somados ao alcance do golpe. */
  alcance: number;
  /** Vida e fôlego máximos. */
  vida: number;
  folego: number;
  /** Fração somada à regeneração da Fagulha. */
  fagulha: number;
  /** Fração cortada do dano recebido (teto em `TETO_REDUCAO`). */
  reducao: number;
  /** Fração do dano causado que volta como vida. */
  sede: number;
  /** Queimadura: segundos e pilhas a mais. */
  queimaSec: number;
  queimaPilha: number;
  /** Chance de golpe certeiro (dano x 1,6). */
  critico: number;
  /** Fração somada à cinza (moeda) e à experiência recebidas. */
  cinza: number;
  xp: number;
}

export const TETO_REDUCAO = 0.5;
export const TETO_CRITICO = 0.5;
export const DANO_CRITICO = 1.6;

export const bonusZero = (): Bonus => ({
  dano: 0, fogo: 0, alcance: 0, vida: 0, folego: 0, fagulha: 0, reducao: 0, sede: 0, queimaSec: 0, queimaPilha: 0, critico: 0, cinza: 0, xp: 0,
});

export function somar(a: Bonus, b: Partial<Bonus>, vezes = 1): Bonus {
  for (const k of Object.keys(b) as (keyof Bonus)[]) a[k] += (b[k] ?? 0) * vezes;
  return a;
}

/** Ordem de exibição. `pct` = mostra como porcentagem. */
export const BONUS_ORDEM: { k: keyof Bonus; pct: boolean; casas?: number }[] = [
  { k: "dano", pct: true }, { k: "fogo", pct: true }, { k: "critico", pct: true }, { k: "alcance", pct: false, casas: 2 },
  { k: "vida", pct: false }, { k: "folego", pct: false }, { k: "reducao", pct: true }, { k: "sede", pct: true },
  { k: "fagulha", pct: true }, { k: "queimaSec", pct: false }, { k: "queimaPilha", pct: false }, { k: "cinza", pct: true }, { k: "xp", pct: true },
];
