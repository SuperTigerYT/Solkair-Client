package com.solkair.client;

import com.solkair.client.config.ClientConfigManager;
import com.solkair.client.hud.HudEditorScreen;
import com.solkair.client.modules.ClientModule;
import com.solkair.client.modules.ClientModuleManager;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class SolkairSettingsScreen extends Screen {
    private final Screen parent;

    public SolkairSettingsScreen(Screen parent) {
        super(Text.literal("Solkair Client Settings"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        int buttonWidth = 220;
        int left = width / 2 - buttonWidth / 2;
        int top = height / 4;

        for (ClientModule module : ClientModuleManager.getModules()) {
            addDrawableChild(ButtonWidget.builder(moduleLabel(module), button -> {
                module.toggle();
                ClientConfigManager.setModuleEnabled(module.getId(), module.isEnabled());
                button.setMessage(moduleLabel(module));
            }).dimensions(left, top, buttonWidth, 20).build());
            top += 26;
        }

        addDrawableChild(ButtonWidget.builder(Text.literal("Edit HUD Layout"), button ->
            client.setScreen(new HudEditorScreen(this))
        ).dimensions(left, top + 8, buttonWidth, 20).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("Done"), button -> close())
            .dimensions(left, top + 34, buttonWidth, 20)
            .build());
    }

    @Override
    public void close() {
        if (client != null) {
            client.setScreen(parent);
        }
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        renderBackground(context, mouseX, mouseY, delta);
        context.drawCenteredTextWithShadow(textRenderer, title, width / 2, 30, 0xFFFFFF);
        super.render(context, mouseX, mouseY, delta);
    }

    private static Text moduleLabel(ClientModule module) {
        return Text.literal(module.getDisplayName() + ": " + (module.isEnabled() ? "On" : "Off"));
    }
}
