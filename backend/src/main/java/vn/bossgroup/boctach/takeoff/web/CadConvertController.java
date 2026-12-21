package vn.bossgroup.boctach.takeoff.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.bossgroup.boctach.common.error.ApiException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

/**
 * Nhận file CAD (.dxf / .dwg) trả về nội dung DXF dạng text.
 * File .dwg được chuyển bằng LibreDWG dwg2dxf (cấu hình app.cad.dwg2dxf-path).
 */
@RestController
@RequestMapping("/api/v1/cad")
public class CadConvertController {

    private static final long MAX_BYTES = 25L * 1024 * 1024;
    private static final long CONVERT_TIMEOUT_SECONDS = 60;

    @Value("${app.cad.dwg2dxf-path:}")
    private String dwg2dxfPath;

    /** Resolve đường dẫn converter thành tuyệt đối, thử cả CWD và CWD/backend (chống lệch working-dir). */
    private Path resolveConverter() {
        Path configured = Path.of(dwg2dxfPath);
        if (configured.isAbsolute()) {
            return configured;
        }
        Path cwd = Path.of("").toAbsolutePath();
        Path fromCwd = cwd.resolve(configured).normalize();
        if (Files.exists(fromCwd)) {
            return fromCwd;
        }
        return cwd.resolve("backend").resolve(configured).normalize();
    }

    @PostMapping(path = "/convert", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('takeoff.create')")
    public ResponseEntity<Map<String, String>> convert(@RequestParam("file") MultipartFile file)
            throws IOException, InterruptedException {
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("CAD_FILE_INVALID", "File rỗng hoặc vượt quá 25MB");
        }
        if (name.endsWith(".dxf")) {
            return ResponseEntity.ok(Map.of(
                    "format", "dxf",
                    "sourceName", file.getOriginalFilename(),
                    "dxf", new String(file.getBytes(), StandardCharsets.UTF_8)));
        }
        if (!name.endsWith(".dwg")) {
            throw ApiException.badRequest("CAD_FILE_INVALID", "Chỉ hỗ trợ file .dxf hoặc .dwg");
        }
        if (dwg2dxfPath == null || dwg2dxfPath.isBlank()) {
            throw ApiException.badRequest("CAD_CONVERTER_MISSING",
                    "Máy chủ chưa cài bộ chuyển DWG. Hãy xuất file sang DXF hoặc cấu hình app.cad.dwg2dxf-path.");
        }
        Path converter = resolveConverter();
        if (!Files.exists(converter)) {
            throw ApiException.badRequest("CAD_CONVERTER_MISSING",
                    "Không tìm thấy bộ chuyển DWG tại " + converter
                            + " — kiểm tra file hoặc cấu hình app.cad.dwg2dxf-path.");
        }

        Path work = Files.createTempDirectory("cad-convert-");
        try {
            Path input = work.resolve("input.dwg");
            Path output = work.resolve("output.dxf");
            file.transferTo(input);

            Process process = new ProcessBuilder(converter.toString(), "-y", "-v0",
                    "-o", output.toString(), input.toString())
                    .directory(work.toFile())
                    .redirectErrorStream(true)
                    .start();
            boolean finished = process.waitFor(CONVERT_TIMEOUT_SECONDS, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw ApiException.badRequest("CAD_CONVERT_TIMEOUT",
                        "Chuyển đổi DWG quá " + CONVERT_TIMEOUT_SECONDS + " giây. Hãy thử lại hoặc xuất file sang DXF.");
            }
            if (process.exitValue() != 0 || !Files.exists(output)) {
                String log = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
                throw ApiException.badRequest("CAD_CONVERT_FAILED",
                        "Không đọc được file DWG (exit=" + process.exitValue()
                                + ", outputExists=" + Files.exists(output)
                                + ", converter=" + converter
                                + ")"
                                + (log.isBlank() ? "" : " — " + log.substring(0, Math.min(300, log.length()))));
            }
            String dxf = Files.readString(output, StandardCharsets.UTF_8);
            return ResponseEntity.ok(Map.of(
                    "format", "dwg",
                    "sourceName", file.getOriginalFilename(),
                    "dxf", dxf));
        } finally {
            try (Stream<Path> walk = Files.walk(work)) {
                walk.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
            } catch (IOException ignored) {
                // thư mục tạm sẽ do hệ điều hành dọn
            }
        }
    }
}
