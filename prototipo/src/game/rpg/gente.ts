import { narrar } from "../content/narrativa";
import type { Ficha } from "./ficha";
import type { MissaoId } from "./missoes";
import { NOMEADOS } from "./bestiario";

/**
 * CAMADA JOGO (Brasa). RPG: OS LEMBRADOS. Quando Marta desceu, fez o que nenhuma outra fez: em cada
 * braseiro que acendeu, perguntou o nome de um morto e deixou com ele um pedaço da fagulha. Esses
 * mortos guardaram o nome e não atacam. Foi por isso que ela voltou gasta demais.
 * Aqui vivem as conversas: nós de fala com opções. Uma opção pode levar a outro nó (`vai`), fazer algo
 * (`acao`) e só aparecer sob condição (`se`). Só dados e condições puras sobre a `Ficha`.
 */
export type Acao =
  | { t: "aceitar" | "ir" | "descansa" | "lembra"; m: MissaoId }
  | { t: "marca"; id: string };

export interface Opcao {
  texto: string;
  /** Próximo nó; ausente = encerra a conversa. */
  vai?: string;
  acao?: Acao;
  se?: (f: Ficha) => boolean;
  /** Consequência mostrada sob a opção, quando a escolha pesa. */
  peso?: string;
}

export interface No {
  fala: string[];
  opcoes: Opcao[];
}

export interface Lembrado {
  id: string;
  andar: number;
  nome: string;
  titulo: string;
  /** Corpo em `models/personagens/`. */
  modelo: "morto_aldeao" | "morto_conjurador" | "morto_guerreiro" | "morto_ladino";
  tinta: string;
  altura: number;
  inicio: (f: Ficha) => string;
  /** Não está mais na antessala (descansou). */
  partiu: (f: Ficha) => boolean;
  nos: Record<string, No>;
}

const SAIR: Opcao = { texto: "Preciso descer." };

/** Monta o Lembrado de uma missão: o começo depende da etapa. */
function comMissao(m: MissaoId, d: Omit<Lembrado, "inicio" | "partiu" | "nos"> & {
  chegada: string[]; quem: string[]; pedido: string[]; aceito: string[]; volta: string[]; achou: string[];
  descansa: string[]; lembra: string[]; depois: string[]; extra?: { pergunta: string; fala: string[] };
}): Lembrado {
  const extra: Opcao[] = d.extra ? [{ texto: d.extra.pergunta, vai: "extra" }] : [];
  return {
    id: d.id, andar: d.andar, nome: d.nome, titulo: d.titulo, modelo: d.modelo, tinta: d.tinta, altura: d.altura,
    partiu: (f) => f.missao(m).fim === "descansa",
    inicio: (f) => {
      const e = f.missao(m);
      return e.etapa === 0 ? "chegada" : e.etapa === 1 ? "volta" : e.etapa === 2 ? "achou" : "depois";
    },
    nos: {
      chegada: { fala: d.chegada, opcoes: [{ texto: "Quem é você?", vai: "quem" }, { texto: "Do que você precisa?", vai: "pedido" }, SAIR] },
      quem: { fala: d.quem, opcoes: [...extra, { texto: "Do que você precisa?", vai: "pedido" }, SAIR] },
      extra: { fala: d.extra?.fala ?? [], opcoes: [{ texto: "Do que você precisa?", vai: "pedido", se: (f) => f.missao(m).etapa === 0 }, SAIR] },
      pedido: { fala: d.pedido, opcoes: [{ texto: "Eu busco.", vai: "aceito", acao: { t: "aceitar", m } }, { texto: "Agora não." }] },
      aceito: { fala: d.aceito, opcoes: [{ texto: "Abre a passagem.", acao: { t: "ir", m } }, { texto: "Volto quando estiver pronta." }] },
      volta: { fala: d.volta, opcoes: [{ texto: "Abre a passagem.", acao: { t: "ir", m } }, ...extra, { texto: "Ainda não." }] },
      achou: {
        fala: d.achou,
        opcoes: [
          { texto: "Descansa. Você já fez a sua parte.", vai: "descansa", acao: { t: "descansa", m }, peso: "A força dessa pessoa passa para ti: 3 pontos de atributo." },
          { texto: "Fica. Preciso de quem ajude a carregar o fogo.", vai: "lembra", acao: { t: "lembra", m }, peso: "1 ponto de atributo, e uma mão a mais no fundo do poço." },
          { texto: "Me deixa pensar." },
        ],
      },
      descansa: { fala: d.descansa, opcoes: [{ texto: "Dorme bem." }] },
      lembra: { fala: d.lembra, opcoes: [{ texto: "Obrigada." }] },
      depois: { fala: d.depois, opcoes: [...extra, SAIR] },
    },
  };
}

