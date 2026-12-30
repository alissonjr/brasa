# Brasa RPG

Como a descida virou RPG: ficha, equipamento, missões, mortos com nome, salas esquecidas e finais.
Números e textos vivem nos dados em `prototipo/src/game/rpg/`; aqui ficam as regras e o porquê.

## 1. Tema: o nome é o calor `[NORMATIVO]`

O frio não mata primeiro, ele tira o nome. Todo inimigo é gente do reino que o esqueceu; vencer é
devolver o nome e deitar a pessoa de volta. Cada tipo de inimigo é um **ofício** (guarda, carvoeiro,
carregadora de mortos, vigia da muralha), e o jeito de lutar sai dele (`bestiario.ts`).

- **Mortos com nome:** um por câmara, da 1 à 6. Falam ao acordar e ao cair, e deixam a peça que era deles.
- **Lembrados:** seis mortos que não esqueceram, um por antessala, da 1 à 6 (Nuno, Odete, Lia, Caetano,
  Guida, Vasco). Na sétima está a carta de Marta.
- **A Primeira Acendedora** chamava-se **Alva**. O nome só é conhecido com 3 das 5 pistas; quem o sabe
  ganha outra fala no confronto.

## 2. Sistemas `[NORMATIVO]`

| Sistema | Regra | Dados |
|---|---|---|
| Nível | até 12; 2 pontos de atributo e talento por nível | `ficha.ts` |
| Atributos | Vigor, Fôlego, Força, Chama; teto 12 | `ficha.ts` |
| Talentos | Lâmina, Fogo e Contragolpe, 4 degraus; o 4º muda uma regra do combate | `talentos.ts` |
| Equipamento | lâmina, manto e relíquia; manto e lâmina aparecem no corpo | `itens.ts` |
| Dom | escolhido na criação, com bônus desde o primeiro golpe | `ficha.ts` |
| Missões | uma por Lembrado da 2ª à 6ª antessala | `missoes.ts` |

Descansar um Lembrado dá 3 pontos; pedir que ele fique dá 1 ponto e uma mão para o fim. O poder
imediato custa o final repartido.

## 3. Salas `[NORMATIVO]`

As sete câmaras têm formação e cenário próprios (`content/descida.ts`, `scenes/crypt/cenas.ts`). Na
quinta, a Vigília, ninguém ataca até a estilha ser tocada. As cinco salas esquecidas (`desvios.ts`:
Arquivo, Cozinha Grande, Pedreira dos Nomes, Dormitório dos Pequenos, Cofre das Lanternas) não contam
como andar: entra-se pela antessala e o alçapão devolve a ela.

## 4. Finais `[NORMATIVO]`

Depois que a Primeira cai, a escolha é feita diante da Brasa (`finais.ts`):

- **A que ficou** e **A que subiu:** sempre possíveis.
- **O fogo repartido:** exige saber o nome dela e ter três Lembrados acordados.

## 5. Interface `[DESIGN]`

Pedra, cinza e brasa. Laranja só no que está vivo: foco, ação principal, valor que muda. Dourado só em
metal e no que está em uso. Sem cantoneiras, losangos ou texto em gradiente. Uma escolha com mais de uma
opção nunca nasce selecionada, para que avançar a fala não decida por engano.

## 6. Limites conhecidos

- Nomes de interface existem em português e inglês; falas, itens, missões e bestiário só em português.
- O equilíbrio (vida, dano, experiência) foi calculado e testado por regra, não por muitas partidas.

## Aceite

- [x] `node tools/test_rpg.mjs` cobre nível, talentos, equipamento, missões, finais e save corrompido.
- [x] Um save anterior ao RPG abre como ficha de nível 1.
- [ ] Uma descida inteira jogada por uma pessoa, do começo a cada um dos finais.
