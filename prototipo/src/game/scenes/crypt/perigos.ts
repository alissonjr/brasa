import { Color3, DynamicTexture, Matrix, Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import type { CombatDirector } from "../../combat/combatDirector";
import type { EnemyBounds, Obstaculo } from "../../actors/enemies/skeleton";
import type { PerigoId } from "../../content/descida";
import { lerColisores, type ObjetosVivos } from "./objetos";
import { montar, cx, cl, M, type Parte } from "./pecas";

/**
 * CAMADA JOGO (Brasa). PERIGOS de cada câmara: o que o mural da antessala anuncia e a sala cumpre.
 * Todos avisam antes (racha, risca o chão, brilha) e todos ferem também os mortos: servem a quem souber
 * levar a luta até eles.
 *
 *  - chao_cede (C3): a laje racha sob o peso e cai; volta segundos depois.
 *  - colunas_moveis (C4): duas mós de pedra correm num trilho.
 *  - grades_quentes (C4): grades que sopram fogo em ciclo.
 *  - fissura_quente (C6): a borda cospe fogo perto da heroína.
 *  - arena_encolhe (C7): a cada fase da Primeira, um anel de fogo aperta a luta.
 */
export interface PerigosHooks {
  combate: CombatDirector;
  objetos: () => ObjetosVivos | null;
  heroi: () => { x: number; y: number; z: number };
  brasaZ: number;
  levar: (x: number, z: number) => void;
  faseDoChefe: () => number;
  /** Primeira vez perto do perigo: o jogo ensina. */
  ensinar(id: PerigoId & ("chao_cede" | "colunas_moveis" | "grades_quentes" | "fissura_quente" | "arena_encolhe")): void;
  som(qual: "pedra" | "fogo"): void;
}
interface Laje { x: number; z: number; no: Mesh; rachas: Mesh; buraco: Mesh; t: number; estado: "firme" | "racha" | "caida" | "volta" }
interface Mo { no: TransformNode; roda: Mesh; x: number; z0: number; z1: number; z: number; s: number; espera: number; feriu: Map<object, number> }
interface Grade { x: number; z: number; brilho: StandardMaterial; t: number; soprou: boolean }

const LAJE = 2.5;
const RAIO_ANEL = [99, 99, 13, 10.5]; // por fase da Primeira

export class Perigos {
  /** Onde os objetos vivos não devem nascer. */
  readonly zonas: { x: number; z: number; r: number }[] = [];
  private readonly raiz: TransformNode;
  private readonly lajes: Laje[] = [];
  private readonly mos: Mo[] = [];
  private readonly grades: Grade[] = [];
  private readonly mats: StandardMaterial[] = [];
  private fissura: { t: number; alvo: { x: number; z: number; marca: Mesh; t: number } | null } | null = null;
  private anel: { no: Mesh; piso: Mesh; r: number; tic: number } | null = null;
  private tempo = 0;
  private readonly solidos: Obstaculo[];
  private readonly matAviso: StandardMaterial;

  constructor(private readonly scene: Scene, ids: readonly PerigoId[], private readonly b: EnemyBounds, private readonly evitar: { x: number; z: number; r: number }[], private readonly h: PerigosHooks) {
    this.raiz = new TransformNode("perigos", scene);
    this.solidos = lerColisores(scene, b.maxX + 1.5);
    this.matAviso = this.liso("perigo_aviso", "#ff6a24");
    if (ids.includes("chao_cede")) this.porLajes();
    if (ids.includes("colunas_moveis")) this.porMos();
    if (ids.includes("grades_quentes")) this.porGrades();
    if (ids.includes("fissura_quente")) this.fissura = { t: 5, alvo: null };
    if (ids.includes("arena_encolhe")) this.porAnel();
  }

  private liso(nome: string, cor: string): StandardMaterial {
    const m = new StandardMaterial(nome, this.scene);
    m.disableLighting = true;
    m.diffuseColor = Color3.Black();
    m.specularColor = Color3.Black();
    m.emissiveColor = Color3.FromHexString(cor);
    m.backFaceCulling = false;
    m.zOffset = -2;
    this.mats.push(m);
    return m;
  }
  private livre(x: number, z: number, mx: number, mz: number): boolean {
    const b = this.b;
    if (x - mx < b.minX || x + mx > b.maxX || z - mz < b.minZ || z + mz > b.maxZ) return false;
    if (this.evitar.some((e) => Math.hypot(x - e.x, z - e.z) < e.r + Math.min(mx, mz))) return false;
    if (this.zonas.some((e) => Math.hypot(x - e.x, z - e.z) < e.r + Math.min(mx, mz))) return false;
    return !this.solidos.some((o) => x + mx > o.minX && x - mx < o.maxX && z + mz > o.minZ && z - mz < o.maxZ);
  }
  private disco(r: number, mat: StandardMaterial, vis: number): Mesh {
    const d = MeshBuilder.CreateDisc("perigo_marca", { radius: r, tessellation: 28 }, this.scene);
    d.rotation.x = Math.PI / 2;
    d.position.y = 0.22;
    d.material = mat;
    d.visibility = vis;
    d.isPickable = false;
    d.metadata = { noOutline: true };
    d.parent = this.raiz;
    return d;
  }
  private ferirHeroi(dano: number): void {
    this.h.combate.ferirHeroi(dano);
  }

  // --- C3: o chão que cede ---

  private porLajes(): void {
    const breu = this.liso("perigo_buraco", "#050404");
    const { minZ, maxZ } = this.b;
    for (let i = 0; i < 7; i++) {
      const z = minZ + 7 + ((maxZ - minZ - 12) * i) / 6;
      const x = [-2.6, 1.9, -0.4, 3.4, -3.6, 1.2, -1.8][i]!;
      if (!this.livre(x, z, LAJE / 2, LAJE / 2)) continue;
      const no = montar(this.scene, "laje_solta", [
        // Quatro cacos mal assentados: lê-se como remendo no piso, não como placa nova.
        cx("#3b3e3d", -0.62, 0.05, -0.66, 1.14, 0.16, 1.06, 0, 0.03), cx("#434543", 0.6, 0.06, -0.55, 1.1, 0.17, 1.24, 0, -0.04),
        cx("#454744", -0.5, 0.055, 0.6, 1.34, 0.15, 1.2, 0, -0.03), cx("#383b3a", 0.72, 0.045, 0.68, 0.94, 0.16, 1.02, 0, 0.05),
      ], this.raiz);
      no.position.set(x, 0.05, z);
      const rachas = montar(this.scene, "laje_rachas", Array.from({ length: 15 }, (_, k) => {
        // Rachas em raio, cada braço em três trechos tortos que afinam.
        const br = k % 5, tr = Math.floor(k / 5), a = br * 1.257 + i + Math.sin(br * 3 + tr * 2.1) * 0.28, d = 0.18 + tr * 0.34;
        return cx("#0e0c0b", Math.sin(a) * d, 0.15, Math.cos(a) * d, 0.075 - tr * 0.02, 0.015, 0.38, 0, a + Math.sin(k * 2.7) * 0.4);
      }), no);
      const buraco = MeshBuilder.CreatePlane("buraco", { size: LAJE }, this.scene);
      buraco.rotation.x = Math.PI / 2;
      buraco.position.set(x, 0.13, z);
      buraco.material = breu;
      buraco.isPickable = false;
      buraco.metadata = { noOutline: true };
      buraco.parent = this.raiz;
      buraco.setEnabled(false);
      this.lajes.push({ x, z, no, rachas, buraco, t: 0, estado: "firme" });
      this.zonas.push({ x, z, r: LAJE * 0.7 });
    }
  }
  private dentroDaLaje(l: Laje, x: number, z: number): boolean {
    return Math.abs(x - l.x) < LAJE / 2 && Math.abs(z - l.z) < LAJE / 2;
  }
  private moverLaje(l: Laje, dt: number): void {
    const h = this.h.heroi();
    if (l.estado === "firme") {
      if (!this.dentroDaLaje(l, h.x, h.z)) return;
      l.estado = "racha";
      l.t = 0;
      this.h.som("pedra");
      this.h.combate.impacto(new Vector3(l.x, 0.3, l.z), 8, 0.03, false);
      return;
    }
    l.t += dt;
    if (l.estado === "racha") {
      l.no.position.x = l.x + Math.sin(l.t * 70) * 0.03;
      l.no.position.y = 0.05 - l.t * 0.05;
      l.rachas.scaling.set(1 + l.t * 0.5, 1, 1 + l.t * 0.5);
      if (l.t < 0.95) return;
      l.estado = "caida";
      l.t = 0;
      l.buraco.setEnabled(true);
      this.h.som("pedra");
      this.h.combate.impacto(new Vector3(l.x, 0.4, l.z), 34, 0.12);
      if (this.dentroDaLaje(l, h.x, h.z)) {
        this.ferirHeroi(22);
        // Agarra-se na beira mais próxima em vez de ficar de pé no vazio.
        const dx = h.x - l.x, dz = h.z - l.z, fora = LAJE / 2 + 0.55;
        if (Math.abs(dx) > Math.abs(dz)) this.h.levar(l.x + Math.sign(dx || 1) * fora, h.z);
        else this.h.levar(h.x, l.z + Math.sign(dz || -1) * fora);
      }
      this.h.combate.ferirArea(l.x, l.z, LAJE * 0.6, 45, { cambaleio: 1.6 });
    } else if (l.estado === "caida") {
      l.no.position.y = 0.05 - Math.min(3, l.t * l.t * 9);
      l.no.setEnabled(l.t < 0.55);
      if (l.t < 7) return;
      l.estado = "volta";
      l.t = 0;
      l.no.setEnabled(true);
    } else {
      l.no.position.set(l.x, 0.05 - 0.9 * Math.max(0, 1 - l.t / 1.2), l.z);
      l.rachas.scaling.setAll(1);
      if (l.t < 1.2) return;
      l.buraco.setEnabled(false);
      if (!this.dentroDaLaje(l, h.x, h.z)) l.estado = "firme";
    }
  }

  // --- C4: as mós ---

  private porMos(): void {
    const { minZ, maxZ } = this.b;
    for (const lado of [-1, 1]) {
      // O trilho mais longo sem nada no caminho, perto da pista central.
      let melhor: { x: number; z0: number; z1: number } | null = null;
      for (let ax = 2; ax <= 8.6; ax += 0.3) {
        let ini: number | null = null;
        for (let z = minZ + 2.5; z <= maxZ + 0.01; z += 0.4) {
          const ok = z < maxZ - 1 && this.livre(lado * ax, z, 0.95, 0.75);
          if (ok && ini === null) ini = z;
          if (!ok && ini !== null) {
            if (!melhor || z - 0.4 - ini > melhor.z1 - melhor.z0 + 1.2) melhor = { x: lado * ax, z0: ini, z1: z - 0.4 };
            ini = null;
          }
        }
      }
      if (!melhor || melhor.z1 - melhor.z0 < 4.5) continue;
      const { x, z0, z1 } = melhor, meio = (z0 + z1) / 2, comp = z1 - z0 + 1.6;
      montar(this.scene, "mo_trilho", [cx("#1b1817", x, 0.13, meio, 0.7, 0.05, comp), cx(M.ferro, x - 0.42, 0.16, meio, 0.09, 0.08, comp), cx(M.ferro, x + 0.42, 0.16, meio, 0.09, 0.08, comp)], this.raiz);
      const no = new TransformNode("mo", this.scene);
      no.parent = this.raiz;
      const partes: Parte[] = [cl(M.pedraC, 0, 0, 0, 0.62, 1.9, 1.9, 0, 0, Math.PI / 2), cl(M.pedra, 0, 0, 0, 0.68, 1.25, 1.25, 0, 0, Math.PI / 2), cl(M.ferro, 0, 0, 0, 1.15, 0.24, 0.24, 0, 0, Math.PI / 2), ...[0, 1, 2, 3].map((k) => cx("#3c3a37", 0, Math.cos(k * 0.785) * 0.0, 0, 0.7, 1.86, 0.06, k * 0.785))];
      const roda = montar(this.scene, "mo_roda", partes, no);
      roda.position.y = 1.08;
      this.mos.push({ no, roda, x, z0, z1, z: lado < 0 ? z0 : z1, s: lado < 0 ? 1 : -1, espera: 1.5, feriu: new Map() });
      no.position.set(x, 0, lado < 0 ? z0 : z1);
      for (let z = z0; z <= z1; z += 1.2) this.zonas.push({ x, z, r: 1.15 });
    }
  }
  private moverMo(m: Mo, dt: number): void {
    if (m.espera > 0) {
      m.espera -= dt;
      m.no.position.x = m.x + (m.espera < 0.7 ? Math.sin(m.espera * 60) * 0.025 : 0); // treme antes de partir
      if (m.espera <= 0) this.h.som("pedra");
      return;
    }
    const v = 4.6;
    m.z += m.s * v * dt;
    m.roda.rotation.x += (m.s * v * dt) / 0.95;
    if ((m.s > 0 && m.z >= m.z1) || (m.s < 0 && m.z <= m.z0)) {
      m.z = m.s > 0 ? m.z1 : m.z0;
      m.s *= -1;
      m.espera = 2.1;
      m.feriu.clear();
      this.h.combate.impacto(new Vector3(m.x, 0.4, m.z), 10, 0.03, false);
    }
    m.no.position.set(m.x, 0, m.z);
    const h = this.h.heroi();
    if (Math.abs(h.x - m.x) < 0.72 && Math.abs(h.z - m.z) < 1.05 && h.y < 2.4 && !m.feriu.has(this)) {
      m.feriu.set(this, 1);
      this.ferirHeroi(24);
    }
    if (!m.feriu.has(m) && this.h.combate.ferirArea(m.x, m.z + m.s * 0.5, 0.65, 40, { cambaleio: 1.2, empurrao: 6 }) > 0) m.feriu.set(m, 1);
  }

  // --- C4: grades quentes ---

  private porGrades(): void {
    for (const [x0, z0] of [[0, -3.4], [-5.4, 1.4], [5.4, -1]] as const) {
      let p: { x: number; z: number } | null = null;
      for (let n = 0; n < 90 && !p; n++) {
        const a = n * 2.4, r = Math.sqrt(n) * 0.4;
        const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
        if (this.livre(x, z, 1.15, 1.15)) p = { x, z };
      }
      if (!p) continue;
      const { x, z } = p;
      montar(this.scene, "grade_quente", [
        ...[-1, 1].flatMap((s) => [cx(M.ferro, x + s * 1.05, 0.15, z, 0.16, 0.09, 2.2), cx(M.ferro, x, 0.15, z + s * 1.05, 2.2, 0.09, 0.16)]),
        ...[-0.7, -0.35, 0, 0.35, 0.7].map((d) => cx(M.ferroC, x + d, 0.15, z, 0.09, 0.07, 2.0)),
      ], this.raiz);
      const brilho = this.liso("grade_brilho", "#1a0b05");
      const f = MeshBuilder.CreatePlane("grade_fundo", { size: 2.05 }, this.scene);
      f.rotation.x = Math.PI / 2;
      f.position.set(x, 0.12, z);
      f.material = brilho;
      f.isPickable = false;
      f.metadata = { noOutline: true };
      f.parent = this.raiz;
      this.grades.push({ x, z, brilho, t: this.grades.length * 2.3, soprou: false });
      this.zonas.push({ x, z, r: 1.5 });
    }
  }
  private moverGrade(g: Grade, dt: number): void {
    g.t = (g.t + dt) % 7.5;
    const aviso = Math.max(0, Math.min(1, (g.t - 3.2) / 1.6));
    const quente = g.t > 4.8 ? Math.max(0, 1 - (g.t - 6.6) / 0.9) : aviso * 0.8;
    g.brilho.emissiveColor.set(0.08 + 0.92 * quente, 0.04 + 0.34 * quente, 0.02 + 0.07 * quente);
    if (g.t < 1) g.soprou = false;
    if (g.t < 4.8 || g.soprou) return;
    g.soprou = true;
    this.h.objetos()?.incendiar(g.x, g.z, 1.15, 1.9);
  }

  // --- C6: a borda cospe fogo ---

  private moverFissura(dt: number): void {
    const f = this.fissura!;
    if (f.alvo) {
      const a = f.alvo;
      a.t += dt;
      const k = Math.min(1, a.t / 1.15);
      a.marca.visibility = 0.12 + 0.35 * k;
      a.marca.scaling.setAll(0.35 + 0.65 * k);
      if (k < 1) return;
      a.marca.dispose();
      f.alvo = null;
      const h = this.h.heroi();
      if (Math.hypot(h.x - a.x, h.z - a.z) < 1.7) this.ferirHeroi(14);
      this.h.combate.ferirArea(a.x, a.z, 1.7, 30, { fogo: true, empurrao: 4 });
      this.h.combate.impacto(new Vector3(a.x, 0.6, a.z), 34, 0.07);
      this.h.objetos()?.incendiar(a.x, a.z, 1.2, 2.2);
      return;
    }
    if (!this.h.combate.emLuta || (f.t -= dt) > 0) return;
    f.t = 6;
    // Só alcança quem luta na metade de fora: o centro é o lugar seguro.
    const h = this.h.heroi();
    if (Math.abs(h.x) < this.b.maxX * 0.38) return;
    const x = Math.max(this.b.minX + 1, Math.min(this.b.maxX - 1, h.x + Math.sign(h.x) * 0.5));
    const marca = this.disco(1.7, this.matAviso, 0.12);
    marca.position.x = x;
    marca.position.z = h.z;
    f.alvo = { x, z: h.z, marca, t: 0 };
  }

  // --- C7: o anel que aperta ---

  private porAnel(): void {
    // Cortina de fogo: um cilindro sem tampa, com labaredas pintadas que correm e somem no alto.
    const tex = new DynamicTexture("anel_tex", { width: 512, height: 128 }, this.scene, true);
    const g = tex.getContext() as unknown as CanvasRenderingContext2D;
    for (let i = 0; i < 90; i++) {
      const x = (i * 197) % 512, alto = 34 + ((i * 53) % 78), larg = 9 + ((i * 31) % 15);
      for (const dx of [-512, 0, 512]) {
        const q = g.createLinearGradient(0, 128, 0, 128 - alto);
        q.addColorStop(0, "rgba(255,176,84,0.55)");
        q.addColorStop(0.45, "rgba(255,98,30,0.3)");
        q.addColorStop(1, "rgba(150,24,8,0)");
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(x + dx - larg, 128);
        g.quadraticCurveTo(x + dx - larg * 0.8, 128 - alto * 0.5, x + dx + larg * 0.4, 128 - alto);
        g.quadraticCurveTo(x + dx + larg * 0.9, 128 - alto * 0.45, x + dx + larg, 128);
        g.fill();
      }
    }
    tex.hasAlpha = true;
    tex.update();
    tex.uScale = 7;
    const mat = this.liso("anel_fogo", "#000000");
    mat.emissiveTexture = tex;
    mat.opacityTexture = tex;
    mat.emissiveColor = Color3.Black(); // a cor vem só da pintura
    mat.disableDepthWrite = true;
    const no = MeshBuilder.CreateCylinder("anel_chamas", { height: 2.4, diameter: 2, tessellation: 56, cap: Mesh.NO_CAP }, this.scene);
    no.bakeTransformIntoVertices(Matrix.Translation(0, 1.2, 0));
    no.material = mat;
    no.isPickable = false;
    no.parent = this.raiz;
    no.metadata = { noOutline: true, noDepth: true };
    const piso = MeshBuilder.CreateTorus("anel_piso", { diameter: 2, thickness: 0.012, tessellation: 64 }, this.scene);
    piso.material = this.matAviso;
    piso.isPickable = false;
    piso.metadata = { noOutline: true };
    piso.parent = this.raiz;
    this.anel = { no, piso, r: 0, tic: 0 };
    for (const m of [no, piso]) { m.position.set(0, 0.1, this.meioDaArena()); m.setEnabled(false); }
  }
  /** O anel fecha em direção à Brasa: o lugar de segurar [R] diante dela fica sempre dentro. */
  private meioDaArena(r = 99): number {
    return Math.max((this.b.minZ + this.b.maxZ) / 2, this.h.brasaZ - 1.1 - r);
  }
  private moverAnel(dt: number): void {
    const a = this.anel!;
    const alvo = this.h.combate.bossActive ? RAIO_ANEL[this.h.faseDoChefe()]! : 99;
    if (alvo > 90) {
      if (a.r > 0) { a.r = 0; a.no.setEnabled(false); a.piso.setEnabled(false); }
      return;
    }
    if (a.r === 0) { a.r = 19; a.no.setEnabled(true); a.piso.setEnabled(true); this.h.som("fogo"); }
    a.r = Math.max(alvo, a.r - dt * 2.4);
    a.no.scaling.set(a.r, 1 + 0.18 * Math.sin(this.tempo * 9), a.r);
    a.no.rotation.y = this.tempo * 0.12;
    a.no.scaling.y *= 1 + 0.12 * Math.sin(this.tempo * 5.3 + 1);
    a.piso.scaling.set(a.r, 1, a.r);
    const meio = this.meioDaArena(a.r);
    a.no.position.z = a.piso.position.z = meio;
    if ((a.tic -= dt) > 0) return;
    const h = this.h.heroi();
    if (Math.hypot(h.x, h.z - meio) < a.r) return;
    a.tic = 0.7;
    this.ferirHeroi(9);
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.tempo += dt;
    const h = this.h.heroi();
    const perto = (o: { x: number; z: number }): boolean => Math.hypot(o.x - h.x, o.z - h.z) < 3.4;
    if (this.lajes.some(perto)) this.h.ensinar("chao_cede");
    if (this.mos.some(perto)) this.h.ensinar("colunas_moveis");
    if (this.grades.some(perto)) this.h.ensinar("grades_quentes");
    if (this.fissura?.alvo) this.h.ensinar("fissura_quente");
    if (this.anel && this.anel.r > 0) this.h.ensinar("arena_encolhe");
    for (const l of this.lajes) this.moverLaje(l, dt);
    for (const m of this.mos) this.moverMo(m, dt);
    for (const g of this.grades) this.moverGrade(g, dt);
    if (this.fissura) this.moverFissura(dt);
    if (this.anel) this.moverAnel(dt);
  }

  dispose(): void {
    this.raiz.dispose(false, false);
    for (const m of this.mats) m.dispose(false, true);
  }
}
