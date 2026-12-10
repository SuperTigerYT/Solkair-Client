package com.solkair.client.config;

import java.util.LinkedHashMap;
import java.util.Map;

public class ClientConfig {
    public int accentColor = 0xFF10B981;
    public int backgroundColor = 0x900D0F12;
    public Map<String, Boolean> modules = new LinkedHashMap<>();
    public Map<String, HudElementConfig> hudElements = new LinkedHashMap<>();

    public static class HudElementConfig {
        public boolean enabled = true;
        public int x;
        public int y;
        public float scale = 1.0f;

        public HudElementConfig() {}

        public HudElementConfig(int x, int y, boolean enabled) {
            this.x = x;
            this.y = y;
            this.enabled = enabled;
        }
    }

    public static ClientConfig createDefault() {
        ClientConfig config = new ClientConfig();
        config.hudElements.put("fps", new HudElementConfig(6, 6, true));
        config.hudElements.put("cps", new HudElementConfig(6, 24, true));
        config.hudElements.put("ping", new HudElementConfig(6, 42, true));
        config.hudElements.put("coords", new HudElementConfig(6, 60, true));
        config.hudElements.put("keystrokes", new HudElementConfig(6, 82, true));
        config.hudElements.put("spotify", new HudElementConfig(6, 102, true));
        return config;
    }
}
