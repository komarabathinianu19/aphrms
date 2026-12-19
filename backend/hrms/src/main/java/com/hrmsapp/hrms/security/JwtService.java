package com.hrmsapp.hrms.security;

import com.hrmsapp.hrms.entity.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    private final com.hrmsapp.hrms.repository.BrowserSessionRepository sessions;

    public JwtService(com.hrmsapp.hrms.repository.BrowserSessionRepository sessions) {
        this.sessions = sessions;
    }

    private io.jsonwebtoken.JwtBuilder session(boolean setup) {
        var builder = Jwts.builder().issuedAt(new Date());
        if (setup) {
            builder.claim("setup", true).expiration(new Date(System.currentTimeMillis() + 900_000L));
        }
        var record = sessions.saveAndFlush(new com.hrmsapp.hrms.entity.BrowserSession());
        return builder.id(record.getId());
    }

    public void logout(String token) {
        String id = extractClaims(token).getId();
        if (id != null) sessions.deleteById(id);
    }

    private SecretKey getSigningKey() {

        return Keys.hmacShaKeyFor(

                jwtSecret.getBytes(
                        StandardCharsets.UTF_8
                )
        );
    }

    // GENERATE JWT

    public String generateToken(User user) {

        return session(user.isPasswordSetupRequired())

                .subject(user.getEmail())

                .claim("id", user.getId())

                .claim("role", user.getRole())

                .claim("version", user.getTokenVersion())

                .signWith(getSigningKey())

                .compact();
    }

    // EXTRACT JWT CLAIMS

    public String generateEmployeeToken(com.hrmsapp.hrms.entity.Employee employee) {
        return session(employee.isPasswordSetupRequired())
                .subject(String.valueOf(employee.getId()))
                .claim("type", "employee")
                .claim("version", employee.getTokenVersion())
                .signWith(getSigningKey())
                .compact();
    }

    public Claims extractClaims(String token) {

        Claims claims = Jwts.parser()

                .verifyWith(getSigningKey())

                .build()

                .parseSignedClaims(token)

                .getPayload();
        if (claims.getId() == null || !sessions.existsById(claims.getId())) {
            throw new IllegalArgumentException("Session revoked");
        }
        return claims;
    }

    public String extractEmail(String token) {

        return extractClaims(token).getSubject();
    }

    public boolean validateToken(String token) {

        try {

            extractClaims(token);

            return true;

        } catch (Exception e) {

            return false;
        }
    }
}