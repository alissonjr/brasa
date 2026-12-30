// Testes unitarios do RPG (sem navegador): `node tools/test_rpg.mjs`. Mesmo esquema de test_exploracao.mjs.
// Cobre: ficha (nivel, pontos, talentos, equipamento, soma), missoes, save defensivo, finais, formacao
// (ondas, emboscada, vigilia) e a integridade dos dados (ids, dialogos sem beco, sem travessao no texto).
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = `
export * from "./src/game/rpg/index.ts";
export { OBJETOS } from "./src/game/content/objetos.ts";
export { CAMARAS } from "./src/game/content/descida.ts";
export { readGameSave } from "./src/game/content/saveData.ts";
`;
const babylonStub = {
  name: "babylon-stub",
  setup(b) {
    b.onResolve({ filter: /^@babylonjs\/core$/ }, () => ({ path: "stub", namespace: "babylon-stub" }));
    b.onLoad({ filter: /.*/, namespace: "babylon-stub" }, () => ({ contents: "export class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }", loader: "js" }));
  },
};
const out = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent", plugins: [babylonStub],
});
const code = out.outputFiles[0].text;
const M = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; console.log("ok   " + name); }
  catch (e) { console.log("FAIL " + name + "\n     " + (e && e.message)); process.exitCode = 1; }
};


const grupo = (id, quando, mortos = ["minion"], extra = {}) => ({ id, quando, mortos, ...extra });
const visao = (o = {}) => ({ vivos: () => 0, distancia: () => Infinity, estilha: false, ...o });

