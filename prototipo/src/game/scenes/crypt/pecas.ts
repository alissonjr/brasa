import { Color3, Mesh, MeshBuilder, VertexBuffer } from "@babylonjs/core";
import type { Scene, TransformNode } from "@babylonjs/core";
import { CellMaterial } from "@babylonjs/materials/cell";

/** CAMADA JOGO (Brasa). Peças simples (caixas e cilindros) fundidas numa malha, com a cor no vértice. Usadas pelos objetos vivos e pelos perigos. */
const BASE = 0.4; // mesma conta do kit chapado de cryptRoom: a cor vai no vértice, dividida pela base

export type Parte = [cor: string, forma: "caixa" | "cil", x: number, y: number, z: number, a: number, b: number, c: number, rx?: number, ry?: number, rz?: number];
export const cx = (cor: string, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): Parte => [cor, "caixa", x, y, z, w, h, d, rx, ry, rz];
/** Cilindro: altura, diâmetro de cima, diâmetro de baixo. */
export const cl = (cor: string, x: number, y: number, z: number, h: number, dt: number, db: number, rx = 0, ry = 0, rz = 0): Parte => [cor, "cil", x, y, z, h, dt, db, rx, ry, rz];

export const M = { mad: "#5e4329", madE: "#41301f", madC: "#6d5237", ferro: "#4d5056", ferroC: "#73777d", pedra: "#5f5d5a", pedraC: "#6f6c67", pano: "#7d735f", couro: "#4d3626", corda: "#8a7650", oleo: "#1a1512", brasa: "#ff8a30", carvao: "#1f1c1b", papel: "#8e8369", verm: "#6e2c20", bronze: "#8f6d3a", verde: "#4c5a4b", azul: "#4d596b" };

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
export function montar(scene: Scene, nome: string, partes: Parte[], pai: TransformNode): Mesh {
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
