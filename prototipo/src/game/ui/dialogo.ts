import { el } from "@engine";
import "./ds/rpg.css";
import { uiClick, uiHover } from "./uiSound";
import { T } from "./strings";

/**
 * CAMADA JOGO. DIÁLOGO: a faixa de conversa no pé da tela (Lembrados, carta, escolha final). Uma fala por
 * vez; [Espaço], [Enter] ou clique avança; as opções aparecem na última fala e respondem a 1..9, setas e
 * clique. Não conhece a ficha nem o combate: quem abre entrega os nós e recebe a opção escolhida.
 */
export interface DialogoOpcao {
  texto: string;
  peso?: string;
  bloqueio?: string;
  escolher: () => DialogoNo | null;
}
export interface DialogoNo {
  nome: string;
  titulo?: string;
  fala: string[];
  opcoes: DialogoOpcao[];
  /** `carta`: papel no centro, texto inteiro de uma vez. `cena`: narração, sem nome. */
  modo?: "fala" | "carta" | "cena";
}

export function abrirDialogo(inicio: DialogoNo, o: { podeSair?: boolean; aoFalar?: () => void } = {}): Promise<void> {
  return new Promise((resolve) => {
    let no = inicio;
    let i = 0;
    let escrevendo = 0;
    const reduzido = document.documentElement.classList.contains("reduce-motion");
    const caixa = el("div", { class: "dlg" });
    const raiz = el("div", { class: "menu-backdrop dlg-fundo", role: "dialog", "aria-modal": "true" }, caixa);
    raiz.style.zIndex = "60";

    const fechar = (): void => {
      window.clearInterval(escrevendo);
      document.removeEventListener("keydown", tecla, true);
      raiz.remove();
      resolve();
    };
    const ir = (op: DialogoOpcao): void => {
      if (op.bloqueio) return;
      uiClick();
      const prox = op.escolher();
      if (!prox) return fechar();
      no = prox;
      i = 0;
      pintar();
    };
    const completo = (): boolean => escrevendo === 0;
    let mostrarTudo = (): void => {};
    const avancar = (): void => {
      if (!completo()) return mostrarTudo();
      if (no.modo !== "carta" && i < no.fala.length - 1) {
        i++;
        pintar();
      } else if (no.opcoes.length === 0) fechar();
    };

    const pintar = (): void => {
      window.clearInterval(escrevendo);
      escrevendo = 0;
      const carta = no.modo === "carta";
      raiz.dataset.modo = no.modo ?? "fala";
      raiz.setAttribute("aria-label", no.nome);
      const ultima = carta || i >= no.fala.length - 1;
      const texto = el("div", { class: "dlg__texto", "aria-live": "polite" });
      const opcoes = el("div", { class: "dlg__opcoes" });
      const seguir = el("button", { class: "dlg__seguir", type: "button", text: T.dlgSeguir });
      seguir.addEventListener("click", (e) => { e.stopPropagation(); avancar(); });
      const revelar = (): void => {
        if (!ultima) return;
        opcoes.replaceChildren(
          ...no.opcoes.map((op, n) => {
            const b = el(
              "button",
              { class: "dlg__op" + (op.peso ? " dlg__op--peso" : ""), type: "button" },
              el("span", { class: "dlg__n", text: String(n + 1) }),
              el("span", { class: "dlg__optxt" }, el("b", { text: op.texto }), ...(op.bloqueio || op.peso ? [el("i", { text: op.bloqueio ?? op.peso! })] : []))
            );
            if (op.bloqueio) b.setAttribute("aria-disabled", "true");
            b.addEventListener("pointerenter", uiHover);
            b.addEventListener("click", (e) => { e.stopPropagation(); ir(op); });
            return b;
          })
        );
        seguir.hidden = no.opcoes.length > 0;
        // Mais de uma opção: nenhuma nasce escolhida, senão quem avança a fala no [Espaço] decide sem ler.
        const alvo = no.opcoes.length > 1 ? opcoes : (opcoes.querySelector<HTMLElement>("button") ?? seguir);
        if (alvo === opcoes) opcoes.tabIndex = -1;
        alvo.focus({ preventScroll: true });
      };
      caixa.replaceChildren(
        ...(no.nome ? [el("div", { class: "dlg__quem" }, el("b", { text: no.nome }), ...(no.titulo ? [el("span", { text: no.titulo })] : []))] : []),
        texto,
        opcoes,
        seguir
      );
      if (carta) {
        texto.replaceChildren(...no.fala.map((p) => el("p", { text: p })));
        revelar();
        return;
      }
      const fala = no.fala[i] ?? "";
      const p = el("p", {});
      const visivel = el("span", {});
      const resto = el("span", { class: "dlg__resto", text: fala, "aria-hidden": "true" });
      p.append(visivel, resto); // o texto inteiro já ocupa o lugar: a caixa não cresce enquanto escreve
      texto.append(p);
      o.aoFalar?.();
      mostrarTudo = () => {
        window.clearInterval(escrevendo);
        escrevendo = 0;
        visivel.textContent = fala;
        resto.textContent = "";
        revelar();
      };
      seguir.focus({ preventScroll: true });
      if (reduzido) return mostrarTudo();
      let n = 0;
      escrevendo = window.setInterval(() => {
        n = Math.min(fala.length, n + 2);
        visivel.textContent = fala.slice(0, n);
        resto.textContent = fala.slice(n);
        if (n >= fala.length) mostrarTudo();
      }, 26);
    };

    const tecla = (e: KeyboardEvent): void => {
      const bs = Array.from(caixa.querySelectorAll<HTMLButtonElement>(".dlg__op"));
      const foco = bs.indexOf(document.activeElement as HTMLButtonElement);
      let usou = true;
      if (e.key === "Escape") {
        if (o.podeSair !== false) fechar();
      } else if (/^[1-9]$/.test(e.key) && bs[Number(e.key) - 1]) bs[Number(e.key) - 1]!.click();
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (foco < 0) bs[e.key === "ArrowDown" ? 0 : bs.length - 1]?.focus();
        else if (bs.length) bs[(foco + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length]!.focus();
      } else if (e.key === " " || e.key === "Enter") {
        if (e.repeat) { /* tecla ainda presa do gesto que abriu a conversa */ }
        else if (foco >= 0) bs[foco]!.click();
        else avancar();
      } else usou = false;
      if (usou) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    raiz.addEventListener("click", avancar);
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(raiz);
    pintar();
  });
}
