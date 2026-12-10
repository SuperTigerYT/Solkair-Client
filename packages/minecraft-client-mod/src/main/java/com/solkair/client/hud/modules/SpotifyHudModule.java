package com.solkair.client.hud.modules;

import com.solkair.client.hud.HudModule;
import com.solkair.client.music.SpotifyControlClient;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

public final class SpotifyHudModule extends HudModule {
    private static final int MAX_TEXT_WIDTH = 176;
    private final SpotifyControlClient spotify;

    public SpotifyHudModule(SpotifyControlClient spotify) {
        super("spotify", "Spotify Track");
        this.spotify = spotify;
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return client.textRenderer.getWidth(getDisplayText(client)) + 8;
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return 14;
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, getDisplayText(client));
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "♫ Artist - Track");
    }

    private String getDisplayText(MinecraftClient client) {
        SpotifyControlClient.Snapshot snapshot = spotify.getSnapshot();
        String text = snapshot.trackName().isBlank()
            ? snapshot.status()
            : "♫ " + snapshot.artists() + " - " + snapshot.trackName();
        return client.textRenderer.trimToWidth(text, MAX_TEXT_WIDTH);
    }
}
