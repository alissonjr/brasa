import { MeshBuilder } from "@babylonjs/core";
import type { AntessalaKit, Peca } from "./types";
import { ancoras } from "./planta";

/**
 * CAMADA JOGO (Brasa). MOBÍLIA da antessala. As sete antessalas tinham as peças de função (escada,
 * braseiro, armário, ofício, mural, porta) e muito chão vazio em volta: liam como a mesma sala com outro
 * nome. Aqui entra o que faz de cada uma um lugar: os bancos de quem se aquecia, o canto de quem ficou
 * e o que dá nome à sala (a carga da Boca, a mesa do Scriptorium, as talhas da Botica, as placas da
 * Sala dos Nomes, a mesa da Ordem, as velas do Limiar).
 *
 * Regras de planta (antessala/planta.ts): a câmera alta vem do sudoeste, então nas paredes sul e oeste
 * só entra coisa baixa; o caminho entre escada, braseiro, armário, ofício, mural e porta fica livre.
 * Tudo é modelo do kit em lote (entra na fusão estática da sala) ou caixa de cor lisa; sem interação.
 */
export function construirMobilia(kit: AntessalaKit): Peca {
  const a = ancoras(kit.def.index);
  const X = a.halfX, Z = a.halfZ, i = kit.def.index;
  type O = { y?: number; r?: number; e?: number; rx?: number; rz?: number; solido?: boolean; sombra?: boolean };
  const m = (nome: string, x: number, z: number, o: O = {}): void =>
    kit.batch(nome, { x, z, y: o.y, rotY: o.r, rotX: o.rx, rotZ: o.rz, scale: o.e, collider: o.solido }, o.sombra ?? !!o.solido);
  const mats = new Map<string, ReturnType<AntessalaKit["flatMaterial"]>>();
  const caixa = (hex: string, x: number, y: number, z: number, w: number, h: number, d: number, r = 0): void => {
    const b = MeshBuilder.CreateBox("mobilia_caixa", { width: w, height: h, depth: d }, kit.scene);
    let mat = mats.get(hex);
    if (!mat) { mat = kit.flatMaterial("mobilia_" + hex.slice(1), hex); mats.set(hex, mat); }
    b.material = mat;
    b.position.set(x, y, z);
    b.rotation.y = r;
    b.isPickable = false;
    b.receiveShadows = true;
    kit.track(b);
  };
  /** Tapete tecido e gasto (fundo, barras, losangos), deitado no chão. */
  const tapete = (x: number, z: number, w: number, d: number, r: number, cores: [string, string, string]): void => {
    const c = Math.cos(r), s = Math.sin(r);
    const em = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
    caixa(cores[0], x, 0.018, z, w, 0.02, d, r);
    for (const sx of [-1, 1]) { const [bx, bz] = em(sx * (w / 2 - 0.1), 0); caixa(cores[1], bx, 0.03, bz, 0.08, 0.012, d, r); }
    const n = Math.max(1, Math.round(d / 0.9) - 1);
    for (let k = 0; k < n; k++) { const [lx, lz] = em(0, (k - (n - 1) / 2) * 0.8); caixa(cores[2], lx, 0.03, lz, 0.3, 0.012, 0.3, r + Math.PI / 4); }
  };
  const TERRA: [string, string, string] = ["#2c2826", "#4b4638", "#3b2c28"];
  const VINHO: [string, string, string] = ["#2e2529", "#4a4236", "#47302f"];
  const NOITE: [string, string, string] = ["#252a30", "#46443a", "#39434c"];

  // --- EM VOLTA DO BRASEIRO: os bancos de quem se aquecia e o que ficou neles. Na última, ninguém se senta.
  const bx = a.braseiro.x, bz = a.braseiro.z;
  if (i < 6) {
    // Banco comprido de tábua clara (o do kit é quase preto e some no chão da antessala).
    const banco = (x: number, z: number, r: number): void => {
      const c = Math.cos(r), sn = Math.sin(r);
      caixa("#5b4a38", x, 0.44, z, 1.9, 0.09, 0.5, r);
      for (const l of [-0.72, 0.72]) caixa("#46392c", x + l * c, 0.2, z - l * sn, 0.12, 0.4, 0.42, r);
      kit.collider(x, z, Math.abs(c) * 1.9 + Math.abs(sn) * 0.5, Math.abs(sn) * 1.9 + Math.abs(c) * 0.5, 0.5);
    };
    banco(bx - 2.5, bz + 0.1, Math.PI / 2 + 0.06);
    banco(bx + 1.7, bz + 2.2, -0.5);
    m(i % 2 ? "f_pillow_A" : "f_pillow_B", bx - 2.5, bz + 0.6, { y: 0.5, e: 0.7, r: 0.4 });
    m("r_bowl", bx + 1.5, bz + 2.1, { y: 0.5, e: 0.32 });
    if (i % 3 === 0) m("d_stool", bx + 2.4, bz - 0.9, { e: 0.8, r: 0.7 });
    if (i % 3 === 1) m("d_stool", bx + 2.3, bz - 1.0, { y: 0.3, e: 0.8, r: 0.4, rz: Math.PI / 2 });
    for (let k = 0; k < 4; k++) caixa(k % 2 ? "#4c3d2e" : "#5a4935", bx - 1.3 + (k % 2) * 0.16, 0.07 + Math.floor(k / 2) * 0.13, bz + 1.75 + (k % 2) * 0.05, 0.14, 0.13, 0.62, 1.2 + k * 0.08); // lenha miúda
  }

  // --- O CANTO DE QUEM FICOU (a sudeste, onde está o lembrado do andar): tapete, banco, a lanterna, a trouxa.
  tapete(3.4, -3.2, 2.2, 1.6, 0.35, i % 3 === 0 ? TERRA : i % 3 === 1 ? VINHO : NOITE);
  m("d_stool", 4.25, -3.75, { e: 0.8, r: 0.5 });
  m("lantern_standing", 4.75, -2.75, { e: 0.9, r: i });
  m("d_trunk_small_A", 4.9, -3.9, { e: 0.9, r: -0.5 });
  m("r_bowl", 3.7, -4.05, { e: 0.3 });

  // --- O QUE DÁ NOME À SALA.
  const sul = -Z + 1.0, leste = X - 1.0;
  if (i === 0) {
    // A BOCA: a carga que desceu e ninguém levou adiante; o banco de espera na parede leste.
    m("d_crates_stacked", 1.6, sul + 0.05, { e: 0.55, r: 0.12, solido: true });
    m("d_barrel_small_stack", 3.3, sul - 0.1, { e: 0.6, r: 0.05, solido: true });
    m("r_crate_potatoes", 0.2, sul, { e: 0.45, r: -0.1, solido: true });
    for (let k = 0; k < 4; k++) m("d_box_small", 5.1, sul + 0.1, { y: k > 1 ? 0.7 : 0, e: 0.7, r: k * 0.2 });
    for (let k = 0; k < 4; k++) caixa(k % 2 ? "#7d6a48" : "#6c5a3c", 0.9, 0.05 + k * 0.085, sul + 1.1, 0.8 - k * 0.1, 0.085, 0.8 - k * 0.1, k * 0.5); // rolo de corda
    m("f_table_low", leste - 0.1, 1.4, { e: 0.8, r: Math.PI / 2, solido: true });
    m("d_table_small", leste, 3.3, { e: 0.85, solido: true });
    m("d_candle_melted", leste - 0.1, 3.2, { y: 0.85, e: 0.32 }); m("d_plate_stack", leste + 0.15, 3.5, { y: 0.85, e: 0.3 });
    m("f_pillow_B", leste - 0.1, 0.9, { y: 0.5, e: 0.7 }); m("d_trunk_medium_A", leste - 0.05, -0.7, { e: 0.9, r: Math.PI / 2, solido: true });
    tapete(leste - 1.5, 1.6, 1.5, 3.0, 0, TERRA);
  } else if (i === 1) {
    // O SCRIPTORIUM: a mesa de cópia com o trabalho pela metade, pilhas de livros que não couberam na estante.
    m("d_table_medium", 2.2, sul + 0.35, { e: 0.75, solido: true });
    m("f_book_set", 1.9, sul + 0.5, { y: 0.75, e: 0.6, r: 0.3 }); m("d_candle_melted", 2.65, sul + 0.7, { y: 0.75, e: 0.32 });
    caixa("#b4a585", 2.3, 0.765, sul + 0.15, 0.3, 0.012, 0.42, 0.2); caixa("#b4a585", 2.0, 0.77, sul - 0.05, 0.3, 0.012, 0.42, -0.5);
    m("d_stool", 2.2, sul + 1.5, { e: 0.8, r: 0.3 });
    for (const [x, z, n] of [[leste - 1.6, 2.9, 4], [leste - 0.9, 3.6, 3], [0.6, sul - 0.1, 5]] as const)
      for (let k = 0; k < n; k++) m("f_book_single", x, z, { y: 0.09 + k * 0.18, e: 0.6, r: k * 0.6 + x, rz: Math.PI / 2 });
    for (let k = 0; k < 7; k++) caixa("#b4a585", 1.2 + Math.sin(k * 2.3) * 1.3, 0.014 + k * 0.002, sul + 1.4 + Math.cos(k * 1.7) * 0.5, 0.26, 0.008, 0.36, k * 1.1);
    m("d_trunk_large_B", leste - 0.1, -1.6, { e: 0.8, r: Math.PI / 2, solido: true });
  } else if (i === 2 || i === 4) {
    // A BOTICA (e a FUNDA): talhas, caixotes de raiz, o caldeiro de preparo; na Funda, os barris do que rendia mais.
    m("r_jar_B_large", 1.0, sul, { e: 1.7 }); m("r_jar_C_large", 1.9, sul - 0.15, { e: 1.3 }); m("r_jar_D_large", 2.6, sul + 0.15, { e: 1.1 }); m("r_jar_D_small", 1.5, sul + 0.75, { e: 0.9 });
    m("r_lid_A", 2.5, sul + 0.9, { y: 0.11, e: 0.5, rx: -0.5 });
    m("r_crate_onions", 0.0, sul + 0.05, { e: 0.46, r: 0.1, solido: true }); m("r_crate_carrots", 0.1, sul + 0.1, { y: 0.39, e: 0.46, r: 0.35 });
    m("r_pot_large", -1.0, sul + 0.1, { e: 0.7, r: 0.2, solido: true });
    m("r_cuttingboard", leste - 0.3, 3.2, { y: 0.0, e: 0.45, r: 0.4 }); m("r_bowl", leste - 0.9, 3.0, { e: 0.34 }); m("r_bowl_small", leste - 0.5, 2.6, { e: 0.36 });
    if (i === 4) {
      m("d_barrel_large", 3.6, sul - 0.1, { e: 0.55, solido: true }); m("d_keg_decorated", leste - 0.6, 3.6, { e: 0.45, r: -Math.PI / 2, solido: true });
      for (let k = 0; k < 3; k++) m(["d_bottle_A_labeled_brown", "d_bottle_C_green", "d_bottle_B_brown"][k]!, 3.3 + k * 0.28, sul + 0.75, { e: 0.38, r: k });
    } else {
      m("f_cabinet_small", leste - 0.05, 3.4, { e: 0.85, r: -Math.PI / 2, solido: true });
      for (let k = 0; k < 3; k++) m(["d_bottle_A_labeled_brown", "d_bottle_C_green", "r_jar_C_medium"][k]!, leste - 0.05, 3.1 + k * 0.3, { y: 0.85, e: k === 2 ? 0.5 : 0.36, r: k });
    }
    tapete(leste - 1.6, 0.8, 1.4, 2.6, 0, i === 4 ? VINHO : NOITE);
  } else if (i === 3) {
    // A SALA DOS NOMES: placas por gravar encostadas, uma no chão com as velas de quem veio ler.
    for (let k = 0; k < 4; k++) m(k % 2 ? "h_gravemarker_B" : "gravemarker_A", 0.4 + k * 0.95, sul - 0.25, { e: 0.8, r: Math.PI + (k - 1.5) * 0.08, rx: 0.14 });
    m("h_plaque", 1.6, sul + 1.3, { e: 0.5, r: 0.2 });
    for (let k = 0; k < 6; k++) m(k % 2 ? "d_candle_melted" : "h_candle_melted", 1.6 + Math.cos(k * 1.05) * 0.85, sul + 1.3 + Math.sin(k * 1.05) * 0.8, { e: 0.3 });
    m("d_table_small", leste, 3.4, { e: 0.85, solido: true }); m("f_book_set", leste, 3.4, { y: 0.85, e: 0.6, r: Math.PI / 2 }); m("d_candle_melted", leste - 0.2, 3.0, { y: 0.85, e: 0.32 });
    m("f_table_low", leste - 0.1, -1.4, { e: 0.8, r: Math.PI / 2, solido: true });
    caixa("#565a60", 2.6, 0.03, sul + 0.6, 0.36, 0.05, 0.05, 0.7); caixa("#5b4029", 2.9, 0.05, sul + 0.75, 0.1, 0.1, 0.34, 0.7); // cinzel e maço
  } else if (i === 5) {
    // A CASA DA ORDEM: a mesa comprida das decisões, posta para quem não veio, e o baú do rol.
    const zt = Z - 4.6;
    tapete(-3.6, zt, 3.2, 5.2, 0, VINHO);
    m("d_table_long", -3.6, zt, { e: 0.8, solido: true });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) if ((k + (s > 0 ? 1 : 0)) % 4 !== 3) m("d_stool", -3.6 + s * 1.25, zt - 1.1 + k * 1.1, { e: 0.8, r: k + s });
    m("d_stool", -2.0, zt + 1.6, { y: 0.3, e: 0.8, r: 0.9, rz: Math.PI / 2 }); // um banco tombado: a última reunião acabou mal
    for (let k = 0; k < 4; k++) m(k % 2 ? "d_plate" : "r_bowl", -3.6 + (k % 2 ? 0.35 : -0.35), zt - 1.1 + k * 0.72, { y: 0.8, e: 0.3 });
    m("d_candle_melted", -3.6, zt, { y: 0.8, e: 0.34 }); m("f_book_single", -3.55, zt + 1.2, { y: 0.89, e: 0.6, r: 0.3, rz: Math.PI / 2 });
    m("d_trunk_large_B", leste - 0.1, Z - 3.4, { e: 0.85, r: Math.PI / 2, solido: true }); m("d_keyring_hanging", leste - 0.9, Z - 3.0, { y: 0.05, e: 0.5, rx: Math.PI / 2 });
    m("d_crates_stacked", 1.8, sul + 0.05, { e: 0.55, solido: true }); m("d_barrel_small_stack", 3.4, sul - 0.1, { e: 0.6, solido: true });
  } else {
    // O LIMIAR: nada de uso. Duas fileiras de tocos de vela até a porta e as lanternas de quem esperou.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) m(["d_candle_melted", "h_candle_melted", "d_candle", "d_candle_thin"][(k + (s > 0 ? 1 : 0)) % 4]!, s * (1.7 + Math.sin(k * 2.1) * 0.12), bz + 2.2 + k * ((Z - 3.2 - bz - 2.2) / 5), { e: 0.5 });
      m("h_post_lantern", s * 2.6, Z - 1.3, { e: 0.6, r: s > 0 ? Math.PI : 0, solido: true });
    }
    tapete(0, Z - 2.9, 1.6, 2.4, 0, NOITE);
  }
  return { interativos: [] };
}
