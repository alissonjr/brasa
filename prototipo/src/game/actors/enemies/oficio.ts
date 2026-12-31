import { Color3, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { Mesh, Scene } from "@babylonjs/core";
import { getActorLight } from "@engine";
import { fundirPecas } from "../fundirPecas";
import { buildCapturedWeapon } from "../weapons";

/**
 * CAMADA JOGO (Brasa). OFÍCIO: o que cada morto ainda carrega do trabalho que fazia em vida. É o que
 * separa um carvoeiro de um vigia na silhueta vista do alto, sobre os mesmos corpos. Peças low-poly
 * procedurais presas aos ossos (mão e costas), com materiais compartilhados pela cena inteira: a
 * instância do morto só é dona das malhas, que o `dispose` da raiz libera.
 *
 * As peças das costas são montadas em coordenadas de MUNDO na pose de encaixe (frente = +Z, em metros)
 * e depois presas ao osso, então não dependem dos eixos locais do rig.
 */
export type Oficio = "guarda" | "batedor" | "antigo" | "carvoeiro" | "carregador" | "mensageira" | "rezador" | "vigia" | "porteiro" | "escriva" | "cozinheira" | "gravador" | "amortalhadora" | "lanterneiro";

const CORES = {
  vime: ["#6b4d30", "#000000"], madeira: ["#5a402a", "#000000"], pano: ["#8d8271", "#000000"], corda: ["#a08a63", "#000000"],
  vermelho: ["#8e2f22", "#1c0503"], ferro: ["#7b7f86", "#000000"], brasa: ["#ff7a24", "#ff6a14"], papel: ["#d9c8a2", "#1d180e"],
  luz: ["#ffd08a", "#ffb45a"], couro: ["#4a3323", "#000000"], pedra: ["#a7a196", "#000000"], osso: ["#d8cdb8", "#000000"],
} as const;
type Cor = keyof typeof CORES;

const mats = new WeakMap<Scene, Map<Cor, StandardMaterial>>();
function mat(scene: Scene, c: Cor): StandardMaterial {
  let m = mats.get(scene);
  if (!m) mats.set(scene, (m = new Map()));
  let r = m.get(c);
  if (!r) {
    r = new StandardMaterial(`oficio_${c}`, scene);
    r.diffuseColor = Color3.FromHexString(CORES[c][0]);
    r.emissiveColor = Color3.FromHexString(CORES[c][1]);
    r.specularColor = Color3.Black();
    r.maxSimultaneousLights = 8;
    m.set(c, r);
  }
  return r;
}

export function vestirOficio(scene: Scene, model: TransformNode, oficio: Oficio, nomeado = false): void {
  const nos = new Map<string, TransformNode>();
  for (const n of model.getChildTransformNodes(false)) nos.set(n.name.replace(/^Clone of /, ""), n as TransformNode);
  const maoD = nos.get("hand_r");
  const maoE = nos.get("hand_l");
  const costas = nos.get("spine_03") ?? nos.get("spine_02");
  const quadril = nos.get("pelvis") ?? costas;
  const cabeca = nos.get("Head") ?? nos.get("head");
  const luz = getActorLight(scene);

  const peca = (m: Mesh, c: Cor, pai: TransformNode, x: number, y: number, z: number): Mesh => {
    m.material = mat(scene, c);
    m.parent = pai;
    m.position.set(x, y, z);
    m.isPickable = false;
    m.metadata = { noOutline: true };
    return m;
  };
  const caixa = (n: string, w: number, h: number, d: number): Mesh => MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, scene);
  const cil = (n: string, h: number, a: number, b: number, t = 8): Mesh => MeshBuilder.CreateCylinder(n, { height: h, diameterTop: a, diameterBottom: b, tessellation: t }, scene);

  /** Prende um grupo montado em volta do osso (x direita, y cima, z frente) e o deixa seguir a animação. */
  const noOsso = (osso: TransformNode | undefined, montar: (raiz: TransformNode) => void): void => {
    if (!osso) return;
    osso.computeWorldMatrix(true);
    const raiz = new TransformNode("oficio", scene);
    raiz.position.copyFrom(osso.getAbsolutePosition());
    montar(raiz);
    fundirPecas(raiz);
    raiz.computeWorldMatrix(true);
    raiz.setParent(osso);
    luz.include(raiz);
  };
  /** Arma na mão: +Y da peça deita para a frente da palma (mesma medida da heroína). */
  const naMao = (mao: TransformNode | undefined, no: TransformNode, escala = 1): void => {
    if (!mao) { no.dispose(); return; }
    no.parent = mao;
    no.position.set(-0.035, 0.01, 0);
    no.rotation.set(Math.PI / 2, 0, 0);
    no.scaling.scaleInPlace(escala);
    for (const m of no.getChildMeshes(false)) m.metadata = { ...(m.metadata ?? {}), noOutline: true };
    luz.include(no);
  };
  const lanterna = (mao: TransformNode | undefined, r = 1): void => noOsso(mao, (g) => {
    peca(caixa("lant_base", 0.17 * r, 0.03, 0.17 * r), "ferro", g, 0, -0.38 * r, 0);
    peca(caixa("lant_luz", 0.11 * r, 0.17 * r, 0.11 * r), "luz", g, 0, -0.27 * r, 0);
    peca(cil("lant_topo", 0.08 * r, 0.03, 0.2 * r, 4), "ferro", g, 0, -0.14 * r, 0);
    peca(cil("lant_alca", 0.12 * r, 0.02, 0.02, 5), "ferro", g, 0, -0.05 * r, 0);
  });

  switch (oficio) {
    case "guarda":
      naMao(maoD, buildCapturedWeapon(scene, "espada"), 0.75);
      break;
    case "antigo":
      naMao(maoD, buildCapturedWeapon(scene, "clava"), 0.9);
      break;
    case "batedor":
      // Novelo na cintura: era assim que achavam o caminho de volta.
      noOsso(quadril, (g) => {
        peca(MeshBuilder.CreateSphere("novelo", { diameter: 0.24, segments: 6 }, scene), "vermelho", g, 0.2, 0.02, 0.05);
        const fio = peca(MeshBuilder.CreateTorus("fio", { diameter: 0.36, thickness: 0.045, tessellation: 12 }, scene), "vermelho", g, 0, 0.05, 0);
        fio.scaling.z = 0.8;
      });
      break;
    case "carvoeiro":
      noOsso(costas, (g) => {
        peca(cil("cesto", 0.5, 0.5, 0.34, 9), "vime", g, 0, 0.02, -0.32);
        peca(MeshBuilder.CreateTorus("cesto_aro", { diameter: 0.5, thickness: 0.05, tessellation: 9 }, scene), "couro", g, 0, 0.27, -0.32);
        peca(cil("brasas", 0.06, 0.4, 0.44, 7), "brasa", g, 0, 0.27, -0.32);
        for (let i = 0; i < 3; i++) peca(MeshBuilder.CreatePolyhedron("carvao", { type: 2, size: 0.07 }, scene), i === 1 ? "brasa" : "couro", g, -0.1 + i * 0.1, 0.33, -0.3 - (i % 2) * 0.08);
      });
      break;
    case "carregador":
      // A última carga: um corpo enrolado em pano, atravessado nas costas e amarrado com corda.
      noOsso(costas, (g) => {
        const carga = new TransformNode("carga", scene);
        carga.parent = g;
        carga.position.set(0, 0.16, -0.36);
        carga.rotation.z = 0.16;
        const corpo = peca(MeshBuilder.CreateCapsule("mortalha", { height: 1.25, radius: 0.2, tessellation: 9, subdivisions: 1 }, scene), "pano", carga, 0, 0, 0);
        corpo.rotation.z = Math.PI / 2;
        corpo.scaling.x = 0.85;
        for (const x of [-0.32, 0.02, 0.34]) {
          const c = peca(MeshBuilder.CreateTorus("amarra", { diameter: 0.4, thickness: 0.045, tessellation: 10 }, scene), "corda", carga, x, 0, 0);
          c.rotation.z = Math.PI / 2;
        }
        for (const s of [-1, 1]) {
          const al = peca(caixa("alca", 0.07, 0.5, 0.04), "corda", g, s * 0.17, 0, 0.15);
          al.rotation.z = s * 0.25;
        }
      });
      break;
    case "mensageira":
      noOsso(costas, (g) => {
        const gola = peca(MeshBuilder.CreateTorus("lenco", { diameter: 0.27, thickness: 0.1, tessellation: 10 }, scene), "vermelho", g, 0, 0.22, 0.01);
        gola.scaling.y = 0.8;
        for (const s of [-1, 1]) {
          const tira = peca(caixa("tira", 0.09, 0.62, 0.02), "vermelho", g, s * 0.06, -0.08, -0.24);
          tira.rotation.x = 0.35;
          tira.rotation.z = s * 0.1;
        }
        peca(caixa("bolsa", 0.28, 0.22, 0.1), "couro", g, 0.2, -0.32, -0.1);
      });
      break;
    case "rezador":
      naMao(maoD, buildCapturedWeapon(scene, "cajado"), 0.85);
      break;
    case "vigia":
      noOsso(costas, (g) => {
        const al = peca(cil("aljava", 0.5, 0.15, 0.11, 7), "couro", g, 0.08, 0.04, -0.2);
        al.rotation.z = -0.35;
        for (let i = 0; i < 4; i++) {
          const f = peca(cil("dardo", 0.32, 0.025, 0.025, 4), "osso", g, 0.16 + (i % 2) * 0.05, 0.36, -0.17 - (i > 1 ? 0.05 : 0));
          f.rotation.z = -0.35;
        }
      });
      break;
    // --- Lembrados (NPCs) ---
    case "porteiro":
      noOsso(quadril, (g) => {
        const aro = peca(MeshBuilder.CreateTorus("chaveiro", { diameter: 0.2, thickness: 0.025, tessellation: 12 }, scene), "ferro", g, 0.2, -0.05, 0.1);
        aro.rotation.x = Math.PI / 2;
        for (let i = 0; i < 4; i++) peca(caixa("chave", 0.025, 0.17, 0.02), "ferro", g, 0.13 + i * 0.045, -0.2 - (i % 2) * 0.03, 0.11);
      });
      lanterna(maoE);
      break;
    case "escriva":
      noOsso(maoE, (g) => {
        peca(caixa("livro", 0.26, 0.06, 0.34), "couro", g, 0, 0.02, 0.08);
        peca(caixa("folhas", 0.23, 0.05, 0.31), "papel", g, 0, 0.04, 0.09);
      });
      noOsso(costas, (g) => { for (const s of [-1, 0, 1]) { const r = peca(cil("rolo", 0.5, 0.08, 0.08, 7), "papel", g, s * 0.09, 0.05, -0.2); r.rotation.z = 0.2 * s; } });
      break;
    case "cozinheira":
      noOsso(quadril, (g) => {
        peca(caixa("avental", 0.34, 0.5, 0.03), "pano", g, 0, -0.18, 0.17);
      });
      noOsso(costas, (g) => {
        const p = peca(cil("panela", 0.12, 0.42, 0.32, 10), "ferro", g, 0, 0, -0.24);
        p.rotation.x = Math.PI / 2;
      });
      break;
    case "gravador":
      noOsso(costas, (g) => {
        const l = peca(caixa("lapide", 0.42, 0.56, 0.08), "pedra", g, 0, 0, -0.24);
        l.rotation.x = -0.05;
        peca(cil("lapide_topo", 0.08, 0.42, 0.42, 14), "pedra", l, 0, 0.28, 0).rotation.x = Math.PI / 2;
      });
      break;
    case "amortalhadora":
      noOsso(cabeca, (g) => {
        const v = peca(MeshBuilder.CreateSphere("veu", { diameter: 0.36, segments: 8, slice: 0.62 }, scene), "pano", g, 0, 0.1, -0.02);
        v.scaling.set(1, 1.05, 1.1);
        const q = peca(caixa("veu_queda", 0.32, 0.5, 0.03), "pano", g, 0, -0.18, -0.19);
        q.rotation.x = 0.12;
      });
      break;
    case "lanterneiro":
      lanterna(maoD);
      lanterna(maoE, 0.7);
      noOsso(costas, (g) => { for (const [x, y] of [[-0.14, 0.1], [0.14, 0.06], [0, -0.16]] as const) peca(caixa("lant_costas", 0.13, 0.18, 0.13), y > 0.08 ? "luz" : "ferro", g, x, y, -0.24); });
      break;
  }

  // Morto com nome: a tira de pano clara no braço com que foi enterrado. Lê-se do alto como um sinal.
  if (nomeado) {
    noOsso(costas, (g) => {
      const f = peca(MeshBuilder.CreateTorus("faixa", { diameter: 0.5, thickness: 0.07, tessellation: 14 }, scene), "luz", g, 0, 0.02, 0);
      f.rotation.z = 0.7;
      f.scaling.set(1.1, 1, 0.75);
    });
  }
}
