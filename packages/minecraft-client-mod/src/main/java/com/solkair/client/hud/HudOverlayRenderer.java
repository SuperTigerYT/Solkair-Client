package com.solkair.client.hud;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.render.RenderTickCounter;

public final class HudOverlayRenderer {
    public void render(DrawContext context, RenderTickCounter tickCounter) {
        MinecraftClient client = MinecraftClient.getInstance();
        if (client.player == null
            || client.options.hudHidden
            || client.currentScreen instanceof HudEditorScreen) {
            return;
        }

        for (HudModule module : HudModuleRegistry.getModules()) {
            module.render(context, client, false);
        }
    }
}
