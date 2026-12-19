# AUROV website and HRMS

One frontend package serves the public website at / and HRMS at /hrms/. Both use the same development server. HRMS components are in frontend/src/hrms. The frontend/hrms/index.html file is an entry page, using the same dependencies, assets and build as the website.

## Run on Windows
Extract into a new folder. Stop older AUROV dev servers on ports 5173, 5174 and 8085 before starting. Use Java 21, MySQL and Node 22.12+ with npm.

From the extracted folder, start the backend in PowerShell. Keep your existing environment settings private.

    Copy-Item -LiteralPath "$HOME\Downloads\hrms app updated-18-12\hrms app updated\backend\hrms\.env" -Destination ".\backend\hrms\.env"
    Set-Location .\backend\hrms
    .\mvnw.cmd spring-boot:run

Open another PowerShell in the extracted folder and start the frontend.

    Set-Location .\frontend
    npm.cmd ci
    npm.cmd run dev

Visit http://localhost:5173/ and click the profile icon or open http://localhost:5173/hrms/. Choose Register Admin or Register Super Admin. Use the matching ADMIN_EMAIL or SUPER_ADMIN_EMAIL in the backend environment. Existing accounts should log in or recover their password. The Super Admin directory is read-only. Account registration requires the mail configuration.

## Build
From frontend run npm.cmd test and npm.cmd run build. Publish only the contents of frontend/dist on your HTTPS website, preserving hrms/.htaccess on Apache. For nginx, configure /hrms/ fallback to /hrms/index.html for non-file routes. Proxy /api/ to the Spring backend preserving the prefix. The dev proxy uses localhost port 8085. Set APP_FRONTEND_URL to the public website origin and HRMS_PORTAL_URL to the full portal URL ending in /hrms/. If hosting the API separately, set VITE_API_URL in frontend/.env.production to the HTTPS API base including /api and rebuild.

## Employee IDs

Employee IDs are generated automatically as `AP-<department code>-<number>` (Sales `SD`, Legal `LD`, Accounts `AD`, Digital `DD`, IT `IT`). In each department the Department Head gets `001`, the Team Leader `002`, and employees start at `003`, then continue in sequence (for example `AP-IT-001`, `AP-IT-002`, `AP-IT-003`).

The generated ID can be changed while adding an employee. Emails and employee IDs can be typed in capital or small letters, including at login (IDs are saved in capitals).
