import {
  ArcRotateCamera,
  Color3,
  Color4,
  DefaultRenderingPipeline,
  DirectionalLight,
  DynamicTexture,
  Engine,
  GlowLayer,
  HemisphericLight,
  ImageProcessingConfiguration,
  ImportMeshAsync,
  MeshBuilder,
  ParticleSystem,
  PointLight,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
  type AbstractMesh,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { assetUrl, el, loadContainer } from "@engine";
import { loadAnimLibrary, retargetClips } from "../actors/quaterniusRig";

/**
 * CAMADA JOGO (Brasa). Tela-título CINEMATOGRÁFICA DIEGÉTICA, mirando a sensação de uma
 * "login screen" (WoW/FF) com o que temos: a Acendedora numa CÂMARA de cripta montada com
 * o KayKit (chão, parede ao fundo, pilares ladeando, pilares quebrados em primeiro plano
 * pra dar profundidade, tochas de parede), SOMBRAS dinâmicas, fog, brasas e poeira no ar,
 * a Brasa piscando, e um PIPELINE de pós cinematográfico (tone mapping ACES, bloom,
 * vinheta, grão, aberração). Câmera com deriva/dolly lento. Engine própria full-bleed.
 */

const FIT_HEIGHT = 2.0;
const ACCENT_DEFAULT = "#ff8a3c";
const CAM_RADIUS = 4.9;
const CAM_TARGET_Y = 0.98;
/** Em que fração da largura a Acendedora fica quando o texto ocupa a coluna esquerda. */
const HERO_SCREEN_X = 0.68;
/** Proporção mínima (largura/altura) para o layout em duas colunas (igual ao CSS). */
const WIDE_ASPECT = 1.3;
const KIT = "/assets/dungeon_kit/";

export interface TitleSceneOptions {
  modelUrl: string;
  accent?: string;
  reducedMotion?: boolean;
}

export class TitleScene {
  readonly element: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly opts: Required<TitleSceneOptions>;

  private engine?: Engine;
  private camera?: ArcRotateCamera;
  private brasaLight?: PointLight;
  private torchLights: PointLight[] = [];
  private rimLights: DirectionalLight[] = [];
  private shadow?: ShadowGenerator;
  private resizeObs?: ResizeObserver;
  private t = 0;
  private disposed = false;

  constructor(opts: TitleSceneOptions) {
    this.opts = { accent: ACCENT_DEFAULT, reducedMotion: false, ...opts };
    this.canvas = el("canvas", { class: "title-scene-canvas" }) as HTMLCanvasElement;
    this.element = el("div", { class: "title-scene" }, this.canvas);
  }

  start(): void {
    if (this.engine || this.disposed) return;
    const engine = new Engine(this.canvas, true, {
      preserveDrawingBuffer: true,
      stencil: true,
      powerPreference: "high-performance",
    });
    this.engine = engine;
    const scene = new Scene(engine);
    // DEV: gancho para inspecionar a vitrine do titulo em capturas automatizadas (nao entra no build).
    if (import.meta.env.DEV) (window as unknown as { __titulo?: Scene }).__titulo = scene;

    const accent = Color3.FromHexString(this.opts.accent);
    scene.clearColor = new Color4(0.015, 0.025, 0.04, 1);
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3(0.03, 0.05, 0.08);
    scene.fogDensity = 0.05;

    const camera = new ArcRotateCamera("titleCam", Math.PI / 2, 1.44, CAM_RADIUS, new Vector3(0, CAM_TARGET_Y, 0.2), scene);
    camera.fov = 0.72;
    camera.minZ = 0.05;
    camera.maxZ = 80;
    this.camera = camera;

    // Luz fria ambiente baixíssima + recorte frio atrás (separa do breu).
    const hemi = new HemisphericLight("titleHemi", new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.36;
    hemi.diffuse = new Color3(0.4, 0.5, 0.72);
    hemi.groundColor = new Color3(0.02, 0.03, 0.05);

    // Luz de aro: recorte frio vindo de trás-esquerda (separa a silhueta da parede) e um
    // contra-recorte quente de trás-direita (a chama da cripta contornando o manto).
    const rim = new DirectionalLight("titleRim", new Vector3(0.55, -0.18, 0.85), scene);
    rim.intensity = 1.5;
    rim.diffuse = new Color3(0.42, 0.62, 1.0);
    const rimWarm = new DirectionalLight("titleRimWarm", new Vector3(-0.6, -0.15, 0.8), scene);
    rimWarm.intensity = 1.1;
    rimWarm.diffuse = new Color3(1.0, 0.6, 0.3);
    this.rimLights = [rim, rimWarm];

    // Sol-de-sombra quente vindo de cima-frente: dá as sombras dramáticas no chão/parede.
    const sun = new DirectionalLight("titleSun", new Vector3(-0.25, -1, 0.55), scene);
    sun.position = new Vector3(2, 8, -4);
    sun.intensity = 0.9;
    sun.diffuse = new Color3(1.0, 0.74, 0.46);
    const shadow = new ShadowGenerator(1024, sun);
    shadow.useBlurExponentialShadowMap = true;
    shadow.blurKernel = 32;
    shadow.darkness = 0.35;
    this.shadow = shadow;

    // A Brasa: ponto quente no chão, à frente da Acendedora (entre ela e a câmera).
    const brasa = new PointLight("brasa", new Vector3(0.45, 0.34, 1.15), scene);
    brasa.diffuse = accent;
    brasa.intensity = 11.0;
    brasa.range = 16;
    this.brasaLight = brasa;

    // Preenchimento quente no tronco: a heroína É iluminada pelo fogo (não silhueta).
    const fill = new PointLight("titleFill", new Vector3(0.0, 1.25, 1.1), scene);
    fill.diffuse = new Color3(1.0, 0.72, 0.46);
    fill.intensity = 5.0;
    fill.range = 7;

    const ember = MeshBuilder.CreateSphere("brasaMesh", { diameter: 0.14, segments: 12 }, scene);
    ember.position.set(brasa.position.x, 0.12, brasa.position.z);
    const emberMat = new StandardMaterial("brasaMat", scene);
    emberMat.emissiveColor = accent;
    emberMat.diffuseColor = new Color3(0, 0, 0);
    emberMat.specularColor = new Color3(0, 0, 0);
    ember.material = emberMat;

    this.buildHearth(scene, brasa.position);

    const glow = new GlowLayer("titleGlow", scene);
    glow.intensity = 0.7;

    // Pipeline cinematográfico: tone mapping ACES + bloom + vinheta + grão + aberração.
    const pipe = new DefaultRenderingPipeline("titlePipe", true, scene, [camera]);
    pipe.fxaaEnabled = true;
    pipe.bloomEnabled = true;
    pipe.bloomThreshold = 0.3;
    pipe.bloomWeight = 0.85;
    pipe.bloomKernel = 64;
    pipe.bloomScale = 0.7;
    pipe.grainEnabled = true;
    pipe.grain.intensity = 7;
    pipe.grain.animated = true;
    pipe.chromaticAberrationEnabled = true;
    pipe.chromaticAberration.aberrationAmount = 6;
    const ip = pipe.imageProcessing;
    ip.toneMappingEnabled = true;
    ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.contrast = 1.15;
    ip.exposure = 1.65;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 1.4;
    ip.vignetteColor = new Color4(0.01, 0.015, 0.03, 1);

    if (!this.opts.reducedMotion) {
      this.spawnFlame(scene, brasa.position, accent);
      this.spawnEmbers(scene, brasa.position, accent);
      this.spawnDust(scene);
    }

    void this.buildChamber(scene);
    void this.loadModel(scene);

    engine.runRenderLoop(() => {
      const dt = engine.getDeltaTime() / 1000;
      this.t += dt;
      const f = 0.82 + 0.18 * Math.sin(this.t * 7.3) * Math.sin(this.t * 2.1) + 0.06 * Math.sin(this.t * 19);
      brasa.intensity = 11.0 * f;
      fill.intensity = 9.0 * (0.9 + 0.1 * f);
      emberMat.emissiveColor = accent.scale(0.5 + 0.3 * f);
      for (let i = 0; i < this.torchLights.length; i++) {
        const tf = 0.7 + 0.3 * Math.sin(this.t * (9 + i * 3) + i * 2.1) + 0.1 * Math.sin(this.t * 23 + i);
        this.torchLights[i]!.intensity = 2.4 * tf;
      }
      if (!this.opts.reducedMotion && this.camera) {
        // Deriva + dolly lento (parallax cinematográfico de login screen).
        this.camera.alpha = Math.PI / 2 + Math.sin(this.t * 0.11) * 0.13;
        this.camera.beta = 1.42 + Math.sin(this.t * 0.08) * 0.035;
        this.camera.radius = CAM_RADIUS + Math.sin(this.t * 0.05) * 0.3;
      }
      this.frameHero();
      scene.render();
    });

    engine.resize();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObs = new ResizeObserver(() => this.engine?.resize());
      this.resizeObs.observe(this.canvas);
    }
  }

  /**
   * Enquadra a Acendedora no terço direito quando a tela é larga (o texto do menu ocupa a
   * coluna esquerda, ver theme.css); em telas quase quadradas ou altas, ela fica ao centro.
   */
  private frameHero(): void {
    const cam = this.camera;
    const eng = this.engine;
    if (!cam || !eng) return;
    const aspect = eng.getRenderWidth() / Math.max(1, eng.getRenderHeight());
    let shift = 0;
    if (aspect >= WIDE_ASPECT) {
      const halfW = cam.radius * Math.tan(cam.fov / 2) * aspect;
      shift = (HERO_SCREEN_X - 0.5) * 2 * halfW;
    }
    // A câmera olha para -Z (mundo de mão esquerda): a direita da tela é -X, então o alvo vai para +X.
    cam.target.x = shift;
  }

  setAccent(hex: string): void {
    this.opts.accent = hex;
    if (this.brasaLight) this.brasaLight.diffuse = Color3.FromHexString(hex);
  }

  dispose(): void {
    this.disposed = true;
    this.resizeObs?.disconnect();
    this.resizeObs = undefined;
    this.camera = undefined;
    this.brasaLight = undefined;
    this.torchLights = [];
    this.rimLights = [];
    this.shadow = undefined;
    this.engine?.stopRenderLoop();
    this.engine?.dispose();
    this.engine = undefined;
  }

  /** Monta a câmara de cripta ao redor (chão, parede ao fundo, pilares, tochas). */
  private async buildChamber(scene: Scene): Promise<void> {
    const cast = (root: TransformNode): void => {
      for (const m of root.getChildMeshes(false)) {
        this.shadow?.addShadowCaster(m);
      }
    };
    try {
      const [floorC, wallC, pillarC, brokenC, torchC] = await Promise.all([
        loadContainer(scene, assetUrl(KIT + "floor.glb")),
        loadContainer(scene, assetUrl(KIT + "wall.glb")),
        loadContainer(scene, assetUrl(KIT + "pillar.glb")),
        loadContainer(scene, assetUrl(KIT + "pillar_broken.glb")),
        loadContainer(scene, assetUrl(KIT + "torch_wall.glb")),
      ]);
      if (this.disposed) return;

      const place = (c: typeof floorC, pos: Vector3, rotY = 0): TransformNode => {
        const e = c.instantiateModelsToScene();
        const root = e.rootNodes[0] as TransformNode;
        root.position.copyFrom(pos);
        root.rotation.y = rotY;
        return root;
      };

      // Chão: grade 3x3 de lajes de 6m; topo encostado em y=0 (laje afunda sob o piso).
      for (const x of [-6, 0, 6]) {
        for (const z of [-6, 0, 6]) {
          const fr = place(floorC, new Vector3(x, -1.06, z));
          for (const m of fr.getChildMeshes(false)) m.receiveShadows = true;
        }
      }
      // Parede ao fundo (atrás dela): 3 segmentos de 4m.
      for (const x of [-4, 0, 4]) {
        const w = place(wallC, new Vector3(x, 0, -4.2));
        for (const m of w.getChildMeshes(false)) m.receiveShadows = true;
        cast(w);
      }
      // Pilares ladeando a parede de fundo (enquadram o plano da heroína).
      cast(place(pillarC, new Vector3(-4.3, 0, -2.6)));
      cast(place(pillarC, new Vector3(4.3, 0, -2.6)));
      // Pilar quebrado em PRIMEIRO PLANO, na borda esquerda do quadro (silhueta e paralaxe;
      // fica atrás da coluna de texto, longe da figura).
      cast(place(brokenC, new Vector3(2.9, 0, 2.0)));
      // Tochas na parede do fundo: chama emissiva (glow) + luz quente piscando.
      for (const x of [-2.6, 2.6]) {
        place(torchC, new Vector3(x, 2.4, -3.7));
        const tl = new PointLight(`torchL${x}`, new Vector3(x, 2.6, -3.2), scene);
        tl.diffuse = new Color3(1.0, 0.66, 0.36);
        tl.intensity = 2.4;
        tl.range = 8;
        this.torchLights.push(tl);
      }
      this.flamejar(scene, [-2.6, 2.6]);
    } catch (err) {
      console.warn("[title-scene] câmara não carregou (segue só com a figura)", err);
    }
    await this.acampar(scene, cast);
  }

  /** Chama nas tochas da parede do fundo: o modelo vem sem fogo e a tocha lia como apagada. */
  private flamejar(scene: Scene, xs: number[]): void {
    const mat = new StandardMaterial("tochaChama", scene);
    mat.emissiveColor = new Color3(1.0, 0.55, 0.18);
    mat.diffuseColor = new Color3(0, 0, 0);
    mat.specularColor = new Color3(0, 0, 0);
    mat.fogEnabled = false;
    for (const x of xs) {
      for (const [d, h, y] of [[0.26, 0.42, 3.05], [0.14, 0.3, 3.28]] as const) {
        const f = MeshBuilder.CreateSphere(`tochaChama${x}`, { diameterX: d, diameterY: h, diameterZ: d, segments: 8 }, scene);
        f.position.set(x, y, -3.3);
        f.material = mat;
      }
    }
  }

  /**
   * O acampamento da Acendedora no fundo do poço: a câmara era só chão, parede e pilar, e a primeira
   * imagem do jogo lia como sala de teste. Entram o estandarte atrás dela, a carga encostada na parede,
   * a esteira e o banco de quem dormiu ali, a panela junto do fogo e tocos de vela. Modelos KayKit (CC0)
   * de public/assets/kaykit_extra. O lado +X fica atrás do texto do menu: ali só entulho em sombra.
   */
  private async acampar(scene: Scene, cast: (root: TransformNode) => void): Promise<void> {
    const EXTRA = "/assets/kaykit_extra/";
    const pecas: [string, number, number, number, number, number?][] = [
      // nome, x, z, giro, escala, y
      ["d_banner_brown", 0, -3.82, 0, 1.0],
      ["d_barrel_large", -3.55, -3.0, 0.4, 0.62],
      ["d_barrel_small", -2.75, -2.55, 1.1, 0.8],
      ["d_crates_stacked", -1.75, -3.05, 0.15, 0.55],
      ["d_trunk_medium_A", 1.5, -3.0, -0.2, 1.0],
      ["f_cabinet_medium", 3.2, -3.0, 0, 1.0],
      ["f_book_set", 3.0, -3.0, 0.3, 0.7, 1.0],
      ["d_bed_floor", -1.75, -0.9, 0.5, 0.72],
      ["f_pillow_A", -2.05, -1.75, 0.6, 0.75, 0.12],
      ["d_stool", 1.25, 0.55, 0.4, 0.8],
      ["r_pot_A_stew", -0.35, 1.45, 0.9, 0.42],
      ["r_bowl", -0.95, 1.15, 0, 0.34],
      ["d_candle_melted", -1.3, -3.2, 0, 0.5, 1.18],
      ["d_candle_melted", -0.95, -0.2, 0.5, 0.45],
      ["d_candle", -0.75, -0.05, 0, 0.4],
      ["d_candle_melted", 1.75, -2.2, 0, 0.5],
      ["d_candle_thin", 1.95, -2.35, 0, 0.45],
      ["d_sword_shield_broken", 2.15, -3.3, 0.2, 0.9, 0.75],
      ["d_rubble_half", 4.6, 0.6, 2.0, 0.45],
    ];
    const nomes = [...new Set(pecas.map((q) => q[0]))];
    try {
      const cs = await Promise.all(nomes.map((n) => loadContainer(scene, assetUrl(EXTRA + n + ".glb"))));
      if (this.disposed) return;
      // O atlas do kit sai clareado para o toon do jogo; aqui o material e PBR comum, entao a cor volta
      // a descer (e puxa para o quente) para a madeira nao ficar bege lavado.
      for (const c of cs) for (const mt of c.materials) {
        const pbr = mt as unknown as { albedoColor?: Color3 };
        if (pbr.albedoColor) pbr.albedoColor = new Color3(0.6, 0.47, 0.38);
      }
      for (const [nome, x, z, giro, escala, y] of pecas) {
        const e = cs[nomes.indexOf(nome)]!.instantiateModelsToScene();
        const root = e.rootNodes[0] as TransformNode;
        // O giro do glTF vem em quaternion: o no de cima recebe a pose e o modelo fica como filho.
        const no = new TransformNode("acamp_" + nome, scene);
        no.position.set(x, y ?? 0, z);
        no.rotation.y = giro;
        no.scaling.setAll(escala);
        root.parent = no;
        for (const m of no.getChildMeshes(false)) m.receiveShadows = true;
        cast(no);
      }
      // As velas acesas: uma gota de chama em cada toco (o brilho vem da GlowLayer).
      const chama = new StandardMaterial("velaChama", scene);
      chama.emissiveColor = new Color3(1.0, 0.62, 0.22);
      chama.diffuseColor = new Color3(0, 0, 0);
      chama.specularColor = new Color3(0, 0, 0);
      for (const [nome, x, z, , escala, y] of pecas) {
        if (!nome.startsWith("d_candle")) continue;
        const f = MeshBuilder.CreateSphere("velaChama", { diameterX: 0.05, diameterY: 0.11, diameterZ: 0.05, segments: 6 }, scene);
        f.position.set(x, (y ?? 0) + 0.7 * escala + 0.07, z);
        f.material = chama;
      }
    } catch (err) {
      console.warn("[title-scene] acampamento não carregou (segue com a câmara nua)", err);
    }
  }

  /** Braseiro de pedras ao redor da Brasa: dá chão e escala à chama (graybox, sem asset). */
  private buildHearth(scene: Scene, at: Vector3): void {
    const stone = new StandardMaterial("hearthStone", scene);
    stone.diffuseColor = new Color3(0.07, 0.065, 0.07);
    stone.specularColor = new Color3(0, 0, 0);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      const b = MeshBuilder.CreateBox(`hearth${i}`, { width: 0.16, height: 0.1 + (i % 3) * 0.035, depth: 0.12 }, scene);
      b.position.set(at.x + Math.cos(a) * 0.27, 0.05, at.z + Math.sin(a) * 0.27);
      b.rotation.y = -a + (i % 2) * 0.2;
      b.material = stone;
      b.receiveShadows = true;
    }
    const ash = MeshBuilder.CreateDisc("hearthAsh", { radius: 0.27, tessellation: 20 }, scene);
    ash.rotation.x = Math.PI / 2;
    ash.position.set(at.x, 0.012, at.z);
    const ashMat = new StandardMaterial("hearthAshMat", scene);
    ashMat.diffuseColor = new Color3(0.05, 0.04, 0.04);
    ashMat.emissiveColor = new Color3(0.12, 0.035, 0.01);
    ashMat.specularColor = new Color3(0, 0, 0);
    ash.material = ashMat;
  }

  /** A chama da Brasa: línguas de fogo subindo da pedra (aditivas, curtas e rápidas). */
  private spawnFlame(scene: Scene, at: Vector3, accent: Color3): void {
    const tex = softDot(scene, "flameTex");
    const ps = new ParticleSystem("brasaFlame", 120, scene);
    ps.particleTexture = tex;
    ps.emitter = new Vector3(at.x, 0.12, at.z);
    ps.minEmitBox = new Vector3(-0.07, 0, -0.07);
    ps.maxEmitBox = new Vector3(0.07, 0.05, 0.07);
    ps.color1 = new Color4(1, 0.7, 0.3, 0.8);
    ps.color2 = new Color4(accent.r, accent.g, accent.b, 0.7);
    ps.colorDead = new Color4(0.5, 0.1, 0, 0);
    ps.minSize = 0.15;
    ps.maxSize = 0.32;
    ps.minLifeTime = 0.5;
    ps.maxLifeTime = 1.1;
    ps.emitRate = 110;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.gravity = new Vector3(0, 0.8, 0);
    ps.direction1 = new Vector3(-0.1, 1, -0.1);
    ps.direction2 = new Vector3(0.1, 1.4, 0.1);
    ps.minEmitPower = 0.3;
    ps.maxEmitPower = 0.7;
    ps.updateSpeed = 0.02;
    ps.start();
  }

  private spawnEmbers(scene: Scene, at: Vector3, accent: Color3): void {
    const tex = softDot(scene, "emberTex");
    const ps = new ParticleSystem("embers", 240, scene);
    ps.particleTexture = tex;
    ps.emitter = at.clone();
    ps.minEmitBox = new Vector3(-0.8, -0.1, -0.8);
    ps.maxEmitBox = new Vector3(0.8, 0.2, 0.8);
    ps.color1 = new Color4(accent.r, accent.g, accent.b, 0.95);
    ps.color2 = new Color4(1, 0.85, 0.5, 0.85);
    ps.colorDead = new Color4(accent.r * 0.4, accent.g * 0.2, 0, 0);
    ps.minSize = 0.015;
    ps.maxSize = 0.06;
    ps.minLifeTime = 2.2;
    ps.maxLifeTime = 5.5;
    ps.emitRate = 42;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.gravity = new Vector3(0, 0.4, 0);
    ps.direction1 = new Vector3(-0.3, 1, -0.3);
    ps.direction2 = new Vector3(0.3, 1.5, 0.3);
    ps.minEmitPower = 0.15;
    ps.maxEmitPower = 0.55;
    ps.updateSpeed = 0.02;
    ps.start();
  }

  /** Poeira/cinza flutuando na câmara inteira (profundidade atmosférica). */
  private spawnDust(scene: Scene): void {
    const tex = softDot(scene, "dustTex");
    const ps = new ParticleSystem("dust", 160, scene);
    ps.particleTexture = tex;
    ps.emitter = new Vector3(0, 2.2, -0.5);
    ps.minEmitBox = new Vector3(-7, -2, -5);
    ps.maxEmitBox = new Vector3(7, 2.5, 5);
    ps.color1 = new Color4(0.7, 0.75, 0.85, 0.06);
    ps.color2 = new Color4(0.9, 0.8, 0.6, 0.09);
    ps.colorDead = new Color4(0.5, 0.55, 0.65, 0);
    ps.minSize = 0.01;
    ps.maxSize = 0.035;
    ps.minLifeTime = 6;
    ps.maxLifeTime = 12;
    ps.emitRate = 22;
    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    ps.gravity = new Vector3(0.05, -0.02, 0);
    ps.minEmitPower = 0.02;
    ps.maxEmitPower = 0.12;
    ps.updateSpeed = 0.015;
    ps.start();
  }

  private async loadModel(scene: Scene): Promise<void> {
    let meshes: AbstractMesh[];
    try {
      const r = await ImportMeshAsync(assetUrl(this.opts.modelUrl), scene, { pluginExtension: ".glb" });
      meshes = r.meshes;
    } catch (err) {
      console.warn(`[title-scene] falha ao carregar ${this.opts.modelUrl}`, err);
      return;
    }
    if (this.disposed) return;
    const top = meshes.find((m) => m.name === "__root__") ?? meshes[0];
    if (!top) return;
    // Corpo Quaternius (heroina.glb, a mesma figura do jogo): o idle vem da biblioteca
    // compartilhada (anim.glb) retargetado por osso; sem clipe a figura ficaria de braços abertos.
    if (top.getChildMeshes(false).some((m) => !!m.skeleton)) {
      void loadAnimLibrary(scene).then((lib) => {
        if (this.disposed) return;
        retargetClips(lib, top as unknown as TransformNode, "titulo", { idle: "Idle_Loop" }).idle?.start(true);
      });
    }
    const { min, max } = top.getHierarchyBoundingVectors(true);
    const h = Math.max(0.001, max.y - min.y);
    const scale = FIT_HEIGHT / h;
    const cx = (min.x + max.x) / 2;
    const cz = (min.z + max.z) / 2;
    const fit = new TransformNode("titleFit", scene);
    fit.scaling.setAll(scale);
    fit.position.set(-cx * scale, -min.y * scale, -cz * scale);
    top.parent = fit;
    for (const m of meshes) {
      m.receiveShadows = true;
      this.shadow?.addShadowCaster(m);
    }
    // Luz de aro só na figura: nas lajes e na parede ela lavaria o chão de branco.
    for (const l of this.rimLights) l.includedOnlyMeshes = meshes.filter((m) => m.getTotalVertices() > 0);
    this.element.classList.add("title-scene-ready");
  }
}

/** Textura de ponto radial macio (fagulha/poeira), desenhada sem asset externo. */
function softDot(scene: Scene, name: string): DynamicTexture {
  const tex = new DynamicTexture(name, 64, scene, false);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,210,150,0.7)");
  g.addColorStop(1, "rgba(255,150,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  tex.update();
  return tex;
}
