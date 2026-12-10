package com.solkair.client.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;
import com.solkair.client.SolkairClientMod;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

public final class ClientConfigManager {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH =
        FabricLoader.getInstance().getConfigDir().resolve("solkair-client.json");
    private static ClientConfig config = ClientConfig.createDefault();

    private ClientConfigManager() {}

    public static void load() {
        if (!Files.exists(CONFIG_PATH)) {
            save();
            return;
        }

        try (Reader reader = Files.newBufferedReader(CONFIG_PATH)) {
            JsonObject source = JsonParser.parseReader(reader).getAsJsonObject();
            ClientConfig loaded = GSON.fromJson(source, ClientConfig.class);
            if (loaded == null) {
                throw new JsonParseException("Config file must contain a JSON object.");
            }

            ClientConfig defaults = ClientConfig.createDefault();
            mergeMap(defaults.modules, loaded.modules);
            mergeMap(defaults.hudElements, loaded.hudElements);
            defaults.accentColor = loaded.accentColor;
            defaults.backgroundColor = loaded.backgroundColor;
            migrateLegacyHud(source, defaults);
            normalizeHudElements(defaults);
            defaults.modules.entrySet().removeIf(entry -> entry.getValue() == null);
            config = defaults;
        } catch (IOException | JsonParseException | IllegalStateException exception) {
            SolkairClientMod.LOGGER.error("Could not read Solkair Client config at {}", CONFIG_PATH, exception);
        }
    }

    public static ClientConfig getConfig() {
        return config;
    }

    public static ClientConfig.HudElementConfig getHudElementConfig(String id) {
        return config.hudElements.computeIfAbsent(id, key -> new ClientConfig.HudElementConfig(10, 10, true));
    }

    public static boolean isModuleEnabled(String id) {
        return Boolean.TRUE.equals(config.modules.get(id));
    }

    public static void setModuleEnabled(String id, boolean enabled) {
        config.modules.put(id, enabled);
        save();
    }

    public static void resetHudDefaults() {
        config.hudElements.clear();
        config.hudElements.putAll(ClientConfig.createDefault().hudElements);
        save();
    }

    public static void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            try (Writer writer = Files.newBufferedWriter(CONFIG_PATH)) {
                GSON.toJson(config, writer);
            }
        } catch (IOException exception) {
            SolkairClientMod.LOGGER.error("Could not write Solkair Client config at {}", CONFIG_PATH, exception);
        }
    }

    private static <T> void mergeMap(Map<String, T> destination, Map<String, T> source) {
        if (source != null) {
            destination.putAll(source);
        }
    }

    private static void migrateLegacyHud(JsonObject source, ClientConfig destination) {
        if (source.has("hudElements") || !source.has("hud") || !source.get("hud").isJsonObject()) {
            return;
        }

        JsonObject legacyHud = source.getAsJsonObject("hud");
        applyLegacyBoolean(legacyHud, "showFps", destination, "fps");
        applyLegacyBoolean(legacyHud, "showCoordinates", destination, "coords");
        applyLegacyPosition(legacyHud, "fpsX", "fpsY", destination, "fps");
        applyLegacyPosition(legacyHud, "coordsX", "coordsY", destination, "coords");
        if (legacyHud.has("accentColor") && legacyHud.get("accentColor").isJsonPrimitive()
            && legacyHud.getAsJsonPrimitive("accentColor").isNumber()) {
            destination.accentColor = legacyHud.get("accentColor").getAsInt();
        }
    }

    private static void applyLegacyBoolean(
        JsonObject source,
        String property,
        ClientConfig destination,
        String elementId
    ) {
        if (source.has(property) && source.get(property).isJsonPrimitive()
            && source.getAsJsonPrimitive(property).isBoolean()) {
            getElement(destination, elementId).enabled = source.get(property).getAsBoolean();
        }
    }

    private static void applyLegacyPosition(
        JsonObject source,
        String xProperty,
        String yProperty,
        ClientConfig destination,
        String elementId
    ) {
        ClientConfig.HudElementConfig element = getElement(destination, elementId);
        if (source.has(xProperty) && source.get(xProperty).isJsonPrimitive()
            && source.getAsJsonPrimitive(xProperty).isNumber()) {
            element.x = source.get(xProperty).getAsInt();
        }
        if (source.has(yProperty) && source.get(yProperty).isJsonPrimitive()
            && source.getAsJsonPrimitive(yProperty).isNumber()) {
            element.y = source.get(yProperty).getAsInt();
        }
    }

    private static ClientConfig.HudElementConfig getElement(ClientConfig config, String id) {
        return config.hudElements.computeIfAbsent(id, key -> new ClientConfig.HudElementConfig(10, 10, true));
    }

    private static void normalizeHudElements(ClientConfig config) {
        config.hudElements.replaceAll((id, element) -> {
            if (element == null) {
                return new ClientConfig.HudElementConfig(10, 10, true);
            }
            element.x = Math.max(0, element.x);
            element.y = Math.max(0, element.y);
            if (!Float.isFinite(element.scale)) {
                element.scale = 1.0F;
            } else {
                element.scale = Math.max(0.5F, Math.min(2.0F, element.scale));
            }
            return element;
        });
    }
}
