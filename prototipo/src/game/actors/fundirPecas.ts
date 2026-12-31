import { Color3, Matrix, Mesh, StandardMaterial, VertexBuffer } from "@babylonjs/core";
import type { Scene, TransformNode } from "@babylonjs/core";

/**
 * CAMADA JOGO (Brasa). Funde as peças chapadas de uma arma ou de um acessório (cabo, tachas, cordas...)
 * numa malha, com a cor no vértice: uma malha para o que recebe luz e outra para o que brilha sozinho.
 * Os materiais são três para a cena inteira. Uma clava custava 9 desenhos por passe; agora custa 1.
 */
const cache = new WeakMap<Scene, Map<number, StandardMaterial>>();
function material(scene: Scene, brilho: number): StandardMaterial {
  let m = cache.get(scene);
  if (!m) cache.set(scene, (m = new Map()));
  let r = m.get(brilho);
  if (!r) {
    // A cor do vértice multiplica luz e emissão juntas: aqui a emissão é só a fração da própria cor.
    r = new StandardMaterial(`pecas_${brilho}`, scene);
    r.diffuseColor = Color3.White();
    r.emissiveColor = new Color3(brilho, brilho, brilho);
    r.specularColor = Color3.Black();
    r.backFaceCulling = false; // lâminas achatadas
    r.maxSimultaneousLights = 8;
    m.set(brilho, r);
  }
  return r;
}

const soma = (c: Color3): number => c.r + c.g + c.b;

/** Chamar com a `raiz` montada e antes de incluir luzes. As peças têm de usar StandardMaterial sem textura. */
export function fundirPecas(raiz: TransformNode, nome = raiz.name): void {
  const scene = raiz.getScene();
  const foscas: Mesh[] = [], acesas: Mesh[] = [];
  let brilho = 0;
  raiz.computeWorldMatrix(true);
  for (const m of raiz.getChildMeshes(false)) {
    if (!(m instanceof Mesh) || m.getTotalVertices() === 0 || !(m.material instanceof StandardMaterial)) continue;
    const { diffuseColor: d, emissiveColor: e } = m.material;
    const k = soma(e) / Math.max(0.01, soma(d));
    const n = m.getTotalVertices();
    const cores = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) cores.set([d.r, d.g, d.b, 1], i * 4);
    m.setVerticesData(VertexBuffer.ColorKind, cores);
    if (m.isVerticesDataPresent(VertexBuffer.UVKind)) m.removeVerticesData(VertexBuffer.UVKind);
    m.computeWorldMatrix(true);
    if (k > 0.6) acesas.push(m);
    else { foscas.push(m); if (k > 0.1) brilho = 0.25; }
  }
  const volta = Matrix.Invert(raiz.getWorldMatrix());
  for (const [lista, b] of [[foscas, brilho], [acesas, 1]] as const) {
    if (lista.length === 0) continue;
    const f = Mesh.MergeMeshes(lista, true, true);
    if (!f) continue;
    f.name = `pecas_${nome}`;
    f.bakeTransformIntoVertices(volta);
    f.material = material(scene, b);
    f.parent = raiz;
    f.isPickable = false;
    f.metadata = { noOutline: true, noDepth: b === 1 }; // o que brilha dispensa linha e sombra de contato
  }
  for (const n of raiz.getChildTransformNodes(false)) if (!(n instanceof Mesh) && n.getChildren().length === 0) n.dispose();
}