test("nivel: experiencia sobe varios niveis de uma vez e para no maximo", () => {
  const f = new M.Ficha("luz");
  assert.deepEqual(f.ganharXp(M.xpPara(1) + M.xpPara(2) + 5), { ganho: M.xpPara(1) + M.xpPara(2) + 5, niveis: 2 });
  assert.equal(f.nivel, 3); assert.equal(f.xp, 5); assert.equal(f.pontos, 4); assert.equal(f.talentosLivres, 2);
  f.ganharXp(1e6);
  assert.equal(f.nivel, M.NIVEL_MAX); assert.equal(f.xpFracao, 1);
  assert.equal(f.ganharXp(50).ganho, 0);
});
test("atributo: gasta ponto, soma no bonus e respeita o teto", () => {
  const f = new M.Ficha("calor");
  assert.equal(f.gastarPonto("vigor"), false);
  f.pontos = 20;
  const antes = f.bonus().vida;
  for (let i = 0; i < 20; i++) f.gastarPonto("vigor");
  assert.equal(f.atributos.vigor, M.ATRIBUTO_MAX); assert.equal(f.pontos, 20 - M.ATRIBUTO_MAX);
  assert.equal(f.bonus().vida - antes, 9 * M.ATRIBUTO_MAX);
});
test("talento: o degrau so abre depois do anterior", () => {
  const f = new M.Ficha(); f.talentosLivres = 4;
  assert.equal(f.aprender("l2"), false);
  for (const id of ["l1", "l2", "l3", "l4"]) assert.equal(f.aprender(id), true);
  assert.equal(f.aprender("f1"), false);
  assert.equal(f.tem("execucao_longa"), true); assert.equal(f.tem("resposta"), false);
});
test("equipamento: so veste o que tem; a reliquia pode ser guardada", () => {
  const f = new M.Ficha();
  assert.equal(f.equipar("colher_de_lia"), false);
  assert.equal(f.receber("colher_de_lia"), true); assert.equal(f.receber("colher_de_lia"), false);
  assert.equal(f.equipar("colher_de_lia"), true); assert.ok(f.bonus().sede > 0);
  assert.equal(f.equipar("colher_de_lia"), true); assert.equal(f.corpo.reliquia, "");
  assert.equal(f.equipar("bronze_da_ordem"), false); // ja no corpo
});
test("missao: aceita, acha, encerra; cada fim paga o seu; e nao repete", () => {
  const f = new M.Ficha();
  assert.equal(f.achar("arquivo"), false); assert.ok(f.aceitar("arquivo")); assert.equal(f.aceitar("arquivo"), false);
  assert.ok(f.achar("arquivo")); assert.ok(f.bolsa.includes("pagina_arrancada")); assert.equal(f.pistas, 1);
  assert.ok(f.encerrar("arquivo", "descansa")); assert.equal(f.pontos, 3); assert.equal(f.encerrar("arquivo", "lembra"), false);
  f.aceitar("cozinha"); f.achar("cozinha"); f.encerrar("cozinha", "lembra"); assert.equal(f.pontos, 4); assert.equal(f.maos, 1);
});
test("finais: ficar e subir sempre; repartir pede o nome e tres maos", () => {
  const f = new M.Ficha(); const rep = M.finalDef("repartir");
  assert.deepEqual(M.FINAIS.filter((x) => !x.se).map((x) => x.id), ["ficar", "subir"]);
  assert.equal(rep.se(f), false); assert.ok(rep.falta(f));
  for (const m of ["arquivo", "cozinha", "pedreira"]) { f.aceitar(m); f.achar(m); }
  assert.equal(f.sabeONome, true); assert.equal(rep.se(f), false);
  for (const m of ["arquivo", "cozinha", "pedreira"]) f.encerrar(m, "lembra");
  assert.equal(rep.se(f), true);
});
test("save: ida e volta, tambem por readGameSave", () => {
  const f = new M.Ficha("memoria"); f.ganharXp(200); f.gastarPonto("forca"); f.aprender("f1"); f.receber("sino_dagua"); f.equipar("sino_dagua");
  f.aceitar("arquivo"); f.achar("arquivo"); f.devolverNome("duarte"); f.contarMorto("minion"); f.marcas.add("nuno:visto");
  const g = new M.Ficha(); g.carregar(M.readGameSave({ rpg: JSON.parse(JSON.stringify(f.toSave())) }).rpg, "memoria");
  assert.deepEqual(g.toSave(), f.toSave()); assert.deepEqual(g.bonus(), f.bonus());
});
test("save: antigo ou corrompido vira ficha segura", () => {
  const f = new M.Ficha();
  for (const v of [undefined, null, 3, [], "x"]) { f.carregar(v); assert.equal(f.nivel, 1); assert.equal(f.corpo.lamina, "bronze_da_ordem"); }
  f.carregar({ nivel: 999, xp: -4, pontos: "a", atributos: { forca: 1e9 }, talentos: ["l4", "l1", "zz"], bolsa: ["nada", 4], corpo: { lamina: "colher_de_lia" }, missoes: { arquivo: { etapa: 3, fim: "?" } }, mortos: { minion: NaN } });
  assert.equal(f.nivel, M.NIVEL_MAX); assert.equal(f.pontos, 0); assert.equal(f.atributos.forca, M.ATRIBUTO_MAX);
  assert.deepEqual([...f.talentos], ["l1"]); assert.equal(f.corpo.lamina, "bronze_da_ordem"); assert.equal(f.missao("arquivo").etapa, 2);
});
test("formacao: segunda onda so depois da primeira, com atraso", () => {
  const f = new M.Formacao([grupo("a", { tipo: "entrar" }), grupo("b", { tipo: "apos", grupo: "a", atrasoSec: 1 })]);
  assert.deepEqual(f.entrada().map((g) => g.id), ["a"]);
  assert.equal(f.tick(5, visao({ vivos: () => 1 })).nascer.length, 0); assert.equal(f.faltam, true);
  assert.equal(f.tick(0.5, visao()).nascer.length, 0);
  assert.deepEqual(f.tick(0.6, visao()).nascer.map((g) => g.id), ["b"]); assert.equal(f.faltam, false);
});
test("formacao: emboscada avisa uma vez e acorda; contornada, acorda sozinha", () => {
  const gs = () => [grupo("a", { tipo: "entrar" }), grupo("b", { tipo: "proximidade", marco: "m", raio: 3, avisoSec: 1 }, ["demonio"], { emboscada: true })];
  const f = new M.Formacao(gs()); f.entrada();
  const v = visao({ vivos: () => 1, distancia: () => 2 });
  assert.equal(f.tick(0.5, v).avisos.length, 1);
  const s = f.tick(0.6, v); assert.equal(s.avisos.length, 0); assert.equal(s.nascer.length, 1);
  const g = new M.Formacao(gs()); g.entrada(); let n = 0;
  for (let i = 0; i < 60; i++) n += g.tick(0.1, visao()).nascer.length;
  assert.equal(n, 1);
});
test("formacao: a vigilia so acorda com a estilha", () => {
  const f = new M.Formacao([grupo("a", { tipo: "estilha" })]);
  assert.equal(f.entrada().length, 0);
  for (let i = 0; i < 100; i++) assert.equal(f.tick(0.5, visao()).nascer.length, 0);
  assert.equal(f.vigilia, true); assert.equal(f.faltam, false);
  assert.equal(f.tick(0.1, visao({ estilha: true })).nascer.length, 1); assert.equal(f.vigilia, false);
});
test("formacao: toda camara e toda sala esquecida termina", () => {
  for (const c of [...M.CAMARAS, ...M.DESVIOS]) {
    const f = new M.Formacao(c.formacao); f.entrada();
    for (let i = 0; i < 400; i++) f.tick(0.1, visao({ estilha: true }));
    assert.equal(f.faltam || f.vigilia, false, c.id);
  }
});
test("dados: cada morto com nome existe na formacao do andar dele e deixa um item real", () => {
  for (const n of M.NOMEADOS) {
    assert.ok(M.CAMARAS[n.andar].formacao.some((g) => g.mortos.includes(n.kind)), n.id);
    assert.ok(M.item(n.item), n.item);
  }
  for (const m of M.MISSOES) { assert.ok(M.item(m.item)); assert.equal(M.desvio(m.id).andar, m.andar); assert.equal(M.lembrado(m.quem).andar, m.andar); }
  for (const c of [...M.CAMARAS, ...M.DESVIOS]) for (const g of c.formacao) for (const k of g.mortos) assert.ok(M.BESTIARIO[k], k);
});
test("dialogos: todo caminho leva a um no que existe e tem saida", () => {
  const f = new M.Ficha();
  for (const l of M.LEMBRADOS) {
    assert.ok(l.nos[l.inicio(f)], l.id);
    for (const [id, no] of Object.entries(l.nos)) {
      const vazio = no.fala.length === 0;
      for (const o of no.opcoes) if (o.vai) { assert.ok(l.nos[o.vai], `${l.id}.${id} -> ${o.vai}`); assert.ok(l.nos[o.vai].fala.length > 0, `${l.id}.${o.vai} vazio`); }
      if (!vazio) assert.ok(M.opcoesDe(no, f).length > 0, `${l.id}.${id} sem opcao`);
    }
  }
});
test("texto: sem travessao nem emoji no que o jogador le", () => {
  const ruim = [];
  const anda = (v, onde) => {
    if (typeof v === "string") { if (/[\u2014\u2013]|\p{Extended_Pictographic}/u.test(v)) ruim.push(onde + ": " + v); }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) anda(x, onde + "." + k);
  };
  anda({ i: M.ITENS, t: M.TALENTOS, m: M.MISSOES, b: M.BESTIARIO, n: M.NOMEADOS, l: M.LEMBRADOS, c: M.CARTA_DE_MARTA, f: M.FINAIS, d: M.DESVIOS }, "rpg");
  assert.deepEqual(ruim, []);
});

