package com.solkair.client.modules.impl;

import com.solkair.client.modules.ClientModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.option.SimpleOption;
import org.lwjgl.glfw.GLFW;

public final class FullbrightModule extends ClientModule {
    private Double previousGamma;

    public FullbrightModule() {
        super("fullbright", "Fullbright", GLFW.GLFW_KEY_B);
    }

    @Override
    protected void onTick(MinecraftClient client, boolean enabled) {
        if (enabled) {
            SimpleOption<Double> gamma = client.options.getGamma();
            if (previousGamma == null) {
                previousGamma = gamma.getValue();
            }
            gamma.setValue(16.0);
        } else if (previousGamma != null) {
            client.options.getGamma().setValue(previousGamma);
            previousGamma = null;
        }
    }
}
