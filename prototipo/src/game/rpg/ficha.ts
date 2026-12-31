import { bonusZero, somar, TETO_CRITICO, TETO_REDUCAO, type Bonus } from "./bonus";
import { ITENS_INICIAIS, LUGARES, item, type Lugar } from "./itens";
import { talento, type Regra } from "./talentos";
import { NOMES_POR_PONTO } from "./vozes";
import { MISSOES, PISTAS_PARA_O_NOME, missao, type MissaoId } from "./missoes";

/**
 * CAMADA JOGO (Brasa). RPG: a FICHA da Acendedora. Modelo puro e único dono de nível, experiência,
 * atributos, talentos, equipamento, missões e bestiário. A interface lê e chama os métodos; o `main.ts`
 * aplica `bonus()` no herói e grava `toSave()`. `carregar` lê um save com defesa: qualquer campo
 * ausente ou corrompido vira valor seguro, e um save anterior ao RPG vira uma ficha de nível 1.
 */
export type Atributo = "vigor" | "folego" | "forca" | "chama";
export const ATRIBUTOS: readonly Atributo[] = ["vigor", "folego", "forca", "chama"];

export const NIVEL_MAX = 12;
export const ATRIBUTO_MAX = 12;
export const PONTOS_POR_NIVEL = 2;

/** O que um ponto de cada atributo dá. */
export const POR_PONTO: Record<Atributo, Partial<Bonus>> = {
  vigor: { vida: 9 },
  folego: { folego: 5, reducao: 0.01 },
  forca: { dano: 0.04 },
  chama: { fogo: 0.05, fagulha: 0.05 },
};

/** O dom escolhido na criação tem peso desde o primeiro golpe. */
export const DOM_BONUS: Record<string, Partial<Bonus>> = {
  luz: { fogo: 0.1, fagulha: 0.15 },
  memoria: { xp: 0.15, critico: 0.05 },
  calor: { vida: 20, reducao: 0.05 },
};

/** Experiência para passar do nível `n` ao seguinte. */
export const xpPara = (n: number): number => 60 + 45 * (n - 1);

/** 0 = não aceita; 1 = aceita; 2 = achado o que se buscava; 3 = encerrada. */
export type Etapa = 0 | 1 | 2 | 3;
/** Como a missão terminou: o Lembrado descansou, ou ficou para carregar parte da chama. */
export type Desfecho = "" | "descansa" | "lembra";
export interface EstadoMissao { etapa: Etapa; fim: Desfecho }

export type Final = "" | "ficar" | "subir" | "repartir";

export interface FichaSave {
  nivel: number;
  xp: number;
  pontos: number;
  talentosLivres: number;
  atributos: Record<Atributo, number>;
  talentos: string[];
  bolsa: string[];
  corpo: Record<Lugar, string>;
  missoes: Record<string, EstadoMissao>;
  nomes: string[];
  mortos: Record<string, number>;
  marcas: string[];
  /** Nomes devolvidos a gente sem história própria (o gesto de não matar). */
  devolvidos: number;
}

export interface GanhoXp { ganho: number; niveis: number }

const int = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const ids = (v: unknown, max: number): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 40))].slice(0, max) : [];

export class Ficha {
  nivel = 1;
  xp = 0;
  /** Pontos de atributo e de talento por gastar. */
  pontos = 0;
  talentosLivres = 0;
  atributos: Record<Atributo, number> = { vigor: 0, folego: 0, forca: 0, chama: 0 };
  talentos = new Set<string>();
  bolsa: string[] = [];
  corpo: Record<Lugar, string> = { lamina: "", manto: "", reliquia: "" };
  /** Nomes devolvidos aos mortos (ids de `NOMEADOS`). */
  nomes = new Set<string>();
  /** Quantos de cada tipo voltaram ao repouso (bestiário). */
  mortos = new Map<string, number>();
  /** Marcas soltas da história (conversas já tidas, carta aberta). */
  marcas = new Set<string>();
  devolvidos = 0;
  private missoes = new Map<string, EstadoMissao>();
  dom = "luz";

  constructor(dom = "luz") {
    this.reiniciar(dom);
  }

