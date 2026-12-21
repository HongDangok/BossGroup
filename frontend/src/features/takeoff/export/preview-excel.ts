"use client";

import { createElement } from "react";
import { createRoot } from "react-dom/client";
import type { OpeningType } from "@/features/catalog/types";
import type { TakeoffLineView } from "@/features/takeoff/types";
import { ElevationDrawing } from "@/features/takeoff/components/wizard/elevation-drawing";
import { profileRoleLabel, categoryName } from "@/lib/constants";
import { formatNumber } from "@/lib/format";

export type ExportPreviewItem = {
  name: string;
  ruleCode: string;
  categoryCode: string;
  width: number;
  height: number;
  quantity: number;
  variables: Record<string, number>;
  preview: TakeoffLineView;
};

type ElevationPng = { base64: string; width: number; height: number };

async function serializeSvgToPng(svg: SVGSVGElement): Promise<ElevationPng> {
  const viewBox = svg.viewBox.baseVal;
  const targetWidth = Math.min(1500, Math.max(900, Math.round(viewBox.width)));
  const scale = targetWidth / viewBox.width;
  const width = Math.round(viewBox.width * scale);
  const height = Math.round(viewBox.height * scale);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.removeAttribute("class");
  clone.removeAttribute("style");

  const xml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Không kết xuất được bản vẽ kỹ thuật"));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas không khả dụng");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/png");
    return { base64: dataUrl.slice(dataUrl.indexOf(",") + 1), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function renderElevationPng(args: {
  opening: OpeningType;
  params?: Record<string, number>;
  width: number;
  height: number;
}): Promise<ElevationPng> {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    root.render(createElement(ElevationDrawing, args));
    await new Promise((resolve) => setTimeout(resolve, 80));
    const svg = host.querySelector("svg[role='img']");
    if (!svg) throw new Error("Không tạo được bản vẽ kỹ thuật");
    return await serializeSvgToPng(svg as SVGSVGElement);
  } finally {
    setTimeout(() => {
      root.unmount();
      host.remove();
    }, 0);
  }
}

function sanitizeSheetName(code: string) {
  return code.replace(/[:\\/?*[\]]/g, "-").slice(0, 28) || "Kieu mo";
}

const MONEY_FMT = "#,##0";
const LENGTH_FMT = "#,##0.##";

