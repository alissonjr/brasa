"""Funde pele e roupa de cada morto (public/models/personagens/morto_*.glb) numa malha "corpo" com uma
textura so (pele a esquerda, roupa a direita). Mesmo desenho na tela; cada morto custa 3 desenhos a menos
por quadro (cor, contorno e profundidade). Pode rodar de novo: arquivo ja fundido e ignorado.
Uso: python3 tools/fundir_mortos.py   (numpy e Pillow)"""
import glob, io, json, struct
import numpy as np
from PIL import Image

TIPO = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
N = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def fundir(arq):
    b = open(arq, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j, B = json.loads(b[20:20 + n]), b[28 + n:]

    def ler(i):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
        t, c = np.dtype(TIPO[a["componentType"]]), N[a["type"]]
        ini, passo = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or t.itemsize * c
        cru = np.frombuffer(B, "u1", passo * (a["count"] - 1) + t.itemsize * c, ini)
        idx = np.arange(a["count"])[:, None] * passo + np.arange(t.itemsize * c)
        return cru[idx].copy().view(t).reshape(a["count"], c), a

    malha = {m["name"]: m["primitives"][0] for m in j["meshes"]}
    if "corpo" in malha:
        return "ja fundido"
    pele, roupa = malha["pele"], malha["roupa"]

    def imagem(prim):
        t = j["materials"][prim["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
        v = j["bufferViews"][j["images"][j["textures"][t]["source"]]["bufferView"]]
        return t, Image.open(io.BytesIO(B[v.get("byteOffset", 0):][:v["byteLength"]])).convert("RGB")
    (tp, ip), (tr, ir) = imagem(pele), imagem(roupa)
    lado = max(ip.size + ir.size)
    atlas = Image.new("RGB", (lado * 2, lado))
    atlas.paste(ip.resize((lado, lado), Image.LANCZOS), (0, 0)); atlas.paste(ir.resize((lado, lado), Image.LANCZOS), (lado, 0))
    jpg = io.BytesIO(); atlas.save(jpg, "JPEG", quality=92, subsampling=0)

    juntos = {}
    for k in pele["attributes"]:
        (x, ax), (y, ay) = ler(pele["attributes"][k]), ler(roupa["attributes"][k])
        if k == "TEXCOORD_0":
            for d, u in ((0, x), (1, y)):
                assert ax["componentType"] == 5126 and u.min() > -0.01 and u.max() < 1.01, (arq, u.min(0), u.max(0))
                m = 1 / lado  # meio texel de folga: o filtro nao puxa a cor do vizinho
                u[:, 0] = (np.clip(u[:, 0], m, 1 - m) + d) / 2
        if k == "JOINTS_0" and ax["componentType"] != ay["componentType"]:
            x, y = x.astype("<u2"), y.astype("<u2"); ax["componentType"] = 5123
        assert k == "JOINTS_0" or ax["componentType"] == ay["componentType"]
        juntos[k] = (np.vstack([x, y]), ax)
    ip_, aip = ler(pele["indices"]); ir_, _ = ler(roupa["indices"])
    ind = np.vstack([ip_.astype("<u4"), ir_.astype("<u4") + juntos["POSITION"][0].shape[0] - ler(roupa["attributes"]["POSITION"])[0].shape[0]])

    # A malha da roupa vira "corpo"; a da pele (e seu no) sai. Tudo que sobra e reempacotado.
    novos = []
    def acc(dado, base):
        a = {"componentType": base["componentType"], "count": len(dado), "type": base["type"]}
        if base.get("normalized"): a["normalized"] = True
        if "min" in base: a["min"], a["max"] = dado.min(0).tolist(), dado.max(0).tolist()
        novos.append((a, dado.tobytes())); return -len(novos)
    im = next(i for i, m in enumerate(j["meshes"]) if m["name"] == "roupa")
    ipl = next(i for i, m in enumerate(j["meshes"]) if m["name"] == "pele")
    j["meshes"][im] = {"name": "corpo", "primitives": [{"attributes": {k: acc(*v) for k, v in juntos.items()}, "indices": acc(ind, {"componentType": 5125, "type": "SCALAR"}), "material": roupa["material"]}]}
    j["materials"][roupa["material"]]["name"] = "mat_corpo"
    for no in j["nodes"]:
        if no.get("mesh") == im: no["name"] = "corpo"
        if no.get("mesh") == ipl: morto = j["nodes"].index(no); assert not no.get("children"); no.pop("mesh"); no.pop("skin", None)
    # tira o no da pele das listas de filhos (o indice fica, vazio, para nao renumerar as juntas)
    for lista in [no["children"] for no in j["nodes"] if "children" in no] + [c["nodes"] for c in j["scenes"]]:
        if morto in lista: lista.remove(morto)
    j["nodes"][morto] = {"name": "vazio"}
    j["meshes"][ipl]["fora"] = True
    j["images"][j["textures"][tr]["source"]] = {"mimeType": "image/jpeg", "novo": jpg.getvalue()}
    fora_img = j["textures"][tp]["source"]

    vistas, dados = [], bytearray()
    def por(x, alvo=None):
        while len(dados) % 4: dados.append(0)
        v = {"buffer": 0, "byteOffset": len(dados), "byteLength": len(x)}
        if alvo: v["target"] = alvo
        dados.extend(x); vistas.append(v); return len(vistas) - 1
    accs, mapa = [], {}
    def ref(i):
        if i in mapa: return mapa[i]
        if i < 0: a, x = novos[-i - 1]; a = dict(a)
        else: d, a = ler(i); a = {k: v for k, v in a.items() if k not in ("byteOffset", "bufferView")}; x = d.tobytes()
        a["bufferView"] = por(x); accs.append(a); mapa[i] = len(accs) - 1; return mapa[i]
    # malhas: remove a pele e renumera
    vivos = [i for i, m in enumerate(j["meshes"]) if not m.get("fora")]
    for i in vivos:
        for p in j["meshes"][i]["primitives"]:
            p["attributes"] = {k: ref(v) for k, v in p["attributes"].items()}; p["indices"] = ref(p["indices"])
    j["meshes"] = [j["meshes"][i] for i in vivos]
    for no in j["nodes"]:
        if "mesh" in no: no["mesh"] = vivos.index(no["mesh"])
    for s in j.get("skins", []): s["inverseBindMatrices"] = ref(s["inverseBindMatrices"])
    for a in j.get("animations", []):
        for s in a["samplers"]: s["input"], s["output"] = ref(s["input"]), ref(s["output"])
    # materiais, texturas e imagens: sai o da pele
    im_ok = [i for i in range(len(j["images"])) if i != fora_img]; tx_ok = [i for i in range(len(j["textures"])) if i != tp]; mt_ok = [i for i in range(len(j["materials"])) if i != pele["material"]]
    imgs = []
    for i in im_ok:
        g = j["images"][i]; v = j["bufferViews"][g["bufferView"]] if "bufferView" in g else None
        x = g.pop("novo") if "novo" in g else B[v.get("byteOffset", 0):][:v["byteLength"]]
        g["bufferView"] = por(x); imgs.append(g)
    j["images"] = imgs
    j["textures"] = [{**j["textures"][i], "source": im_ok.index(j["textures"][i]["source"])} for i in tx_ok]
    j["materials"] = [j["materials"][i] for i in mt_ok]
    for m in j["materials"]:
        for t in (m.get("emissiveTexture"), m["pbrMetallicRoughness"].get("baseColorTexture")):
            if t: t["index"] = tx_ok.index(t["index"])
    for m in j["meshes"]:
        for p in m["primitives"]: p["material"] = mt_ok.index(p["material"])
    while len(dados) % 4: dados.append(0)
    j["accessors"], j["bufferViews"], j["buffers"] = accs, vistas, [{"byteLength": len(dados)}]
    t = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode(); t += b" " * (-len(t) % 4)
    out = struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(dados)) + struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(dados), b"BIN\0") + dados
    open(arq, "wb").write(out)
    return f"{len(b) // 1024} KB -> {len(out) // 1024} KB, atlas {atlas.size}"


for f in sorted(glob.glob("public/models/personagens/morto_*.glb")):
    print(f.split("/")[-1], fundir(f))
