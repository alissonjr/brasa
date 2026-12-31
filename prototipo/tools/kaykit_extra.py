"""Monta public/assets/kaykit_extra/ a partir dos pacotes KayKit (CC0) baixados do GitHub.

Uso:  python3 tools/kaykit_extra.py <pasta-com-os-pacotes-extraidos> public/assets/kaykit_extra
      python3 tools/kaykit_extra.py --kit-antigo public/assets/dungeon_kit   (uma vez so; ver kit_antigo)

A pasta de entrada deve ter, lado a lado, os repositorios extraidos de
https://github.com/KayKit-Game-Assets/ :
  KayKit-Dungeon-Remastered-1.0, KayKit-Furniture-Bits-1.0, KayKit-Halloween-Bits-1.0,
  KayKit-Restaurant-Bits-1.0
Cada peca sai como <prefixo>_<nome>.glb autocontido (malha + atlas do pacote embutido). O atlas dos
pacotes Dungeon, Furniture e Restaurant e recolorido aqui (azul e amarelo vivos viram vinho e ocre, a
madeira avermelhada vira castanho, o branco vira barro claro), para caber na paleta fria e gasta do jogo. Nada alem da cor do atlas e alterado nas pecas.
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
RECOLORIR = {"d", "f", "h", "r"}
# LEVANTE: o material toon do jogo le a textura em espaco linear e nao volta para sRGB, entao a cor do
# atlas saia escura e saturada (madeira castanha virava vinho). O mesmo expoente 0,62 que kitRecolor
# aplica nas cores chapadas do kit antigo (cryptRoom.ts) e aplicado aqui, direto no atlas.


def pad(b, c=b"\0"):
    return b + c * ((4 - len(b) % 4) % 4)


def recolorir(png, pre):
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    mapa = {}

    def nova(cor):
        r, g, b, a = cor
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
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
        r2, g2, b2 = (c ** 0.62 for c in colorsys.hsv_to_rgb(h, s, v))  # ver LEVANTE abaixo
        return (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)

    dados = []
    for cor in im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata():
        n = mapa.get(cor)
        if n is None:
            n = mapa[cor] = nova(cor)
        dados.append(n)
    im.putdata(dados)
    out = io.BytesIO()
    im.save(out, "PNG", optimize=True)
    return out.getvalue()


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


def gravar(j, blob, dst, recolor, pre):
    # Nome proprio de material: o jogo reusa um material toon por NOME (cache de cryptRoom.ts) e o kit
    # antigo ja tem materiais "texture"/"HalloweenBits" com o atlas original, que ganhariam do recolorido.
    for m in j.get("materials", []):
        m["name"] = "kaykit_brasa_" + pre
    if recolor:
        for im in j.get("images", []):
            bv = j["bufferViews"][im["bufferView"]]
            o = bv.get("byteOffset", 0)
            novo = recolorir(bytes(blob[o:o + bv["byteLength"]]), pre)
            if o + bv["byteLength"] + 3 >= len(blob):
                blob = blob[:o]  # o atlas e o ultimo trecho do blob: sai o antigo, entra o novo
            bv["byteOffset"] = len(blob)
            bv["byteLength"] = len(novo)
            blob = bytearray(pad(bytes(blob) + novo))
            im["name"] = im.get("name", "atlas") + "_brasa"
    blob = pad(bytes(blob))
    j["buffers"] = [{"byteLength": len(blob)}]
    js = pad(json.dumps(j, separators=(",", ":")).encode(), b" ")
    with open(dst, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


def kit_antigo(pasta):
    """As pecas do Dungeon Remastered que ja estavam em public/assets/dungeon_kit/ (material "texture",
    atlas original) recebem o mesmo atlas recolorido e o mesmo nome de material, no lugar."""
    n = 0
    for f in sorted(glob.glob(os.path.join(pasta, "*.glb"))):
        j, blob = ler(f)
        if [m.get("name") for m in j.get("materials", [])] != ["texture"]:
            continue
        gravar(j, blob, f, True, "d")
        n += 1
    print(n, "pecas do kit antigo recoloridas em", pasta)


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
            gravar(j, blob, os.path.join(saida, f"{pre}_{n}.glb"), pre in RECOLORIR, pre)
            total += 1
    print(total, "pecas em", saida)


if __name__ == "__main__":
    if sys.argv[1] == "--kit-antigo":
        kit_antigo(sys.argv[2])
    else:
        main(sys.argv[1], sys.argv[2])