export async function exportPreviewToExcel(items: ExportPreviewItem[]) {
  if (items.length === 0) throw new Error("Chưa có kiểu mở nào để xuất");
  const { Workbook } = await import("exceljs");
  const workbook = new Workbook();
  workbook.creator = "BOSSGroup · Bóc tách nhôm kính";
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet("Tổng hợp");
  summarySheet.mergeCells(1, 1, 1, 9);
  const titleCell = summarySheet.getCell(1, 1);
  titleCell.value = "BÓC TÁCH — XEM TRƯỚC TỔNG HỢP";
  titleCell.font = { bold: true, size: 14 };
  summarySheet.getRow(1).height = 24;

  const summaryHeader = ["STT", "Kiểu mở", "Mã rule", "Danh mục", "Rộng (mm)", "Cao (mm)", "SL bộ", "Đơn giá", "Thành tiền"];
  summarySheet.addRow(summaryHeader).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  });
  let totalAll = 0;
  let warningCount = 0;
  items.forEach((item, index) => {
    const hasWarnings = item.preview.pricing.warnings.length > 0;
    if (hasWarnings) warningCount += 1;
    else totalAll += item.preview.unitCost * item.quantity;
    summarySheet.addRow([
      index + 1,
      item.name,
      item.ruleCode,
      categoryName(item.categoryCode),
      item.width,
      item.height,
      item.quantity,
      item.preview.unitCost,
      hasWarnings ? null : item.preview.unitCost * item.quantity,
    ]).eachCell((cell, col) => {
      if (col >= 5 && col <= 9) cell.numFmt = col === 5 || col === 6 ? LENGTH_FMT : MONEY_FMT;
      cell.alignment = { vertical: "top", wrapText: true };
    });
  });
  const totalRow = summarySheet.addRow([
    "", "TỔNG CỘNG", "", "", "", "", "", "",
    warningCount > 0 ? null : totalAll,
  ]);
  totalRow.font = { bold: true };
  totalRow.eachCell((cell, col) => {
    if (col === 9) cell.numFmt = MONEY_FMT;
  });
  if (warningCount > 0) {
    summarySheet.addRow([]);
    summarySheet.addRow([`Chưa đủ giá: ${warningCount}/${items.length} kiểu có hạng mục thiếu giá trong bảng giá.`]).font = {
      bold: true,
      color: { argb: "FFB45309" },
    };
  }
  summarySheet.columns.forEach((column, index) => {
    column.width = [6, 42, 16, 14, 12, 12, 8, 14, 16][index] ?? 12;
  });
  summarySheet.views = [{ state: "frozen", ySplit: 2 }];

  for (const [index, item] of items.entries()) {
    const sheet = workbook.addWorksheet(`${index + 1}. ${sanitizeSheetName(item.ruleCode)}`);
    sheet.columns = [{ width: 26 }, { width: 34 }, { width: 18 }, { width: 14 }, { width: 10 }, { width: 14 }];

    sheet.mergeCells(1, 1, 1, 6);
    sheet.getCell(1, 1).value = `BẢN VẼ KỸ THUẬT & BOM — ${item.name}`;
    sheet.getCell(1, 1).font = { bold: true, size: 13 };
    sheet.getRow(1).height = 22;
    sheet.mergeCells(2, 1, 2, 6);
    sheet.getCell(2, 1).value = `Rule: ${item.ruleCode} · Danh mục: ${categoryName(item.categoryCode)} · Kích thước: ${formatNumber(item.width)} × ${formatNumber(item.height)} mm · Số lượng: ${item.quantity} bộ`;

    let drawing: ElevationPng | null = null;
    try {
      drawing = await renderElevationPng({
        opening: {
          id: `export-${index}`,
          code: item.preview.opening,
          name: item.name,
          ruleCode: item.ruleCode,
          categoryCode: item.categoryCode,
        },
        // variables = tham số rule + giá trị tính ra (đầy đủ cả với kiểu mở chưa từng nhập tham số)
        params: item.variables,
        width: item.width,
        height: item.height,
      });
    } catch {
      drawing = null;
    }

    let cursor = 4;
    if (drawing) {
      const imageId = workbook.addImage({ base64: drawing.base64, extension: "png" });
      const displayWidth = 640;
      const displayHeight = Math.round((drawing.height / drawing.width) * displayWidth);
      sheet.addImage(imageId, {
        tl: { col: 0, row: cursor - 1 },
        ext: { width: displayWidth, height: displayHeight },
      });
      cursor += Math.ceil(displayHeight / 19) + 1;
    } else {
      sheet.getCell(cursor, 1).value = "(Không nhúng được ảnh bản vẽ)";
      cursor += 2;
    }

    const sectionHeader = (title: string) => {
      sheet.mergeCells(cursor, 1, cursor, 6);
      const cell = sheet.getCell(cursor, 1);
      cell.value = title;
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
      cursor += 1;
    };
    const tableHeader = (labels: string[]) => {
      sheet.addRow(labels).eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDF2F7" } };
      });
      cursor += 1;
    };

    const hasWarnings = item.preview.pricing.warnings.length > 0;
    sectionHeader("THÀNH TIỀN");
    tableHeader(["Đơn giá", "Thành tiền", "Ghi chú", "", "", ""]);
    const moneyRow = sheet.addRow([
      hasWarnings ? null : item.preview.unitCost,
      hasWarnings ? null : item.preview.unitCost * item.quantity,
      hasWarnings
        ? `${item.preview.pricing.warnings.length} hạng mục chưa có giá`
        : "Chưa gồm VAT",
      "", "",
    ]);
    moneyRow.eachCell((cell, col) => {
      if (col === 1 || col === 2) cell.numFmt = MONEY_FMT;
    });
    cursor += 1;

    const result = item.preview.result;
    if (result.parts.length > 0) {
      sectionHeader("BOM — THANH NHÔM");
      tableHeader(["Mã profile", "Tên thanh", "Vai trò", "Chiều dài (mm)", "SL", "Góc cắt"]);
      for (const part of result.parts) {
        sheet.addRow([
          part.profile ?? "—",
          part.name ?? "—",
          profileRoleLabel(part.role),
          part.length,
          part.qty * item.quantity,
          part.angle ?? "—",
        ]).eachCell((cell, col) => {
          if (col === 4) cell.numFmt = LENGTH_FMT;
        });
        cursor += 1;
      }
      cursor += 1;
    }

    if (result.glass.length > 0) {
      sectionHeader("BOM — KÍNH");
      tableHeader(["Mã kính", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
      for (const glass of result.glass) {
        sheet.addRow([
          glass.code,
          glass.width,
          glass.height,
          glass.qty * item.quantity,
          glass.thickness,
          glass.areaM2,
        ]).eachCell((cell, col) => {
          if (col === 6) cell.numFmt = "0.000";
        });
        cursor += 1;
      }
      cursor += 1;
    }

    if (result.panels.length > 0) {
      sectionHeader("BOM — PANEL / LAM");
      tableHeader(["Mã panel", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
      for (const panel of result.panels) {
        sheet.addRow([
          panel.code,
          panel.width,
          panel.height,
          panel.qty * item.quantity,
          panel.thickness,
          panel.areaM2,
        ]).eachCell((cell, col) => {
          if (col === 6) cell.numFmt = "0.000";
        });
        cursor += 1;
      }
      cursor += 1;
    }

    if (result.accessories.length > 0) {
      sectionHeader("BOM — PHỤ KIỆN");
      tableHeader(["Mã phụ kiện", "Tên", "SL", "Đơn vị", "", ""]);
      for (const accessory of result.accessories) {
        sheet.addRow([
          accessory.code,
          accessory.name ?? "—",
          accessory.qty * item.quantity,
          accessory.unit,
          "",
          "",
        ]);
        cursor += 1;
      }
      cursor += 1;
    }

    if (Object.keys(item.variables).length > 0) {
      sectionHeader("THAM SỐ KỸ THUẬT");
      tableHeader(["Tham số", "Giá trị", "", "", "", ""]);
      const entries = Object.entries(item.variables).sort(([a], [b]) => {
        if (a === "W") return -1;
        if (b === "W") return 1;
        if (a === "H") return -1;
        if (b === "H") return 1;
        return a.localeCompare(b);
      });
      for (const [key, value] of entries) {
        const row = sheet.addRow([key, value, "", "", "", ""]);
        row.getCell(2).numFmt = "0.###";
        cursor += 1;
      }
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("") + "-" + [String(now.getHours()).padStart(2, "0"), String(now.getMinutes()).padStart(2, "0")].join("");
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `boc-tach-xem-truoc-${stamp}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
