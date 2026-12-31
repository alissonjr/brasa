"""Monta public/assets/kaykit_extra/ a partir dos pacotes KayKit (CC0) baixados do GitHub.

Uso:  python3 tools/kaykit_extra.py <pacotes> public/assets/kaykit_extra
      python3 tools/kaykit_extra.py --kit-antigo <pacotes> public/assets/dungeon_kit d texture
      python3 tools/kaykit_extra.py --kit-antigo <pacotes> public/assets/halloween_kit h HalloweenBits

<pacotes> e a pasta com os repositorios de https://github.com/KayKit-Game-Assets/ extraidos lado a lado:
  KayKit-Dungeon-Remastered-1.0, KayKit-Furniture-Bits-1.0, KayKit-Halloween-Bits-1.0,
  KayKit-Restaurant-Bits-1.0
Cada peca sai como <prefixo>_<nome>.glb (so a malha) apontando para UM atlas comum, kaykit_brasa.png
(2048x2048: os quatro atlas dos pacotes lado a lado, recoloridos para a paleta fria e gasta do jogo:
azul e amarelo vivos viram vinho e ocre, a madeira avermelhada vira castanho, o branco vira barro claro).
Um atlas e um nome de material para tudo = um material no jogo e uma malha fundida por sala.
Nas pecas, so o UV (para o quadrante do pacote) e o nome do material mudam; a malha e a original.
"""
import colorsys, glob, io, json, os, struct, sys

PACOTES = {
    "d": ("KayKit-Dungeon-Remastered-1.0", """bed_decorated bed_floor bed_frame barrel_small_stack barrel_large barrel_small
        box_stacked box_small_decorated box_large box_small crates_stacked candle candle_melted candle_thin candle_lit plate plate_stack
        plate_small plate_food_B shelf_small shelf_large stool table_medium table_medium_broken
        table_medium_decorated_A table_medium_tablecloth_decorated_B table_long_decorated_A table_long_decorated_C
        table_long_broken table_long table_small table_small_decorated_A table_small_decorated_B trunk_small_A trunk_small_B
        trunk_medium_A trunk_large_B keg_decorated sword_shield_broken keyring_hanging banner_thin_brown banner_brown
        rubble_half rubble_large floor_tile_big_grate floor_tile_big_grate_open floor_tile_large_rocks
        bottle_A_labeled_brown bottle_A_brown bottle_C_green bottle_B_brown torch_mounted chair column""".split()),
    "f": ("KayKit-Furniture-Bits-1.0", """book_set book_single pillow_A pillow_B rug_rectangle_A rug_rectangle_stripes_A
        rug_oval_A cabinet_small cabinet_medium shelf_A_big chair_stool_wood table_low""".split()),
    "h": ("KayKit-Halloween-Bits-1.0", """bench bench_decorated candle candle_melted candle_thin lantern_hanging
        post_lantern post plaque grave_B gravemarker_B skull grave_A_destroyed pillar shrine""".split()),
    "r": ("KayKit-Restaurant-Bits-1.0", """bowl bowl_small bowl_dirty crate crate_potatoes crate_onions crate_carrots
        crate_cheese crate_lid cuttingboard jar_B_large jar_B_small jar_C_large jar_C_medium jar_D_large jar_D_small
        knife lid_A lid_large pan_A pot_A pot_A_stew pot_B pot_large stew_bowl plate_dirty""".split()),
}


def pad(b, c=b"\0"):
    return b + c * ((4 - len(b) % 4) % 4)


ATLAS = "kaykit_brasa.png"            # um atlas so para os quatro pacotes: um material, um desenho
QUADRANTE = {"d": (0, 0), "f": (1, 0), "h": (0, 1), "r": (1, 1)}  # canto de cada pacote no atlas 2x2
MATERIAL = "kaykit_brasa"


