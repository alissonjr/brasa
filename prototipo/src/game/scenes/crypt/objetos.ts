import { Color3, Mesh, MeshBuilder, PhysicsAggregate, PhysicsShapeType, StandardMaterial, TransformNode, Vector3, VertexBuffer } from "@babylonjs/core";
import type { AbstractMesh, Scene } from "@babylonjs/core";
import { CellMaterial } from "@babylonjs/materials/cell";
import { createLightPool, getContactShadows, type ContactShadowHandle } from "@engine";
import type { CenarioReativo, CombatDirector } from "../../combat/combatDirector";
import type { EnemyBounds, Obstaculo } from "../../actors/enemies/skeleton";
import type { FormaFixa, FormaTomba, FormaVasculha, ObjetoDef } from "../../content/objetos";

/**
 * CAMADA JOGO (Brasa). OBJETOS VIVOS: o que responde à heroína numa sala. Independe da montagem da sala
 * (`cryptRoom.ts`): nasce depois dela, lê os colisores já existentes e se acomoda no chão livre.
 *
 *  - barril: óleo de lamparina. Golpe leve fura e derrama; golpe pesado, fogo ou projétil explode.
 *  - candeeiro: [R] ou fogo acende. Aceso, abranda os mortos em volta; golpeado, joga brasas à frente.
 *  - caixote: golpe faz deslizar, ferindo quem estiver no caminho; quebra se bater forte.
 *  - tomba: estante, lápide, coluna, lenha ou varal. Golpe ou [R] derruba para longe da heroína.
 *  - vasculha: baú, cesto, trouxa, gaveteiro, pote. [R] abre, conta algo e dá cinza ou cura.
 *  - sino: golpe ou [R] toca. Quem está distraído vai ver o que foi.
 *  - fixo: peça que a cena já montou. O braseiro cospe brasas, o caldeirão serve ou derrama, a cama guarda algo.
 */
export interface ObjetosHooks {
  combate: CombatDirector;
  /** Abriu algo: texto, cinza, primeira vez. */
  achou(o: ObjetoDef, i: number): void;
  som(qual: "madeira" | "pedra" | "fogo" | "explode" | "sino" | "abre" | "acende"): void;
}
export type Gesto = "acender" | "derrubar" | "vasculhar" | "tocar" | "aticar" | "servir" | "olhar";

const ACOES: Partial<Record<ObjetoDef["tipo"], Gesto>> = { candeeiro: "acender", tomba: "derrubar", vasculha: "vasculhar", sino: "tocar" };
const ACOES_FIXO: Record<FormaFixa, Gesto> = { braseiro: "aticar", caldeirao: "servir", cama: "olhar" };
const gestoDe = (d: ObjetoDef): Gesto | undefined => (d.tipo === "fixo" ? ACOES_FIXO[d.forma as FormaFixa] : ACOES[d.tipo]);
const BRASEIRO_ESPERA = 14; // segundos até o braseiro juntar brasa de novo
const LUZ_RAIO = 4.6;
const BASE = 0.4; // mesma conta do kit chapado de cryptRoom: a cor vai no vértice, dividida pela base

type Parte = [cor: string, forma: "caixa" | "cil", x: number, y: number, z: number, a: number, b: number, c: number, rx?: number, ry?: number, rz?: number];
const cx = (cor: string, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): Parte => [cor, "caixa", x, y, z, w, h, d, rx, ry, rz];
/** Cilindro: altura, diâmetro de cima, diâmetro de baixo. */
const cl = (cor: string, x: number, y: number, z: number, h: number, dt: number, db: number, rx = 0, ry = 0, rz = 0): Parte => [cor, "cil", x, y, z, h, dt, db, rx, ry, rz];

const M = { mad: "#5e4329", madE: "#41301f", madC: "#6d5237", ferro: "#4d5056", ferroC: "#73777d", pedra: "#5f5d5a", pedraC: "#6f6c67", pano: "#7d735f", couro: "#4d3626", corda: "#8a7650", oleo: "#1a1512", brasa: "#ff8a30", carvao: "#1f1c1b", papel: "#8e8369", verm: "#6e2c20", bronze: "#8f6d3a", verde: "#4c5a4b", azul: "#4d596b" };

let matCache: { scene: Scene; mat: CellMaterial } | null = null;
function material(scene: Scene): CellMaterial {
  if (matCache?.scene === scene) return matCache.mat;
  const m = new CellMaterial("objetos_vivos", scene);
  m.computeHighLevel = true;
  m.diffuseColor = new Color3(BASE, BASE, BASE);
  m.maxSimultaneousLights = 6;
  matCache = { scene, mat: m };
  return m;
}

/** Funde as peças numa malha só, com a cor no vértice. */
function montar(scene: Scene, nome: string, partes: Parte[], pai: TransformNode): Mesh {
  const ms = partes.map(([cor, forma, x, y, z, a, b, c, rx, ry, rz]) => {
    const m = forma === "caixa" ? MeshBuilder.CreateBox(nome, { width: a, height: b, depth: c }, scene) : MeshBuilder.CreateCylinder(nome, { height: a, diameterTop: b, diameterBottom: c, tessellation: 10 }, scene);
    m.position.set(x, y, z);
    m.rotation.set(rx ?? 0, ry ?? 0, rz ?? 0);
    const k = Color3.FromHexString(cor).scale(1 / BASE);
    const n = m.getTotalVertices();
    const cores = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) cores.set([k.r, k.g, k.b, 1], i * 4);
    m.setVerticesData(VertexBuffer.ColorKind, cores);
    return m;
  });
  const r = Mesh.MergeMeshes(ms, true, true)!;
  r.name = nome;
  r.convertToFlatShadedMesh();
  r.material = material(scene);
  r.isPickable = false;
  r.receiveShadows = true;
  r.parent = pai;
  return r;
}

