package com.solkair.client.music;

import net.minecraft.client.MinecraftClient;
import org.json.JSONObject;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;

public final class SpotifyControlClient {
    private static final HttpClient HTTP = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(2))
        .build();

    private final String baseUrl;
    private final String token;
    private final AtomicBoolean polling = new AtomicBoolean();
    private final AtomicBoolean controlling = new AtomicBoolean();
    private volatile Snapshot snapshot = Snapshot.unavailable("Open Minecraft from Solkair Launcher.");
    private int ticks;

    public SpotifyControlClient() {
        String portValue = System.getProperty("solkair.spotify.bridge.port", "");
        this.token = System.getProperty("solkair.spotify.bridge.token", "");
        String base = null;
        try {
            int port = Integer.parseInt(portValue);
            if (port > 0 && port <= 65535 && !token.isBlank()) {
                base = "http://127.0.0.1:" + port;
                snapshot = Snapshot.unavailable("Connect Spotify in Solkair Launcher.");
            }
        } catch (NumberFormatException ignored) {
            snapshot = Snapshot.unavailable("Open Minecraft from Solkair Launcher.");
        }
        this.baseUrl = base;
    }

    public void tick(MinecraftClient client) {
        if (baseUrl == null || ++ticks % 40 != 0 || !polling.compareAndSet(false, true)) {
            return;
        }
        HttpRequest request = requestBuilder("/spotify/state")
            .GET()
            .build();
        HTTP.sendAsync(request, HttpResponse.BodyHandlers.ofString())
            .whenComplete((response, error) -> client.execute(() -> {
                try {
                    if (error != null) {
                        snapshot = Snapshot.unavailable("Launcher connection unavailable.");
                    } else if (response.statusCode() != 200) {
                        snapshot = Snapshot.unavailable(readError(response.body()));
                    } else {
                        snapshot = Snapshot.fromJson(new JSONObject(response.body()));
                    }
                } catch (RuntimeException exception) {
                    snapshot = Snapshot.unavailable("Could not read Spotify playback status.");
                } finally {
                    polling.set(false);
                }
            }));
    }

    public Snapshot getSnapshot() {
        return snapshot;
    }

    public void control(String action, MinecraftClient client) {
        if (baseUrl == null || !controlling.compareAndSet(false, true)) {
            snapshot = Snapshot.unavailable("Spotify controls are not connected to the launcher.");
            return;
        }
        HttpRequest request = requestBuilder("/spotify/control")
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(new JSONObject().put("action", action).toString()))
            .build();
        HTTP.sendAsync(request, HttpResponse.BodyHandlers.ofString())
            .whenComplete((response, error) -> client.execute(() -> {
                try {
                    if (error != null) {
                        snapshot = Snapshot.unavailable("Launcher connection unavailable.");
                    } else if (response.statusCode() != 200) {
                        snapshot = Snapshot.unavailable(readError(response.body()));
                    } else {
                        snapshot = Snapshot.fromJson(new JSONObject(response.body()));
                    }
                } catch (RuntimeException exception) {
                    snapshot = Snapshot.unavailable("Could not update Spotify playback.");
                } finally {
                    controlling.set(false);
                }
            }));
    }

    private HttpRequest.Builder requestBuilder(String endpoint) {
        return HttpRequest.newBuilder(URI.create(baseUrl + endpoint))
            .timeout(Duration.ofSeconds(4))
            .header("Authorization", "Bearer " + token)
            .header("Accept", "application/json");
    }

    private static String readError(String value) {
        try {
            return new JSONObject(value).optString("error", "Spotify control failed.");
        } catch (RuntimeException exception) {
            return "Spotify control failed.";
        }
    }

    public record Snapshot(
        boolean connected,
        boolean playing,
        String trackName,
        String artists,
        String error
    ) {
        private static Snapshot fromJson(JSONObject json) {
            return new Snapshot(
                json.optBoolean("connected"),
                json.optBoolean("isPlaying"),
                json.optString("trackName", ""),
                String.join(", ", json.optJSONArray("artists") == null
                    ? java.util.List.of()
                    : json.optJSONArray("artists").toList().stream()
                        .filter(String.class::isInstance)
                        .map(String.class::cast)
                        .toList()),
                json.optString("error", "")
            );
        }

        private static Snapshot unavailable(String message) {
            return new Snapshot(false, false, "", "", message);
        }

        public String status() {
            if (!error.isBlank()) return error;
            if (!connected) return "Connect Spotify in Solkair Launcher.";
            if (trackName.isBlank()) return "Nothing is playing.";
            return playing ? "Now playing" : "Paused";
        }
    }
}
