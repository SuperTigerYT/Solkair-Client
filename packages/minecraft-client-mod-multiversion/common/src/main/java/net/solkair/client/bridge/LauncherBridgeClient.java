package net.solkair.client.bridge;

import net.solkair.client.model.FriendAlertEvent;
import net.solkair.client.state.AlertQueue;
import org.json.JSONArray;
import org.json.JSONObject;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

public final class LauncherBridgeClient {
    private static final System.Logger LOGGER = System.getLogger(LauncherBridgeClient.class.getName());
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    private final AtomicBoolean polling = new AtomicBoolean();
    private final AlertQueue alerts;
    private final String baseUrl;
    private final String token;
    private int ticks;
    private int sharingRevision = -1;
    private int alertsRevision = -1;
    private boolean hasReported;
    private String lastAddress;

    public LauncherBridgeClient(AlertQueue alerts) {
        this.alerts = Objects.requireNonNull(alerts);
        token = System.getProperty("solkair.spotify.bridge.token", "");
        String base = null;
        try {
            int port = Integer.parseInt(System.getProperty("solkair.spotify.bridge.port", ""));
            if (port > 0 && port <= 65535 && !token.isBlank()) base = "http://127.0.0.1:" + port;
        } catch (NumberFormatException exception) {
            LOGGER.log(System.Logger.Level.DEBUG, "Launcher bridge is not configured.");
        }
        baseUrl = base;
    }

    public void tick(String serverAddress, Consumer<Runnable> runOnClientThread) {
        if (baseUrl == null || ++ticks % 40 != 0 || !polling.compareAndSet(false, true)) return;
        http.sendAsync(request("/friends/state").GET().build(), HttpResponse.BodyHandlers.ofString())
            .whenComplete((response, error) -> runOnClientThread.accept(() -> {
                if (error != null || response.statusCode() != 200) {
                    LOGGER.log(System.Logger.Level.WARNING, "Could not read launcher friends state.", error);
                    polling.set(false);
                    return;
                }
                try {
                    JSONObject state = new JSONObject(response.body());
                    int nextAlertsRevision = state.getInt("alertsRevision");
                    if (nextAlertsRevision != alertsRevision) {
                        alerts.clear();
                        alertsRevision = nextAlertsRevision;
                    }
                    int revision = state.getInt("sharingRevision");
                    if (revision != sharingRevision) {
                        hasReported = false;
                        sharingRevision = revision;
                    }
                    JSONArray events = state.getJSONArray("events");
                    for (int i = 0; i < events.length(); i++) {
                        JSONObject event = events.getJSONObject(i);
                        boolean accepted = alerts.offer(new FriendAlertEvent(
                            event.getString("id"), FriendAlertEvent.Type.fromWireName(event.getString("type")),
                            event.getString("userId"), event.getString("username"), event.getString("message")
                        ), Instant.now());
                        if (!accepted) {
                            LOGGER.log(System.Logger.Level.DEBUG, "Friend alert suppressed by deduplication, cooldown, or queue limit.");
                        }
                    }
                    if (!state.getBoolean("shareServer")) {
                        hasReported = false;
                        lastAddress = null;
                        polling.set(false);
                        return;
                    }
                    if (hasReported && Objects.equals(serverAddress, lastAddress)) {
                        polling.set(false);
                        return;
                    }
                    JSONObject body = new JSONObject().put("address", serverAddress == null ? JSONObject.NULL : serverAddress);
                    http.sendAsync(request("/friends/server").header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build(), HttpResponse.BodyHandlers.ofString())
                        .whenComplete((result, failure) -> runOnClientThread.accept(() -> {
                            if (failure == null && result.statusCode() == 200) {
                                hasReported = true;
                                lastAddress = serverAddress;
                            } else {
                                LOGGER.log(System.Logger.Level.WARNING, "Could not report Minecraft server to launcher.", failure);
                            }
                            polling.set(false);
                        }));
                } catch (RuntimeException exception) {
                    LOGGER.log(System.Logger.Level.WARNING, "Invalid launcher friends bridge response.", exception);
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