const TOMBA: Record<FormaTomba, { h: number; w: number; d: number; dano: number; som: "madeira" | "pedra"; partes: Parte[] }> = {
  estante: { h: 2.1, w: 1.5, d: 0.5, dano: 34, som: "madeira", partes: [
    cx(M.madE, -0.72, 1.05, 0, 0.08, 2.1, 0.46), cx(M.madE, 0.72, 1.05, 0, 0.08, 2.1, 0.46), cx(M.madE, 0, 1.05, 0.2, 1.4, 2.06, 0.05),
    ...[0.12, 0.7, 1.28, 1.86].map((y) => cx(M.mad, 0, y, 0, 1.4, 0.07, 0.46)),
    ...Array.from({ length: 17 }, (_, i) => { const p = Math.floor(i / 6); const h = 0.3 + ((i * 7) % 5) * 0.035; return cx([M.verm, M.verde, M.couro, M.azul, M.papel][(i * 3) % 5]!, -0.58 + (i % 6) * 0.2, 0.17 + p * 0.58 + h / 2, -0.02, 0.13, h, 0.3, 0, 0, i % 5 === 4 ? 0.22 : 0); }),
  ] },
  lapide: { h: 1.6, w: 1.0, d: 0.3, dano: 38, som: "pedra", partes: [
    cx(M.pedra, 0, 0.1, 0, 1.15, 0.2, 0.55), cx(M.pedraC, 0, 0.75, 0, 0.9, 1.2, 0.2), cl(M.pedraC, 0, 1.33, 0, 0.2, 0.9, 0.9, Math.PI / 2),
    ...[0.95, 0.8, 0.66].map((y, i) => cx("#3c3a37", 0, y, -0.105, 0.6 - i * 0.12, 0.05, 0.02)), cx("#3c3a37", 0, 1.35, -0.105, 0.07, 0.3, 0.02), cx("#3c3a37", 0, 1.4, -0.105, 0.22, 0.06, 0.02),
  ] },
  coluna: { h: 2.2, w: 0.8, d: 0.8, dano: 46, som: "pedra", partes: [
    cx(M.pedra, 0, 0.12, 0, 0.95, 0.24, 0.95), cl(M.pedraC, 0, 0.6, 0, 0.72, 0.62, 0.66), cl(M.pedra, 0.03, 1.28, 0.02, 0.62, 0.6, 0.62, 0, 0.3), cl(M.pedraC, -0.04, 1.86, -0.03, 0.52, 0.56, 0.6, 0.06, 0.7, 0.05), cx("#3c3a37", 0.2, 1.4, -0.29, 0.04, 0.7, 0.04, 0, 0, 0.3),
  ] },
  lenha: { h: 1.4, w: 1.7, d: 0.7, dano: 28, som: "madeira", partes: [
    cx(M.madE, -0.85, 0.7, 0, 0.09, 1.4, 0.09), cx(M.madE, 0.85, 0.7, 0, 0.09, 1.4, 0.09),
    ...Array.from({ length: 18 }, (_, i) => { const l = Math.floor(i / 5); return cl(i % 3 ? M.mad : M.madC, -0.62 + (i % 5) * 0.31 + (l % 2) * 0.1, 0.17 + l * 0.29, ((i * 5) % 3) * 0.04 - 0.04, 0.72, 0.26, 0.28, Math.PI / 2); }),
  ] },
  varal: { h: 1.9, w: 2.2, d: 0.3, dano: 14, som: "madeira", partes: [
    cx(M.madE, -1.05, 0.95, 0, 0.1, 1.9, 0.1), cx(M.madE, 1.05, 0.95, 0, 0.1, 1.9, 0.1), cx(M.corda, 0, 1.82, 0, 2.1, 0.04, 0.04),
    cx(M.pano, -0.62, 1.38, 0, 0.6, 0.85, 0.05), cx(M.azul, 0.08, 1.5, 0, 0.5, 0.6, 0.05), cx(M.verm, 0.66, 1.36, 0, 0.48, 0.88, 0.05), cx(M.pano, 0.08, 1.62, 0, 0.8, 0.18, 0.05),
  ] },
};

/** Cada recipiente: corpo e tampa (a tampa gira em torno de `eixo`). */
const VASCULHA: Record<FormaVasculha, { r: number; corpo: Parte[]; tampa: Parte[]; eixo: [number, number, number]; gira: number }> = {
  bau: { r: 0.55, eixo: [0, 0.5, 0.3], gira: 1.9, corpo: [cx(M.mad, 0, 0.26, 0, 1.0, 0.5, 0.62), cx(M.ferro, -0.36, 0.26, 0, 0.08, 0.53, 0.65), cx(M.ferro, 0.36, 0.26, 0, 0.08, 0.53, 0.65), cx(M.oleo, 0, 0.5, 0, 0.86, 0.03, 0.5), cx(M.bronze, 0, 0.4, -0.33, 0.16, 0.18, 0.04)],
    tampa: [cx(M.madE, 0, 0.09, -0.3, 1.02, 0.18, 0.64), cx(M.mad, 0, 0.2, -0.3, 0.98, 0.08, 0.44), cx(M.ferro, -0.36, 0.12, -0.3, 0.09, 0.26, 0.67), cx(M.ferro, 0.36, 0.12, -0.3, 0.09, 0.26, 0.67)] },
  cesto: { r: 0.42, eixo: [0.28, 0.5, 0], gira: 1.6, corpo: [cl("#66543a", 0, 0.25, 0, 0.5, 0.78, 0.56), cl("#7a6641", 0, 0.16, 0, 0.06, 0.7, 0.68), cl("#7a6641", 0, 0.36, 0, 0.06, 0.78, 0.76), cl(M.oleo, 0, 0.5, 0, 0.02, 0.7, 0.7)],
    tampa: [cl("#7a6641", -0.28, 0.05, 0, 0.08, 0.6, 0.84), cl(M.madE, -0.28, 0.13, 0, 0.08, 0.14, 0.18)] },
  trouxa: { r: 0.42, eixo: [0, 0.3, 0.2], gira: 1.2, corpo: [cx(M.pano, 0, 0.16, 0, 0.85, 0.3, 0.6, 0, 0.1), cx(M.couro, 0.05, 0.36, 0.05, 0.62, 0.16, 0.44, 0, -0.2), cx(M.verm, -0.2, 0.46, 0, 0.3, 0.08, 0.34, 0, 0.4)],
    tampa: [cx(M.pano, 0, 0.12, -0.2, 0.78, 0.14, 0.52, 0.1), cx(M.corda, 0, 0.21, -0.2, 0.06, 0.04, 0.56), cx(M.corda, 0, 0.21, -0.2, 0.8, 0.04, 0.06), cl(M.corda, 0, 0.26, -0.2, 0.1, 0.2, 0.1)] },
  gaveteiro: { r: 0.55, eixo: [0, 0.62, -0.2], gira: 0, corpo: [cx(M.madE, 0, 0.55, 0.05, 1.1, 1.1, 0.5), cx(M.mad, 0, 1.12, 0.03, 1.2, 0.07, 0.6), ...[[-0.27, 0.28], [0.27, 0.28], [-0.27, 0.9], [0.27, 0.9], [-0.27, 0.6]].flatMap(([x, y]) => [cx(M.mad, x!, y!, -0.21, 0.48, 0.26, 0.05), cl(M.bronze, x!, y!, -0.26, 0.05, 0.07, 0.07, Math.PI / 2)])],
    tampa: [cx(M.mad, 0.27, -0.02, 0, 0.48, 0.26, 0.05), cx(M.madE, 0.27, -0.08, 0.2, 0.42, 0.06, 0.36), cl(M.bronze, 0.27, -0.02, -0.05, 0.05, 0.07, 0.07, Math.PI / 2), cx(M.papel, 0.27, 0.02, 0.16, 0.26, 0.05, 0.2, 0, 0.3)] },
  pote: { r: 0.42, eixo: [0.2, 0.72, 0], gira: 1.7, corpo: [cl("#7d5a40", 0, 0.2, 0, 0.4, 0.8, 0.5), cl("#8a6447", 0, 0.52, 0, 0.26, 0.5, 0.8), cl("#6b4c36", 0, 0.68, 0, 0.08, 0.56, 0.5), cl(M.oleo, 0, 0.725, 0, 0.02, 0.44, 0.44), cx(M.papel, 0, 0.32, -0.38, 0.24, 0.16, 0.03)],
    tampa: [cl("#6b4c36", -0.2, 0.04, 0, 0.08, 0.5, 0.58), cl("#6b4c36", -0.2, 0.11, 0, 0.08, 0.1, 0.16)] },
};

