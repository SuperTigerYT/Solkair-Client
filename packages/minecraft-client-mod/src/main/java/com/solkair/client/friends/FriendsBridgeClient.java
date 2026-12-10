package com.solkair.client.friends;

import com.solkair.client.SolkairClientMod;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.toast.SystemToast;
import net.minecraft.client.sound.PositionedSoundInstance;
import net.minecraft.sound.SoundEvents;
import net.minecraft.text.Text;
import org.json.JSONArray;
import org.json.JSONObject;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;

public final class FriendsBridgeClient {
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    private final String baseUrl;
    private final String token;
    private final AtomicBoolean polling = new AtomicBoolean();
    private int ticks;
    private boolean hasReported;
    private String lastAddress;
    private int sharingRevision = -1;

    public FriendsBridgeClient() {
        token = System.getProperty("solkair.spotify.bridge.token", "");
        String base = null;
        try {
            int port = Integer.parseInt(System.getProperty("solkair.spotify.bridge.port", ""));
            if (port > 0 && port <= 65535 && !token.isBlank()) base = "http://127.0.0.1:" + port;
        } catch (NumberFormatException exception) {
            SolkairClientMod.LOGGER.debug("Launcher friends bridge is not configured.");
        }
        baseUrl = base;
    }

    public void tick(MinecraftClient client) {
        if (baseUrl == null || ++ticks % 40 != 0 || !polling.compareAndSet(false, true)) return;
        HTTP.sendAsync(request("/friends/state").GET().build(), HttpResponse.BodyHandlers.ofString())
            .whenComplete((response, error) -> client.execute(() -> {
                if (error != null || response.statusCode() != 200) {
                    SolkairClientMod.LOGGER.debug("Could not read launcher friends state.", error);
                    polling.set(false);
                    return;
                }
                try {
                    JSONObject state = new JSONObject(response.body());
                    int revision = state.getInt("sharingRevision");
                    if (revision != sharingRevision) {
                        hasReported = false;
                        sharingRevision = revision;
                    }
                    JSONArray alerts = state.getJSONArray("alerts");
                    for (int i = 0; i < alerts.length(); i++) {
                        SystemToast.add(client.getToastManager(), new SystemToast.Type(),
                            Text.literal("Solkair Friends"), Text.literal(alerts.getString(i)));
                    }
                    if (!alerts.isEmpty()) {
                        client.getSoundManager().play(PositionedSoundInstance.master(SoundEvents.ENTITY_PLAYER_LEVELUP, 1.0F));
                    }
                    if (!state.getBoolean("shareServer")) {
                        hasReported = false;
                        lastAddress = null;
                        polling.set(false);
                        return;
                    }
                    String address = client.player != null && client.world != null &&
                        !client.isInSingleplayer() && client.getCurrentServerEntry() != null
                        ? client.getCurrentServerEntry().address : null;
                    if (hasReported && Objects.equals(address, lastAddress)) {
                        polling.set(false);
                        return;
                    }
                    JSONObject body = new JSONObject().put("address", address == null ? JSONObject.NULL : address);
                    HTTP.sendAsync(request("/friends/server").header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build(),
                        HttpResponse.BodyHandlers.ofString()).whenComplete((result, failure) -> client.execute(() -> {
                            if (failure == null && result.statusCode() == 200) {
                                hasReported = true;
                                lastAddress = address;
                            } else {
                                SolkairClientMod.LOGGER.debug("Could not report Minecraft server to launcher.", failure);
                            }
                            polling.set(false);
                        }));
                } catch (RuntimeException exception) {
                    SolkairClientMod.LOGGER.warn("Invalid launcher friends bridge response.", exception);
                    polling.set(false);
                }
            }));
    }

    private HttpRequest.Builder request(String endpoint) {
        return HttpRequest.newBuilder(URI.create(baseUrl + endpoint))
            .timeout(Duration.ofSeconds(4))
            .header("Authorization", "Bearer " + token)
            .header("Accept", "application/json");
    }
}
