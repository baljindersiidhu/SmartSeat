package com.smartseat.bus;

import com.smartseat.common.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class PhotoStorageTest {

    @TempDir
    Path dir;

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};

    @Test
    void storesRealImagesUnderRandomNames() throws Exception {
        PhotoStorage storage = new PhotoStorage(dir.toString());
        String name = storage.save(new MockMultipartFile("file", "../../evil name.png", "image/png", PNG));
        assertTrue(name.matches("[0-9a-f-]{36}\\.png"), "user's file name is never used: " + name);
        assertTrue(Files.exists(dir.resolve(name)));
        assertTrue(storage.load(name).isPresent());
        assertEquals("jpg", PhotoStorage.detectImageType(JPEG).orElseThrow());
    }

    @Test
    void rejectsFilesThatAreNotImagesWhateverTheyClaimToBe() throws Exception {
        PhotoStorage storage = new PhotoStorage(dir.toString());
        MockMultipartFile fake = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "<script>alert(1)</script>".getBytes());
        assertThrows(ApiException.class, () -> storage.save(fake));
        assertThrows(ApiException.class, () -> storage.save(new MockMultipartFile("file", "empty.png", "image/png", new byte[0])));
    }

    @Test
    void rejectsOversizedFiles() throws Exception {
        PhotoStorage storage = new PhotoStorage(dir.toString());
        byte[] big = new byte[(int) PhotoStorage.MAX_BYTES + 1];
        System.arraycopy(PNG, 0, big, 0, PNG.length);
        assertThrows(ApiException.class, () -> storage.save(new MockMultipartFile("file", "big.png", "image/png", big)));
    }

    @Test
    void neverServesFilesOutsideTheUploadsFolder() throws Exception {
        PhotoStorage storage = new PhotoStorage(dir.toString());
        assertTrue(storage.load("../application.yml").isEmpty());
        assertTrue(storage.load("..%2F..%2Fetc%2Fpasswd").isEmpty());
        assertTrue(storage.load("not-a-uuid.png").isEmpty());
    }
}
