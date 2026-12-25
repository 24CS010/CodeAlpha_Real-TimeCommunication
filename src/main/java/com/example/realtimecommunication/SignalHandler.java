package com.example.realtimecommunication;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

public class SignalHandler extends TextWebSocketHandler {

    private final Set<WebSocketSession> sessions =
            ConcurrentHashMap.newKeySet();

  @Override
public void afterConnectionEstablished(
        WebSocketSession session) throws IOException {

    sessions.add(session);

    for (WebSocketSession user : sessions) {
        if (!user.getId().equals(session.getId())
                && user.isOpen()) {

            synchronized (user) {
                user.sendMessage(
                    new TextMessage("{\"type\":\"ready\"}")
                );
            }
        }
    }
}

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message) throws IOException {

        for (WebSocketSession user : sessions) {

            if (!user.getId().equals(session.getId())
                    && user.isOpen()) {

                synchronized (user) {
                    user.sendMessage(message);
                }
            }
        }
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            org.springframework.web.socket.CloseStatus status) {

        sessions.remove(session);
    }
}