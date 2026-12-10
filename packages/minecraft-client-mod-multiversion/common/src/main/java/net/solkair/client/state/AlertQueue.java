package net.solkair.client.state;

import net.solkair.client.model.FriendAlertEvent;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.Queue;

public final class AlertQueue {
    private static final int MAX_PENDING = 20;
    private static final int MAX_RECENT = 256;
    private static final Duration COOLDOWN = Duration.ofSeconds(10);
    private static final Duration DISPLAY_INTERVAL = Duration.ofSeconds(3);
    private static final Duration REMEMBER_IDS = Duration.ofMinutes(5);

    private final Queue<FriendAlertEvent> pending = new ArrayDeque<>();
    private final Map<String, Instant> recentIds = new HashMap<>();
    private final Map<String, Instant> recentUsers = new HashMap<>();
    private Instant lastDisplay;

    public synchronized boolean offer(FriendAlertEvent event, Instant now) {
        recentIds.entrySet().removeIf(entry -> !now.isBefore(entry.getValue().plus(REMEMBER_IDS)));
        recentUsers.entrySet().removeIf(entry -> !now.isBefore(entry.getValue().plus(COOLDOWN)));
        String key = event.type().name() + ":" + event.userId();
        if (recentIds.containsKey(event.id()) || recentUsers.containsKey(key)) return false;
        if (pending.size() >= MAX_PENDING || recentIds.size() >= MAX_RECENT) return false;
        recentIds.put(event.id(), now);
        recentUsers.put(key, now);
        pending.add(event);
        return true;
    }

    public synchronized FriendAlertEvent poll(boolean worldLoaded, Instant now) {
        if (!worldLoaded || (lastDisplay != null && now.isBefore(lastDisplay.plus(DISPLAY_INTERVAL)))) return null;
        FriendAlertEvent event = pending.poll();
        if (event != null) lastDisplay = now;
        return event;
    }

    public synchronized int size() {
        return pending.size();
    }

    public synchronized void clear() {
        pending.clear();
        recentIds.clear();
        recentUsers.clear();
        lastDisplay = null;
    }
}
