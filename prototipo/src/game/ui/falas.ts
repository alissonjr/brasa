/**
 * CAMADA JOGO. FALAS sobre a cabeça: o murmúrio de um morto, preso à posição dele na tela. DOM
 * projetado (custo zero de desenho). Uma fala por dono e no máximo quatro ao mesmo tempo, para o
 * combate continuar legível. Quem pede dá a posição a cada quadro; `null` encerra a fala.
 */
type Pos = () => { x: number; y: number; z: number } | null;
interface Fala { dono: unknown; el: HTMLDivElement; pos: Pos; resta: number }
export type Projetar = (x: number, y: number, z: number) => { x: number; y: number } | null;
const MAX = 4;

export class Falas {
  private readonly lista: Fala[] = [];
  constructor(private readonly pai: HTMLElement) {}

  dizer(dono: unknown, texto: string, pos: Pos, seg = 2.6, tom: "fala" | "nome" = "fala"): void {
    const i = this.lista.findIndex((f) => f.dono === dono);
    if (i >= 0) this.tirar(i);
    if (this.lista.length >= MAX) this.tirar(0);
    const el = document.createElement("div");
    el.className = `fala fala--${tom}`;
    el.textContent = texto;
    this.pai.appendChild(el);
    this.lista.push({ dono, el, pos, resta: seg });
  }
  limpar(): void {
    while (this.lista.length) this.tirar(0);
  }
  update(dt: number, projetar: Projetar): void {
    for (let i = this.lista.length - 1; i >= 0; i--) {
      const f = this.lista[i]!;
      f.resta -= dt;
      const p = f.pos();
      if (f.resta <= 0 || !p) { this.tirar(i); continue; }
      const s = projetar(p.x, p.y, p.z);
      const livre = s && !(s.x < 380 && s.y < 190); // não passa por cima da placa de objetivo
      f.el.style.visibility = livre ? "" : "hidden";
      if (!s) continue;
      f.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
      f.el.style.opacity = String(Math.min(1, f.resta / 0.4));
    }
  }
  private tirar(i: number): void {
    this.lista[i]!.el.remove();
    this.lista.splice(i, 1);
  }
}
