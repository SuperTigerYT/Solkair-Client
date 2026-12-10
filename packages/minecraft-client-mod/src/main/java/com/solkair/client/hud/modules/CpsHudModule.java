package com.solkair.client.hud.modules;

import com.solkair.client.hud.HudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

import java.util.ArrayDeque;
import java.util.Deque;

public final class CpsHudModule extends HudModule {
    private static final Deque<Long> LEFT_CLICKS = new ArrayDeque<>();
    private static final Deque<Long> RIGHT_CLICKS = new ArrayDeque<>();

    public CpsHudModule() {
        super("cps", "CPS Counter");
    }

    public static void recordLeftClick() {
        recordClick(LEFT_CLICKS);
    }

    public static void recordRightClick() {
        recordClick(RIGHT_CLICKS);
    }

    @Override
    public int getBaseWidth(MinecraftClient client) {
        return client.textRenderer.getWidth("CPS: 128 | 128") + 8;
    }

    @Override
    public int getBaseHeight(MinecraftClient client) {
        return 14;
    }

    @Override
    protected void renderLive(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "CPS: " + countRecent(LEFT_CLICKS) + " | " + countRecent(RIGHT_CLICKS));
    }

    @Override
    protected void renderDummy(DrawContext context, MinecraftClient client) {
        drawBadge(context, client, "CPS: 12 | 10");
    }

    private int countRecent(Deque<Long> clicks) {
        long cutoff = System.currentTimeMillis() - 1000L;
        while (!clicks.isEmpty() && clicks.peekFirst() < cutoff) {
            clicks.removeFirst();
        }
        return clicks.size();
    }

    private static void recordClick(Deque<Long> clicks) {
        long now = System.currentTimeMillis();
        long cutoff = now - 1000L;
        while (!clicks.isEmpty() && clicks.peekFirst() < cutoff) {
            clicks.removeFirst();
        }
        clicks.addLast(now);
        while (clicks.size() > 128) {
            clicks.removeFirst();
        }
    }
}
