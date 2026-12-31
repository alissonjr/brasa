import { getLanguage } from "../ui/strings";
import { NARRATIVA_EN } from "./narrativaEn";

/**
 * CAMADA JOGO (Brasa). TRADUÇÃO DA HISTÓRIA. Os dados são escritos em português; `narrar` embrulha uma
 * tabela inteira para que todo texto lido dela saia no idioma atual, sem que quem mostra precise saber.
 * A troca acontece na LEITURA: mudar o idioma no meio do jogo vale já na próxima fala.
 */
export function nar(texto: string): string {
  return getLanguage() === "en" && Object.prototype.hasOwnProperty.call(NARRATIVA_EN, texto) ? NARRATIVA_EN[texto]! : texto;
}

const feitos = new WeakMap<object, object>();
export function narrar<X extends object>(dados: X): X {
  const pronto = feitos.get(dados);
  if (pronto) return pronto as X;
  const p = new Proxy(dados, {
    get(alvo, chave, receptor) {
      const v: unknown = Reflect.get(alvo, chave, receptor);
      if (typeof v === "string") return nar(v);
      return v !== null && typeof v === "object" ? narrar(v) : v;
    },
  });
  feitos.set(dados, p);
  return p;
}
