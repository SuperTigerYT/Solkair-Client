package com.solkair.client.chat;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

public final class ProximityChatScreen extends Screen {
    private final ProximityChatClient proximityChat;
    private TextFieldWidget messageField;
    private String feedback = "";

    public ProximityChatScreen(ProximityChatClient proximityChat) {
        super(Text.literal("Proximity Chat"));
        this.proximityChat = proximityChat;
    }

    @Override
    protected void init() {
        int centerX = this.width / 2;
        int panelTop = this.height / 2 - 54;
        messageField = new TextFieldWidget(
            this.textRenderer,
            centerX - 150,
            panelTop + 40,
            300,
            20,
            Text.literal("Message")
        );
        messageField.setMaxLength(256);
        addDrawableChild(messageField);
        addDrawableChild(ButtonWidget.builder(Text.literal("Send"), button -> sendMessage())
            .dimensions(centerX - 150, panelTop + 70, 145, 20)
            .build());
        addDrawableChild(ButtonWidget.builder(Text.translatable("gui.cancel"), button -> close())
            .dimensions(centerX + 5, panelTop + 70, 145, 20)
            .build());
        setInitialFocus(messageField);
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, this.width, this.height, 0xA0000000);
        int centerX = this.width / 2;
        int panelTop = this.height / 2 - 54;
        context.fill(centerX - 168, panelTop, centerX + 168, panelTop + 106, 0xF00D1D18);
        context.drawCenteredTextWithShadow(this.textRenderer, this.title, centerX, panelTop + 12, 0xFFFFFFFF);
        context.drawCenteredTextWithShadow(
            this.textRenderer,
            Text.literal(proximityChat.getConnectionStatus()),
            centerX,
            panelTop + 28,
            0xFF9CA3AF
        );
        if (!feedback.isEmpty()) {
            context.drawCenteredTextWithShadow(
                this.textRenderer,
                Text.literal(feedback),
                centerX,
                panelTop + 96,
                0xFF9CA3AF
            );
        }
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ENTER || keyCode == GLFW.GLFW_KEY_KP_ENTER) {
            sendMessage();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public void close() {
        this.client.setScreen(null);
    }

    @Override
    public boolean shouldPause() {
        return false;
    }

    private void sendMessage() {
        String message = messageField.getText().trim();
        if (message.isEmpty()) {
            return;
        }
        if (proximityChat.sendMessage(message)) {
            messageField.setText("");
            feedback = "Message sent";
        } else {
            feedback = "Unavailable · " + proximityChat.getConnectionStatus();
        }
    }
}
