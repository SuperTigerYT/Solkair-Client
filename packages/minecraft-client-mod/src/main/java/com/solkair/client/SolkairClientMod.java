package com.solkair.client;

import com.solkair.client.config.ClientConfigManager;
import com.solkair.client.chat.ProximityChatClient;
import com.solkair.client.chat.ProximityChatScreen;
import com.solkair.client.friends.FriendsBridgeClient;
import com.solkair.client.hud.modules.SpotifyHudModule;
import com.solkair.client.hud.HudOverlayRenderer;
import com.solkair.client.hud.HudModuleRegistry;
import com.solkair.client.hud.HudEditorScreen;
import com.solkair.client.modules.ClientModuleManager;
import com.solkair.client.modules.impl.FullbrightModule;
import com.solkair.client.modules.impl.ToggleSprintModule;
import com.solkair.client.modules.impl.ZoomModule;
import com.solkair.client.music.SpotifyControlClient;
import com.solkair.client.music.SpotifyControlScreen;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.HudLayerRegistrationCallback;
import net.fabricmc.fabric.api.client.rendering.v1.IdentifiedLayer;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import net.minecraft.util.Identifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.lwjgl.glfw.GLFW;

public final class SolkairClientMod implements ClientModInitializer {
    public static final String MOD_ID = "solkair_client";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);
    private KeyBinding openClickGuiKey;
    private KeyBinding openHudEditorKey;
    private KeyBinding openProximityChatKey;
    private KeyBinding openSpotifyControlsKey;
    private final ProximityChatClient proximityChat = new ProximityChatClient();
    private final SpotifyControlClient spotify = new SpotifyControlClient();
    private final FriendsBridgeClient friends = new FriendsBridgeClient();

    @Override
    public void onInitializeClient() {
        ClientConfigManager.load();
        HudModuleRegistry.registerDefaults();
        HudModuleRegistry.register(new SpotifyHudModule(spotify));

        ClientModuleManager.register(new ToggleSprintModule());
        ClientModuleManager.register(new FullbrightModule());
        ClientModuleManager.register(new ZoomModule());

        openClickGuiKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.solkair_client.menu",
            InputUtil.Type.KEYSYM,
            GLFW.GLFW_KEY_RIGHT_SHIFT,
            "category.solkair_client"
        ));
        openHudEditorKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.solkair_client.hud_editor",
            InputUtil.Type.KEYSYM,
            GLFW.GLFW_KEY_H,
            "category.solkair_client"
        ));
        openProximityChatKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.solkair_client.proximity_chat",
            InputUtil.Type.KEYSYM,
            GLFW.GLFW_KEY_V,
            "category.solkair_client"
        ));
        openSpotifyControlsKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.solkair_client.spotify_controls",
            InputUtil.Type.KEYSYM,
            GLFW.GLFW_KEY_N,
            "category.solkair_client"
        ));

        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            while (openClickGuiKey.wasPressed()) {
                client.setScreen(new SolkairSettingsScreen(client.currentScreen));
            }
            while (openHudEditorKey.wasPressed()) {
                client.setScreen(new HudEditorScreen(client.currentScreen));
            }
            while (openProximityChatKey.wasPressed()) {
                if (client.currentScreen == null) {
                    client.setScreen(new ProximityChatScreen(proximityChat));
                }
            }
            while (openSpotifyControlsKey.wasPressed()) {
                if (client.currentScreen == null) {
                    client.setScreen(new SpotifyControlScreen(spotify));
                }
            }
            proximityChat.tick(client);
            spotify.tick(client);
            friends.tick(client);
            ClientModuleManager.onTick(client);
        });
        ClientLifecycleEvents.CLIENT_STOPPING.register(client -> proximityChat.disconnect());

        HudLayerRegistrationCallback.EVENT.register(layeredDrawer ->
            layeredDrawer.attachLayerAfter(
                IdentifiedLayer.MISC_OVERLAYS,
                Identifier.of(MOD_ID, "hud"),
                new HudOverlayRenderer()::render
            )
        );
        LOGGER.info("Solkair Client initialized");
    }
}
