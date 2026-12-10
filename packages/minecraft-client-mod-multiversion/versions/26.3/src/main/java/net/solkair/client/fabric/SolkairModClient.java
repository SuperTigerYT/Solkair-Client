package net.solkair.client.fabric;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.resources.Identifier;
import net.solkair.client.bridge.LauncherBridgeClient;
import net.solkair.client.config.SolkairHudConfig;
import net.solkair.client.model.FriendAlertEvent;
import net.solkair.client.state.AlertQueue;

import java.io.IOException;
import java.time.Instant;

public final class SolkairModClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        SolkairHudConfig config;
        try {
            config = SolkairHudConfig.load(FabricLoader.getInstance().getConfigDir().resolve("solkair-hud.properties"));
        } catch (IOException | IllegalArgumentException exception) {
            throw new IllegalStateException("Could not load Solkair HUD settings.", exception);
        }
        AlertQueue queue = new AlertQueue();
        LauncherBridgeClient bridge = new LauncherBridgeClient(queue);
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            String address = client.player != null && client.level != null && !client.isLocalServer()
                && client.getCurrentServer() != null ? client.getCurrentServer().ip : null;
            bridge.tick(address, client::execute);
            FriendAlertEvent alert = queue.poll(client.player != null && client.level != null, Instant.now());
            if (alert != null && config.friendAlerts()) FriendAlertToast.show(client, alert);
        });
        HudElementRegistry.attachElementBefore(VanillaHudElements.CHAT,
            Identifier.fromNamespaceAndPath("solkairclient", "status"),
            (graphics, delta) -> SolkairHudOverlay.render(graphics, config));
    }
}
