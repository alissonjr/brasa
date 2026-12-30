import { el } from "@engine";
import "./ds/rpg.css";
import { F, T, type StringKey } from "./strings";
import { uiClick, uiHover } from "./uiSound";
import {
  ATRIBUTOS, ATRIBUTO_MAX, BESTIARIO, BONUS_ORDEM, ITENS, LINHAS, LUGARES, MISSOES, NIVEL_MAX, NOMEADOS, NOME_DA_PRIMEIRA, PISTAS_PARA_O_NOME, REVELA, NOMES_POR_PONTO,
  item, talentosDa, type Bonus, type Ficha,
} from "../rpg";
import type { SkeletonKind } from "../actors/enemies/skeleton";

/**
 * CAMADA JOGO. A FICHA da Acendedora: Personagem (nível e atributos), Talentos, Equipamento, Missões e
 * Mortos. Abre com [I] no jogo e pela pausa; o jogo fica parado. Lê e chama a `Ficha` (rpg/ficha.ts);
 * `mudou` avisa o app para recalcular o herói e salvar. Anexada ao body, como o painel do braseiro.
 */
export type AbaFicha = "personagem" | "talentos" | "equipamento" | "missoes" | "mortos";
export interface FichaHooks {
  ficha: Ficha;
  nome: string;
  vida: () => { atual: number; max: number; folego: number };
  mudou: () => void;
  tecla: (code: string) => boolean;
}

const ABAS: { id: AbaFicha; rotulo: StringKey }[] = [
  { id: "personagem", rotulo: "fichaAbaPersonagem" }, { id: "talentos", rotulo: "fichaAbaTalentos" }, { id: "equipamento", rotulo: "fichaAbaEquipamento" },
  { id: "missoes", rotulo: "fichaAbaMissoes" }, { id: "mortos", rotulo: "fichaAbaMortos" },
];

const valor = (k: keyof Bonus, v: number): string => {
  const d = BONUS_ORDEM.find((x) => x.k === k)!;
  const n = d.pct ? `${Math.round(v * 100)}%` : v.toLocaleString("pt-BR", { maximumFractionDigits: d.casas ?? 0 });
  return `${v > 0 ? "+" : ""}${n}`;
};
const linhasBonus = (b: Partial<Bonus>): string[] => BONUS_ORDEM.filter((d) => b[d.k]).map((d) => `${valor(d.k, b[d.k]!)} ${T[`bonus_${d.k}` as StringKey]}`);

let ultimaAba: AbaFicha = "personagem";

