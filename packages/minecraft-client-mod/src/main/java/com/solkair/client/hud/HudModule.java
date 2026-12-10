package com.solkair.client.hud;

import com.solkair.client.config.ClientConfig;
import com.solkair.client.config.ClientConfigManager;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

public abstract class HudModule {
    protected final String id;
    protected final String displayName;

    protected HudModule(String id, String displayName) {
        this.id = id;
        this.displayName = displayName;
    }

    public String getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    public ClientConfig.HudElementConfig getConfig() {
        return ClientConfigManager.getHudElementConfig(id);
    }

    public int getScaledWidth(MinecraftClient client) {
        return Math.round(getBaseWidth(client) * getConfig().scale);
    }

    public int getScaledHeight(MinecraftClient client) {
        return Math.round(getBaseHeight(client) * getConfig().scale);
    }

    public boolean isHovered(MinecraftClient client, double mouseX, double mouseY) {
        ClientConfig.HudElementConfig config = getConfig();
        return mouseX >= config.x && mouseX <= config.x + getScaledWidth(client)
            && mouseY >= config.y && mouseY <= config.y + getScaledHeight(client);
    }

    public void render(DrawContext context, MinecraftClient client, boolean editorPreview) {
        ClientConfig.HudElementConfig config = getConfig();
        if (!config.enabled && !editorPreview) {
            return;
        }

        context.getMatrices().push();
        try {
            context.getMatrices().translate(config.x, config.y, 0.0F);
            context.getMatrices().scale(config.scale, config.scale, 1.0F);
            if (editorPreview) {
                renderDummy(context, client);
            } else {
                renderLive(context, client);
            }
        } finally {
            context.getMatrices().pop();
        }
    }

    public abstract int getBaseWidth(MinecraftClient client);

    public abstract int getBaseHeight(MinecraftClient client);

    protected abstract void renderLive(DrawContext context, MinecraftClient client);

    protected abstract void renderDummy(DrawContext context, MinecraftClient client);

    protected void drawBadge(DrawContext context, MinecraftClient client, String text) {
        ClientConfig config = ClientConfigManager.getConfig();
        int width = client.textRenderer.getWidth(text) + 8;
        context.fill(0, 0, width, 14, config.backgroundColor);
        context.drawTextWithShadow(client.textRenderer, text, 4, 3, config.accentColor);
    }
}
