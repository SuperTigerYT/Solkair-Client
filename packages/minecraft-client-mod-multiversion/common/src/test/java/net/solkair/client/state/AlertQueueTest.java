package net.solkair.client.state;

import net.solkair.client.model.FriendAlertEvent;
import java.time.Instant;

public final class AlertQueueTest {
    public static void main(String[] args) {
        AlertQueue queue = new AlertQueue();
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        FriendAlertEvent online = new FriendAlertEvent("1", FriendAlertEvent.Type.ONLINE, "u1", "Alex", "Alex is online.");
        check(queue.offer(online, now), "first alert accepted");
        check(queue.poll(false, now) == null && queue.size() == 1, "alert waits for world load");
        check(!queue.offer(new FriendAlertEvent("2", FriendAlertEvent.Type.ONLINE, "u1", "Alex", "Again"), now.plusSeconds(1)), "same user and type are throttled");
        check(queue.offer(new FriendAlertEvent("3", FriendAlertEvent.Type.REQUEST, "u1", "Alex", "Request"), now.plusSeconds(1)), "different event type is independent");
        check(queue.poll(true, now.plusSeconds(1)).equals(online), "first queued alert delivered");
        check(queue.poll(true, now.plusSeconds(2)) == null, "alerts do not sound in rapid succession");
        check(queue.offer(new FriendAlertEvent("4", FriendAlertEvent.Type.ONLINE, "u1", "Alex", "Again"), now.plusSeconds(10)), "cooldown eventually expires");
        check(!queue.offer(online, now.plusSeconds(11)), "event ID is deduplicated");
        for (int i = 0; i < 18; i++) {
            check(queue.offer(new FriendAlertEvent("id" + i, FriendAlertEvent.Type.ONLINE, "user" + i, "User", "Online"), now.plusSeconds(11)), "queue accepts alert " + i);
        }
        check(queue.size() == 20, "queue is bounded");
        check(!queue.offer(new FriendAlertEvent("overflow", FriendAlertEvent.Type.ONLINE, "other", "Other", "Online"), now.plusSeconds(11)), "overflow is rejected");
        queue.clear();
        check(queue.size() == 0 && queue.offer(online, now.plusSeconds(11)), "clear removes pending and deduplication state");
        check(FriendAlertEvent.Type.fromWireName("presence:server_changed") == FriendAlertEvent.Type.SERVER_CHANGED, "wire event mapping");
        System.out.println("AlertQueue tests passed.");
    }

    private static void check(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