export function abrirFicha(h: FichaHooks, aba?: AbaFicha): Promise<void> {
  return new Promise((resolve) => {
    let atual = aba ?? ultimaAba;
    let escolhido = "";
    const f = h.ficha;
    const painel = el("div", { class: "ds-frame ficha" });
    const raiz = el("div", { class: "menu-backdrop", role: "dialog", "aria-modal": "true", "aria-label": T.fichaTitulo }, painel);
    raiz.style.zIndex = "60";

    const fechar = (): void => {
      ultimaAba = atual;
      document.removeEventListener("keydown", tecla, true);
      raiz.remove();
      resolve();
    };
    const mudou = (): void => {
      h.mudou();
      pintar();
    };
    const botao = (cls: string, filhos: (Node | string)[], fn: () => void, off = false): HTMLButtonElement => {
      const b = el("button", { class: cls, type: "button" }, ...filhos);
      if (off) b.disabled = true;
      b.addEventListener("pointerenter", uiHover);
      b.addEventListener("click", () => { uiClick(); fn(); });
      return b;
    };

    // --- Abas ---
    const personagem = (): HTMLElement => {
      const v = h.vida();
      const b = f.bonus();
      return el(
        "div",
        { class: "ficha__duas" },
        el(
          "section",
          {},
          el("h3", { class: "ficha__h", text: T.fichaAtributos }),
          f.pontos > 0 ? el("p", { class: "ficha__aviso", text: F(f.pontos === 1 ? "fichaPonto" : "fichaPontos", { n: f.pontos }) }) : el("p", { class: "ficha__nota", text: T.fichaSemPontos }),
          ...ATRIBUTOS.map((a) =>
            el(
              "div",
              { class: "ficha__attr" },
              el("div", { class: "ficha__attrtxt" }, el("b", { text: T[`attr_${a}` as StringKey] }), el("span", { text: T[`attr_${a}_d` as StringKey] })),
              el("span", { class: "ficha__risco", "aria-hidden": "true" }, ...Array.from({ length: ATRIBUTO_MAX }, (_, i) => el("i", { class: i < f.atributos[a] ? "on" : "" }))),
              el("strong", { class: "ficha__num", text: String(f.atributos[a]) }),
              ((): HTMLElement => {
                const m = botao("ficha__mais", ["+"], () => { if (f.gastarPonto(a)) mudou(); }, f.pontos <= 0 || f.atributos[a] >= ATRIBUTO_MAX);
                m.setAttribute("aria-label", F("fichaGastar", { a: T[`attr_${a}` as StringKey] }));
                m.dataset.k = "attr:" + a;
                return m;
              })()
            )
          )
        ),
        el(
          "section",
          {},
          el("h3", { class: "ficha__h", text: T.fichaSoma }),
          el(
            "dl",
            { class: "ficha__soma" },
            ...[[T.bonus_vida, `${Math.ceil(v.atual)} / ${Math.round(v.max)}`], [T.bonus_folego, String(Math.round(v.folego))],
              ...BONUS_ORDEM.filter((d) => d.k !== "vida" && d.k !== "folego").map((d) => [T[`bonus_${d.k}` as StringKey].replace(/^(m|s) (de|of) (.*)$/, "$3 ($1)"), b[d.k] ? valor(d.k, b[d.k]) : "0"])].flatMap(([k, x]) => [
              el("dt", { text: k! }), el("dd", { text: x!, class: x === "0" ? "zero" : "" }),
            ])
          )
        )
      );
    };

    const talentos = (): HTMLElement =>
      el(
        "div",
        {},
        f.talentosLivres > 0 ? el("p", { class: "ficha__aviso", text: F(f.talentosLivres === 1 ? "fichaTalento" : "fichaTalentosN", { n: f.talentosLivres }) }) : el("p", { class: "ficha__nota", text: T.fichaSemTalentos }),
        el(
          "div",
          { class: "ficha__linhas" },
          ...LINHAS.map((l) =>
            el(
              "section",
              { class: "ficha__linha" },
              el("h3", { class: "ficha__h", text: T[`linha_${l}` as StringKey] }),
              ...talentosDa(l).map((t) => {
                const tem = f.talentos.has(t.id);
                const pode = f.podeAprender(t.id);
                const b = botao(
                  `tal ${tem ? "tal--tem" : pode ? "tal--pode" : "tal--preso"}`,
                  [el("b", { text: t.nome }), el("span", { text: t.efeito })],
                  () => { if (f.aprender(t.id)) mudou(); },
                  tem || !pode || f.talentosLivres <= 0
                );
                b.dataset.k = "tal:" + t.id;
                return b;
              })
            )
          )
        )
      );

    const equipamento = (): HTMLElement => {
      const it = item(escolhido) ?? item(f.corpo.lamina)!;
      const vestido = f.corpo[it.lugar] === it.id;
      return el(
        "div",
        { class: "ficha__duas" },
        el(
          "section",
          {},
          ...LUGARES.map((l) =>
            el(
              "div",
              { class: "ficha__lugar" },
              el("h3", { class: "ficha__h", text: T[`lugar_${l}` as StringKey] }),
              ...ITENS.filter((x) => x.lugar === l && f.bolsa.includes(x.id)).map((x) => {
                const b = botao(`peca${x.id === it.id ? " peca--vista" : ""}`, [el("b", { text: x.nome }), ...(f.corpo[l] === x.id ? [el("i", { text: T.fichaNoCorpo })] : [])], () => { escolhido = x.id; pintar(); });
                b.dataset.k = "peca:" + x.id;
                return b;
              }),
              ...(ITENS.some((x) => x.lugar === l && f.bolsa.includes(x.id)) ? [] : [el("p", { class: "ficha__nota", text: T.fichaVazio })])
            )
          )
        ),
        el(
          "section",
          { class: "ficha__detalhe" },
          el("h4", { text: it.nome }),
          el("p", { class: "ficha__historia", text: it.historia }),
          el("ul", { class: "ficha__efeitos" }, ...linhasBonus(it.bonus).map((x) => el("li", { text: x }))),
          vestido && it.lugar !== "reliquia"
            ? el("p", { class: "ficha__nota", text: T.fichaNoCorpo })
            : ((): HTMLElement => {
                const b = botao("ds-btn", [vestido ? T.fichaGuardar : T.fichaVestir], () => { if (f.equipar(it.id)) mudou(); });
                b.dataset.k = "vestir";
                return b;
              })()
        )
      );
    };

    const missoes = (): HTMLElement => {
      const vivas = MISSOES.filter((m) => f.missao(m.id).etapa > 0);
      const alvo = f.nomes.size;
      return el(
        "div",
        { class: "ficha__duas" },
        el(
          "section",
          {},
          el("h3", { class: "ficha__h", text: T.fichaPedidos }),
          ...(vivas.length ? [] : [el("p", { class: "ficha__nota", text: T.fichaSemPedidos })]),
          ...vivas.map((m) => {
            const e = f.missao(m.id);
            return el(
              "article",
              { class: "mis" + (e.etapa === 3 ? " mis--fim" : "") },
              el("b", { text: m.titulo }),
              el("p", { text: e.etapa === 3 ? (e.fim === "lembra" ? m.ficou : m.descansou) : e.etapa === 2 ? `${m.achado} ${T.fichaVolte}` : m.pedido })
            );
          })
        ),
        el(
          "section",
          {},
          ...(f.marcas.has("nuno:visto") || alvo > 0
            ? [el("h3", { class: "ficha__h", text: F("fichaNomes", { n: alvo, t: NOMEADOS.length }) }), el("ul", { class: "ficha__nomes" }, ...NOMEADOS.map((n) => el("li", { class: f.nomes.has(n.id) ? "on" : "", text: f.nomes.has(n.id) ? `${n.nome}, ${n.titulo}` : T.fichaSemNome })))]
            : []),
          el("h3", { class: "ficha__h", text: T.fichaQuemEsta }),
          f.pistas === 0 ? el("p", { class: "ficha__nota", text: T.fichaSemPistas }) : el("ul", { class: "ficha__pistas" }, ...MISSOES.filter((m) => f.missao(m.id).etapa >= 2).map((m) => el("li", { text: m.pista }))),
          f.sabeONome ? el("p", { class: "ficha__alva", text: NOME_DA_PRIMEIRA }) : el("p", { class: "ficha__nota", text: F("fichaPistas", { n: f.pistas, t: PISTAS_PARA_O_NOME }) }),
          ...(f.maos > 0 ? [el("p", { class: "ficha__nota", text: F("fichaMaos", { n: f.maos }) })] : [])
        )
      );
    };

    const mortos = (): HTMLElement =>
      el(
        "div",
        { class: "ficha__best" },
        el("p", { class: "ficha__nota ficha__devolvidos", text: F("fichaDevolvidos", { n: f.devolvidos, t: NOMES_POR_PONTO }) }),
        ...(Object.keys(BESTIARIO) as SkeletonKind[]).map((k) => {
          const n = f.mortos.get(k) ?? 0;
          const v = BESTIARIO[k];
          if (n === 0) return el("article", { class: "bes bes--nao" }, el("b", { text: T.fichaNaoVisto }));
          return el(
            "article",
            { class: "bes" },
            el("header", {}, el("b", { text: v.nome }), el("span", { text: v.quem }), el("i", { text: F("fichaDeitados", { n }) })),
            el("p", { text: v.historia }),
            el("p", { class: n >= REVELA ? "bes__dica" : "ficha__nota", text: n >= REVELA ? v.dica : F("fichaRevela", { n: REVELA - n }) })
          );
        })
      );

    const CORPO: Record<AbaFicha, () => HTMLElement> = { personagem, talentos, equipamento, missoes, mortos };

    const pintar = (): void => {
      const foco = (document.activeElement as HTMLElement | null)?.dataset?.k;
      const rolagem = painel.querySelector(".ficha__corpo")?.scrollTop ?? 0;
      const xp = f.nivel >= NIVEL_MAX ? T.fichaNivelMax : F("fichaXp", { a: f.xp, b: f.xpProximo });
      const barra = el("div", { class: "ficha__xp" }, el("i", {}));
      (barra.firstChild as HTMLElement).style.width = `${Math.round(f.xpFracao * 100)}%`;
      const corpo = el("div", { class: "ficha__corpo", role: "tabpanel" }, CORPO[atual]());
      painel.replaceChildren(
        el("header", { class: "ficha__topo" }, el("div", {}, el("h2", { text: h.nome }), el("span", { text: F("fichaNivel", { n: f.nivel }) })), el("div", { class: "ficha__xpw" }, barra, el("small", { text: xp }))),
        el(
          "div",
          { class: "ds-tabs ficha__abas", role: "tablist" },
          ...ABAS.map((a) => {
            const marca = (a.id === "personagem" && f.pontos > 0) || (a.id === "talentos" && f.talentosLivres > 0 && f.talentosAbertos().length > 0);
            const b = botao("ds-tab" + (marca ? " ds-tab--marca" : ""), [T[a.rotulo]], () => trocar(a.id));
            b.setAttribute("role", "tab");
            b.setAttribute("aria-selected", String(a.id === atual));
            b.dataset.k = "aba:" + a.id;
            return b;
          })
        ),
        corpo,
        el("footer", { class: "ficha__pe" }, botao("ds-btn ds-btn--ghost", [T.fechar], fechar))
      );
      corpo.scrollTop = rolagem;
      const alvo = foco ? painel.querySelector<HTMLElement>(`[data-k="${foco}"]:not([disabled])`) : null;
      (alvo ?? painel.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'))?.focus({ preventScroll: true });
    };
    const trocar = (a: AbaFicha): void => {
      atual = a;
      painel.querySelector(".ficha__corpo")?.scrollTo(0, 0);
      pintar();
    };
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === "Escape" || h.tecla(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) fechar();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && document.activeElement?.getAttribute("role") === "tab") {
        const i = ABAS.findIndex((a) => a.id === atual);
        const prox = ABAS[(i + (e.key === "ArrowRight" ? 1 : -1) + ABAS.length) % ABAS.length]!.id;
        (document.activeElement as HTMLElement).dataset.k = "aba:" + prox; // o foco segue a aba ao repintar
        trocar(prox);
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(raiz);
    pintar();
  });
}