const BARRIL: Parte[] = [cl(M.mad, 0, 0.24, 0, 0.48, 0.86, 0.7), cl(M.madC, 0, 0.72, 0, 0.48, 0.7, 0.86), cl(M.ferro, 0, 0.18, 0, 0.07, 0.85, 0.83), cl(M.ferro, 0, 0.78, 0, 0.07, 0.86, 0.87), cl(M.oleo, 0, 0.965, 0, 0.02, 0.6, 0.6), cx("#c8611f", 0, 0.5, -0.43, 0.24, 0.28, 0.02, 0, 0, Math.PI / 4), cl(M.oleo, 0.3, 0.02, -0.2, 0.03, 0.7, 0.8)];
const CAIXOTE: Parte[] = [cx(M.madE, 0, 0.42, 0, 0.78, 0.78, 0.78), ...[-0.38, 0.38].flatMap((s) => [cx(M.madC, s, 0.42, 0, 0.08, 0.84, 0.16), cx(M.mad, 0, 0.42, s, 0.84, 0.13, 0.08), cx(M.mad, 0, 0.08, s, 0.86, 0.13, 0.09), cx(M.mad, 0, 0.77, s, 0.86, 0.13, 0.09), cx(M.mad, s, 0.77, 0, 0.09, 0.13, 0.86), cx(M.mad, s, 0.08, 0, 0.09, 0.13, 0.86)]), cx(M.madC, 0, 0.82, 0, 0.7, 0.05, 0.14, 0, 0.78)];
const CANDEEIRO: Parte[] = [...[0, 2.09, 4.19].map((a) => cl(M.ferro, Math.sin(a) * 0.2, 0.42, Math.cos(a) * 0.2, 0.9, 0.05, 0.07, Math.cos(a) * -0.32, 0, Math.sin(a) * 0.32)), cl(M.ferroC, 0, 0.94, 0, 0.24, 0.74, 0.4), cl(M.ferro, 0, 1.07, 0, 0.06, 0.8, 0.76), cl(M.carvao, 0, 1.08, 0, 0.06, 0.6, 0.64), ...[0, 1.3, 2.6, 4, 5.2].map((a) => cx(M.carvao, Math.sin(a) * 0.17, 1.14, Math.cos(a) * 0.17, 0.18, 0.13, 0.15, a, a, 0))];
const SINO: Parte[] = [cx(M.madE, -0.55, 0.85, 0, 0.12, 1.7, 0.12), cx(M.madE, 0.55, 0.85, 0, 0.12, 1.7, 0.12), cx(M.mad, 0, 1.7, 0, 1.4, 0.13, 0.16), cx(M.madE, -0.55, 0.06, 0, 0.16, 0.12, 0.7), cx(M.madE, 0.55, 0.06, 0, 0.16, 0.12, 0.7)];
const SINO_CORPO: Parte[] = [cl(M.bronze, 0, -0.34, 0, 0.44, 0.34, 0.6), cl(M.bronze, 0, -0.6, 0, 0.1, 0.6, 0.74), cl(M.bronze, 0, -0.08, 0, 0.14, 0.12, 0.34), cl(M.ferro, 0, -0.7, 0, 0.16, 0.1, 0.12)];

interface Vivo {
  def: ObjetoDef;
  i: number;
  no: TransformNode;
  x: number;
  z: number;
  /** Meio lado da pegada (colisão e obstáculo). */
  mx: number;
  mz: number;
  estado: "inteiro" | "furado" | "aceso" | "caindo" | "feito";
  corpo: PhysicsAggregate | null;
  caixa: Mesh | null;
  sombra: ContactShadowHandle | null;
  movel?: Mesh | TransformNode;
  chama?: Mesh;
  poca?: Mesh;
  vx: number;
  vz: number;
  t: number;
  forte: boolean;
}
interface FogoNoChao { x: number; z: number; r: number; t: number; tic: number; nos: AbstractMesh[] }

export class ObjetosVivos implements CenarioReativo {
  private readonly raiz: TransformNode;
  private readonly itens: Vivo[] = [];
  private readonly fogos: FogoNoChao[] = [];
  private readonly oleo: { x: number; z: number; r: number; no: Mesh }[] = [];
  private readonly passageiros: { no: AbstractMesh; t: number; dur: number; f: (k: number) => void }[] = [];
  private readonly solidosSala: Obstaculo[];
  private readonly obst: Obstaculo[] = [];
  private readonly matChama: StandardMaterial;
  private readonly matOleo: StandardMaterial;
  private readonly matClarao: StandardMaterial;
  private readonly matVapor: StandardMaterial;
  private readonly matCaldo: StandardMaterial;
  private tempo = 0;
  private readonly explosoes: { v: Vivo; t: number }[] = [];

  constructor(private readonly scene: Scene, defs: ObjetoDef[], halfX: number, halfZ: number, private readonly limites: EnemyBounds, evitar: { x: number; z: number; r: number }[], private readonly centro: { x: number; z: number }, private readonly h: ObjetosHooks) {
    this.raiz = new TransformNode("objetos_vivos", scene);
    this.solidosSala = lerColisores(scene, halfX);
    this.matChama = this.emissivo("obj_chama", "#ffc070", 1);
    this.matClarao = this.emissivo("obj_clarao", "#ff8a30", 0.5);
    this.matOleo = new StandardMaterial("obj_oleo", scene);
    this.matOleo.diffuseColor = Color3.FromHexString("#0d0a08");
    this.matOleo.specularColor = Color3.FromHexString("#6a5a48");
    this.matOleo.specularPower = 40;
    this.matOleo.alpha = 0.82;
    this.matOleo.zOffset = -2;
    this.matCaldo = this.matOleo.clone("obj_caldo");
    this.matCaldo.diffuseColor = Color3.FromHexString("#54402a");
    this.matVapor = this.emissivo("obj_vapor", "#8f8a86", 0.13);
    defs.forEach((d, i) => {
      const [mx, mz] = pegada(d);
      if (d.tipo === "fixo") return this.ancorar(d, i, mx, mz);
      const p = this.chaoLivre(d.u * halfX, d.v * halfZ, mx, mz, evitar);
      if (p) this.criar(d, i, p.x, p.z, mx, mz);
    });
    this.refazerObstaculos();
  }

