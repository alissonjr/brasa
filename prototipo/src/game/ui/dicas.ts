import type { PerigoId } from "../content/descida";
import type { TipoTecnica } from "../actors/enemies/tecnicas";
import { T, type StringKey } from "./strings";

/**
 * CAMADA JOGO (Brasa). DICAS DE UMA VEZ: na primeira vez que um golpe novo ou um perigo aparece, uma
 * linha diz como lidar com ele. Vale por instalação, como o onboarding, e nunca duas juntas.
 */
const CHAVE = "brasa_dicas_v1";
const ESPACO = 7000;

export type DicaId = TipoTecnica | Exclude<PerigoId, "agua" | "tumulo_arrombado">;

export class Dicas {
  private readonly vistas: Set<string>;
  private ultima = -ESPACO;

  constructor(private readonly mostrar: (texto: string, ms: number) => void) {
    let v: unknown = [];
    try { v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]"); } catch { /* sem armazenamento: ensina de novo */ }
    this.vistas = new Set(Array.isArray(v) ? (v as string[]) : []);
  }

  ensinar(id: DicaId): void {
    if (this.vistas.has(id)) return;
    const agora = performance.now();
    if (agora - this.ultima < ESPACO) return; // fica para a próxima vez que aparecer
    this.ultima = agora;
    this.vistas.add(id);
    try { localStorage.setItem(CHAVE, JSON.stringify([...this.vistas])); } catch { /* idem */ }
    this.mostrar(T[`dica_${id}` as StringKey], 5600);
  }
}