  reiniciar(dom = this.dom): void {
    this.dom = dom;
    this.nivel = 1;
    this.xp = 0;
    this.pontos = 0;
    this.talentosLivres = 0;
    this.atributos = { vigor: 0, folego: 0, forca: 0, chama: 0 };
    this.talentos.clear();
    this.bolsa = [...ITENS_INICIAIS];
    this.corpo = { lamina: "bronze_da_ordem", manto: "manto_de_viagem", reliquia: "" };
    this.nomes.clear();
    this.mortos.clear();
    this.marcas.clear();
    this.devolvidos = 0;
    this.missoes.clear();
  }

  // --- Nível ---

  get xpProximo(): number {
    return this.nivel >= NIVEL_MAX ? 0 : xpPara(this.nivel);
  }
  get xpFracao(): number {
    return this.nivel >= NIVEL_MAX ? 1 : this.xp / xpPara(this.nivel);
  }
  get temPontos(): boolean {
    return this.pontos > 0 || (this.talentosLivres > 0 && this.talentosAbertos().length > 0);
  }

  ganharXp(base: number): GanhoXp {
    if (this.nivel >= NIVEL_MAX || !(base > 0)) return { ganho: 0, niveis: 0 };
    const ganho = Math.max(1, Math.round(base * (1 + this.bonus().xp)));
    this.xp += ganho;
    let niveis = 0;
    while (this.nivel < NIVEL_MAX && this.xp >= xpPara(this.nivel)) {
      this.xp -= xpPara(this.nivel);
      this.nivel++;
      this.pontos += PONTOS_POR_NIVEL;
      this.talentosLivres++;
      niveis++;
    }
    if (this.nivel >= NIVEL_MAX) this.xp = 0;
    return { ganho, niveis };
  }

  gastarPonto(a: Atributo): boolean {
    if (this.pontos <= 0 || this.atributos[a] >= ATRIBUTO_MAX) return false;
    this.pontos--;
    this.atributos[a]++;
    return true;
  }

  // --- Talentos ---

  podeAprender(id: string): boolean {
    const t = talento(id);
    if (!t || this.talentos.has(id)) return false;
    return t.degrau === 1 || this.talentos.has(id[0]! + (t.degrau - 1));
  }
  talentosAbertos(): string[] {
    return ["l", "f", "c"].flatMap((l) => [1, 2, 3, 4].map((d) => l + d)).filter((id) => this.podeAprender(id));
  }
  aprender(id: string): boolean {
    if (this.talentosLivres <= 0 || !this.podeAprender(id)) return false;
    this.talentosLivres--;
    this.talentos.add(id);
    return true;
  }
  tem(r: Regra): boolean {
    for (const id of this.talentos) if (talento(id)?.regra === r) return true;
    return false;
  }

  // --- Equipamento ---

  receber(id: string): boolean {
    if (!item(id) || this.bolsa.includes(id)) return false;
    this.bolsa.push(id);
    return true;
  }
  /** Veste a peça; vestir a relíquia que já está no corpo a guarda. */
  equipar(id: string): boolean {
    const it = item(id);
    if (!it || !this.bolsa.includes(id)) return false;
    if (this.corpo[it.lugar] === id) {
      if (it.lugar !== "reliquia") return false;
      this.corpo.reliquia = "";
    } else this.corpo[it.lugar] = id;
    return true;
  }

  // --- Soma ---

  bonus(): Bonus {
    const b = bonusZero();
    somar(b, DOM_BONUS[this.dom] ?? {});
    for (const a of ATRIBUTOS) somar(b, POR_PONTO[a], this.atributos[a]);
    for (const id of this.talentos) somar(b, talento(id)?.bonus ?? {});
    for (const l of LUGARES) somar(b, item(this.corpo[l])?.bonus ?? {});
    b.reducao = Math.min(TETO_REDUCAO, b.reducao);
    b.critico = Math.min(TETO_CRITICO, b.critico);
    return b;
  }

  // --- Missões e história ---

