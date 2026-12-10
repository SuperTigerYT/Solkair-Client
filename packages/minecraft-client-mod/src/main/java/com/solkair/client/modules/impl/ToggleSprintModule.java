package com.solkair.client.modules.impl;

import com.solkair.client.modules.ClientModule;
import net.minecraft.client.MinecraftClient;
import org.lwjgl.glfw.GLFW;

public final class ToggleSprintModule extends ClientModule {
    public ToggleSprintModule() {
        super("toggle_sprint", "Toggle Sprint", GLFW.GLFW_KEY_V);
    }

    @Override
    protected void onTick(MinecraftClient client, boolean enabled) {
        if (enabled && client.player != null
            && client.options.forwardKey.isPressed()
            && !client.options.sneakKey.isPressed()) {
            client.player.setSprinting(true);
        }
    }
}