test("nomes devolvidos: um ponto a cada cinco, e o save guarda a conta", () => {
  const f = new M.Ficha("luz");
  const g = Array.from({ length: 10 }, () => f.lembrarComum());
  assert.deepEqual(g.map(Number), [0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); assert.equal(f.pontos, 2);
  const h = new M.Ficha("luz"); h.carregar(JSON.parse(JSON.stringify(f.toSave()))); assert.equal(h.devolvidos, 10);
  h.carregar({ devolvidos: "x" }); assert.equal(h.devolvidos, 0);
});
test("vozes: todo tipo de morto fala, tem nomes e nada usa travessao", () => {
  for (const k of Object.keys(M.BESTIARIO)) {
    const v = M.VOZES[k];
    assert.ok(v && v.rotina.length >= 2 && v.nota.length >= 1 && v.gente.length >= 2, k);
  }
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(M.VOZES)));
});
test("objetos: toda sala tem objetos dentro dos limites, e o que se vasculha conta algo", () => {
  for (const id of ["C1", "C2", "C3", "C4", "C5", "C6", "C7", ...M.MISSOES.map((m) => m.id)]) {
    const l = M.OBJETOS[id];
    assert.ok(l?.length >= 5, id);
    for (const o of l) {
      // A peça fixa acompanha a cena, em metros (cama) ou no centro do estrado; as demais, em fração da sala.
      const lim = o.tipo === "fixo" ? 17 : 0.8;
      assert.ok(Math.abs(o.u) <= lim && Math.abs(o.v) <= lim, id);
      if (o.tipo === "fixo") assert.ok(o.forma && (o.forma === "braseiro" || o.texto), id);
      if (o.tipo === "vasculha") assert.ok(o.texto && o.forma, id);
      if (o.tipo === "tomba") assert.ok(o.forma, id);
    }
  }
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(M.OBJETOS)));
});
console.log(`\n${passed} passaram`);
