# Objetos vivos e mortos que ainda trabalham

Complementa [`rpg.md`](rpg.md). Dados em `prototipo/src/game/content/objetos.ts` e `rpg/vozes.ts`;
comportamento em `scenes/crypt/objetos.ts`, `actors/enemies/skeleton.ts` e `combat/combatDirector.ts`.

## Objetos `[NORMATIVO]`

| Objeto | Golpe leve | Golpe pesado | Fogo ou projétil | [R] |
|---|---|---|---|---|
| Barril | fura e derrama óleo | explode | explode; o óleo pega fogo | |
| Candeeiro | aceso, joga brasas à frente | idem | acende | acende |
| Caixote | desliza e fere quem acerta | desliza longe e quebra | para o projétil | |
| Estante, lápide, coluna, lenha, varal | tomba e esmaga | idem | | empurra |
| Baú, cesto, trouxa, gaveteiro, pote | abre | abre | | vasculha |
| Sino | toca | toca | | toca |
| Braseiro da câmara (com mortos de pé) | cospe brasas em arco, a cada 14 s | idem | | atiça: idem |
| Caldeirão da Cozinha (com mortos de pé) | derrama e escalda a faixa em frente | idem | | serve a sopa: cura, uma vez |
| Três camas do Dormitório | | | | olha embaixo do travesseiro |

- Explosão alcança outros barris, derruba móveis, acende candeeiros e também fere a heroína.
- Candeeiro aceso: os mortos em volta andam e atacam mais devagar.
- Sino: quem está distraído vai ver o que foi.
- As posições são pedidas em fração da sala e deslocadas até o chão livre, lendo os colisores da cena.

## Inimigos `[NORMATIVO]`

- **Rotina:** quem já está de pé ao entrar repete o ofício e murmura. Nota a heroína de frente a 7,5 m,
  de qualquer lado a 3,2 m, por barulho ou por um golpe perto. Golpe de surpresa causa 60% a mais.
- **Fogo:** queimar assusta e faz fugir. Carvoeiro, Rezador e Sentinela não têm medo.
- **Joelho:** com menos de um quarto da vida, o morto comum cai de joelhos uma vez, por 6 s. [F] executa
  (cura). Segurar [R] devolve o nome: ele diz quem foi e dorme. Dá mais experiência, e cada cinco nomes
  valem um ponto de atributo. Se ninguém decide, ele se ergue com parte da vida de volta.
- **Móveis:** os mortos contornam os obstáculos; se ficam presos num canto, atravessam por um instante.

## Combate da rodada 2 `[NORMATIVO]`

- **Mira:** o golpe, a guarda e a trava de alvo seguem a direção pedida no movimento (ou para onde ela já
  olha) e o morto mais perto. Nunca a câmera. Na guarda, a bola que vem tem preferência.
- **Turnos:** 1 atacante de perto por vez na câmara 1, 2 nas câmaras 2 e 3, 3 da 4 em diante. Os outros rondam.
- **Técnicas** (`actors/enemies/tecnicas.ts`): Guarda, Mensageira, Pesado e Sentinela investem numa faixa;
  Antigo e Carregador pisam num círculo; Vigia lança três de uma vez; Carvoeiro joga brasa que incendeia o
  chão, o óleo e os barris; Rezador reza e devolve ânimo aos feridos (interrompe-se com um golpe).
  Batedor e Mensageira às vezes saltam para trás quando ela arma o golpe.
- **Postura:** depois de cambalear, o morto aguenta 2,2 s sem cambalear de novo.
- **Primeira:** 950 de vida, mais 7% por nível acima do 7. Ao mudar de fase ruge (não se fere), fala e chama
  quem ainda a serve. De longe, salta sobre a marca no chão.
- **Estilha e alçapão:** encostar na frente do estrado colhe a estilha. Se o alçapão se abre debaixo dela, só
  leva quem tocar [R] ou sair e voltar.
- **Medida:** um jogador automático (reage a 20%, 55% e 85% dos golpes) percorre as sete câmaras. Alvo: o pior
  cai na câmara 6 ou 7, o médio termina com menos de 40% da vida em alguma delas.

## Perigos das câmaras (rodada 3)

O mural da antessala anunciava perigos que a câmara não tinha. Agora `scenes/crypt/perigos.ts` monta o que
`CamaraDef.perigos` lista. Todos avisam antes e todos ferem também os mortos.

| Perigo | Câmara | Aviso | O que faz |
|---|---|---|---|
| `chao_cede` | C3 | laje rachada; treme 0,95 s sob a heroína | cai e fere (22); mortos em volta levam 45; volta em 7 s. Quem cai é posto na beira |
| `colunas_moveis` | C4 | treme antes de partir | duas mós correm 4,6 m/s no trilho e param 2,1 s em cada ponta (24; mortos 40) |
| `grades_quentes` | C4 | acende por 1,6 s | sopra fogo a cada 7,5 s, pelo mesmo `incendiar()` dos barris |
| `fissura_quente` | C6 | círculo de 1,15 s | só atinge quem luta na metade de fora da sala (14), a cada 6 s |
| `arena_encolhe` | C7 | o anel fecha a 2,4 m/s | raio 13 na fase 2 e 10,5 na fase 3 (9 por 0,7 s fora). O centro anda para a Brasa: segurar [R] diante dela é sempre possível |

O lugar de cada peça é procurado entre os colisores da sala, e os objetos vivos se acomodam em volta.

`ui/dicas.ts` explica cada técnica e cada perigo em uma linha, uma vez por instalação, nunca duas juntas.
Durante a luta o jogo não oferece ler inscrições: [R] fica livre para a Brasa e para os gestos.

## Inglês

A história é escrita em português nos dados e traduzida na leitura: `content/narrativa.ts` embrulha cada
tabela e `content/narrativaEn.ts` guarda os pares. Ao mudar uma frase, mude a chave; `node
tools/test_narrativa.mjs` acusa texto sem par e par sobrando.