export const LEMBRADOS: Lembrado[] = narrar([
  {
    id: "nuno", andar: 0, nome: "Nuno", titulo: "o porteiro", modelo: "morto_aldeao", tinta: "#e2b48c", altura: 1.74,
    partiu: () => false,
    inicio: (f) => (f.marcas.has("nuno:visto") ? (f.nomes.size >= NOMEADOS.length ? "todos" : "volta") : "chegada"),
    nos: {
      chegada: {
        fala: ["Calma, menina. Eu estou morto, mas estou bem.", "Nuno. Porteiro. Sessenta anos abrindo e fechando essa porta aí. Faz tempo que só fecho."],
        opcoes: [{ texto: "Por que você não me ataca?", vai: "porque" }, { texto: "Você conheceu Marta?", vai: "marta" }],
      },
      porque: {
        fala: ["Porque eu sei o meu nome. É só isso.", "Os outros também eram gente boa. O frio entra e a primeira coisa que ele leva é o nome. Sem nome, a pessoa vira só o que estava fazendo quando dormiu."],
        opcoes: [{ texto: "Dá para devolver?", vai: "devolver" }, { texto: "Você conheceu Marta?", vai: "marta" }],
      },
      devolver: {
        fala: ["Dá. Alguns têm o nome escrito em algum lugar, ou alguém que ainda lembra. Quando a luz for apagando, tu chamas pelo nome. Eles ouvem.", "Tem um por câmara que eu sei. Duarte está logo aí na frente. Rui, Inês, Aldo, Berta mais embaixo. E Vésper. Chama por eles."],
        opcoes: [{ texto: "Eu chamo.", vai: "carta", acao: { t: "marca", id: "nuno:visto" } }],
      },
      marta: {
        fala: ["Se conheci? Fui eu que abri para ela.", "As outras desciam correndo. Marta parava. Em cada braseiro sentava com um de nós e perguntava o nome, e deixava um pedacinho da fagulha dela para a gente não esquecer. Quando subiu, mal parava em pé."],
        opcoes: [{ texto: "Ela nunca me contou isso.", vai: "carta", acao: { t: "marca", id: "nuno:visto" } }],
      },
      carta: {
        fala: ["Ela mandou uma carta, um tempo atrás. Desceu amarrada numa corda. É para ti, mas com um recado: “só no Limiar”.", "Então guarda. E acende o braseiro antes de ir, que com luz a gente conversa melhor."],
        opcoes: [{ texto: "Guardar a carta.", acao: { t: "marca", id: "carta" } }],
      },
      volta: {
        fala: ["Ainda por aqui? A porta é aquela. Ela pesa, mas abre.", "Chama eles pelo nome. Não custa nada, e é tudo o que falta."],
        opcoes: [{ texto: "Por que você não me ataca?", vai: "porque" }, SAIR],
      },
      todos: {
        fala: ["Ouvi daqui. Os seis.", "Sessenta anos na porta e nunca tinha visto a casa ficar tão quieta. Obrigado, menina."],
        opcoes: [{ texto: "Falta uma." }],
      },
    },
  },
  comMissao("arquivo", {
    id: "odete", andar: 1, nome: "Odete", titulo: "a escrivã", modelo: "morto_conjurador", tinta: "#d9b896", altura: 1.68,
    chegada: ["Não encosta na mesa. A tinta ainda está molhada.", "Está molhada há trinta anos. É o frio. Nada seca aqui embaixo."],
    quem: ["Odete. Eu escrevia o livro das portadoras. Nome, dia em que desceu, dia em que voltou. A terceira coluna quase não foi usada."],
    extra: { pergunta: "Quem pediu o livro?", fala: ["A Ordem. Diziam que era para honrar.", "Um dia percebi que já deixavam a linha seguinte pautada antes da última descer. Aí entendi para que servia."] },
    pedido: ["Eu arranquei uma página. A primeira. Mandaram raspar o nome que estava lá, e eu raspei, e depois não dormi.", "Escondi no Arquivo, atrás das estantes. Lê antes que a tinta suma. Alguém vivo tem de ter lido."],
    aceito: ["A passagem é por trás da estante. Os copistas ainda estão lá, e não gostam de barulho."],
    volta: ["O Arquivo continua no mesmo lugar. A página também, eu espero."],
    achou: ["Leste? Está raspado, eu sei. Fui eu.", "Mas a nota ficou. Eu deixei a nota. “Nascida ao clarear do dia.” Foi o que consegui salvar dela.", "Agora podes me mandar dormir, se quiseres. Ou me dá serviço."],
    descansa: ["Então fecha o livro para mim. Assim. Devagar, que a tinta..."],
    lembra: ["Fico. Mas desta vez eu escrevo todos. Os que desceram, os que esperaram, os que fizeram a sopa. Todos."],
    depois: ["Setecentos e doze nomes até agora. Tua letra de despedida é a próxima, então faz o favor de voltar para eu não precisar dela."],
  }),
  comMissao("cozinha", {
    id: "lia", andar: 2, nome: "Lia", titulo: "a cozinheira", modelo: "morto_aldeao", tinta: "#e6bfa0", altura: 1.66,
    chegada: ["Tu estás magra.", "Marta também era. Todas vocês são. Ninguém desce de barriga cheia, já reparaste?"],
    quem: ["Lia. Cozinhava para a Ordem, para a guarda, para quem aparecesse. Também fazia os unguentos, que é a mesma coisa, só que não se come."],
    extra: { pergunta: "Como foi a noite em que a luz recuou?", fala: ["Eu estava com a panela no fogo. A chama ficou baixinha, baixinha. Pensei: é a lenha. Virei para pegar mais.", "Quando voltei a virar, tinha passado muito tempo."] },
    pedido: ["Deixei minha colher lá. Na Cozinha Grande. Parece bobagem, mas eu não sei ficar com a mão vazia.", "E tem gente lá ainda, na fila, com o prato na mão. Isso me dói mais do que a colher."],
    aceito: ["É pela despensa. Cuidado com o chão, que eu nunca terminei de lavar."],
    volta: ["Ainda sem colher. Não faz mal, eu espero. Esperar eu sei."],
    achou: ["É ela. Olha o cabo, a queimadura é minha.", "Viste o rol na parede? Eu anotava do que cada um gostava. A primeira da lista eu nem conheci, foi minha bisavó que escreveu. Al-alguma-coisa. Sem sal.", "Eles pararam de esperar na fila, não pararam? Então a cozinha pode fechar. Se tu disseres que pode."],
    descansa: ["Então apaga o fogão para mim. Não, deixa. Deixa que esse eu apago."],
    lembra: ["Ajudar com fogo? Minha filha, eu dividi um pão para quarenta. Fogo é mais fácil: não acaba quando se reparte."],
    depois: ["Come alguma coisa antes de descer. Não tem nada, mas o conselho é bom."],
  }),
  comMissao("pedreira", {
    id: "caetano", andar: 3, nome: "Caetano", titulo: "o gravador", modelo: "morto_guerreiro", tinta: "#cdbba6", altura: 1.82,
    chegada: ["Passa a mão na parede. Isso. Cada risco desses é alguém.", "Eu gravei todos. Quatro mil e nove. Falta um, e é o que me mantém em pé."],
    quem: ["Caetano. Gravador. Meu pai gravava, minha avó gravava. Nesta sala tem três gerações de letra feia."],
    extra: { pergunta: "Por que os nomes ficam aqui embaixo?", fala: ["Porque a Brasa aquece a pedra, e a gente achava que o nome quente demorava mais a sumir.", "A gente estava certo, aliás. Só esqueceu que a Brasa também cansa."] },
    pedido: ["Tem uma lápide em branco na Pedreira. Encomenda antiga, mais velha que eu. Trouxeram a pedra e não trouxeram o nome.", "Larguei o cinzel lá, de raiva. Traz. E olha bem para a pedra. Quem encomendou deixou marcas."],
    aceito: ["É por baixo da escada. Os Antigos dormem por lá. Dormiam."],
    volta: ["A pedra continua em branco. Eu continuo acordado. Uma coisa puxa a outra."],
    achou: ["Meu cinzel. E então, viste as marcas de carvão?", "Quatro letras, a primeira igual à última. Eu olhei para isso a vida inteira e nunca tive coragem de chutar.", "Se um dia tu souberes, grava por mim. Ou me diz, e gravo eu."],
    descansa: ["Minha pedra já está pronta. Fiz faz tempo, num dia de pouco serviço. Ficou boa."],
    lembra: ["Fico. Quero ver esse nome escrito. E mão de pedreiro aguenta calor, podes confiar."],
    depois: ["Deixei o espaço na parede. Do tamanho certo. Quando souberes, desce tranquila que eu gravo."],
  }),
  comMissao("dormitorio", {
    id: "guida", andar: 4, nome: "Guida", titulo: "a amortalhadora", modelo: "morto_conjurador", tinta: "#c9b3b0", altura: 1.7,
    chegada: ["Fala baixo, por favor. Costume meu.", "Eu lavava e vestia os que chegavam. Todos os que te atacaram passaram pelas minhas mãos. Eu penteei o cabelo deles."],
    quem: ["Guida. De dia eu amortalhava. De noite cuidava das crianças que sobravam. Era o mesmo trabalho, só mudava o tamanho do pano."],
    extra: { pergunta: "Eles sofrem?", fala: ["Os que tu derrubas? Não. Tu devolves o sono deles. Eu vi o rosto do primeiro que Marta deitou. Era alívio.", "Quem sofre é quem está de pé."] },
    pedido: ["Tem um dormitório mais adiante. Dos pequenos. Na noite do frio eu apaguei a vela e disse que voltava já.", "Eu não voltei já. Vê se eles ainda dormem. Só isso. Vê para mim, que eu não consigo."],
    aceito: ["É a porta baixa. Se ouvires cantar, não te assustes."],
    volta: ["Ainda não foste. Está bem. Eu também demorei."],
    achou: ["Vazias? Arrumadas?", "Então alguém os levou. Alguém dobrou os lençóis. Quem está fugindo não dobra lençol.", "Essa manta. Eu cantava essa cantiga e nunca pensei no nome que tinha dentro. Vinha de antes de mim. Dorme, Alva, dorme."],
    descansa: ["Eles saíram. Alguém os levou para cima. Então eu posso deitar também."],
    lembra: ["Eu fico. Passei a vida cobrindo os outros para não esfriarem. Isso que tu pedes eu já sei fazer."],
    depois: ["Vai devagar. E se cansares, volta e senta. Ninguém aqui te apressa."],
  }),
  comMissao("lanternas", {
    id: "vasco", andar: 5, nome: "Vasco", titulo: "o lanterneiro", modelo: "morto_ladino", tinta: "#d8b48a", altura: 1.76,
    chegada: ["Quarenta e uma. Tu és a quarenta e uma.", "Fiz a tua faz dezoito anos. Marta mandou dizer que tinha achado uma menina na boca do poço com uma faísca no peito. Eu comecei no mesmo dia."],
    quem: ["Vasco. Lanterneiro da Casa. Uma lanterna para cada uma que descia. Elas voltavam para mim depois. As lanternas, não elas."],
    extra: { pergunta: "Vésper foi a quarenta?", fala: ["Trinta e nove. Marta foi a quarenta.", "Vésper chegou até ali em cima e entendeu a conta. Quis voltar para avisar. O frio fechou a escada, e ela ficou segurando a porta por dentro. Dizem que falhou. Eu digo que segurou."] },
    pedido: ["A primeira lanterna está no Cofre, no fundo da fila. Eu a poli a vida toda e nunca soube de quem era.", "Traz para mim. Antes de tu desceres, eu queria saber de quem foi a primeira."],
    aceito: ["O Cofre fica atrás da forja. Os guardas dela ainda contam as lanternas. Se faltar uma, eles notam."],
    volta: ["Ela continua lá. Morna. Quarenta e uma gerações, e morna."],
    achou: ["Morna. Está sentindo? Agora vira. No fundo, por dentro do vidro.", "A, L, V, A. Com a unha. Ela escreveu para não esquecer, e depois esqueceu até onde tinha escrito.", "Tu vais dizer a ela, não vais?"],
    descansa: ["Então leva a tua. É boa, a quarenta e um. É a melhor que eu fiz. Vou soprar a minha."],
    lembra: ["Fico. Se é para dividir o fogo, vais precisar de lanterna para muita gente. Pequena. Cabe na mão."],
    depois: ["Já fiz trinta. Pequenas, olha. Uma por pessoa. Se der certo, ninguém mais precisa carregar tudo."],
  }),
]);

