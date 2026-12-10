package net.solkair.client.fabric;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.solkair.client.config.SolkairHudConfig;

public final class SolkairHudOverlay {
    private SolkairHudOverlay() {}

    public static void render(GuiGraphicsExtractor graphics, SolkairHudConfig config) {
        Minecraft client = Minecraft.getInstance();
        if (!config.hudEnabled() || client.player == null || client.level == null) return;
        graphics.text(client.font, "Solkair · " + client.getFps() + " FPS", config.x(), config.y(), 0xFFFFFFFF);
    }
}