  /** Dá resposta a uma peça da cena: sem malha, sem colisor e sem sombra próprios. */
  private ancorar(def: ObjetoDef, i: number, mx: number, mz: number): void {
    const [x, z] = def.forma === "cama" ? [def.u, def.v] : [this.centro.x, this.centro.z];
    const no = new TransformNode("obj_fixo", this.scene);
    no.parent = this.raiz;
    no.position.set(x, 0, z);
    this.itens.push({ def, i, no, x, z, mx, mz, estado: "inteiro", corpo: null, caixa: null, sombra: null, vx: 0, vz: 0, t: 0, forte: false });
  }

  private emissivo(nome: string, cor: string, alfa: number): StandardMaterial {
    const m = new StandardMaterial(nome, this.scene);
    m.emissiveColor = Color3.FromHexString(cor);
    m.diffuseColor = Color3.Black();
    m.specularColor = Color3.Black();
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alpha = alfa;
    return m;
  }

  /** Espiral a partir do ponto pedido até caber sem encostar em nada. */
  private chaoLivre(x0: number, z0: number, mx: number, mz: number, evitar: { x: number; z: number; r: number }[]): { x: number; z: number } | null {
    const b = this.limites;
    const folga = 0.55;
    for (let n = 0; n < 160; n++) {
      const a = n * 2.4, r = Math.sqrt(n) * 0.42;
      const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
      if (x - mx < b.minX || x + mx > b.maxX || z - mz < b.minZ || z + mz > b.maxZ) continue;
      if (evitar.some((e) => Math.hypot(x - e.x, z - e.z) < e.r + Math.max(mx, mz))) continue;
      if (this.solidosSala.some((o) => x + mx + folga > o.minX && x - mx - folga < o.maxX && z + mz + folga > o.minZ && z - mz - folga < o.maxZ)) continue;
      if (this.itens.some((o) => Math.abs(o.x - x) < o.mx + mx + 0.7 && Math.abs(o.z - z) < o.mz + mz + 0.7)) continue;
      return { x, z };
    }
    return null;
  }

  private criar(def: ObjetoDef, i: number, x: number, z: number, mx: number, mz: number): void {
    const no = new TransformNode("obj_" + def.tipo, this.scene);
    no.parent = this.raiz;
    no.position.set(x, 0, z);
    const v: Vivo = { def, i, no, x, z, mx, mz, estado: "inteiro", corpo: null, caixa: null, sombra: null, vx: 0, vz: 0, t: 0, forte: false };
    let altura = 1;
    if (def.tipo === "barril") montar(this.scene, "barril", BARRIL, no);
    else if (def.tipo === "caixote") montar(this.scene, "caixote", CAIXOTE, no);
    else if (def.tipo === "candeeiro") montar(this.scene, "candeeiro", CANDEEIRO, no);
    else if (def.tipo === "sino") {
      montar(this.scene, "sino", SINO, no);
      const pivo = new TransformNode("sino_pivo", this.scene);
      pivo.parent = no;
      pivo.position.y = 1.62;
      montar(this.scene, "sino_corpo", SINO_CORPO, pivo);
      v.movel = pivo;
    } else if (def.tipo === "tomba") {
      const f = TOMBA[def.forma as FormaTomba];
      altura = f.h;
      const m = montar(this.scene, "tomba", f.partes, no);
      v.movel = m;
    } else {
      const f = VASCULHA[def.forma as FormaVasculha];
      montar(this.scene, "vasculha", f.corpo, no);
      const pivo = new TransformNode("tampa", this.scene);
      pivo.parent = no;
      pivo.position.set(...f.eixo);
      montar(this.scene, "vasculha_tampa", f.tampa, pivo);
      v.movel = pivo;
    }
    // A frente olha para o miolo da sala, com um pouco de desalinho. O que tomba fica reto (a pegada é retangular).
    if (def.tipo === "tomba") no.rotation.y = mx < mz ? (x > 0 ? Math.PI / 2 : -Math.PI / 2) : z > 0 ? 0 : Math.PI;
    else if (def.tipo !== "sino") no.rotation.y = (def.tipo === "vasculha" ? Math.atan2(x, z) : 0) + Math.sin(i * 5.3 + x) * 0.35;
    v.sombra = getContactShadows(this.scene).add(no, Math.max(mx, mz) * 1.15);
    this.solidificar(v, altura);
    this.itens.push(v);
  }

  private solidificar(v: Vivo, altura = 1): void {
    const c = MeshBuilder.CreateBox("obj_colisor", { width: v.mx * 1.7, height: altura, depth: v.mz * 1.7 }, this.scene);
    c.position.set(v.x, altura / 2, v.z);
    c.isVisible = false;
    c.isPickable = false;
    c.checkCollisions = true;
    c.parent = this.raiz;
    v.caixa = c;
    v.corpo = new PhysicsAggregate(c, PhysicsShapeType.BOX, { mass: 0 }, this.scene);
  }
  private amolecer(v: Vivo): void {
    v.corpo?.dispose();
    v.caixa?.dispose();
    v.corpo = null;
    v.caixa = null;
  }
  /** O diretor passa esta lista (a mesma referência) aos mortos: basta mantê-la em dia. */
  get obstaculos(): readonly Obstaculo[] {
    return this.obst;
  }
  private refazerObstaculos(): void {
    this.obst.length = 0;
    this.obst.push(...this.solidosSala);
    for (const v of this.itens) if (v.caixa) this.obst.push({ minX: v.x - v.mx, maxX: v.x + v.mx, minZ: v.z - v.mz, maxZ: v.z + v.mz });
  }

  // --- Gestos da heroína ---