  missao(id: MissaoId): EstadoMissao {
    return this.missoes.get(id) ?? { etapa: 0, fim: "" };
  }
  aceitar(id: MissaoId): boolean {
    if (this.missao(id).etapa !== 0) return false;
    this.missoes.set(id, { etapa: 1, fim: "" });
    return true;
  }
  /** Achou o que se buscava na sala esquecida. Entrega a peça da missão. */
  achar(id: MissaoId): boolean {
    if (this.missao(id).etapa !== 1) return false;
    this.missoes.set(id, { etapa: 2, fim: "" });
    this.receber(missao(id).item);
    return true;
  }
  /**
   * Encerra a missão. "descansa": o Lembrado dorme e deixa a força dele (3 pontos de atributo).
   * "lembra": fica acordado para carregar parte da chama (1 ponto agora, e uma mão a mais no fim).
   */
  encerrar(id: MissaoId, fim: "descansa" | "lembra"): boolean {
    if (this.missao(id).etapa !== 2) return false;
    this.missoes.set(id, { etapa: 3, fim });
    this.pontos += fim === "descansa" ? 3 : 1;
    return true;
  }
  /** Lembrados que aceitaram carregar parte da chama. */
  get maos(): number {
    return MISSOES.filter((m) => this.missao(m.id).fim === "lembra").length;
  }
  get pistas(): number {
    return MISSOES.filter((m) => this.missao(m.id).etapa >= 2).length;
  }
  /** Com três pistas, Cinza sabe como a Primeira se chamava. */
  get sabeONome(): boolean {
    return this.pistas >= PISTAS_PARA_O_NOME;
  }
  /** O terceiro final: saber o nome dela e ter três mãos para dividir o fogo. */
  get podeRepartir(): boolean {
    return this.sabeONome && this.maos >= PISTAS_PARA_O_NOME;
  }

  devolverNome(id: string): boolean {
    if (this.nomes.has(id)) return false;
    this.nomes.add(id);
    return true;
  }
  /** Devolveu o nome a um morto comum em vez de o derrubar. A cada cinco, um ponto de atributo. */
  lembrarComum(): boolean {
    this.devolvidos++;
    if (this.devolvidos % NOMES_POR_PONTO !== 0) return false;
    this.pontos++;
    return true;
  }
  contarMorto(kind: string): number {
    const n = (this.mortos.get(kind) ?? 0) + 1;
    this.mortos.set(kind, n);
    return n;
  }

  // --- Save ---

  toSave(): FichaSave {
    return {
      nivel: this.nivel, xp: this.xp, pontos: this.pontos, talentosLivres: this.talentosLivres,
      atributos: { ...this.atributos }, talentos: [...this.talentos], bolsa: [...this.bolsa], corpo: { ...this.corpo },
      missoes: Object.fromEntries([...this.missoes].map(([k, v]) => [k, { ...v }])),
      nomes: [...this.nomes], mortos: Object.fromEntries(this.mortos), marcas: [...this.marcas], devolvidos: this.devolvidos,
    };
  }

  carregar(v: unknown, dom = this.dom): void {
    this.reiniciar(dom);
    const o = obj(v);
    this.nivel = int(o.nivel, 1, NIVEL_MAX, 1);
    this.xp = this.nivel >= NIVEL_MAX ? 0 : int(o.xp, 0, xpPara(this.nivel) - 1, 0);
    this.pontos = int(o.pontos, 0, 99, 0);
    this.talentosLivres = int(o.talentosLivres, 0, NIVEL_MAX, 0);
    const at = obj(o.atributos);
    for (const a of ATRIBUTOS) this.atributos[a] = int(at[a], 0, ATRIBUTO_MAX, 0);
    // Em ordem de degrau: um talento sem o anterior não entra.
    for (const id of ids(o.talentos, 32).sort((x, y) => (talento(x)?.degrau ?? 9) - (talento(y)?.degrau ?? 9))) if (this.podeAprender(id)) this.talentos.add(id);
    for (const id of ids(o.bolsa, 64)) this.receber(id);
    const corpo = obj(o.corpo);
    for (const l of LUGARES) {
      const id = corpo[l];
      if (typeof id === "string" && this.bolsa.includes(id) && item(id)?.lugar === l) this.corpo[l] = id;
    }
    const ms = obj(o.missoes);
    for (const m of MISSOES) {
      const e = obj(ms[m.id]);
      const etapa = int(e.etapa, 0, 3, 0) as Etapa;
      const fim = e.fim === "descansa" || e.fim === "lembra" ? e.fim : "";
      if (etapa === 0) continue;
      this.missoes.set(m.id, etapa === 3 && fim ? { etapa: 3, fim } : { etapa: Math.min(2, etapa) as Etapa, fim: "" });
      if (etapa >= 2) this.receber(m.item);
    }
    this.nomes = new Set(ids(o.nomes, 32));
    this.marcas = new Set(ids(o.marcas, 64));
    this.devolvidos = int(o.devolvidos, 0, 99999, 0);
    for (const [k, n] of Object.entries(obj(o.mortos)).slice(0, 32)) if (k.length <= 24) this.mortos.set(k, int(n, 0, 99999, 0));
  }
}
