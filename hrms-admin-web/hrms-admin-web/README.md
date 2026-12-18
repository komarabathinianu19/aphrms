# AUROV HRMS web app

## Local startup

1. Configure MySQL and the required environment variables in the backend .env file. The default JDBC database is hrms_db on port 3306. Keep SEED_ENABLED=false unless you intend to create seed accounts.
2. In backend/hrms, start Spring Boot with Java 21 and the Maven wrapper using `.\mvnw.cmd spring-boot:run` in PowerShell.
3. In this frontend directory, run `npm ci` and `npm run dev`. Use the HTTPS address shown by Vite. The development server proxies /api to Spring Boot on port 8085.
4. Sign in with an existing HRMS account. No demo login is included.

## Configuration

VITE_API_URL defaults to /api. For production, route that path to the backend or set your own API base before running `npm run build`.

Use `node --test test/dashboardData.test.js` for dashboard calculations.
