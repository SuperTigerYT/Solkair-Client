package com.solkair.client.hud.modules;

import com.solkair.client.hud.HudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

public final class FpsHudModule extends HudModule {
    public FpsHudModule() {
        super("fps", "FPS");
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return client.textRenderer.getWidth("120 FPS") + 8;
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return 14;
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, client.getCurrentFps() + " FPS");
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "120 FPS");
    }
}
