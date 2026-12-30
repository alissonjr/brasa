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
