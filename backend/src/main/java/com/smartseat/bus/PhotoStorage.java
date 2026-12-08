package com.smartseat.bus;

import com.smartseat.common.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Stores uploaded bus photos on local disk.
 *
 * <ul>
 *   <li>Only JPEG, PNG and WebP, checked by the file's actual bytes ("magic numbers"), not its name or the
 *       Content-Type the browser claims.</li>
 *   <li>At most 5 MB.</li>
 *   <li>Files get random UUID names, so user input never becomes a path (no "../../etc/passwd").</li>
 * </ul>
 * Swapping this class for an S3 or Cloudinary implementation is the next step for a multi-server deployment.
 */
@Component
public class PhotoStorage {

    public static final long MAX_BYTES = 5 * 1024 * 1024;
    private static final Pattern SAFE_NAME = Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$");

    private final Path root;

    public PhotoStorage(@Value("${app.uploads.dir}") String dir) throws IOException {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    /** Validates and stores the file; returns the generated file name. */
    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Choose a photo to upload");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("Photos can be at most 5 MB");
        }
        String extension;
        try (InputStream in = file.getInputStream()) {
            extension = detectImageType(in.readNBytes(12))
                    .orElseThrow(() -> ApiException.badRequest("Only JPEG, PNG or WebP photos are allowed"));
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read the uploaded file");
        }
        String name = UUID.randomUUID() + "." + extension;
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("Could not store photo", e);
        }
        return name;
    }

    /** Looks up a stored file. Anything that isn't one of our generated names is rejected outright. */
    public Optional<Resource> load(String name) {
        if (name == null || !SAFE_NAME.matcher(name).matches()) {
            return Optional.empty();
        }
        Path path = root.resolve(name).normalize();
        if (!path.startsWith(root) || !Files.isRegularFile(path)) {
            return Optional.empty();
        }
        return Optional.of(new PathResource(path));
    }

    public void delete(String name) {
        if (name != null && SAFE_NAME.matcher(name).matches()) {
            try {
                Files.deleteIfExists(root.resolve(name));
            } catch (IOException ignored) {
                // an orphaned file is harmless; the database row is what matters
            }
        }
    }

    public static String contentType(String name) {
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    /** JPEG: FF D8 FF · PNG: 89 50 4E 47 · WebP: "RIFF" .... "WEBP". */
    static Optional<String> detectImageType(byte[] h) {
        if (h.length >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) {
            return Optional.of("jpg");
        }
        if (h.length >= 4 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') {
            return Optional.of("png");
        }
        if (h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') {
            return Optional.of("webp");
        }
        return Optional.empty();
    }
}
