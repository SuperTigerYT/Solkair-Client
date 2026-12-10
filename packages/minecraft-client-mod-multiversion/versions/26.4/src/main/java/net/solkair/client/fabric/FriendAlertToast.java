package net.solkair.client.fabric;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.GuiPipeline;
import net.minecraft.client.gui.components.toasts.Toast;
import net.minecraft.client.gui.components.toasts.ToastManager;
import net.minecraft.core.Holder;
import net.minecraft.resources.Identifier;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.solkair.client.model.FriendAlertEvent;

public final class FriendAlertToast implements Toast {
    private static final Identifier BACKGROUND = Identifier.withDefaultNamespace("toast/advancement");
    private final String message;
    private Visibility visibility = Visibility.SHOW;

    private FriendAlertToast(FriendAlertEvent alert) {
        this.message = alert.message();
    }

    public static void show(Minecraft client, FriendAlertEvent alert) {
        client.gui.toastManager().addToast(new FriendAlertToast(alert));
    }

    @Override
    public Visibility getWantedVisibility() {
        return visibility;
    }

    @Override
    public void update(ToastManager manager, long elapsed) {
        visibility = elapsed >= 5000.0 * manager.getNotificationDisplayTimeMultiplier()
            ? Visibility.HIDE : Visibility.SHOW;
    }

    @Override
    public Holder<SoundEvent> getSoundEvent() {
        return Holder.direct(SoundEvents.PLAYER_LEVELUP);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, Font font, long elapsed) {
        graphics.blitSprite(GuiPipeline.TEXTURED, BACKGROUND, 0, 0, width(), height());
        graphics.item(new ItemStack(Items.PLAYER_HEAD), 8, 8);
        graphics.text(font, "Solkair Friends", 30, 7, 0xFFFFFF00, false);
        String text = font.width(message) > 120 ? font.plainSubstrByWidth(message, 108) + "..." : message;
        graphics.text(font, text, 30, 18, 0xFFFFFFFF, false);
    }
}
