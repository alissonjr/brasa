import type { Gatilho, Grupo } from "../content/descida";

/**
 * CAMADA JOGO (Brasa). RPG: FORMAÇÃO. Faz os mortos de uma câmara acordarem na ordem que a história
 * pede (`CAMARAS[i].formacao`): quem já está de pé, quem sai do túmulo depois, quem espera na sombra,
 * quem só acorda quando a estilha é tirada. Lógica pura: o `main.ts` diz o que vê e cria os corpos.
 */
export interface Visao {
  /** Quantos vivos restam de um grupo já nascido. */
  vivos: (grupo: string) => number;
  /** Distância da heroína ao marco, em m (Infinity se desconhecido). */
  distancia: (marco: string) => number;
  estilha: boolean;
}

interface Pendente { g: Grupo; t: number; armado: boolean; avisado: boolean }

/** Sem ninguém vivo, uma emboscada que o jogador contornou acorda sozinha depois deste tempo. */
const PACIENCIA = 3;

export class Formacao {
  private pend: Pendente[];
  private readonly nascidos = new Set<string>();
  private tempo = 0;
  private ocioso = 0;

  constructor(grupos: Grupo[]) {
    this.pend = grupos.filter((g) => g.mortos.length > 0).map((g) => ({ g, t: 0, armado: false, avisado: false }));
  }

  /** Grupos que já estão de pé ao entrar. */
  entrada(): Grupo[] {
    return this.tirar((p) => p.g.quando.tipo === "entrar");
  }

  tick(dt: number, v: Visao): { nascer: Grupo[]; avisos: Grupo[] } {
    this.tempo += dt;
    const vivos = [...this.nascidos].reduce((n, id) => n + v.vivos(id), 0);
    this.ocioso = vivos === 0 ? this.ocioso + dt : 0;
    const avisos: Grupo[] = [];
    const nascer = this.tirar((p) => {
      const q = p.g.quando;
      if (!p.armado) p.armado = this.disparou(q, v) || (q.tipo !== "estilha" && this.ocioso >= PACIENCIA);
      if (!p.armado) return false;
      p.t += dt;
      const espera = q.tipo === "apos" ? q.atrasoSec : q.tipo === "proximidade" || q.tipo === "tempo" ? q.avisoSec : 0;
      if (!p.avisado && p.g.emboscada) {
        p.avisado = true;
        avisos.push(p.g);
      }
      return p.t >= espera;
    });
    return { nascer, avisos };
  }

  /** Ainda vem alguém sem depender da estilha: a câmara não está limpa. */
  get faltam(): boolean {
    return this.pend.some((p) => p.g.quando.tipo !== "estilha" || p.armado);
  }
  /** Só acordam quando a estilha sai (a Vigília). */
  get vigilia(): boolean {
    return this.pend.some((p) => p.g.quando.tipo === "estilha");
  }

  private disparou(q: Gatilho, v: Visao): boolean {
    switch (q.tipo) {
      case "entrar": return true;
      case "apos": return this.nascidos.has(q.grupo) && v.vivos(q.grupo) === 0;
      case "proximidade": return v.distancia(q.marco) <= q.raio;
      case "linhaDeVisao": return v.distancia(q.marco) <= 9;
      case "tempo": return q.apos === "entrar" ? this.tempo >= q.sec : this.nascidos.has(q.apos) && this.tempo >= q.sec;
      case "estilha": return v.estilha;
    }
  }

  private tirar(f: (p: Pendente) => boolean): Grupo[] {
    const sai: Grupo[] = [];
    this.pend = this.pend.filter((p) => {
      if (!f(p)) return true;
      sai.push(p.g);
      return false;
    });
    for (const g of sai) this.nascidos.add(g.id);
    return sai;
  }
}
