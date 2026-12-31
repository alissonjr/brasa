// Toda a história tem par em inglês? `node tools/test_narrativa.mjs` (sem navegador).
// Empacota os dados com o esbuild, recolhe cada texto mostrável e confere com narrativaEn.ts.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = { LEMBRADOS: "rpg/gente", CARTA_DE_MARTA: "rpg/gente", VOZES: "rpg/vozes", BESTIARIO: "rpg/bestiario", NOMEADOS: "rpg/bestiario", FINAIS: "rpg/finais", cenaFinal: "rpg/finais", MISSOES: "rpg/missoes", ITENS: "rpg/itens", TALENTOS: "rpg/talentos", DESVIOS: "rpg/desvios", OBJETOS: "content/objetos", CODEX_FLOORS: "content/codex", NARRATIVA_EN: "content/narrativaEn", setLanguage: "ui/strings" };
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^@babylonjs/ }, () => ({ path: "x", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export class Vector3 {}; export class Color3 {}", loader: "js" }));
} };
const out = await build({ stdin: { contents: Object.entries(D).map(([n, f]) => `export { ${n} } from "./src/game/${f}.ts";`).join("\n"), resolveDir: root, loader: "ts" }, bundle: true, platform: "node", format: "esm", write: false, logLevel: "error", plugins: [stub] });
const m = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

const DADO = new Set(["id", "kind", "modelo", "tinta", "art", "forma", "tipo", "veste", "metal", "linha", "regra", "lugar", "pedra", "neblina", "ambiente", "poca", "particulas", "pilares", "vai", "m", "t", "category", "mortos", "quando", "de"]);
const NOME = /^(\p{Lu}\p{Ll}+)( (dos )?\p{Lu}\p{Ll}+)?,?$/u; // nomes de gente ficam como estão
const textos = new Set();
const juntar = (x) => {
  if (typeof x === "string") { if (!/^[a-z0-9_:#-]*$/.test(x)) textos.add(x); }
  else if (Array.isArray(x)) x.forEach(juntar);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!DADO.has(k)) juntar(v);
};
const ficha = (sabe) => ({ sabeONome: sabe, podeRepartir: false, marcas: new Set(), nomes: new Set(), missao: () => ({ etapa: 0 }) });
for (const n of Object.keys(D)) if (!["cenaFinal", "NARRATIVA_EN", "setLanguage"].includes(n)) juntar(m[n]);
for (const s of [true, false]) { juntar(m.cenaFinal(ficha(s))); juntar(m.FINAIS.map((f) => f.falta?.(ficha(s)) ?? "")); }
for (const [arq, re] of [["scenes/crypt/cenas.ts", /k\.ler\([^"]*"([^"]+)"/g], ["../app/main.ts", /\bnar\("([^"]+)"\)/g]])
  for (const a of readFileSync(path.join(root, "src/game", arq), "utf8").matchAll(re)) textos.add(a[1]);

let ok = 0;
const teste = (nome, f) => { f(); ok++; console.log("ok -", nome); };
teste("todo texto tem par em inglês", () => assert.deepEqual([...textos].filter((t) => !(t in m.NARRATIVA_EN) && !NOME.test(t)), []));
teste("nenhum par sobrando", () => assert.deepEqual(Object.keys(m.NARRATIVA_EN).filter((t) => !textos.has(t)), []));
teste("o inglês não ficou em português nem usa travessão", () => assert.deepEqual(Object.values(m.NARRATIVA_EN).filter((t) => /[ãõç—]/.test(t)), []));
teste("a troca de idioma vale na leitura", () => {
  const l = m.LEMBRADOS[0];
  assert.equal(l.titulo, "o porteiro");
  m.setLanguage("en");
  assert.equal(l.titulo, "the gatekeeper");
  assert.match(m.cenaFinal(ficha(true))[1], /When she heard “Alva”/);
  m.setLanguage("pt");
  assert.equal(l.titulo, "o porteiro");
});
console.log(`${ok} testes ok (${textos.size} textos)`);
