package net.solkair.client.config;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

public record SolkairHudConfig(boolean friendAlerts, boolean hudEnabled, int x, int y) {
    public static SolkairHudConfig load(Path file) throws IOException {
        if (!Files.exists(file)) return new SolkairHudConfig(true, true, 6, 6);
        Properties properties = new Properties();
        try (InputStream input = Files.newInputStream(file)) {
            properties.load(input);
        }
        return new SolkairHudConfig(
            readBoolean(properties, "friendAlerts", true),
            readBoolean(properties, "hudEnabled", true),
            readCoordinate(properties, "x", 6),
            readCoordinate(properties, "y", 6)
        );
    }

    private static boolean readBoolean(Properties properties, String key, boolean fallback) {
        String value = properties.getProperty(key);
        if (value == null) return fallback;
        if ("true".equalsIgnoreCase(value)) return true;
        if ("false".equalsIgnoreCase(value)) return false;
        throw new IllegalArgumentException("Invalid boolean for " + key + ": " + value);
    }

    private static int readCoordinate(Properties properties, String key, int fallback) {
        String value = properties.getProperty(key);
        if (value == null) return fallback;
        int coordinate = Integer.parseInt(value);
        if (coordinate < 0 || coordinate > 10000) {
            throw new IllegalArgumentException("Invalid HUD coordinate for " + key + ": " + value);
        }
        return coordinate;
    }
}
