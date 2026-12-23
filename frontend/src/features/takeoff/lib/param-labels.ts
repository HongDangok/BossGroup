export const PARAM_LABELS: Record<string, string> = {
  // Kích thước đầu vào
  W: "Rộng (W)",
  H: "Cao (H)",

  // Tham số hệ thống
  cutAngle: "Góc cắt thanh",
  glassThickness: "Độ dày kính",
  barLength: "Chiều dài thanh gốc",
  aluminumThickness: "Độ dày nhôm",

  // Tham số rule (biến công thức)
  n_canh: "Số cánh",
  co_fix: "Có vùng fix",
  a: "Lề a",
  b: "Hệ số b",
  k: "Khấu kính k",
  a_head: "Lề đầu cánh",
  g_floor: "Kênh dưới",
  h_fix: "Chiều cao fix",
  lap: "Phần lấn cánh",
  khe_giua: "Khe giữa 2 cánh",
  cao_do_T: "Chiều cao đố T",
  lap_do: "Lèles đố T",
  tenon: "Độ thò đố T",
  khe_do_dong: "Khe đố động",
  d_kinh_canh: "Trừ kính cánh",
  lep_kinh_fix: "Lếp kính fix",
  kinh_day: "Dày kính",
  d_kinh_ngang: "Trừ kính ngang",
  d_kinh_cao: "Trừ kính cao",
  gia_ngang_duoi: "Giá ngang dưới",
  mat_dung_vach: "Mặt dụng vách",
  vach_w: "Rộng vách",
  n_vach: "Số vách",
  f_fix: "Cao vùng fix",
  g_canh: "Trừ cao cánh (có fix)",
  g_canh_khong_fix: "Trừ cao cánh (không fix)",
  a_canh: "Cánh thụt vào khung",
  b_doc_fix: "Trừ cao đứng fix",
  n_o_fix: "Số ô kính fix",
  mat_khung_fix: "Mặt khung vùng fix",
  do_giua_fix: "Đố giữa fix",
};

export function paramLabel(key: string): string {
  return PARAM_LABELS[key] ?? key;
}