  /** O objeto que responde a [R] mais perto, ou null. */
  perto(x: number, z: number): { gesto: Gesto; forma: string; agir: () => void } | null {
    let melhor: Vivo | null = null, bd = 1.5;
    for (const v of this.itens) {
      if (v.estado !== "inteiro" || !gestoDe(v.def)) continue;
      // Sem mortos de pé, o [R] junto ao estrado é da estilha; e o braseiro precisa juntar brasa.
      if (v.def.tipo === "fixo" && v.def.forma !== "cama" && (v.t > 0 || !this.h.combate.mortos.some((m) => m.health.alive))) continue;
      const d = Math.hypot(Math.max(0, Math.abs(x - v.x) - v.mx), Math.max(0, Math.abs(z - v.z) - v.mz));
      if (d < bd) { bd = d; melhor = v; }
    }
    if (!melhor) return null;
    const v = melhor;
    return {
      gesto: gestoDe(v.def)!, forma: v.def.forma ?? "",
      agir: () => {
        if (v.def.tipo === "candeeiro") this.acender(v);
        else if (v.def.tipo === "vasculha") this.abrir(v);
        else if (v.def.tipo === "sino") this.tocar(v);
        else if (v.def.tipo === "fixo") this.usarFixo(v, x, z);
        else this.derrubar(v, v.x - x, v.z - z);
      },
    };
  }

  golpe(p: Vector3, alcance: number, dir: Vector3, pesado: boolean): boolean {
    let tocou = false;
    for (const v of this.itens) {
      if (v.estado === "caindo" || v.estado === "feito") continue;
      const d = Math.hypot(Math.max(0, Math.abs(p.x - v.x) - v.mx), Math.max(0, Math.abs(p.z - v.z) - v.mz));
      if (d > alcance * 0.8) continue;
      if (v.def.tipo === "fixo") {
        if (v.def.forma === "cama" || v.t > 0) continue;
        if (v.def.forma === "braseiro") this.cuspirBrasas(v);
        else this.derramar(v);
        tocou = true;
        continue;
      }
      const alto = new Vector3(v.x, 0.8, v.z);
      if (v.def.tipo === "barril") pesado ? this.explodir(v) : this.furar(v);
      else if (v.def.tipo === "caixote") this.deslizar(v, dir, pesado);
      else if (v.def.tipo === "tomba") this.derrubar(v, dir.x, dir.z);
      else if (v.def.tipo === "sino") this.tocar(v);
      else if (v.def.tipo === "candeeiro") v.estado === "aceso" ? this.espalharBrasas(v, dir) : this.h.combate.impacto(alto, 6, 0.02, false);
      else this.abrir(v);
      tocou = true;
      if (!pesado) break;
    }
    return tocou;
  }

  fogo(o: Vector3, frente: Vector3, alcance: number, arcoCos: number): void {
    const dentro = (x: number, z: number): boolean => {
      const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
      return d < alcance + 0.6 && (d < 0.6 || (dx * frente.x + dz * frente.z) / d >= arcoCos);
    };
    for (const v of this.itens) if (dentro(v.x, v.z)) this.pegarFogo(v);
    for (const p of [...this.oleo]) if (dentro(p.x, p.z)) this.incendiarOleo(p);
  }

  projetil(p: Vector3): boolean {
    for (const v of this.itens) {
      if (!v.caixa || Math.abs(p.x - v.x) > v.mx + 0.2 || Math.abs(p.z - v.z) > v.mz + 0.2) continue;
      this.pegarFogo(v);
      this.h.combate.impacto(p.clone(), 12, 0.02, false);
      return true;
    }
    return false;
  }

  private pegarFogo(v: Vivo): void {
    if (v.def.tipo === "barril" && v.estado !== "feito") this.explodir(v);
    else if (v.def.tipo === "candeeiro" && v.estado === "inteiro") this.acender(v);
  }

  // --- Comportamentos ---

  private acender(v: Vivo): void {
    if (v.estado !== "inteiro") return;
    v.estado = "aceso";
    v.t = 0;
    v.chama = this.novaChama(v.no, 1.42, 1.15);
    const luz = createLightPool(this.scene, { radius: LUZ_RAIO, color: "#ff9a48", alpha: 0.5, y: 0.2 });
    luz.parent = v.no;
    luz.metadata = { noOutline: true, noDepth: true };
    v.poca = luz;
    this.h.som("acende");
    this.h.combate.impacto(new Vector3(v.x, 1.3, v.z), 18, 0, false);
  }

  private usarFixo(v: Vivo, x: number, z: number): void {
    if (v.def.forma === "braseiro") return this.cuspirBrasas(v);
    v.estado = v.def.forma === "caldeirao" ? "furado" : "feito"; // já serviu; ainda dá para derramar o resto
    if (v.def.forma === "cama") {
      // O que estava escondido fica à vista, sobre a manta.
      const p = montar(this.scene, "achado_cama", [cx(M.papel, 0, 0, 0, 0.34, 0.02, 0.26, 0, 0.4), cx(M.verm, 0.03, 0.015, 0.02, 0.14, 0.015, 0.1, 0, 0.7)], v.no);
      this.animar(null, 0.35, (k) => p.position.set(0, 0.3 + 0.25 * k + 0.35 * Math.sin(k * Math.PI), 0.1));
    } else this.vapor(v.x, v.z, 1.9, 5);
    this.h.som("abre");
    if (v.def.cura) this.h.combate.soltarEssencia(new Vector3((x + v.x) / 2, 0.9, Math.min(z, v.z - 3.4)));
    this.h.achou(v.def, v.i);
  }

  /** Brasas em arco para a frente do estrado: queimam quem está perto e deixam três fogos no chão. */
  private cuspirBrasas(v: Vivo): void {
    v.t = BRASEIRO_ESPERA;
    const z0 = v.z - 5.6;
    for (const [i, dx] of [-2.7, 0, 2.7].entries()) {
      const m = this.novaChama(this.raiz, 2.2, 0.8);
      const xf = v.x + dx, zf = z0 - (i === 1 ? 0.7 : 0);
      this.animar(m, 0.5 + i * 0.07, (k) => {
        m.position.set(v.x + (xf - v.x) * k, 2.1 - 1.9 * k + 1.7 * Math.sin(k * Math.PI), v.z + (zf - v.z) * k);
        if (k >= 1) { this.porFogo(xf, zf, 0.95, 3.2); this.h.combate.ferirArea(xf, zf, 1.9, 14, { fogo: true, empurrao: 3 }); }
      }, true);
    }
    this.h.combate.impacto(new Vector3(v.x, 2, v.z - 0.6), 40, 0.07);
    this.h.combate.ruido(new Vector3(v.x, 0, z0), 9);
    this.h.som("fogo");
  }

