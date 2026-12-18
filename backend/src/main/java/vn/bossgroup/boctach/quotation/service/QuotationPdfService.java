package vn.bossgroup.boctach.quotation.service;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.quotation.web.QuotationDetail;
import vn.bossgroup.boctach.quotation.web.QuotationLineView;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class QuotationPdfService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Locale VI = new Locale("vi", "VN");

    private final BaseFont regular;
    private final BaseFont bold;

    public QuotationPdfService() {
        this.regular = loadFont("fonts/NotoSans-Regular.ttf");
        this.bold = loadFont("fonts/NotoSans-Bold.ttf");
    }

    public byte[] render(QuotationDetail quotation) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);
        try {
            PdfWriter.getInstance(document, output);
            document.open();

            Font fontNormal = new Font(regular, 10);
            Font fontSmall = new Font(regular, 8);
            Font fontBold = new Font(bold, 10);
            Font title = new Font(bold, 18);

            document.add(centered("CÔNG TY BOSSGROUP", new Font(bold, 16)));
            document.add(centered("BÁO GIÁ SẢN PHẨM NHÔM KÍNH", title));
            document.add(new Paragraph(" "));

            document.add(new Paragraph("Số báo giá: " + quotation.code(), fontBold));
            document.add(new Paragraph("Ngày lập: " + DATE.format(LocalDate.now()), fontNormal));
            if (quotation.validUntil() != null) {
                document.add(new Paragraph("Hiệu lực đến: " + DATE.format(quotation.validUntil()), fontNormal));
            }
            document.add(new Paragraph(" "));

            document.add(new Paragraph("Khách hàng: " + quotation.customerName(), fontBold));
            if (quotation.customerPhone() != null && !quotation.customerPhone().isBlank()) {
                document.add(new Paragraph("Điện thoại: " + quotation.customerPhone(), fontNormal));
            }
            if (quotation.customerAddress() != null && !quotation.customerAddress().isBlank()) {
                document.add(new Paragraph("Địa chỉ: " + quotation.customerAddress(), fontNormal));
            }
            document.add(new Paragraph(" "));

            document.add(buildItemsTable(quotation, fontNormal, fontBold, fontSmall));
            document.add(new Paragraph(" "));
            document.add(buildTotals(quotation, fontNormal, fontBold));

            if (quotation.notes() != null && !quotation.notes().isBlank()) {
                document.add(new Paragraph(" "));
                document.add(new Paragraph("Ghi chú: " + quotation.notes(), fontNormal));
            }

            document.add(new Paragraph(" "));
            document.add(new Paragraph("Giá trên chưa bao gồm chi phí vận chuyển và lắp đặt ngoài phạm vi báo giá.",
                    fontSmall));

            document.add(new Paragraph(" "));
            PdfPTable signatures = new PdfPTable(2);
            signatures.setWidthPercentage(100);
            signatures.addCell(signatureCell("KHÁCH HÀNG", fontBold, fontSmall));
            signatures.addCell(signatureCell("ĐẠI DIỆN BOSSGROUP", fontBold, fontSmall));
            document.add(signatures);

            document.close();
            return output.toByteArray();
        } catch (Exception ex) {
            if (document.isOpen()) {
                document.close();
            }
            throw ApiException.badRequest("PDF_RENDER_ERROR", "Không tạo được PDF: " + ex.getMessage());
        }
    }

    private PdfPTable buildItemsTable(QuotationDetail quotation, Font normal, Font bold, Font small) {
        PdfPTable table = new PdfPTable(new float[]{1f, 7f, 2f, 3f, 3f});
        table.setWidthPercentage(100);
        table.setHeaderRows(1);

        header(table, "STT", bold);
        header(table, "Mô tả", bold);
        header(table, "SL", bold);
        header(table, "Đơn giá (đ)", bold);
        header(table, "Thành tiền (đ)", bold);

        DecimalFormat money = moneyFormat();
        DecimalFormat quantity = new DecimalFormat("#,##0.###", DecimalFormatSymbols.getInstance(VI));

        for (QuotationLineView line : quotation.lines()) {
            cell(table, String.valueOf(line.lineNo()), normal, Element.ALIGN_CENTER);
            cell(table, line.description(), normal, Element.ALIGN_LEFT);
            cell(table, quantity.format(line.quantity()), normal, Element.ALIGN_CENTER);
            cell(table, money.format(line.unitPrice()), normal, Element.ALIGN_RIGHT);
            cell(table, money.format(line.amount()), normal, Element.ALIGN_RIGHT);
        }
        return table;
    }

    private PdfPTable buildTotals(QuotationDetail quotation, Font normal, Font bold) {
        PdfPTable totals = new PdfPTable(new float[]{6f, 4f});
        totals.setWidthPercentage(100);
        totals.setHorizontalAlignment(Element.ALIGN_RIGHT);

        DecimalFormat money = moneyFormat();
        addTotalRow(totals, "Tạm tính", money.format(quotation.subtotal()), normal);
        if (quotation.discountAmount() != null && quotation.discountAmount().compareTo(BigDecimal.ZERO) > 0) {
            addTotalRow(totals, "Chiết khấu (" + stripZeros(quotation.discountPercent()) + "%)",
                    "-" + money.format(quotation.discountAmount()), normal);
        }
        addTotalRow(totals, "VAT (" + stripZeros(quotation.vatRate().multiply(BigDecimal.valueOf(100))) + "%)",
                money.format(quotation.vatAmount()), normal);
        addTotalRow(totals, "TỔNG CỘNG", money.format(quotation.totalAmount()) + " đ", bold);
        return totals;
    }

    private static void addTotalRow(PdfPTable table, String label, String value, Font font) {
        PdfPCell left = new PdfPCell(new Phrase(label, font));
        left.setBorder(0);
        left.setHorizontalAlignment(Element.ALIGN_RIGHT);
        PdfPCell right = new PdfPCell(new Phrase(value, font));
        right.setBorder(0);
        right.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(left);
        table.addCell(right);
    }

    private static void header(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(230, 230, 230));
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.setPadding(4);
        table.addCell(cell);
    }

    private static void cell(PdfPTable table, String text, Font font, int alignment) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, font));
        cell.setHorizontalAlignment(alignment);
        cell.setPadding(3);
        table.addCell(cell);
    }

    private static PdfPCell signatureCell(String text, Font bold, Font small) {
        PdfPCell cell = new PdfPCell();
        cell.setBorder(0);
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.addElement(new Paragraph(text, bold));
        cell.addElement(new Paragraph("(Ký, ghi rõ họ tên)", small));
        return cell;
    }

    private static Paragraph centered(String text, Font font) {
        Paragraph paragraph = new Paragraph(text, font);
        paragraph.setAlignment(Element.ALIGN_CENTER);
        return paragraph;
    }

    private static DecimalFormat moneyFormat() {
        return new DecimalFormat("#,##0", DecimalFormatSymbols.getInstance(VI));
    }

    private static String stripZeros(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    private static BaseFont loadFont(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return BaseFont.createFont(path, BaseFont.IDENTITY_H, BaseFont.EMBEDDED,
                    true, in.readAllBytes(), null);
        } catch (Exception ex) {
            throw new IllegalStateException("Không nạp được font PDF " + path, ex);
        }
    }
}
