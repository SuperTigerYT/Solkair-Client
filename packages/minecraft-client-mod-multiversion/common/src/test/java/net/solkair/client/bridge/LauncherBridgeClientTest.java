package net.solkair.client.bridge;

import com.sun.net.httpserver.HttpServer;
import net.solkair.client.state.AlertQueue;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicInteger;

public final class LauncherBridgeClientTest {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicInteger posts = new AtomicInteger();
        server.createContext("/friends/state", exchange -> {
            if (!"Bearer test-token".equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                exchange.sendResponseHeaders(401, -1);
                exchange.close();
                return;
            }
            byte[] body = ("{\"shareServer\":false,\"sharingRevision\":0,\"alertsRevision\":0,\"events\":["
                + "{\"id\":\"event-1\",\"type\":\"friend:online\",\"userId\":\"u1\","
                + "\"username\":\"Alex\",\"message\":\"Alex is online.\"}]}").getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            try (var output = exchange.getResponseBody()) { output.write(body); }
        });
        server.createContext("/friends/server", exchange -> {
            posts.incrementAndGet();
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.start();
        try {
            System.setProperty("solkair.spotify.bridge.port", Integer.toString(server.getAddress().getPort()));
            System.setProperty("solkair.spotify.bridge.token", "test-token");
            AlertQueue queue = new AlertQueue();
            LauncherBridgeClient bridge = new LauncherBridgeClient(queue);
            for (int i = 0; i < 40; i++) bridge.tick("example.com", Runnable::run);
            long deadline = System.nanoTime() + 5_000_000_000L;
            while (queue.size() == 0 && System.nanoTime() < deadline) Thread.sleep(10);
            if (queue.size() != 1 || queue.poll(false, Instant.now()) != null) throw new AssertionError("event must wait for a loaded world");
            if (!"Alex is online.".equals(queue.poll(true, Instant.now()).message())) throw new AssertionError("event message mismatch");
            if (posts.get() != 0) throw new AssertionError("server address shared without opt-in");
            System.out.println("Launcher bridge test passed.");
        } finally {
            server.stop(0);
            System.clearProperty("solkair.spotify.bridge.port");
            System.clearProperty("solkair.spotify.bridge.token");
        }
    }
}