const POR_ID = new Map(LEMBRADOS.map((l) => [l.id, l]));
export const lembrado = (id: string): Lembrado | undefined => POR_ID.get(id);
/** Quem está na antessala do andar (null se ninguém, ou se já descansou). */
export function lembradoDoAndar(andar: number, f: Ficha): Lembrado | null {
  const l = LEMBRADOS.find((x) => x.andar === andar);
  return l && !l.partiu(f) ? l : null;
}

/** Opções visíveis de um nó para esta ficha. */
export const opcoesDe = (no: No, f: Ficha): Opcao[] => no.opcoes.filter((o) => !o.se || o.se(f));

/** A carta de Marta: abre sozinha ao chegar ao Limiar (A7), se Nuno a entregou. */
export const CARTA_DE_MARTA: string[] = narrar([
  "Cinza,",
  "Se estás lendo, chegaste mais longe do que Vésper e tão longe quanto eu.",
  "Eu não voltei porque era forte. Voltei porque não sobrou fagulha para ficar. Deixei um pedaço com cada um que me disse o nome, e quando cheguei à grade e vi quem estava lá embaixo, eu não tinha mais nada para dar. Tive vergonha por vinte anos.",
  "Depois te achei na boca do poço, com uma faísca no peito que ninguém acendeu. Pensei muito sobre isso. Acho que era a minha. Acho que o que a gente divide volta por outro caminho.",
  "Vão te dizer que é uma vida por geração. É o que está escrito. Mas quem escreveu estava com medo.",
  "Não fiques lá por mim. Eu já estou velha, e está menos frio do que eu dizia.",
  "Pergunta o nome dela.",
  "Marta",
]);