def nova_cor(cor, pre):
    r, g, b, a = cor
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if pre == "h" and s <= 0.2:
        return cor                           # pedra e osso do Halloween ficam como sempre foram no jogo
    if s > 0.25 and 0.45 <= h <= 0.72:      # azul e ciano -> vinho apagado
        h, s, v = 0.01, s * 0.72, v * 0.55
    elif pre in "fr" and s > 0.45 and 0.10 <= h <= 0.19:    # amarelo vivo -> ocre (o ouro do Dungeon fica)
        h, s, v = h - 0.02, s * 0.62, v * 0.72
    elif s > 0.3 and 0.22 <= h < 0.45:      # verde vivo -> verde de folha velha
        s, v = s * 0.6, v * 0.7
    elif s > 0.3 and v > 0.86 and h <= 0.1:      # laranja vivo (cobre, capas, cenoura) -> cobre velho
        h, s, v = h + 0.01, s * 0.7, v * 0.66
    elif s > 0.3 and (h <= 0.075 or h >= 0.96):  # madeira avermelhada do kit -> castanho gasto
        h, s, v = (h + 0.045) % 1.0, s * 0.7, v * 0.95
    elif s < 0.16 and v > 0.8:              # louca e lencol brancos -> barro claro
        h, s, v = 0.09, 0.2, v * 0.8
    # LEVANTE: o material toon do jogo le a textura em espaco linear e nao volta para sRGB, entao a cor
    # do atlas saia escura e saturada (madeira castanha virava vinho). O mesmo expoente 0,62 que
    # kitRecolor aplica nas cores chapadas do kit antigo (cryptRoom.ts) e aplicado aqui, no atlas.
    r2, g2, b2 = (c ** 0.62 for c in colorsys.hsv_to_rgb(h, s, v))
    return (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)


def montar_atlas(entrada, destinos):
    """Recolore o atlas 1024x1024 de cada pacote e junta os quatro num PNG 2048x2048."""
    from PIL import Image
    atlas = Image.new("RGBA", (2048, 2048))
    for pre, (repo, _nomes) in PACOTES.items():
        png = glob.glob(os.path.join(entrada, repo, "**", "Assets", "textur*", "*.png"), recursive=True)[0]
        im = Image.open(png).convert("RGBA")
        assert im.size == (1024, 1024), png
        mapa, dados = {}, []
        for cor in im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata():
            n = mapa.get(cor)
            if n is None:
                n = mapa[cor] = nova_cor(cor, pre)
            dados.append(n)
        im.putdata(dados)
        ox, oy = QUADRANTE[pre]
        atlas.paste(im, (ox * 1024, oy * 1024))
    for d in destinos:
        os.makedirs(d, exist_ok=True)
        atlas.convert("RGB").save(os.path.join(d, ATLAS), "PNG", optimize=True)


