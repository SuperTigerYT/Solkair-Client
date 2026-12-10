package com.solkair.client.chat;

import com.solkair.client.SolkairClientMod;
import io.socket.client.IO;
import io.socket.client.Socket;
import net.minecraft.client.MinecraftClient;
import net.minecraft.text.Text;
import net.minecraft.util.Formatting;
import org.json.JSONObject;

import java.net.URISyntaxException;
import java.util.Locale;

public final class ProximityChatClient {
    private static final String DEFAULT_SERVER_URL =
        "https://solkair-client-bvaqg0gkdddza0bw.westus3-01.azurewebsites.net";
    private static final int POSITION_UPDATE_INTERVAL_TICKS = 20;
    private static final int MAX_MESSAGE_LENGTH = 256;

    private Socket socket;
    private String activeServerAddress;
    private long tickCount;
    private volatile String connectionStatus = "Not connected";

    public void tick(MinecraftClient client) {
        if (
            client.player == null ||
            client.world == null ||
            client.isInSingleplayer() ||
            client.getCurrentServerEntry() == null
        ) {
            disconnect();
            connectionStatus = "Join a multiplayer server";
            return;
        }

        String serverAddress = client.getCurrentServerEntry().address.toLowerCase(Locale.ROOT);
        if (!serverAddress.equals(activeServerAddress)) {
            connect(client, serverAddress);
        }

        tickCount++;
        if (socket != null && socket.connected() && tickCount % POSITION_UPDATE_INTERVAL_TICKS == 0) {
            emitPosition(client, "proximity:position");
        }
    }

    public String getConnectionStatus() {
        return connectionStatus;
    }

    public boolean sendMessage(String value) {
        String message = value.trim();
        if (socket == null || !socket.connected() || message.isEmpty() || message.length() > MAX_MESSAGE_LENGTH) {
            return false;
        }
        socket.emit("proximity:message", new JSONObject().put("message", message));
        return true;
    }

    public void disconnect() {
        Socket current = socket;
        socket = null;
        activeServerAddress = null;
        if (current != null) {
            current.emit("proximity:leave");
            current.off();
            current.disconnect();
        }
    }

    private void connect(MinecraftClient client, String serverAddress) {
        disconnect();
        activeServerAddress = serverAddress;
        connectionStatus = "Connecting";

        String configuredUrl = System.getenv("SOLKAIR_PRESENCE_URL");
        String serviceUrl = configuredUrl == null || configuredUrl.isBlank()
            ? DEFAULT_SERVER_URL
            : configuredUrl.trim();
        try {
            Socket connection = IO.socket(serviceUrl);
            socket = connection;
            connection.on(Socket.EVENT_CONNECT, arguments -> client.execute(() -> {
                if (socket != connection || client.player == null || client.world == null) {
                    return;
                }
                connectionStatus = "Connected";
                emitPosition(client, "proximity:join");
            }));
            connection.on(Socket.EVENT_CONNECT_ERROR, arguments -> {
                connectionStatus = "Unavailable";
                SolkairClientMod.LOGGER.debug(
                    "Could not connect to the proximity chat service: {}",
                    arguments.length == 0 ? "connection error" : arguments[0]
                );
            });
            connection.on(Socket.EVENT_DISCONNECT, arguments -> connectionStatus = "Disconnected");
            connection.on("proximity:ready", arguments -> connectionStatus = "Connected · 64 blocks");
            connection.on("proximity:error", arguments -> {
                String message = arguments.length == 0
                    ? "Proximity chat rejected the request."
                    : String.valueOf(arguments[0]);
                showMessage(client, Text.literal("[Proximity] " + message).formatted(Formatting.RED));
            });
            connection.on("proximity:message", arguments -> {
                if (arguments.length == 0 || !(arguments[0] instanceof JSONObject event)) {
                    return;
                }
                String username = event.optString("username", "Player")
                    .replaceAll("[^A-Za-z0-9_]", "?");
                String message = event.optString("message", "");
                if (!message.isBlank()) {
                    Text formattedMessage = Text.literal("[Proximity] ")
                        .formatted(Formatting.AQUA)
                        .append(Text.literal(username).formatted(Formatting.YELLOW))
                        .append(Text.literal(": " + message).formatted(Formatting.WHITE));
                    showMessage(client, formattedMessage);
                }
            });
            connection.connect();
        } catch (URISyntaxException exception) {
            connectionStatus = "Unavailable";
            SolkairClientMod.LOGGER.warn("Invalid proximity service URL.", exception);
        }
    }

    private void emitPosition(MinecraftClient client, String eventName) {
        if (socket == null || client.player == null || client.world == null) {
            return;
        }
        JSONObject position = new JSONObject()
            .put("userId", client.player.getUuidAsString())
            .put("username", client.player.getName().getString())
            .put("serverId", activeServerAddress)
            .put("dimension", client.world.getRegistryKey().getValue().toString())
            .put("x", client.player.getX())
            .put("y", client.player.getY())
            .put("z", client.player.getZ());
        socket.emit(eventName, position);
    }

    private void showMessage(MinecraftClient client, Text message) {
        client.execute(() -> {
            if (client.player != null) {
                client.player.sendMessage(message, false);
            }
        });
    }
}