  /** O caldo escorre pelo estrado e escalda a faixa em frente. */
  private derramar(v: Vivo): void {
    v.estado = "feito";
    const z0 = v.z - 3.3;
    const no = MeshBuilder.CreateDisc("caldo", { radius: 1, tessellation: 24 }, this.scene);
    no.rotation.x = Math.PI / 2;
    no.material = this.matCaldo;
    no.isPickable = false;
    no.parent = this.raiz;
    no.metadata = { noOutline: true };
    this.animar(no, 0.7, (k) => { const e = 1 - (1 - k) ** 2; no.scaling.set(0.5 + 1.2 * e, 0.4 + 2.1 * e, 1); no.position.set(v.x, 0.2, z0 - 2.4 * e); });
    this.vapor(v.x, z0 - 2.2, 0.3, 12);
    this.h.combate.impacto(new Vector3(v.x, 2, v.z - 0.8), 16, 0.1, false);
    this.h.combate.ferirFaixa(v.x, z0, 0, -1, 5, 3.4, 30, { cambaleio: 1.3, empurrao: 3 });
    this.h.combate.ruido(new Vector3(v.x, 0, z0), 10);
    this.h.som("pedra");
  }
  private vapor(x: number, z: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const m = MeshBuilder.CreateSphere("vapor", { diameter: 0.6, segments: 5 }, this.scene);
      m.material = this.matVapor;
      m.isPickable = false;
      m.parent = this.raiz;
      m.metadata = { noOutline: true, noDepth: true };
      const a = i * 2.4, r = 0.35 * Math.sqrt(i);
      this.animar(m, 1 + (i % 4) * 0.25, (k) => { m.position.set(x + Math.cos(a) * r, y + 1.7 * k, z + Math.sin(a) * r * 1.5); m.scaling.setAll(0.6 + 1.2 * k); m.visibility = Math.min(1, k * 6) * (1 - k); }, true);
    }
  }

  private espalharBrasas(v: Vivo, dir: Vector3): void {
    v.estado = "caindo";
    v.t = 0;
    v.vx = dir.x;
    v.vz = dir.z;
    v.chama?.dispose();
    v.poca?.dispose(false, true);
    this.amolecer(v);
    this.refazerObstaculos();
    for (let k = 1; k <= 3; k++) this.porFogo(v.x + dir.x * k * 1.25, v.z + dir.z * k * 1.25, 0.95, 2.6 + k * 0.3);
    this.h.combate.ferirFaixa(v.x, v.z, dir.x, dir.z, 4.4, 2.2, 14, { fogo: true, empurrao: 3 });
    this.h.combate.impacto(new Vector3(v.x + dir.x, 0.8, v.z + dir.z), 34, 0.08);
    this.h.som("fogo");
  }

  private furar(v: Vivo): void {
    if (v.estado !== "inteiro") return this.explodir(v);
    v.estado = "furado";
    const no = MeshBuilder.CreateDisc("oleo", { radius: 1, tessellation: 22 }, this.scene);
    no.rotation.x = Math.PI / 2;
    no.position.set(v.x, 0.2, v.z);
    no.material = this.matOleo;
    no.isPickable = false;
    no.parent = this.raiz;
    no.metadata = { noOutline: true };
    this.oleo.push({ x: v.x, z: v.z, r: 2.1, no });
    this.animar(no, 1.2, (k) => no.scaling.setAll(0.3 + 1.8 * (1 - (1 - k) * (1 - k))));
    this.h.combate.impacto(new Vector3(v.x, 0.7, v.z), 8, 0.03, false);
    this.h.som("madeira");
  }

  private explodir(v: Vivo): void {
    if (v.estado === "feito" || this.explosoes.some((e) => e.v === v)) return;
    this.explosoes.push({ v, t: 0.12 }); // um instante de pavio: dá leitura à reação em cadeia
  }
  private estourar(v: Vivo): void {
    v.estado = "feito";
    this.amolecer(v);
    this.refazerObstaculos();
    v.no.setEnabled(false);
    v.sombra?.dispose();
    v.sombra = null;
    const clarao = MeshBuilder.CreateSphere("clarao", { diameter: 2, segments: 8 }, this.scene);
    clarao.material = this.matClarao;
    clarao.position.set(v.x, 0.7, v.z);
    clarao.isPickable = false;
    clarao.metadata = { noOutline: true, noDepth: true };
    clarao.parent = this.raiz;
    this.animar(clarao, 0.32, (k) => { clarao.scaling.setAll(0.5 + 2.5 * k); clarao.visibility = 1 - k; }, true);
    const p = new Vector3(v.x, 0.9, v.z);
    this.h.combate.impacto(p, 60, 0.2);
    this.h.som("explode");
    this.h.combate.ferirArea(v.x, v.z, 3.1, 42, { fogo: true, empurrao: 7, cambaleio: 0.9, heroi: 16 });
    this.h.combate.ruido(p, 14);
    this.porFogo(v.x, v.z, 1.5, 3.4);
    for (const o of [...this.oleo]) if (Math.hypot(o.x - v.x, o.z - v.z) < 3.4) this.incendiarOleo(o);
    for (const o of this.itens) if (o !== v && Math.hypot(o.x - v.x, o.z - v.z) < 3.6) {
      if (o.def.tipo === "tomba" && o.estado === "inteiro") this.derrubar(o, o.x - v.x, o.z - v.z);
      else if (o.def.tipo === "caixote" && o.estado === "inteiro") this.deslizar(o, new Vector3(o.x - v.x, 0, o.z - v.z).normalize(), true);
      else this.pegarFogo(o);
    }
  }
  private incendiarOleo(o: { x: number; z: number; r: number; no: Mesh }): void {
    const i = this.oleo.indexOf(o);
    if (i < 0) return;
    this.oleo.splice(i, 1);
    o.no.dispose();
    this.porFogo(o.x, o.z, o.r, 5);
    this.h.som("fogo");
    for (const v of this.itens) if (v.estado === "furado" && Math.hypot(v.x - o.x, v.z - o.z) < 0.5) this.explodir(v);
  }

  private deslizar(v: Vivo, dir: Vector3, pesado: boolean): void {
    if (v.vx || v.vz) return;
    const s = pesado ? 11 : 6.5;
    v.vx = dir.x * s;
    v.vz = dir.z * s;
    v.forte = pesado;
    v.t = 0;
    this.amolecer(v);
    this.h.combate.impacto(new Vector3(v.x, 0.6, v.z), 10, 0.04);
    this.h.som("madeira");
  }
  private quebrar(v: Vivo): void {
    v.estado = "feito";
    v.vx = v.vz = 0;
    v.no.setEnabled(false);
    v.sombra?.dispose();
    v.sombra = null;
    this.h.combate.impacto(new Vector3(v.x, 0.6, v.z), 30, 0.07);
    this.h.som("madeira");
    // As tábuas ficam no chão.
    const t = montar(this.scene, "tabuas", Array.from({ length: 7 }, (_, i) => cx(i % 2 ? M.mad : M.madC, Math.sin(i * 2.4) * 0.55, 0.05 + (i % 3) * 0.05, Math.cos(i * 1.9) * 0.5, 0.75, 0.05, 0.13, 0, i * 1.1)), this.raiz);
    t.position.set(v.x, 0, v.z);
    if ((v.i * 7) % 3 !== 0) this.h.combate.soltarEssencia(new Vector3(v.x, 0.8, v.z));
    this.refazerObstaculos();
  }

  private derrubar(v: Vivo, dx: number, dz: number): void {
    if (v.estado !== "inteiro") return;
    v.estado = "caindo";
    v.t = 0;
    // Tomba pela face larga: o lado que se afasta de quem empurrou.
    const fx = Math.sin(v.no.rotation.y), fz = Math.cos(v.no.rotation.y);
    const s = dx * fx + dz * fz >= 0 ? 1 : -1;
    v.vx = fx * s;
    v.vz = fz * s;
    this.h.som(TOMBA[v.def.forma as FormaTomba].som);
  }

  private abrir(v: Vivo): void {
    if (v.estado !== "inteiro") return;
    v.estado = "feito";
    const f = VASCULHA[v.def.forma as FormaVasculha];
    const t = v.movel!;
    const z0 = t.position.z;
    const eixoX = f.eixo[0] === 0;
    this.animar(null, 0.4, (k) => {
      const e = 1 - (1 - k) ** 3;
      if (f.gira === 0) t.position.z = z0 - 0.3 * e;
      else if (eixoX) t.rotation.x = f.gira * e;
      else t.rotation.z = -f.gira * e;
    });
    this.h.som("abre");
    if (v.def.cura) this.h.combate.soltarEssencia(new Vector3(v.x, 0.9, v.z));
    this.h.achou(v.def, v.i);
  }

  private tocar(v: Vivo): void {
    if (v.t > 0) return;
    v.t = 2.4;
    this.h.som("sino");
    const p = new Vector3(v.x, 0, v.z);
    for (const m of this.h.combate.mortos) if (m.distraido && Math.hypot(m.torsoPos.x - v.x, m.torsoPos.z - v.z) < 18) m.atrair(p);
  }

  // --- Fogo ---

  private novaChama(pai: TransformNode, y: number, e: number): Mesh {
    const perfil: [number, number][] = [[0, -0.35], [0.13, -0.3], [0.19, -0.18], [0.16, 0], [0.09, 0.2], [0, 0.46]];
    const m = MeshBuilder.CreateLathe("chamas", { shape: perfil.map(([r, h]) => new Vector3(r, h, 0)), tessellation: 8, closed: true }, this.scene);
    const p = m.getVerticesData(VertexBuffer.PositionKind)!;
    const c: number[] = [];
    for (let i = 1; i < p.length; i += 3) { const h = (p[i]! + 0.35) / 0.81; c.push(1, 1 - 0.55 * h, 0.7 * (1 - h) ** 2 + 0.05, 1); }
    m.setVerticesData(VertexBuffer.ColorKind, c);
    m.material = this.matChama;
    m.isPickable = false;
    m.parent = pai;
    m.position.y = y;
    m.scaling.setAll(e);
    m.metadata = { noOutline: true, noDepth: true, e, s: Math.random() * 6 };
    this.scene.getGlowLayerByName("glow")?.addIncludedOnlyMesh(m as never);
    m.onDisposeObservable.add(() => this.scene.getGlowLayerByName("glow")?.removeIncludedOnlyMesh(m as never));
    return m;
  }
  incendiar(x: number, z: number, r: number, seg: number): void {
    this.porFogo(x, z, r, seg);
    this.h.som("fogo");
    for (const v of this.itens) if (Math.hypot(v.x - x, v.z - z) < r + v.mx) this.pegarFogo(v);
    for (const o of [...this.oleo]) if (Math.hypot(o.x - x, o.z - z) < r + o.r) this.incendiarOleo(o);
  }
  private porFogo(x: number, z: number, r: number, dur: number): void {
    const no = new TransformNode("fogo_chao", this.scene);
    no.parent = this.raiz;
    no.position.set(x, 0, z);
    const nos: AbstractMesh[] = [];
    const n = Math.max(5, Math.round(r * 9));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = r * 0.85 * Math.sqrt(i / n);
      const e = 0.75 + ((i * 7) % 5) * 0.2;
      const m = this.novaChama(no, 0.16 + e * 0.3, e);
      m.position.x = Math.cos(a) * d;
      m.position.z = Math.sin(a) * d;
      nos.push(m);
    }
    const luz = createLightPool(this.scene, { radius: r * 2.2, color: "#ff7a28", alpha: 0.6, y: 0.21 });
    luz.parent = no;
    luz.metadata = { noOutline: true, noDepth: true };
    this.fogos.push({ x, z, r, t: dur, tic: 0.3, nos });
  }

  private animar(no: AbstractMesh | null, dur: number, f: (k: number) => void, apagar = false): void {
    f(0);
    this.passageiros.push({ no: (apagar ? no : null) as AbstractMesh, t: 0, dur, f });
  }

  // --- Quadro a quadro ---

  update(dt: number): void {
    if (dt <= 0) return;
    this.tempo += dt;
    for (let i = this.passageiros.length - 1; i >= 0; i--) {
      const p = this.passageiros[i]!;
      p.t += dt;
      p.f(Math.min(1, p.t / p.dur));
      if (p.t < p.dur) continue;
      p.no?.dispose();
      this.passageiros.splice(i, 1);
    }
    for (let i = this.explosoes.length - 1; i >= 0; i--) {
      const e = this.explosoes[i]!;
      if ((e.t -= dt) > 0) continue;
      this.explosoes.splice(i, 1);
      this.estourar(e.v);
    }
    const tremula = (m: AbstractMesh): void => {
      const d = m.metadata as { e: number; s: number };
      const k = 0.9 + 0.12 * Math.sin(this.tempo * 12 + d.s) + 0.06 * Math.sin(this.tempo * 25 + d.s * 2);
      m.scaling.set(d.e * 1.15, d.e * k * 1.3, d.e * 1.15);
    };
    for (const v of this.itens) this.mover(v, dt, tremula);
    for (let i = this.fogos.length - 1; i >= 0; i--) {
      const f = this.fogos[i]!;
      f.t -= dt;
      f.nos.forEach(tremula);
      if (f.t < 0.6) for (const m of f.nos) m.scaling.scaleInPlace(Math.max(0.01, f.t / 0.6));
      if ((f.tic -= dt) <= 0) {
        f.tic = 0.6;
        this.h.combate.ferirArea(f.x, f.z, f.r, 5, { fogo: true, heroi: 4 });
      }
      if (f.t > 0) continue;
      const pai = f.nos[0]?.parent as TransformNode | null;
      for (const m of f.nos) m.dispose();
      for (const m of pai?.getChildMeshes(false) ?? []) m.dispose(false, true); // a poça de luz (material próprio)
      pai?.dispose();
      this.fogos.splice(i, 1);
    }
    // A luz dos candeeiros abranda quem está dentro dela.
    const acesos = this.itens.filter((v) => v.estado === "aceso");
    for (const m of this.h.combate.mortos) {
      const p = m.torsoPos;
      m.setLuz(acesos.some((v) => Math.hypot(v.x - p.x, v.z - p.z) < LUZ_RAIO) ? 1 : 0);
    }
  }

  private mover(v: Vivo, dt: number, tremula: (m: AbstractMesh) => void): void {
    if (v.chama && v.estado === "aceso") tremula(v.chama);
    if (v.def.tipo === "fixo" && v.t > 0) v.t = Math.max(0, v.t - dt);
    if (v.def.tipo === "sino" && v.t > 0) {
      v.t = Math.max(0, v.t - dt);
      (v.movel as TransformNode).rotation.x = Math.sin((2.4 - v.t) * 7) * 0.55 * (v.t / 2.4);
    }
    if (v.def.tipo === "candeeiro" && v.estado === "caindo") {
      v.t += dt / 0.35;
      const k = Math.min(1, v.t) ** 2;
      v.no.rotation.set(v.vz * 1.5 * k, 0, -v.vx * 1.5 * k);
      v.no.position.y = 0.12 * k;
      if (v.t >= 1) v.estado = "feito";
    }
    if (v.def.tipo === "tomba" && v.estado === "caindo") {
      const f = TOMBA[v.def.forma as FormaTomba];
      v.t += dt / 0.62;
      const k = Math.min(1, v.t) ** 2.4; // demora a soltar, cai de vez
      const s = v.vx * Math.sin(v.no.rotation.y) + v.vz * Math.cos(v.no.rotation.y) >= 0 ? 1 : -1;
      const m = v.movel as Mesh;
      m.rotation.x = (Math.PI / 2 - 0.06) * s * k;
      m.position.z = (f.d / 2) * s * k;
      m.position.y = (f.d / 2) * k;
      if (v.t < 1) return;
      v.estado = "feito";
      this.amolecer(v);
      this.refazerObstaculos();
      if (v.sombra) v.sombra.radius = f.w * 0.9;
      const p = new Vector3(v.x + v.vx * f.h * 0.6, 0.4, v.z + v.vz * f.h * 0.6);
      this.h.combate.impacto(p, 40, 0.13);
      this.h.som(f.som);
      this.h.combate.ferirFaixa(v.x, v.z, v.vx, v.vz, f.h + 0.4, f.w + 0.3, f.dano, { cambaleio: 1.4, empurrao: 1 });
      this.h.combate.ruido(p, 10);
      if (v.def.forma === "lenha") for (const o of this.itens) if (o.estado === "aceso" && Math.hypot(o.x - p.x, o.z - p.z) < 2.4) this.porFogo(p.x, p.z, 1.4, 4);
    }
    if (v.def.tipo === "caixote" && v.estado === "inteiro" && (v.vx || v.vz)) {
      const vel = Math.hypot(v.vx, v.vz);
      const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt;
      const b = this.limites;
      const bate = nx < b.minX || nx > b.maxX || nz < b.minZ || nz > b.maxZ
        || this.solidosSala.some((o) => nx + v.mx > o.minX && nx - v.mx < o.maxX && nz + v.mz > o.minZ && nz - v.mz < o.maxZ)
        || this.itens.some((o) => o !== v && o.caixa && Math.abs(o.x - nx) < o.mx + v.mx && Math.abs(o.z - nz) < o.mz + v.mz);
      const acertou = this.h.combate.ferirArea(v.x, v.z, 0.6, v.forte ? 24 : 12, { cambaleio: 0.9, empurrao: v.forte ? 7 : 4 });
      if (acertou || (bate && v.forte && vel > 4)) return this.quebrar(v);
      if (!bate) { v.x = nx; v.z = nz; v.no.position.set(nx, 0, nz); }
      const freio = Math.max(0, vel - 13 * dt) / vel;
      v.vx *= freio;
      v.vz *= freio;
      if (!bate && vel > 0.4) return;
      v.vx = v.vz = 0;
      this.solidificar(v);
      this.refazerObstaculos();
    }
  }

  dispose(): void {
    for (const v of this.itens) { this.amolecer(v); v.sombra?.dispose(); v.chama?.dispose(); v.poca?.dispose(false, true); }
    for (const f of this.fogos) {
      const pai = f.nos[0]?.parent;
      for (const m of f.nos) m.dispose();
      for (const m of pai?.getChildMeshes(false) ?? []) m.dispose(false, true);
    }
    this.raiz.dispose(false, false);
    for (const m of [this.matChama, this.matClarao, this.matOleo, this.matVapor, this.matCaldo]) m.dispose();
  }
}

