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

    @Value("${app.jwt.expiration}")
    private long jwtExpiration;

    private SecretKey getSigningKey() {

        return Keys.hmacShaKeyFor(

                jwtSecret.getBytes(
                        StandardCharsets.UTF_8
                )
        );
    }

    // GENERATE JWT

    public String generateToken(User user) {

        return Jwts.builder()

                .subject(user.getEmail())

                .claim("id", user.getId())

                .claim("role", user.getRole())

                .claim("version", user.getTokenVersion())

                .issuedAt(new Date())

                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                + jwtExpiration
                        )
                )

                .signWith(getSigningKey())

                .compact();
    }

    // EXTRACT JWT CLAIMS

    public String generateEmployeeToken(com.hrmsapp.hrms.entity.Employee employee) {
        return Jwts.builder()
                .subject(String.valueOf(employee.getId()))
                .claim("type", "employee")
                .claim("version", employee.getTokenVersion())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtExpiration))
                .signWith(getSigningKey())
                .compact();
    }

    public Claims extractClaims(String token) {

        return Jwts.parser()

                .verifyWith(getSigningKey())

                .build()

                .parseSignedClaims(token)

                .getPayload();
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