def ler(src):
    """Devolve (json, blob) de um .glb autocontido ou de um .gltf com .bin e .png ao lado."""
    d = os.path.dirname(src)
    if src.endswith(".glb"):
        b = open(src, "rb").read()
        n = struct.unpack("<I", b[12:16])[0]
        j = json.loads(b[20:20 + n])
        return j, bytearray(b[20 + n + 8:20 + n + 8 + j["buffers"][0]["byteLength"]])
    j = json.load(open(src))
    blob = bytearray(pad(open(os.path.join(d, j["buffers"][0]["uri"]), "rb").read()))
    for im in j.get("images", []):
        if "uri" not in im:
            continue
        p = os.path.join(d, im["uri"])
        if not os.path.exists(p):
            p = glob.glob(os.path.join(d, "..", "textur*", os.path.basename(im["uri"])))[0]
        data = open(p, "rb").read()
        j["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
        im["name"] = os.path.splitext(os.path.basename(im["uri"]))[0]
        del im["uri"]
        im["bufferView"] = len(j["bufferViews"]) - 1
        im["mimeType"] = "image/png"
        blob = bytearray(pad(bytes(blob) + data))
    return j, blob


def gravar(j, blob, dst, pre):
    """Aponta a peca para o atlas comum: UV para o quadrante do pacote, imagem externa, material unico.
    O jogo reusa um material toon por NOME (cache de cryptRoom.ts), entao todas as pecas dos quatro
    pacotes caem na mesma malha fundida da sala."""
    ox, oy = QUADRANTE[pre]
    feitos = set()
    for m in j.get("meshes", []):
        for pr in m["primitives"]:
            ia = pr["attributes"].get("TEXCOORD_0")
            if ia is None or ia in feitos:
                continue
            feitos.add(ia)
            a = j["accessors"][ia]
            assert a["componentType"] == 5126 and a["type"] == "VEC2", dst
            bv = j["bufferViews"][a["bufferView"]]
            off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
            passo = bv.get("byteStride", 8)
            us, vs = [], []
            for i in range(a["count"]):
                u, v = struct.unpack_from("<2f", blob, off + i * passo)
                u, v = min(1.0, max(0.0, u)) * 0.5 + ox * 0.5, min(1.0, max(0.0, v)) * 0.5 + oy * 0.5
                struct.pack_into("<2f", blob, off + i * passo, u, v)
                us.append(u)
                vs.append(v)
            if "min" in a:
                a["min"], a["max"] = [min(us), min(vs)], [max(us), max(vs)]
    for m in j.get("materials", []):
        m["name"] = MATERIAL
    for im in j.get("images", []):
        if "bufferView" in im:
            ib = im.pop("bufferView")
            bv = j["bufferViews"][ib]
            o = bv.get("byteOffset", 0)
            if ib == len(j["bufferViews"]) - 1 and o + bv["byteLength"] + 3 >= len(blob):
                blob = blob[:o]              # o atlas embutido era o ultimo trecho: sai do arquivo
                j["bufferViews"].pop()
        im.pop("mimeType", None)
        im["uri"] = ATLAS
        im["name"] = MATERIAL
    blob = pad(bytes(blob))
    j["buffers"] = [{"byteLength": len(blob)}]
    js = pad(json.dumps(j, separators=(",", ":")).encode(), b" ")
    with open(dst, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


def kit_antigo(entrada, pasta, pre, material):
    """As pecas KayKit texturizadas que ja estavam no jogo (public/assets/dungeon_kit com o material
    "texture" e public/assets/halloween_kit com "HalloweenBits") passam a usar o mesmo atlas e o mesmo
    material. Rodar UMA vez sobre os arquivos originais (os ja convertidos sao pulados)."""
    n = 0
    for f in sorted(glob.glob(os.path.join(pasta, "*.glb"))):
        j, blob = ler(f)
        if [m.get("name") for m in j.get("materials", [])] != [material]:
            continue
        gravar(j, blob, f, pre)
        n += 1
    montar_atlas(entrada, [pasta])
    print(n, "pecas do kit antigo convertidas em", pasta)


def main(entrada, saida):
    os.makedirs(saida, exist_ok=True)
    total = 0
    for pre, (repo, nomes) in PACOTES.items():
        g = glob.glob(os.path.join(entrada, repo, "**", "Assets", "gltf"), recursive=True)[0]
        for n in nomes:
            cand = [os.path.join(g, n + e) for e in (".gltf.glb", ".glb", ".gltf")]
            src = next((c for c in cand if os.path.exists(c)), None)
            if not src:
                print("FALTA", repo, n)
                continue
            j, blob = ler(src)
            gravar(j, blob, os.path.join(saida, f"{pre}_{n}.glb"), pre)
            total += 1
    montar_atlas(entrada, [saida])
    print(total, "pecas em", saida)


if __name__ == "__main__":
    if sys.argv[1] == "--kit-antigo":
        kit_antigo(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        main(sys.argv[1], sys.argv[2])
