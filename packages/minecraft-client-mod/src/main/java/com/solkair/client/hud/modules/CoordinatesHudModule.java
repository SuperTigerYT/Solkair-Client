package com.solkair.client.hud.modules;

import com.solkair.client.hud.HudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

import java.util.Locale;

public final class CoordinatesHudModule extends HudModule {
    public CoordinatesHudModule() {
        super("coords", "Coordinates");
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return client.textRenderer.getWidth("XYZ: -1024 / 64 / 2048") + 8;
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return 14;
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        if (client.player == null) {
            return;
        }
        String text = String.format(
            Locale.ROOT,
            "XYZ: %.0f / %.0f / %.0f",
            client.player.getX(),
            client.player.getY(),
            client.player.getZ()
        );
        drawBadge(context, client, text);
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "XYZ: -1024 / 64 / 2048");
    }
}
