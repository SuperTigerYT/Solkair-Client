package com.solkair.client.hud;

import com.solkair.client.config.ClientConfig;
import com.solkair.client.config.ClientConfigManager;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
import net.minecraft.util.math.MathHelper;

public final class HudEditorScreen extends Screen {
    private final Screen parent;
    private HudModule draggedModule;
    private int dragOffsetX;
    private int dragOffsetY;
    private boolean snapXActive;
    private boolean snapYActive;

    public HudEditorScreen(Screen parent) {
        super(Text.literal("Solkair HUD Layout Editor"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        addDrawableChild(ButtonWidget.builder(Text.literal("Reset Positions"), button ->
            ClientConfigManager.resetHudDefaults()
        ).dimensions(width / 2 - 105, height - 28, 100, 20).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("Save & Done"), button -> close())
            .dimensions(width / 2 + 5, height - 28, 100, 20)
            .build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        renderBackground(context, mouseX, mouseY, delta);
        MinecraftClient client = this.client;

        if (client != null) {
            for (int x = 16; x < width; x += 32) {
                for (int y = 16; y < height; y += 32) {
                    context.fill(x, y, x + 1, y + 1, 0x25FFFFFF);
                }
            }

            int centerX = width / 2;
            int centerY = height / 2;
            if (snapXActive) {
                context.fill(centerX, 0, centerX + 1, height, 0x8038BDF8);
            }
            if (snapYActive) {
                context.fill(0, centerY, width, centerY + 1, 0x8038BDF8);
            }

            for (HudModule module : HudModuleRegistry.getModules()) {
                module.render(context, client, true);

                ClientConfig.HudElementConfig config = module.getConfig();
                int moduleWidth = module.getScaledWidth(client);
                int moduleHeight = module.getScaledHeight(client);
                boolean hovered = module.isHovered(client, mouseX, mouseY);
                int borderColor = !config.enabled
                    ? 0x80EF4444
                    : hovered || draggedModule == module ? 0xFF38BDF8 : 0x50FFFFFF;
                drawOutline(context, config.x - 1, config.y - 1, moduleWidth + 2, moduleHeight + 2, borderColor);
            }
        }

        context.drawCenteredTextWithShadow(
            textRenderer,
            "Drag to move | Scroll to scale | Right-click to toggle",
            width / 2,
            10,
            0xFF94A3B8
        );
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (super.mouseClicked(mouseX, mouseY, button)) {
            return true;
        }

        MinecraftClient client = this.client;
        if (client != null) {
            var modules = HudModuleRegistry.getModules();
            for (int i = modules.size() - 1; i >= 0; i--) {
                HudModule module = modules.get(i);
                if (!module.isHovered(client, mouseX, mouseY)) {
                    continue;
                }

                if (button == 0) {
                    draggedModule = module;
                    dragOffsetX = (int) mouseX - module.getConfig().x;
                    dragOffsetY = (int) mouseY - module.getConfig().y;
                    return true;
                }
                if (button == 1) {
                    module.getConfig().enabled = !module.getConfig().enabled;
                    return true;
                }
            }
        }
        return false;
    }

    @Override
    public boolean mouseDragged(double mouseX, double mouseY, int button, double deltaX, double deltaY) {
        MinecraftClient client = this.client;
        if (button == 0 && draggedModule != null && client != null) {
            ClientConfig.HudElementConfig config = draggedModule.getConfig();
            int moduleWidth = draggedModule.getScaledWidth(client);
            int moduleHeight = draggedModule.getScaledHeight(client);
            int x = MathHelper.clamp((int) mouseX - dragOffsetX, 0, Math.max(0, width - moduleWidth));
            int y = MathHelper.clamp((int) mouseY - dragOffsetY, 0, Math.max(0, height - moduleHeight));
            int centerSnapX = (width - moduleWidth) / 2;
            int centerSnapY = (height - moduleHeight) / 2;

            snapXActive = Math.abs(x - centerSnapX) <= 4;
            snapYActive = Math.abs(y - centerSnapY) <= 4;
            config.x = snapXActive ? centerSnapX : x;
            config.y = snapYActive ? centerSnapY : y;
            return true;
        }
        return super.mouseDragged(mouseX, mouseY, button, deltaX, deltaY);
    }

    @Override
    public boolean mouseReleased(double mouseX, double mouseY, int button) {
        if (button == 0 && draggedModule != null) {
            draggedModule = null;
            snapXActive = false;
            snapYActive = false;
            return true;
        }
        return super.mouseReleased(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double horizontalAmount, double verticalAmount) {
        MinecraftClient client = this.client;
        if (client != null) {
            for (HudModule module : HudModuleRegistry.getModules()) {
                if (!module.isHovered(client, mouseX, mouseY)) {
                    continue;
                }
                ClientConfig.HudElementConfig config = module.getConfig();
                float nextScale = config.scale + (verticalAmount > 0 ? 0.1F : -0.1F);
                config.scale = MathHelper.clamp(Math.round(nextScale * 10.0F) / 10.0F, 0.5F, 2.0F);
                config.x = MathHelper.clamp(config.x, 0, Math.max(0, width - module.getScaledWidth(client)));
                config.y = MathHelper.clamp(config.y, 0, Math.max(0, height - module.getScaledHeight(client)));
                return true;
            }
        }
        return super.mouseScrolled(mouseX, mouseY, horizontalAmount, verticalAmount);
    }

    @Override
    public void close() {
        ClientConfigManager.save();
        if (client != null) {
            client.setScreen(parent);
        }
    }

    private void drawOutline(DrawContext context, int x, int y, int width, int height, int color) {
        context.fill(x, y, x + width, y + 1, color);
        context.fill(x, y + height - 1, x + width, y + height, color);
        context.fill(x, y, x + 1, y + height, color);
        context.fill(x + width - 1, y, x + width, y + height, color);
    }
}
