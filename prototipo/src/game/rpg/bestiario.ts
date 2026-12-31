import { narrar } from "../content/narrativa";
import type { SkeletonKind } from "../actors/enemies/skeleton";

/**
 * CAMADA JOGO (Brasa). RPG: BESTIÁRIO e os MORTOS COM NOME. Todos os inimigos são gente do reino
 * (canon, narrativa-e-historia §0): foram deitados perto da Brasa com cuidado, e acordam porque a luz
 * recuou e o frio lhes tirou o nome. Cada tipo é um ofício; o corpo e o jeito de lutar saem dele.
 * Só dados: os números de combate continuam em `skeleton.ts`.
 */
export interface Verbete {
  nome: string;
  quem: string;
  /** Lido de cara. */
  historia: string;
  /** Lido depois de `REVELA` vitórias: como lutar. */
  dica: string;
}

export const REVELA = 3;

export const BESTIARIO: Record<SkeletonKind, Verbete> = narrar({
  minion: { nome: "Manso", quem: "Gente do povo",
    historia: "Lavradores, tecelões, avós. Foram os primeiros a acordar porque estavam mais perto da porta. Arrastam os pés como quem procura o chinelo no escuro.",
    dica: "Cai rápido. Só é perigoso em grupo: não deixes dois te cercarem." },
  warrior: { nome: "Guarda da Boca", quem: "A ronda que ficou",
    historia: "Guardavam a entrada do poço para que ninguém descesse sem necessidade. Ainda cumprem a ordem. Só não lembram quem a deu.",
    dica: "Ergue o braço antes de bater. Dá para aparar." },
  rogue: { nome: "Batedor", quem: "Os que iam na frente",
    historia: "Mapeavam as salas com um novelo amarrado na cintura. Muitos foram enterrados com ele.",
    dica: "Rápido e fraco. Um golpe na antecipação o interrompe." },
  heavy: { nome: "Escudo da Ordem", quem: "Guarda das Acendedoras",
    historia: "Desciam até a metade com cada portadora e voltavam sozinhos. Nenhum aguentou fazer isso mais de três vezes.",
    dica: "O escudo segura golpe leve de frente. Usa o golpe pesado ou o fogo." },
  antigo: { nome: "Antigo", quem: "Os primeiros enterrados",
    historia: "Deitados antes de haver Ordem, com a couraça que usaram nas guerras de antes do frio. Dormiram tanto que esqueceram que eram gente.",
    dica: "Golpe pesado e lento. Esquiva para o lado e bate nas costas." },
  sentinela: { nome: "Sentinela", quem: "A guarda do fundo",
    historia: "Juraram não deixar nenhuma portadora sozinha com a Brasa. O juramento sobreviveu a eles.",
    dica: "Quando brilha em vermelho, não bloqueies. Esquiva e castiga a recuperação." },
  demonio: { nome: "Carvoeiro", quem: "Quem alimentava as fornalhas",
    historia: "Carregavam o carvão que aquecia as casas longe da boca. Morreram cedo, de pulmão, e a cinza nunca saiu da pele. Ainda têm brasa nas costas.",
    dica: "Não dá folga. Recua um passo, deixa o golpe passar e responde." },
  brutamonte: { nome: "Carregador", quem: "Quem descia os mortos",
    historia: "Levavam os corpos nas costas, escada abaixo, um de cada vez. Têm o tamanho do que carregaram. Continuam com a última carga.",
    dica: "Lento e muito forte. O golpe vermelho atravessa a guarda. Fica nas costas dele." },
  espreitador: { nome: "Mensageira", quem: "Quem corria entre as salas",
    historia: "Levavam recado de uma câmara a outra no escuro, de cor. Batem e fogem porque foi assim que viveram: chegar, entregar, sumir.",
    dica: "Bate e recua. Não persigas: espera ela voltar." },
  conjurador: { nome: "Rezador da Chama", quem: "Quem pedia calor",
    historia: "Quando a Brasa enfraqueceu, passaram a pedir a ela em voz alta. Ela respondeu um pouco. Foi pior.",
    dica: "Apara a bola de fogo na hora certa e ela volta para quem lançou." },
  arqueiro: { nome: "Vigia", quem: "Olhos da muralha",
    historia: "Contavam as luzes das casas toda noite, do alto do muro. Quando a última apagou, continuaram contando.",
    dica: "Usa os pilares. De perto, quase não se defende." },
});

/** Morto com nome: um por câmara. Mais forte, fala ao acordar e ao cair, e deixa a peça que foi dele. */
export interface Nomeado {
  id: string;
  andar: number;
  kind: SkeletonKind;
  nome: string;
  titulo: string;
  /** Ao acordar. */
  acorda: string;
  /** Ao ouvir o próprio nome. */
  cai: string;
  item: string;
  vida: number; // multiplicador
  dano: number;
  escala: number;
}

export const NOMEADOS: Nomeado[] = narrar([
  { id: "duarte", andar: 0, kind: "minion", nome: "Duarte", titulo: "o da última ronda", vida: 2.2, dano: 1.1, escala: 1.08, item: "fio_da_ronda",
    acorda: "Quem vem lá? Já é a troca? Já é a troca?", cai: "Duarte. Isso. Então alguém veio me render." },
  { id: "rui", andar: 1, kind: "demonio", nome: "Rui", titulo: "mestre carvoeiro", vida: 1.6, dano: 1.1, escala: 1.08, item: "avental_de_carvao",
    acorda: "Tá frio aqui. Quem deixou apagar? Quem deixou?", cai: "Rui... é, era eu. Deixa que eu durmo. Olha o fogo por mim." },
  { id: "ines", andar: 2, kind: "arqueiro", nome: "Inês", titulo: "dos sinos d'água", vida: 2.0, dano: 1.15, escala: 1.08, item: "sino_dagua",
    acorda: "Três toques. Eu toquei três. Ninguém correu.", cai: "Três era para fugir. Eu ia explicar no dia seguinte." },
  { id: "aldo", andar: 3, kind: "conjurador", nome: "Aldo", titulo: "que contava as vidas", vida: 2.0, dano: 1.15, escala: 1.1, item: "selo_do_contador",
    acorda: "Uma por geração. A conta fecha. A conta sempre fecha.", cai: "Aldo. Escreve aí que eu contei errado. Escreve que uma já era demais." },
  { id: "berta", andar: 4, kind: "brutamonte", nome: "Berta", titulo: "a carregadora", vida: 1.4, dano: 1.05, escala: 1.0, item: "cintas_de_carga",
    acorda: "Mais uma. Põe nas costas. Cabe mais uma.", cai: "Berta. Posso pôr no chão, então? Posso?" },
  { id: "vesper", andar: 5, kind: "sentinela", nome: "Vésper", titulo: "a que voltou do meio", vida: 1.35, dano: 1.05, escala: 1.0, item: "lamina_de_vesper",
    acorda: "Volta. Eu voltei. Volta enquanto dá.", cai: "Vésper. Marta te mandou? Diz a ela que eu não fugi. Eu segurei a porta." },
]);

export const nomeadoDoAndar = (andar: number): Nomeado | undefined => NOMEADOS.find((n) => n.andar === andar);
