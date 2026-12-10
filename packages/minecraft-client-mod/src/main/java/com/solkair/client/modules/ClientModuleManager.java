package com.solkair.client.modules;

import com.solkair.client.config.ClientConfigManager;
import net.minecraft.client.MinecraftClient;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class ClientModuleManager {
    private static final List<ClientModule> MODULES = new ArrayList<>();

    private ClientModuleManager() {}

    public static void register(ClientModule module) {
        module.setEnabled(ClientConfigManager.isModuleEnabled(module.getId()));
        MODULES.add(module);
    }

    public static void onTick(MinecraftClient client) {
        for (ClientModule module : MODULES) {
            if (module.tick(client)) {
                ClientConfigManager.setModuleEnabled(module.getId(), module.isEnabled());
            }
        }
    }

    public static List<ClientModule> getModules() {
        return Collections.unmodifiableList(MODULES);
    }
}
