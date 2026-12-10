package com.solkair.client.hud;

import com.solkair.client.hud.modules.CoordinatesHudModule;
import com.solkair.client.hud.modules.CpsHudModule;
import com.solkair.client.hud.modules.FpsHudModule;
import com.solkair.client.hud.modules.KeystrokesHudModule;
import com.solkair.client.hud.modules.PingHudModule;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class HudModuleRegistry {
    private static final List<HudModule> MODULES = new ArrayList<>();

    private HudModuleRegistry() {}

    public static void registerDefaults() {
        if (!MODULES.isEmpty()) {
            return;
        }
        register(new FpsHudModule());
        register(new CpsHudModule());
        register(new PingHudModule());
        register(new CoordinatesHudModule());
        register(new KeystrokesHudModule());
    }

    public static void register(HudModule module) {
        if (MODULES.stream().anyMatch(existing -> existing.getId().equals(module.getId()))) {
            throw new IllegalArgumentException("Duplicate HUD module id: " + module.getId());
        }
        MODULES.add(module);
    }

    public static List<HudModule> getModules() {
        return Collections.unmodifiableList(MODULES);
    }
}
