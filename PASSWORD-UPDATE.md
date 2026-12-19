# HRMS password and browser update

## Install

1. Back up the HRMS database and the existing application. Extract this source into a fresh directory.
2. Restore your existing backend/hrms/.env and web .env and .env.development files in their matching folders. Keep the JWT secret stable across restarts.
3. Start backend/hrms with Java 21 and .\mvnw.cmd spring-boot:run. The existing Hibernate update setting creates hrms_browser_sessions and the password_setup_required column in hrms_users and hrms_employees. The database user needs schema update rights. No database reset is needed.
4. In hrms-admin-web/hrms-admin-web run npm ci then npm run dev, or npm run build for deployment. Release both halves together. Use HTTPS.
5. Previous logins must sign in again. Since the old schema did not track setup, existing accounts also complete one password change. Test with a spare account before rollout.

## Verify

- Sign in as Super Admin, Admin, Department Head, Team Leader or Employee. Only New password, Confirm new password and Log out should be available during setup, along with password visibility. A direct dashboard URL must still require setup.
- Use a different password with at least 8 characters in any combination. No uppercase, number or symbol is required. An incorrect confirmation must fail. Setup authorization lasts 15 minutes. Sign in again if it expires.
- After saving, reopen the same browser profile and site. The dashboard should open. Log out and reload. Sign-in should be required and the temporary password should fail.
- All roles can use Settings > Change password. Admin and Super Admin can also use Forgot Password on the login screen for email recovery. Recovery requires working SMTP and the correct frontend URL.
- Normal sessions have no idle or fixed expiry. Logout revokes this browser session on the server when reachable and clears local storage. A password change invalidates previous sessions and keeps the changing browser signed in. Recovery, account deactivation, clearing browser data or changing the signing key can require sign-in again. Private browsing may clear storage on exit.
- Persistent bearer tokens are saved in browser local storage. Use trusted devices only. Log out on shared computers. If a device is lost or logout cannot reach the server, change your password from a trusted browser to invalidate other sessions.
