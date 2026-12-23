"use client";

import { createElement } from "react";
import { createRoot } from "react-dom/client";
import type { OpeningType } from "@/features/catalog/types";
import type { TakeoffLineView } from "@/features/takeoff/types";
import { ElevationDrawing } from "@/features/takeoff/components/wizard/elevation-drawing";
import { paramLabel } from "@/features/takeoff/lib/param-labels";
import { profileRoleLabel, categoryName } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import {
  BAR_USABLE_MM,
  CUT_LOSS_MM,
  REMNANT_MIN_MM,
  formatPieces,
  optimizeBars,
} from "@/features/takeoff/bar-estimate";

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

  // ===== BOM tổng + tối ưu cây nhôm gộp toàn đơn (tất cả kiểu mở) =====
  const partMap = new Map<string, { profile: string; name: string; role: string; length: number; angle: string; qty: number }>();
  const glassMap = new Map<string, { code: string; width: number; height: number; thickness: number | null; qty: number; areaM2: number }>();
  const panelMap = new Map<string, { code: string; width: number; height: number; thickness: number | null; qty: number; areaM2: number }>();
  const accessoryMap = new Map<string, { code: string; name: string; unit: string; qty: number }>();
  for (const item of items) {
    const result = item.preview.result;
    for (const part of result.parts) {
      const key = `${part.profile ?? ""}|${part.role}|${part.length}|${part.angle ?? ""}`;
      const existing = partMap.get(key);
      if (existing) existing.qty += part.qty * item.quantity;
      else partMap.set(key, { profile: part.profile ?? "(không mã)", name: part.name ?? "", role: part.role, length: part.length, angle: part.angle ?? "", qty: part.qty * item.quantity });
    }
    for (const glass of result.glass) {
      const key = `${glass.code}|${glass.width}|${glass.height}|${glass.thickness ?? ""}`;
      const existing = glassMap.get(key);
      if (existing) existing.qty += glass.qty * item.quantity;
      else glassMap.set(key, { code: glass.code, width: glass.width, height: glass.height, thickness: glass.thickness ?? null, qty: glass.qty * item.quantity, areaM2: glass.areaM2 });
    }
    for (const panel of result.panels) {
      const key = `${panel.code}|${panel.width}|${panel.height}|${panel.thickness ?? ""}`;
      const existing = panelMap.get(key);
      if (existing) existing.qty += panel.qty * item.quantity;
      else panelMap.set(key, { code: panel.code, width: panel.width, height: panel.height, thickness: panel.thickness ?? null, qty: panel.qty * item.quantity, areaM2: panel.areaM2 });
    }
    for (const accessory of result.accessories) {
      const key = `${accessory.code}|${accessory.unit}`;
      const existing = accessoryMap.get(key);
      if (existing) existing.qty += accessory.qty * item.quantity;
      else accessoryMap.set(key, { code: accessory.code, name: accessory.name ?? "", unit: accessory.unit ?? "", qty: accessory.qty * item.quantity });
    }
  }

  const addSumSection = (title: string, span: number) => {
    const rowNo = summarySheet.rowCount + 1;
    summarySheet.mergeCells(rowNo, 1, rowNo, span);
    const cell = summarySheet.getCell(rowNo, 1);
    cell.value = title;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
  };
  const addSumHeader = (labels: string[]) => {
    summarySheet.addRow(labels).eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDF2F7" } };
    });
  };
  const addSumTotal = (labels: (string | number | null)[]) => {
    const row = summarySheet.addRow(labels);
    row.font = { bold: true };
    return row;
  };

  if (partMap.size > 0) {
    summarySheet.addRow([]);
    addSumSection("BOM TỔNG — THANH NHÔM (mọi kiểu mở)", 6);
    addSumHeader(["Mã profile", "Tên thanh", "Vai trò", "Chiều dài (mm)", "SL tổng", "Góc cắt"]);
    const parts = [...partMap.values()].sort(
      (a, b) => a.profile.localeCompare(b.profile) || b.length - a.length,
    );
    for (const part of parts) {
      summarySheet
        .addRow([part.profile, part.name, profileRoleLabel(part.role), part.length, part.qty, part.angle])
        .eachCell((cell, col) => {
          if (col === 4) cell.numFmt = LENGTH_FMT;
        });
    }
    const totalPartQty = parts.reduce((sum, part) => sum + part.qty, 0);
    const totalPartMeters = parts.reduce((sum, part) => sum + (part.length * part.qty) / 1000, 0);
    addSumTotal(["TỔNG CỘNG", `Chiều dài tổng: ${formatNumber(totalPartMeters, 2)} m`, "", "", totalPartQty, ""]);

    const byCode = new Map<string, { lengthMm: number; qty: number }[]>();
    for (const part of parts) {
      const list = byCode.get(part.profile) ?? [];
      list.push({ lengthMm: part.length, qty: part.qty });
      byCode.set(part.profile, list);
    }
    const plans = [...byCode.entries()]
      .map(([code, pieces]) => ({
        code,
        totalQty: pieces.reduce((sum, piece) => sum + piece.qty, 0),
        plan: optimizeBars(pieces),
      }))
      .sort((a, b) => b.plan.cuts.length - a.plan.cuts.length || a.code.localeCompare(b.code));
    const grandTotalBars = plans.reduce((sum, row) => sum + row.plan.cuts.length, 0);

    summarySheet.addRow([]);
    addSumSection(
      `TỐI ƯU CÂY NHÔM 6000MM — TỔNG TOÀN ĐƠN: cần ${grandTotalBars} cây (thực dụng ${BAR_USABLE_MM}mm, bù hao cắt ${CUT_LOSS_MM}mm/lần, dư > ${REMNANT_MIN_MM}mm tái sử dụng)`,
      3,
    );
    addSumHeader(["Mã profile", "Tổng thanh", "Số cây tối ưu"]);
    for (const row of plans) summarySheet.addRow([row.code, row.totalQty, row.plan.cuts.length]);
    addSumTotal(["TỔNG CỘNG", totalPartQty, grandTotalBars]);

    summarySheet.addRow([]);
    addSumSection("KẾ HOẠCH CẮT TỪNG CÂY — TỔNG TOÀN ĐƠN", 7);
    addSumHeader(["Mã profile", "Cây", "Các đoạn cắt (mm)", "Số đoạn", "Bù hao (mm)", "Đã dùng (mm)", "Dư (mm)"]);
    let cutUsedTotal = 0;
    let cutRemnantTotal = 0;
    let cutPieceCount = 0;
    let cutAllowanceTotal = 0;
    for (const row of plans) {
      row.plan.cuts.forEach((cut, cutIndex) => {
        cutUsedTotal += cut.used;
        cutRemnantTotal += cut.remnant;
        cutPieceCount += cut.pieces.length;
        cutAllowanceTotal += cut.pieces.length * CUT_LOSS_MM;
        summarySheet.addRow([
          row.code,
          `Cây ${cutIndex + 1}`,
          formatPieces(cut.pieces),
          cut.pieces.length,
          cut.pieces.length * CUT_LOSS_MM,
          cut.used,
          cut.remnant,
        ]);
      });
    }
    addSumTotal(["TỔNG CỘNG", `${grandTotalBars} cây`, "", cutPieceCount, cutAllowanceTotal, cutUsedTotal, cutRemnantTotal]);
  }

  if (glassMap.size > 0) {
    summarySheet.addRow([]);
    addSumSection("BOM TỔNG — KÍNH (mọi kiểu mở)", 6);
    addSumHeader(["Mã kính", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
    const glasses = [...glassMap.values()].sort(
      (a, b) => a.code.localeCompare(b.code) || b.width - a.width,
    );
    for (const glass of glasses) {
      summarySheet
        .addRow([glass.code, glass.width, glass.height, glass.qty, glass.thickness, glass.areaM2])
        .eachCell((cell, col) => {
          if (col === 6) cell.numFmt = "0.000";
        });
    }
    const totalGlassQty = glasses.reduce((sum, glass) => sum + glass.qty, 0);
    const totalGlassArea = glasses.reduce((sum, glass) => sum + glass.areaM2 * glass.qty, 0);
    addSumTotal(["TỔNG CỘNG", "", "", totalGlassQty, "", totalGlassArea]).eachCell((cell, col) => {
      if (col === 6) cell.numFmt = "0.000";
    });
  }

  if (panelMap.size > 0) {
    summarySheet.addRow([]);
    addSumSection("BOM TỔNG — PANEL / LAM (mọi kiểu mở)", 6);
    addSumHeader(["Mã panel", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
    const panels = [...panelMap.values()].sort(
      (a, b) => a.code.localeCompare(b.code) || b.width - a.width,
    );
    for (const panel of panels) {
      summarySheet
        .addRow([panel.code, panel.width, panel.height, panel.qty, panel.thickness, panel.areaM2])
        .eachCell((cell, col) => {
          if (col === 6) cell.numFmt = "0.000";
        });
    }
    const totalPanelQty = panels.reduce((sum, panel) => sum + panel.qty, 0);
    const totalPanelArea = panels.reduce((sum, panel) => sum + panel.areaM2 * panel.qty, 0);
    addSumTotal(["TỔNG CỘNG", "", "", totalPanelQty, "", totalPanelArea]).eachCell((cell, col) => {
      if (col === 6) cell.numFmt = "0.000";
    });
  }

  if (accessoryMap.size > 0) {
    summarySheet.addRow([]);
    addSumSection("BOM TỔNG — PHỤ KIỆN (mọi kiểu mở)", 4);
    addSumHeader(["Mã phụ kiện", "Tên", "Đơn vị", "SL tổng"]);
    const accessories = [...accessoryMap.values()].sort((a, b) => a.code.localeCompare(b.code));
    for (const accessory of accessories) {
      summarySheet.addRow([accessory.code, accessory.name, accessory.unit, accessory.qty]);
    }
    const totalAccessoryQty = accessories.reduce((sum, accessory) => sum + accessory.qty, 0);
    addSumTotal(["TỔNG CỘNG", "", "", totalAccessoryQty]);
  }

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
    const totalRow = (labels: (string | number | null)[]) => {
      const row = sheet.addRow(labels);
      row.font = { bold: true };
      cursor += 1;
      return row;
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
      let partsQty = 0;
      let partsMeters = 0;
      for (const part of result.parts) {
        partsQty += part.qty * item.quantity;
        partsMeters += (part.length * part.qty * item.quantity) / 1000;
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
      totalRow(["TỔNG CỘNG", `Chiều dài tổng: ${formatNumber(partsMeters, 2)} m`, "", "", partsQty, ""]);
      cursor += 1;

      const byCode = new Map<string, { lengthMm: number; qty: number }[]>();
      for (const part of result.parts) {
        const code = part.profile ?? "(không mã)";
        const list = byCode.get(code) ?? [];
        list.push({ lengthMm: part.length, qty: part.qty * item.quantity });
        byCode.set(code, list);
      }
      const plans = [...byCode.entries()]
        .map(([code, items]) => ({
          code,
          totalQty: items.reduce((sum, item2) => sum + item2.qty, 0),
          plan: optimizeBars(items),
        }))
        .sort((a, b) => b.plan.cuts.length - a.plan.cuts.length || a.code.localeCompare(b.code));
      sectionHeader(
        `TỐI ƯU CÂY NHÔM 6000MM — thực dụng ${BAR_USABLE_MM}mm, bù hao cắt ${CUT_LOSS_MM}mm/lần cắt, dư > ${REMNANT_MIN_MM}mm tái sử dụng`,
      );
      tableHeader(["Mã profile", "Tổng thanh", "Số cây tối ưu"]);
      let planPieces = 0;
      let planBars = 0;
      for (const row of plans) {
        planPieces += row.totalQty;
        planBars += row.plan.cuts.length;
        sheet.addRow([row.code, row.totalQty, row.plan.cuts.length]);
        cursor += 1;
      }
      totalRow(["TỔNG CỘNG", planPieces, planBars]);
      cursor += 1;

      sectionHeader("KẾ HOẠCH CẮT TỪNG CÂY");
      tableHeader(["Mã profile", "Cây", "Các đoạn cắt (mm)", "Số đoạn", "Bù hao (mm)", "Đã dùng (mm)", "Dư (mm)"]);
      let usedTotal = 0;
      let remnantTotal = 0;
      let pieceCountTotal = 0;
      let allowanceTotal = 0;
      for (const row of plans) {
        row.plan.cuts.forEach((cut, cutIndex) => {
          usedTotal += cut.used;
          remnantTotal += cut.remnant;
          pieceCountTotal += cut.pieces.length;
          allowanceTotal += cut.pieces.length * CUT_LOSS_MM;
          sheet.addRow([
            row.code,
            `Cây ${cutIndex + 1}`,
            formatPieces(cut.pieces),
            cut.pieces.length,
            cut.pieces.length * CUT_LOSS_MM,
            cut.used,
            cut.remnant,
          ]);
          cursor += 1;
        });
      }
      totalRow(["TỔNG CỘNG", `${planBars} cây`, "", pieceCountTotal, allowanceTotal, usedTotal, remnantTotal]);
      cursor += 1;
    }

    if (result.glass.length > 0) {
      sectionHeader("BOM — KÍNH");
      tableHeader(["Mã kính", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
      let glassQty = 0;
      let glassArea = 0;
      for (const glass of result.glass) {
        glassQty += glass.qty * item.quantity;
        glassArea += glass.areaM2 * glass.qty * item.quantity;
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
      totalRow(["TỔNG CỘNG", "", "", glassQty, "", glassArea]).eachCell((cell, col) => {
        if (col === 6) cell.numFmt = "0.000";
      });
      cursor += 1;
    }

    if (result.panels.length > 0) {
      sectionHeader("BOM — PANEL / LAM");
      tableHeader(["Mã panel", "Rộng (mm)", "Cao (mm)", "SL", "Dày (mm)", "Diện tích (m²)"]);
      let panelQty = 0;
      let panelArea = 0;
      for (const panel of result.panels) {
        panelQty += panel.qty * item.quantity;
        panelArea += panel.areaM2 * panel.qty * item.quantity;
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
      totalRow(["TỔNG CỘNG", "", "", panelQty, "", panelArea]).eachCell((cell, col) => {
        if (col === 6) cell.numFmt = "0.000";
      });
      cursor += 1;
    }

    if (result.accessories.length > 0) {
      sectionHeader("BOM — PHỤ KIỆN");
      tableHeader(["Mã phụ kiện", "Tên", "SL", "Đơn vị", "", ""]);
      let accessoryQty = 0;
      for (const accessory of result.accessories) {
        accessoryQty += accessory.qty * item.quantity;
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
      totalRow(["TỔNG CỘNG", "", "", accessoryQty, "", ""]);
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
        const row = sheet.addRow([paramLabel(key), value, "", "", "", ""]);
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
