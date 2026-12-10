package com.solkair.client.hud.modules;

import com.solkair.client.hud.HudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.network.PlayerListEntry;

public final class PingHudModule extends HudModule {
    public PingHudModule() {
        super("ping", "Ping Display");
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return client.textRenderer.getWidth("Ping: 42 ms") + 8;
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return 14;
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "Ping: " + getPlayerPing(client) + " ms");
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "Ping: 42 ms");
    }

    private int getPlayerPing(MinecraftClient client) {
        if (client.getNetworkHandler() == null || client.player == null) {
            return 0;
        }
        PlayerListEntry entry = client.getNetworkHandler().getPlayerListEntry(client.player.getUuid());
        return entry == null ? 0 : entry.getLatency();
    }
}