function pegada(d: ObjetoDef): [number, number] {
  if (d.tipo === "barril") return [0.45, 0.45];
  if (d.tipo === "caixote") return [0.45, 0.45];
  if (d.tipo === "candeeiro") return [0.4, 0.4];
  if (d.tipo === "fixo") return d.forma === "cama" ? [0.5, 0.85] : [1.2, 2.6]; // o estrado barra a heroína: a pegada vai até a borda
  if (d.tipo === "sino") return [0.75, 0.4];
  if (d.tipo === "vasculha") { const r = VASCULHA[d.forma as FormaVasculha].r; return [r, r]; }
  const f = TOMBA[d.forma as FormaTomba];
  // Nas laterais o móvel fica de lado para a parede; no miolo, de frente para a entrada.
  return Math.abs(d.u) > Math.abs(d.v) ? [f.d / 2 + 0.08, f.w / 2] : [f.w / 2, f.d / 2 + 0.08];
}

/** Colisores que a sala criou (menos as paredes externas, que já são o limite). */
function lerColisores(scene: Scene, halfX: number): Obstaculo[] {
  const r: Obstaculo[] = [];
  for (const m of scene.meshes) {
    if (m.name !== "colisor" && m.name !== "colisor_parede") continue;
    m.computeWorldMatrix(true);
    const b = m.getBoundingInfo().boundingBox;
    const w = b.maximumWorld.x - b.minimumWorld.x, d = b.maximumWorld.z - b.minimumWorld.z;
    if (w > halfX * 1.8 || d > halfX * 1.8) continue;
    r.push({ minX: b.minimumWorld.x, maxX: b.maximumWorld.x, minZ: b.minimumWorld.z, maxZ: b.maximumWorld.z });
  }
  return r;
}
