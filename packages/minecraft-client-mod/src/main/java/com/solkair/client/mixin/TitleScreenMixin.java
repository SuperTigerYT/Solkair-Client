package com.solkair.client.mixin;

import com.solkair.client.SolkairSettingsScreen;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin {
    @Inject(method = "init", at = @At("TAIL"))
    private void solkair$addSettingsButton(CallbackInfo callbackInfo) {
        Screen screen = (Screen) (Object) this;
        ButtonWidget button = ButtonWidget.builder(
            Text.translatable("solkair_client.title.settings"),
            ignored -> MinecraftClient.getInstance().setScreen(new SolkairSettingsScreen(screen))
        ).dimensions(screen.width - 155, 10, 145, 20).build();
        ((ScreenAccessor) (Object) screen).solkair$addDrawableChild(button);
    }

    @Inject(method = "render", at = @At("TAIL"))
    private void solkair$renderBranding(
        DrawContext context,
        int mouseX,
        int mouseY,
        float delta,
        CallbackInfo callbackInfo
    ) {
        Screen screen = (Screen) (Object) this;
        int centerX = screen.width / 2;

        context.fillGradient(0, screen.height - 42, screen.width, screen.height, 0x0010B981, 0xEE0D0F12);
        context.fill(centerX - 40, 20, centerX + 40, 88, 0xCC0D0F12);
        context.fill(centerX - 24, 26, centerX + 24, 70, 0xFF151921);
        context.fill(centerX - 14, 32, centerX + 14, 38, 0xFF10B981);
        context.fill(centerX - 14, 32, centerX - 8, 46, 0xFF10B981);
        context.fill(centerX - 14, 42, centerX + 14, 48, 0xFF10B981);
        context.fill(centerX + 8, 44, centerX + 14, 58, 0xFF10B981);
        context.fill(centerX - 14, 54, centerX + 14, 60, 0xFF10B981);
        context.drawCenteredTextWithShadow(
            MinecraftClient.getInstance().textRenderer,
            "SOLKAIR CLIENT",
            centerX,
            74,
            0xFFF3F4F6
        );
        context.drawTextWithShadow(
            MinecraftClient.getInstance().textRenderer,
            "SOLKAIR CLIENT  |  v1.4.2  |  Fabric",
            6,
            screen.height - 20,
            0xFF10B981
        );
    }
}
