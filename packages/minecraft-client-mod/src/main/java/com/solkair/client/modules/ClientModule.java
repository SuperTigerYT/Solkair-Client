package com.solkair.client.modules;

import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;

public abstract class ClientModule {
    private final String id;
    private final String displayName;
    private final KeyBinding keyBinding;
    private boolean enabled;

    protected ClientModule(String id, String displayName, int defaultKey) {
        this.id = id;
        this.displayName = displayName;
        this.keyBinding = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.solkair_client." + id,
            InputUtil.Type.KEYSYM,
            defaultKey,
            "category.solkair_client"
        ));
    }

    public final String getId() {
        return id;
    }

    public final String getDisplayName() {
        return displayName;
    }

    public final boolean isEnabled() {
        return enabled;
    }

    public final void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public final void toggle() {
        setEnabled(!enabled);
    }

    final boolean tick(MinecraftClient client) {
        boolean previousState = enabled;
        while (keyBinding.wasPressed()) {
            toggle();
        }
        onTick(client, enabled);
        return previousState != enabled;
    }

    protected abstract void onTick(MinecraftClient client, boolean enabled);
}
