package com.hrmsapp.hrms.security;

import java.nio.charset.StandardCharsets;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;

public final class AccountPasswordEncoder implements PasswordEncoder {
    private static final String PREFIX = "{pbkdf2@SpringSecurity_v5_8}";
    private final PasswordEncoder bcrypt = new BCryptPasswordEncoder(12);
    private final PasswordEncoder pbkdf2 = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();

    // Keep existing hashes usable and avoid truncating long or multibyte input.
    private boolean fitsBcrypt(CharSequence value) {
        return value.toString().getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    @Override
    public String encode(CharSequence raw) {
        return fitsBcrypt(raw) ? bcrypt.encode(raw) : PREFIX + pbkdf2.encode(raw);
    }

    @Override
    public boolean matches(CharSequence raw, String hash) {
        if (raw == null || hash == null) return false;
        if (hash.startsWith(PREFIX)) return pbkdf2.matches(raw, hash.substring(PREFIX.length()));
        return fitsBcrypt(raw) && bcrypt.matches(raw, hash);
    }
}
