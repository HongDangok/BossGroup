export const CATEGORY_NAMES: Record<string, string> = {
  "cua-di": "Cửa đi",
  "cua-so": "Cửa sổ",
  "vach-kinh-co-khung": "Vách kính có khung",
  "vach-kinh-khong-khung": "Vách kính không khung",
  "vach-nhom-khong-kinh": "Vách nhôm không kính",
};

export const CATEGORY_ORDER = [
  "cua-di",
  "cua-so",
  "vach-kinh-co-khung",
  "vach-kinh-khong-khung",
  "vach-nhom-khong-kinh",
];

export const ITEM_TYPE_LABELS: Record<string, string> = {
  PROFILE: "Thanh nhôm",
  GLASS: "Kính",
  PANEL: "Panel",
  ACCESSORY: "Phụ kiện",
};

export const PROFILE_ROLE_LABELS: Record<string, string> = {
  KHUNG_BAO: "Khung bao",
  KHUNG_VACH: "Khung vách",
  CANH: "Cánh",
  CANH_DUNG: "Đứng cánh",
  CANH_DUNG_TRON: "Đứng trơn cánh",
  CANH_DUNG_MOC: "Đứng móc cánh",
  CANH_NGANG_TREN: "Ngang trên cánh",
  CANH_NGANG_DUOI: "Ngang dưới cánh",
  DO_DONG: "Đố động",
  DO: "Đố",
  SAP_KINH: "Sập kính",
  SAP_KINH_VACH: "Sập kính vách",
  OP_CHAN: "Ốp chân",
  OP_KHUNG: "Ốp khung",
  NOI_KHUNG: "Nối khung",
  HEM: "Hèm",
  NEP: "Nẹp",
};

export const ACCESSORY_GROUP_LABELS: Record<string, string> = {
  ALUMINUM: "Phụ kiện nhôm",
  INOX: "Phụ kiện inox",
};

export const UNIT_MODE_LABELS: Record<string, string> = {
  SET: "Theo bộ",
  M2: "Theo m²",
};

export function categoryName(code: string | null | undefined): string {
  if (!code) return "—";
  return CATEGORY_NAMES[code] ?? code;
}

export function profileRoleLabel(role: string | null | undefined): string {
  if (!role) return "—";
  return PROFILE_ROLE_LABELS[role] ?? role;
}
