import { narrar } from "../content/narrativa";
import type { SkeletonKind } from "../actors/enemies/skeleton";

/**
 * CAMADA JOGO (Brasa). RPG: o que os mortos dizem e o nome que tinham. `rotina` é murmurado enquanto
 * repetem o trabalho antes de notar a Acendedora; `nota` quando a veem; `fogo` quando queimam; `luz`
 * perto de um candeeiro aceso; `joelho` quando caem de joelhos e dá para lhes devolver o nome.
 * `gente` guarda pares nome e lembrança. Só dados, em português.
 */
export interface Voz {
  rotina: string[];
  nota: string[];
  fogo: string;
  luz: string;
  joelho: string;
  gente: [nome: string, lembranca: string][];
}

export const VOZES: Record<SkeletonKind, Voz> = narrar({
  minion: {
    rotina: ["Onde pus a lamparina?", "Já vai amanhecer. Já vai.", "Contei as crianças. Contei de novo.", "Frio nos pés."],
    nota: ["Calor. Tu tens calor.", "Fecha a porta!"], fogo: "Quente! Quente!", luz: "Assim. Assim está bom.", joelho: "Como era... como me chamavam?",
    gente: [["Benta", "Tecelã. Gostava de janela."], ["Simão", "Plantava cevada num pedaço de chão que não era dele."], ["Joana", "Cantava desafinado e sabia."], ["Tomé", "Nunca devolveu a enxada do vizinho. Ia devolver."], ["Marília", "Tinha três filhos e um banco só dela na praça."]],
  },
  warrior: {
    rotina: ["Ninguém passa sem motivo.", "Quem rende a guarda?", "Tudo quieto. Tudo quieto."],
    nota: ["Alto! Diz ao que vens!", "Volta para cima!"], fogo: "Apaga! É ordem!", luz: "A troca... chegou?", joelho: "Perdi a senha.",
    gente: [["Brás", "Dormia em pé e ninguém da ronda contou."], ["Lopo", "Deu a capa a um menino na última noite."], ["Mem", "Sabia o nome de todos que entravam."], ["Garcia", "Queria ser padeiro."]],
  },
  rogue: {
    rotina: ["O fio acaba aqui.", "Esquerda. Depois esquerda.", "Já passei por esta pedra."],
    nota: ["Um atalho novo.", "Quem te mostrou o caminho?"], fogo: "O novelo não!", luz: "Dá para ver o mapa.", joelho: "Eu sabia voltar. Eu sabia.",
    gente: [["Nico", "Desenhava as salas de memória, com os olhos fechados."], ["Íria", "Achou a cisterna e não quis que levasse o nome dela."], ["Gil", "Amarrou o fio na porta para que o irmão o encontrasse."]],
  },
  heavy: {
    rotina: ["Atrás de mim. Fica atrás de mim.", "Até a metade. Só até a metade.", "O escudo não pesa. Não pesa."],
    nota: ["Outra. Mandaram outra.", "Daqui não passas sozinha."], fogo: "O escudo aguenta.", luz: "Ela ainda está acesa?", joelho: "Eu devia ter descido o resto.",
    gente: [["Álvaro", "Levou três portadoras à metade. Lembrava a cor dos três mantos."], ["Urraca", "Pediu para ir até o fim. Disseram que não era o lugar dela."], ["Fernão", "Voltava sempre calado e lavava as mãos."]],
  },
  antigo: {
    rotina: ["Antes do frio havia verão.", "A guerra acabou?", "Pesa. Tudo pesa."],
    nota: ["Que rei te manda?", "Ainda há guerra, então."], fogo: "Já ardi antes.", luz: "Verão.", joelho: "Faz tanto tempo que ninguém pergunta.",
    gente: [["Teodomiro", "Lutou por uma ponte que já não existe."], ["Gonda", "Enterrou a espada e plantou uma pereira em cima."], ["Ataúlfo", "Contava aos netos como era suar."]],
  },
  sentinela: {
    rotina: ["Jurei. Jurei. Jurei.", "A Brasa não fica sozinha."],
    nota: ["Ninguém toca no fogo.", "O juramento vale."], fogo: "Que me queime. Eu fico.", luz: "Está segura. Está segura.", joelho: "O juramento... a quem foi?",
    gente: [["Leonor", "Jurou aos quinze anos, sem saber que era para sempre."], ["Duarte Velho", "Guardou a porta de costas para o fogo, para não querer ficar."]],
  },
  demonio: {
    rotina: ["Mais uma pá. Mais uma.", "Não deixa apagar.", "Tosse e segue. Tosse e segue."],
    nota: ["Tu apagaste?", "Dá cá esse fogo!"], fogo: "Isso. Mais lenha.", luz: "Agora sim. Agora arde.", joelho: "Deixa eu ver se pegou.",
    gente: [["Zeca", "Assobiava para saber se ainda tinha fôlego."], ["Bastião", "Levava carvão escondido para a casa da irmã."], ["Rosa Preta", "Diziam que o fogo a obedecia. Ela dizia que só prestava atenção."]],
  },
  brutamonte: {
    rotina: ["Cabe mais um.", "Devagar no degrau.", "Este era leve."],
    nota: ["Deita. Eu te levo.", "Mais um para as costas."], fogo: "Não deixa cair. Não deixa cair.", luz: "Posso pôr no chão?", joelho: "Quem me leva a mim?",
    gente: [["Tonho", "Pedia desculpa a cada um antes de levantar."], ["Matilde", "Carregou o próprio pai e não contou a ninguém."], ["Bento Grande", "Forrava o ombro com lã para não os machucar."]],
  },
  espreitador: {
    rotina: ["Recado para a cozinha.", "Corre. Entrega. Corre.", "Era para antes de ontem."],
    nota: ["Tenho um recado!", "Não me atrases!"], fogo: "O recado! Vai queimar!", luz: "Já posso parar?", joelho: "Esqueci para quem era.",
    gente: [["Lina", "Nunca abriu um recado. Um só. Era para ela."], ["Aninha dos Pés", "Correu descalça a vida toda e achava graça de sapato."], ["Catarina", "Inventava boas notícias quando as de verdade eram ruins."]],
  },
  conjurador: {
    rotina: ["Um pouco. Só mais um pouco.", "Escuta. Escuta a gente.", "Eu peço por todos."],
    nota: ["Ela respondeu! Ela respondeu!", "Foste tu que eu chamei?"], fogo: "Obrigado. Obrigado.", luz: "Era só isto que eu pedia.", joelho: "Pedi por todos e esqueci de mim.",
    gente: [["Eufrásia", "Sabia o nome de cada casa sem lenha."], ["Inocêncio", "Começou a pedir pela mulher. Continuou depois dela."], ["Vera", "Não acreditava. Pedia assim mesmo, por educação."]],
  },
  arqueiro: {
    rotina: ["Doze luzes. Onze.", "Aquela casa apagou.", "Conta outra vez."],
    nota: ["Luz! Luz em baixo!", "Uma a mais. Tem uma a mais."], fogo: "Doze. Treze. Catorze!", luz: "Uma. Pelo menos uma.", joelho: "Perdi a conta.",
    gente: [["Pero", "Sabia de quem era cada janela."], ["Sancha", "Acendia a dela mais cedo, para ele ter o que contar."], ["Martim", "Contou até zero e ficou no posto."]],
  },
});

/** De quantos em quantos nomes devolvidos a Acendedora ganha um ponto de atributo. */
export const NOMES_POR_PONTO = 5;
