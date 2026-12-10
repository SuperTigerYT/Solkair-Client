package com.solkair.client.music;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class SpotifyControlScreen extends Screen {
    private final SpotifyControlClient spotify;
    private ButtonWidget toggleButton;

    public SpotifyControlScreen(SpotifyControlClient spotify) {
        super(Text.literal("Spotify"));
        this.spotify = spotify;
    }

    @Override
    protected void init() {
        int centerX = width / 2;
        int top = height / 2 - 46;
        addDrawableChild(ButtonWidget.builder(Text.literal("Previous"), button ->
            spotify.control("previous", client)
        ).dimensions(centerX - 142, top + 52, 88, 20).build());
        toggleButton = ButtonWidget.builder(getToggleLabel(), button ->
            spotify.control("toggle", client)
        ).dimensions(centerX - 48, top + 52, 96, 20).build();
        addDrawableChild(toggleButton);
        addDrawableChild(ButtonWidget.builder(Text.literal("Next"), button ->
            spotify.control("next", client)
        ).dimensions(centerX + 48, top + 52, 88, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.translatable("gui.cancel"), button -> close())
            .dimensions(centerX - 45, top + 80, 90, 20)
            .build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        renderBackground(context, mouseX, mouseY, delta);
        int centerX = width / 2;
        int top = height / 2 - 46;
        context.fill(centerX - 158, top, centerX + 158, top + 110, 0xF00D1D18);
        context.drawCenteredTextWithShadow(textRenderer, title, centerX, top + 10, 0xFFFFFFFF);
        SpotifyControlClient.Snapshot snapshot = spotify.getSnapshot();
        context.drawCenteredTextWithShadow(
            textRenderer,
            Text.literal(snapshot.status()),
            centerX,
            top + 25,
            snapshot.error().isBlank() ? 0xFF9CA3AF : 0xFFFBBF24
        );
        String track = snapshot.trackName().isBlank()
            ? ""
            : snapshot.trackName() + (snapshot.artists().isBlank() ? "" : " · " + snapshot.artists());
        context.drawCenteredTextWithShadow(
            textRenderer,
            Text.literal(textRenderer.trimToWidth(track, 290)),
            centerX,
            top + 39,
            0xFFFFFFFF
        );
        if (toggleButton != null) toggleButton.setMessage(getToggleLabel());
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public void close() {
        if (client != null) client.setScreen(null);
    }

    @Override
    public boolean shouldPause() {
        return false;
    }

    private Text getToggleLabel() {
        return Text.literal(spotify.getSnapshot().playing() ? "Pause" : "Play");
    }
}
