package com.solkair.client.hud.modules;

import com.solkair.client.config.ClientConfigManager;
import com.solkair.client.hud.HudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

public final class KeystrokesHudModule extends HudModule {
    private static final int KEY_SIZE = 20;
    private static final int GAP = 2;

    public KeystrokesHudModule() {
        super("keystrokes", "Keystrokes");
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return (KEY_SIZE * 3) + (GAP * 2);
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return (KEY_SIZE * 3) + 14 + (GAP * 3);
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        renderGrid(
            context,
            client,
            client.options.forwardKey.isPressed(),
            client.options.leftKey.isPressed(),
            client.options.backKey.isPressed(),
            client.options.rightKey.isPressed(),
            client.options.attackKey.isPressed(),
            client.options.useKey.isPressed(),
            client.options.jumpKey.isPressed()
        );
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        renderGrid(context, client, true, false, false, false, true, false, false);
    }

    private void renderGrid(
        DrawContext context,
        MinecraftClient client,
        boolean w,
        boolean a,
        boolean s,
        boolean d,
        boolean leftClick,
        boolean rightClick,
        boolean jump
    ) {
        int step = KEY_SIZE + GAP;
        drawKeyBox(context, client, "W", step, 0, KEY_SIZE, KEY_SIZE, w);
        drawKeyBox(context, client, "A", 0, step, KEY_SIZE, KEY_SIZE, a);
        drawKeyBox(context, client, "S", step, step, KEY_SIZE, KEY_SIZE, s);
        drawKeyBox(context, client, "D", step * 2, step, KEY_SIZE, KEY_SIZE, d);

        int mouseY = step * 2;
        int halfWidth = (getBaseWidth(client) - GAP) / 2;
        drawKeyBox(context, client, "LMB", 0, mouseY, halfWidth, 16, leftClick);
        drawKeyBox(context, client, "RMB", halfWidth + GAP, mouseY, halfWidth, 16, rightClick);

        int spaceY = mouseY + 16 + GAP;
        drawKeyBox(context, client, "SPACE", 0, spaceY, getBaseWidth(client), 12, jump);
    }

    private void drawKeyBox(
        DrawContext context,
        MinecraftClient client,
        String label,
        int x,
        int y,
        int width,
        int height,
        boolean pressed
    ) {
        var config = ClientConfigManager.getConfig();
        int background = pressed
            ? (config.accentColor & 0x00FFFFFF) | 0xCC000000
            : config.backgroundColor;
        int textColor = pressed ? 0xFF0D0F12 : 0xFFF1F5F9;

        context.fill(x, y, x + width, y + height, background);
        int textX = x + (width - client.textRenderer.getWidth(label)) / 2;
        int textY = y + (height - 8) / 2;
        context.drawTextWithShadow(client.textRenderer, label, textX, textY, textColor);
    }
}
