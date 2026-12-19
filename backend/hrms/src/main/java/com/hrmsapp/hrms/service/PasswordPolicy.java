package com.hrmsapp.hrms.service;

final class PasswordPolicy {
    private PasswordPolicy() {}

    static void validate(String password) {
        if (password == null || password.codePointCount(0, password.length()) < 8) {
            throw new IllegalArgumentException("Use at least 8 characters.");
        }
    }
}
