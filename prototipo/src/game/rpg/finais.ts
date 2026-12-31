import { nar, narrar } from "../content/narrativa";
import { NOME_DA_PRIMEIRA } from "./missoes";
import type { Ficha, Final } from "./ficha";

/**
 * CAMADA JOGO (Brasa). RPG: OS FINAIS. A última escolha acontece diante da Brasa, depois que a Primeira
 * cai. Ficar e Subir existem sempre; Repartir só existe para quem descobriu o nome dela e tem pelo menos
 * três Lembrados acordados. Só dados.
 */
export interface FinalDef {
  id: Exclude<Final, "">;
  escolha: string;
  peso: string;
  titulo: string;
  texto: string[];
  se?: (f: Ficha) => boolean;
  /** Por que está fechado, quando está. */
  falta?: (f: Ficha) => string;
}

export const cenaFinal = (f: Ficha): string[] => narrar([
  "A Brasa está baixa. O lugar dela está vazio pela primeira vez.",
  f.sabeONome
    ? `Ela ainda está de joelhos ao teu lado. Quando ouviu “${NOME_DA_PRIMEIRA}”, levou a mão ao rosto, como quem confere se ainda está lá.`
    : "Ela ainda está de joelhos ao teu lado. Perguntou o teu nome. Tu não soubeste dizer o dela.",
  "Alguém precisa alimentar o fogo. É o que sempre se fez.",
]);

export const FINAIS: FinalDef[] = narrar([
  {
    id: "ficar", escolha: "Tomar o lugar dela.", peso: "O reino tem calor por mais uma geração.", titulo: "A que ficou",
    texto: [
      "Cinza se senta onde a outra estava. A pedra ainda guarda a forma de alguém.",
      "O fogo sobe. Lá em cima, a geada recua três ruas, depois quatro. Numa casa perto da boca do poço, Marta acorda sem frio pela primeira vez em vinte anos, e entende na mesma hora, e chora.",
      "Na mesa de Odete, a linha seguinte já está pautada.",
      "Cinza repete o próprio nome em voz baixa. Vai repetir todo dia, enquanto lembrar.",
    ],
  },
  {
    id: "subir", escolha: "Levar o que resta e subir até Marta.", peso: "Uma casa quente. O resto, não.", titulo: "A que subiu",
    texto: [
      "A Brasa cabe em duas mãos. Ninguém tinha tentado antes, porque ninguém tinha querido saber.",
      "Cinza sobe com ela contra o peito. Atrás, câmara por câmara, a luz apaga, e o que estava de pé senta, e o que estava sentado se deita.",
      "Marta olha para o fogo, olha para ela, e não pergunta. Passam o inverno assim, as duas. É um inverno bom.",
      "O reino em volta fica muito quieto. Na primavera, que não vem, Cinza conta quantas brasas ainda tem.",
    ],
  },
  {
    id: "repartir", escolha: "Chamar os que lembram. Dividir o fogo.", peso: "Ninguém carrega tudo. Ninguém carrega só.", titulo: "O fogo repartido",
    se: (f) => f.podeRepartir,
    falta: (f) => nar(f.sabeONome ? "Faltam mãos. Três dos Lembrados precisam estar acordados." : "Tu não sabes o nome dela. E faltam mãos."),
    texto: [
      `“${NOME_DA_PRIMEIRA}”, Cinza diz outra vez, e desta vez a mulher responde. “Presente.”`,
      "Eles descem devagar, um por um, cada um com uma lanterna pequena na mão. Ninguém corre. Ninguém ali tem pressa há muito tempo. Um pega um pouco, passa ao seguinte. A Brasa não diminui. Lia tinha razão.",
      "O fogo sobe a escada na mão de quem morreu e atravessa a porta de Nuno, que a segura aberta. No reino, as pessoas saem para ver. Cada casa recebe a sua.",
      `Caetano grava quatro letras na parede. ${NOME_DA_PRIMEIRA} passa o dedo nelas, uma, duas vezes, e só então fecha os olhos.`,
      "Marta está sentada na boca do poço com uma manta nos ombros. “Demoraste”, ela diz. Cinza senta ao lado dela. Está amanhecendo.",
    ],
  },
]);
export const finalDef = (id: Exclude<Final, "">): FinalDef => FINAIS.find((x) => x.id === id)!;
