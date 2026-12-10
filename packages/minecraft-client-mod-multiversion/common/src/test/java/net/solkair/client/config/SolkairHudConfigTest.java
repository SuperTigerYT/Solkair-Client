package net.solkair.client.config;

import java.nio.file.Files;
import java.nio.file.Path;

public final class SolkairHudConfigTest {
    public static void main(String[] args) throws Exception {
        Path directory = Files.createTempDirectory("solkair-hud-test");
        Path file = directory.resolve("hud.properties");
        try {
            if (!SolkairHudConfig.load(file).equals(new SolkairHudConfig(true, true, 6, 6))) {
                throw new AssertionError("incorrect defaults");
            }
            Files.writeString(file, "friendAlerts=false\nhudEnabled=true\nx=15\ny=20\n");
            if (!SolkairHudConfig.load(file).equals(new SolkairHudConfig(false, true, 15, 20))) {
                throw new AssertionError("configuration not loaded");
            }
            Files.writeString(file, "hudEnabled=maybe\n");
            try {
                SolkairHudConfig.load(file);
                throw new AssertionError("invalid toggle accepted");
            } catch (IllegalArgumentException expected) {
                // Invalid user settings must be reported.
            }
            System.out.println("HUD configuration tests passed.");
        } finally {
            Files.deleteIfExists(file);
            Files.deleteIfExists(directory);
        }
    }
}
