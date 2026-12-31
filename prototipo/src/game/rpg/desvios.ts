import { narrar } from "../content/narrativa";
import type { Grupo } from "../content/descida";
import type { MissaoId } from "./missoes";

/**
 * CAMADA JOGO (Brasa). RPG: SALAS ESQUECIDAS. Cinco câmaras ao lado da descida, abertas pelos
 * Lembrados. Não contam como andar: entra-se pela antessala, e o alçapão devolve a ela. Cada uma tem
 * planta, luz, cenografia (`scenes/crypt/cenas.ts`) e formação próprias. Só dados.
 */
export interface Desvio {
  id: MissaoId;
  andar: number;
  nome: string;
  /** Lido ao entrar. */
  eco: string;
  kind: "guarda" | "salao" | "cisterna" | "santuario";
  planta: { halfX: number; halfZ: number; pilares: "nenhum" | "borda" | "colunata" | "floresta" };
  /** Tema-base (índice em FLOOR_THEMES) e o que muda nele. */
  tema: { base: number; pedra: string; neblina: string; ambiente: string; intensidade: number; poca: string; particulas: "poeira" | "cinza" | "cal" | "brasas" | "nevoa" };
  formacao: Grupo[];
}

export const DESVIOS: Desvio[] = narrar([
  {
    id: "arquivo", andar: 1, nome: "O Arquivo", eco: "Copistas curvados sobre folhas em branco. Ainda escrevem.",
    kind: "salao", planta: { halfX: 12, halfZ: 12, pilares: "nenhum" },
    tema: { base: 1, pedra: "#b9a789", neblina: "#241d16", ambiente: "#a8967c", intensidade: 0.3, poca: "#ffbf70", particulas: "poeira" },
    formacao: [
      { id: "g1", quando: { tipo: "entrar" }, mortos: ["minion", "minion"] },
      { id: "g2", quando: { tipo: "apos", grupo: "g1", atrasoSec: 1.2 }, mortos: ["conjurador", "minion"], de: "norte", onda: 2 },
    ],
  },
  {
    id: "cozinha", andar: 2, nome: "A Cozinha Grande", eco: "Uma fila de gente com o prato na mão. Ninguém serviu.",
    kind: "guarda", planta: { halfX: 18, halfZ: 12, pilares: "borda" },
    tema: { base: 0, pedra: "#c9ab88", neblina: "#2a1d14", ambiente: "#b0977c", intensidade: 0.32, poca: "#ff9a40", particulas: "cinza" },
    formacao: [
      { id: "g1", quando: { tipo: "entrar" }, mortos: ["minion", "minion", "minion"] },
      { id: "g2", quando: { tipo: "apos", grupo: "g1", atrasoSec: 1.2 }, mortos: ["demonio", "rogue", "minion", "minion"], de: "leste", onda: 2 },
    ],
  },
  {
    id: "pedreira", andar: 3, nome: "A Pedreira dos Nomes", eco: "Pedra cortada, pedra por cortar. Uma ficou em branco.",
    kind: "cisterna", planta: { halfX: 12, halfZ: 18, pilares: "colunata" },
    tema: { base: 4, pedra: "#cfcac0", neblina: "#23262e", ambiente: "#9aa3b4", intensidade: 0.32, poca: "#ffc98a", particulas: "cal" },
    formacao: [
      { id: "g1", quando: { tipo: "entrar" }, mortos: ["antigo", "minion"] },
      { id: "g2", quando: { tipo: "apos", grupo: "g1", atrasoSec: 1.5 }, mortos: ["antigo", "warrior", "minion", "minion"], de: "norte", deitado: true, onda: 2 },
    ],
  },
  {
    id: "dormitorio", andar: 4, nome: "O Dormitório dos Pequenos", eco: "Camas pequenas, bem feitas. Alguém canta baixo e para quando entras.",
    kind: "santuario", planta: { halfX: 18, halfZ: 12, pilares: "nenhum" },
    tema: { base: 4, pedra: "#a9b0c6", neblina: "#171c2c", ambiente: "#8390b8", intensidade: 0.28, poca: "#ffd9a0", particulas: "nevoa" },
    // Ninguém ataca até a manta ser tocada: as amas acordam para proteger as camas.
    formacao: [
      { id: "g1", quando: { tipo: "estilha" }, mortos: ["conjurador", "espreitador"], de: "norte" },
      { id: "g2", quando: { tipo: "estilha" }, mortos: ["heavy", "rogue"], de: "sul" },
    ],
  },
  {
    id: "lanternas", andar: 5, nome: "O Cofre das Lanternas", eco: "Quarenta lanternas em fila. Trinta e nove apagadas.",
    kind: "cisterna", planta: { halfX: 12, halfZ: 18, pilares: "nenhum" },
    tema: { base: 5, pedra: "#c08e6e", neblina: "#2a1810", ambiente: "#b08a6a", intensidade: 0.3, poca: "#ffb050", particulas: "brasas" },
    formacao: [
      { id: "g1", quando: { tipo: "entrar" }, mortos: ["heavy", "arqueiro"] },
      { id: "g2", quando: { tipo: "apos", grupo: "g1", atrasoSec: 1.5 }, mortos: ["antigo", "espreitador", "warrior"], de: "norte", onda: 2 },
    ],
  },
]);

export const desvio = (id: MissaoId): Desvio => DESVIOS.find((d) => d.id === id)!;
