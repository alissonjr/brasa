import { Color3, MeshBuilder, PhysicsAggregate, PhysicsShapeType, TransformNode } from "@babylonjs/core";
import type { AbstractMesh, AnimationGroup, Material, Mesh, Scene, Skeleton } from "@babylonjs/core";
import { getActorLight, getContactShadows, loadContainer, outlineHierarchy, type ContactShadowHandle } from "@engine";
import { loadAnimLibrary, retargetClips, semContornoNosOlhos } from "../quaterniusRig";
import { vestirOficio, type Oficio } from "../enemies/oficio";
import type { Lembrado } from "../../rpg/gente";

/**
 * CAMADA JOGO (Brasa). O corpo de um LEMBRADO na antessala: o mesmo povo morto, mas em pé como gente
 * (respira, olha para quem chega), com a pele aquecida pela fagulha que Marta deixou e os olhos cor de
 * brasa em vez do ciano dos que esqueceram o nome. Sem IA nem combate.
 */
const OFICIO: Record<string, Oficio> = { nuno: "porteiro", odete: "escriva", lia: "cozinheira", caetano: "gravador", guida: "amortalhadora", vasco: "lanterneiro" };

export class CorpoLembrado {
  readonly root: TransformNode;
  private grupos: AnimationGroup[] = [];
  private mats: Material[] = [];
  private esqueletos: Skeleton[] = [];
  private sombra: ContactShadowHandle | null = null;
  private corpo: PhysicsAggregate;
  private caixa: Mesh;
  private morto = false;

  constructor(private readonly scene: Scene, readonly quem: Lembrado, readonly x: number, readonly z: number) {
    this.root = new TransformNode("lembrado_" + quem.id, scene);
    this.root.position.set(0, 0, 0);
    this.caixa = MeshBuilder.CreateBox("colisor_lembrado", { width: 0.7, height: 1.8, depth: 0.7 }, scene);
    this.caixa.position.set(x, 0.9, z);
    this.caixa.isVisible = false;
    this.caixa.isPickable = false;
    this.corpo = new PhysicsAggregate(this.caixa, PhysicsShapeType.BOX, { mass: 0 }, scene);
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    const c = await loadContainer(this.scene, `/models/personagens/${this.quem.modelo}.glb`);
    const lib = await loadAnimLibrary(this.scene);
    if (this.morto) return;
    const e = c.instantiateModelsToScene(undefined, true);
    const model = e.rootNodes[0] as TransformNode;
    this.esqueletos = e.skeletons;
    for (const g of e.animationGroups) g.dispose();
    const fit = new TransformNode("lembrado_fit", this.scene);
    fit.parent = this.root;
    model.parent = fit;
    let b = model.getHierarchyBoundingVectors(true);
    fit.scaling.setAll(this.quem.altura / Math.max(0.001, b.max.y - b.min.y));
    fit.computeWorldMatrix(true);
    b = model.getHierarchyBoundingVectors(true);
    fit.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    const tinta = Color3.FromHexString(this.quem.tinta);
    for (const m of model.getChildMeshes(false) as AbstractMesh[]) {
      m.isPickable = false;
      const mat = m.material as (Material & { albedoColor?: Color3; emissiveColor?: Color3; emissiveIntensity?: number; maxSimultaneousLights?: number }) | null;
      if (!mat || this.mats.includes(mat)) continue;
      this.mats.push(mat);
      if (typeof mat.maxSimultaneousLights === "number") mat.maxSimultaneousLights = 8;
      if (/olhos/i.test(m.name)) {
        mat.emissiveColor = Color3.FromHexString("#ffb060");
        mat.emissiveIntensity = 1.4;
      } else if (mat.albedoColor) {
        mat.albedoColor = mat.albedoColor.multiply(tinta).scale(1.9);
        if (mat.emissiveColor) mat.emissiveColor = new Color3(0.11, 0.075, 0.045);
      }
    }
    semContornoNosOlhos(model);
    outlineHierarchy(model, { worldWidth: 0.028 });
    getActorLight(this.scene).include(model);
    vestirOficio(this.scene, model, OFICIO[this.quem.id] ?? "porteiro");
    const g = retargetClips(lib, model, "lembrado" + this.root.uniqueId, { idle: "Idle_Loop" });
    if (g.idle) {
      g.idle.speedRatio = 0.7;
      g.idle.play(true);
      this.grupos.push(g.idle);
    }
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = -2.2;
    this.sombra = getContactShadows(this.scene).add(this.root, 0.5);
  }

  /** Vira devagar para quem está por perto. */
  update(dt: number, hx: number, hz: number): void {
    const dx = hx - this.x, dz = hz - this.z;
    if (dx * dx + dz * dz > 36) return;
    let d = Math.atan2(dx, dz) - this.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.root.rotation.y += d * Math.min(1, dt * 3);
  }

  dispose(): void {
    if (this.morto) return;
    this.morto = true;
    for (const g of this.grupos) g.dispose();
    this.sombra?.dispose();
    this.corpo.dispose();
    this.caixa.dispose();
    this.root.dispose(false, false);
    for (const m of this.mats) m.dispose(false, false);
    for (const s of this.esqueletos) s.dispose();
  }
}
