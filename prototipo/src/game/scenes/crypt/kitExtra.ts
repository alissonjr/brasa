/**
 * CAMADA JOGO (Brasa). Peças dos pacotes KayKit (CC0) trazidas para mobiliar as salas com modelos de
 * verdade no lugar de caixas e cilindros. Os arquivos ficam em public/assets/kaykit_extra/ e saem de
 * tools/kaykit_extra.py (prefixo: d = Dungeon Remastered, f = Furniture Bits, h = Halloween Bits,
 * r = Restaurant Bits). Origem e licença: ASSETS-LICENSE.md e public/assets/kaykit_extra/CREDITS.txt.
 */
export const KIT_EXTRA_DIR = "/assets/kaykit_extra/";
export const KIT_EXTRA = [
  "d_banner_brown", "d_banner_thin_brown", "d_barrel_large", "d_barrel_small", "d_barrel_small_stack", "d_bed_decorated", "d_bed_floor", "d_bed_frame",
  "d_bottle_A_brown", "d_bottle_A_labeled_brown", "d_bottle_B_brown", "d_bottle_C_green", "d_box_large", "d_box_small", "d_box_small_decorated", "d_box_stacked",
  "d_candle", "d_candle_lit", "d_candle_melted", "d_candle_thin", "d_chair", "d_column", "d_crates_stacked", "d_floor_tile_big_grate",
  "d_floor_tile_big_grate_open", "d_floor_tile_large_rocks", "d_keg_decorated", "d_keyring_hanging", "d_plate", "d_plate_food_B", "d_plate_small", "d_plate_stack",
  "d_rubble_half", "d_rubble_large", "d_shelf_large", "d_shelf_small", "d_stool", "d_sword_shield_broken", "d_table_long", "d_table_long_broken",
  "d_table_long_decorated_A", "d_table_long_decorated_C", "d_table_medium", "d_table_medium_broken", "d_table_medium_decorated_A", "d_table_medium_tablecloth_decorated_B", "d_table_small", "d_table_small_decorated_A",
  "d_table_small_decorated_B", "d_torch_mounted", "d_trunk_large_B", "d_trunk_medium_A", "d_trunk_small_A", "d_trunk_small_B", "f_book_set", "f_book_single",
  "f_cabinet_medium", "f_cabinet_small", "f_chair_stool_wood", "f_pillow_A", "f_pillow_B", "f_rug_oval_A", "f_rug_rectangle_A", "f_rug_rectangle_stripes_A",
  "f_shelf_A_big", "f_table_low", "h_bench", "h_bench_decorated", "h_candle", "h_candle_melted", "h_candle_thin", "h_grave_A_destroyed",
  "h_grave_B", "h_gravemarker_B", "h_lantern_hanging", "h_pillar", "h_plaque", "h_post", "h_post_lantern", "h_shrine",
  "h_skull", "r_bowl", "r_bowl_dirty", "r_bowl_small", "r_crate", "r_crate_carrots", "r_crate_cheese", "r_crate_lid",
  "r_crate_onions", "r_crate_potatoes", "r_cuttingboard", "r_jar_B_large", "r_jar_B_small", "r_jar_C_large", "r_jar_C_medium", "r_jar_D_large",
  "r_jar_D_small", "r_knife", "r_lid_A", "r_lid_large", "r_pan_A", "r_plate_dirty", "r_pot_A", "r_pot_A_stew",
  "r_pot_B", "r_pot_large", "r_stew_bowl",
] as const;
export type PecaExtra = (typeof KIT_EXTRA)[number];
