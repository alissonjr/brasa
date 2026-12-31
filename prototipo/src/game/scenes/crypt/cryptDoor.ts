import { MeshBuilder, StandardMaterial, Color3, Animation, DynamicTexture } from "@babylonjs/core";
import type { GlowLayer, Mesh, TransformNode, Scene } from "@babylonjs/core";
import { createLightPool } from "@engine";
import type { DoorSpot } from "./cryptLayouts";

/**
 * CAMADA JOGO (Brasa). Porta lateral de um andar: o efeito de luz que acompanha o portao de
 * pedra (que e uma peca do kit, colocada por cryptRoom e fundida ao cenario estatico).
 * Dois meshes so, ambos emissivos e sem luz pontual: um veu na boca do portao e uma poca de luz
 * no chao, na cor da antecamara. Nascem apagados e acendem junto do alcapao (R1).
 * Cor tambem nunca e o unico canal: o icone, o nome e a forma (arco x anel) distinguem as saidas.
 */
/** Tom da luz de uma porta. Peça reaproveitável: a fase R1 a usa como brilho da porta de pedra da antessala. */
export type DoorTone = "estante" | "bancada" | "esquecida" | "ember";

export const DOOR_COLOR: Record<DoorTone, string> = {
  estante: "#f2c46d", // --gold-300
  bancada: "#7fcf8f", // --life-400
  esquecida: "#8fd6e6", // --frost-300
  ember: "#ff8a2c", // --ember-400 (porta de pedra da antessala)
};

const VEIL_ALPHA = 0.8; // o gradiente da textura já corta o topo

export interface SideDoorFx {
  setOpen(open: boolean): void;
  /** Solta o veu do GlowLayer (as malhas morrem com a sala; o glow nao as esquece sozinho). */
  dispose(): void;
}

/** Onde fica o brilho de uma porta: ponto no plano da parede, normal apontando para DENTRO da sala e tamanho do vão. */
export interface DoorFxSpec {
  x: number;
  z: number;
  nx: number;
  nz: number;
  width?: number;
  height?: number;
  /** Altura do centro do véu. */
  y?: number;
  poolRadius?: number;
}

/** Véu e poça de luz de uma porta em qualquer parede (a lateral antiga e a porta de pedra da antessala). */
export function buildDoorFx(scene: Scene, glow: GlowLayer, parent: TransformNode, spec: DoorFxSpec, kind: DoorTone): SideDoorFx {
  const col = DOOR_COLOR[kind];
  const veilMat = new StandardMaterial("porta_veu_mat", scene);
  veilMat.diffuseColor = Color3.Black();
  veilMat.specularColor = Color3.Black();
  veilMat.emissiveColor = Color3.FromHexString(col).scale(0.55); // com o brilho (glow) por cima, a cor cheia estoura em branco
  veilMat.disableLighting = true;
  veilMat.backFaceCulling = false;
  veilMat.alpha = 0;
  // O véu era um retângulo de cor lisa: lia como placa, não como passagem. A opacidade agora cai de baixo
  // para cima e some nas bordas (luz que vem do outro lado, rente ao chão), com fachos verticais.
  const tex = new DynamicTexture("porta_veu_tex", { width: 64, height: 128 }, scene, false);
  const c2 = tex.getContext() as unknown as CanvasRenderingContext2D;
  const g = c2.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(0.8, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c2.fillStyle = g;
  c2.fillRect(0, 0, 64, 128);
  c2.globalCompositeOperation = "destination-out";
  for (const [x0, w, a] of [[0, 7, 0.9], [57, 7, 0.9], [18, 3, 0.35], [31, 2, 0.25], [43, 4, 0.35]] as const) {
    c2.fillStyle = `rgba(0,0,0,${a})`;
    c2.fillRect(x0, 0, w, 128);
  }
  tex.hasAlpha = true;
  tex.update();
  veilMat.opacityTexture = tex;
  const veil: Mesh = MeshBuilder.CreatePlane("porta_veu", { width: spec.width ?? 2.6, height: spec.height ?? 1.0 }, scene);
  veil.material = veilMat;
  veil.rotation.y = Math.atan2(spec.nx, spec.nz);
  veil.position.set(spec.x + spec.nx * 0.25, spec.y ?? 0.62, spec.z + spec.nz * 0.25);
  veil.isPickable = false;
  veil.parent = parent;
  veil.setEnabled(false);
  glow.addIncludedOnlyMesh(veil);

  const pool = createLightPool(scene, { radius: spec.poolRadius ?? 3.0, color: col, alpha: 0.5, y: 0.19 });
  pool.position.set(spec.x + spec.nx * 2.0, 0.19, spec.z + spec.nz * 2.0);
  pool.parent = parent;
  pool.setEnabled(false);

  return {
    setOpen(open: boolean): void {
      if (open && !veil.isEnabled()) {
        veil.setEnabled(true);
        pool.setEnabled(true);
        Animation.CreateAndStartAnimation("porta_in", veilMat, "alpha", 60, 22, 0, VEIL_ALPHA, 0);
      } else if (!open) {
        veil.setEnabled(false);
        pool.setEnabled(false);
        veilMat.alpha = 0;
      }
    },
    dispose(): void {
      glow.removeIncludedOnlyMesh(veil);
    },
  };
}

export function buildSideDoor(scene: Scene, glow: GlowLayer, parent: TransformNode, spot: DoorSpot, kind: DoorTone): SideDoorFx {
  return buildDoorFx(scene, glow, parent, { x: spot.x, z: spot.z, nx: -1, nz: 0 }, kind); // parede LESTE: o lado de dentro e -x
}
