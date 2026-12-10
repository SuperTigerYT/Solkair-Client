package com.solkair.client.modules.impl;

import com.solkair.client.modules.ClientModule;
import net.minecraft.client.MinecraftClient;
import org.lwjgl.glfw.GLFW;

public final class ZoomModule extends ClientModule {
    private Integer previousFov;

    public ZoomModule() {
        super("zoom", "Zoom", GLFW.GLFW_KEY_C);
    }

    @Override
    protected void onTick(MinecraftClient client, boolean enabled) {
        if (enabled) {
            if (previousFov == null) {
                previousFov = client.options.getFov().getValue();
            }
            client.options.getFov().setValue(30);
        } else if (previousFov != null) {
            client.options.getFov().setValue(previousFov);
            previousFov = null;
        }
    }
}
