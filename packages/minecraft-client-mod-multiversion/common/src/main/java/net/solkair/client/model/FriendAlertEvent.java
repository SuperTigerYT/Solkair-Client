package net.solkair.client.model;

import java.util.Objects;

public record FriendAlertEvent(String id, Type type, String userId, String username, String message) {
    public enum Type {
        ONLINE("friend:online"),
        REQUEST("friend:request:incoming"),
        SERVER_CHANGED("presence:server_changed");

        private final String wireName;

        Type(String wireName) {
            this.wireName = wireName;
        }

        public static Type fromWireName(String value) {
            for (Type type : values()) {
                if (type.wireName.equals(value)) return type;
            }
            throw new IllegalArgumentException("Unknown friend alert type: " + value);
        }
    }

    public FriendAlertEvent {
        Objects.requireNonNull(type, "type");
        if (id == null || id.isBlank() || userId == null || userId.isBlank()
            || username == null || username.isBlank() || message == null || message.isBlank()) {
            throw new IllegalArgumentException("A friend alert requires an ID, user, username and message.");
        }
    }
}
