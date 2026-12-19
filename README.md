# Gambit

Gambit is a private powerlifting journal for squats, bench presses, and deadlifts. The Expo app uses an Express API backed by PostgreSQL. Each account starts with an empty log. The Dashboard, Lift Log, and lift details use records owned by the signed-in account.

## Implemented features

- Create an account, sign in and sign out. Each account has a private lift log.
- Add, view, edit and delete lifts. Record the exercise, weight in kilograms, sets, reps, date and notes.
- Search by exercise or notes and filter the log by exercise.
- See the number of logged lifts, total training volume and three most recent lifts on the Dashboard.
- Check the estimated one-repetition maximum (1RM) and session volume for each lift. Volume equals weight × sets × reps.
- Compare your best estimated 1RM for each exercise with a target in Friend Challenges.

## Local setup

Use Node.js 22 LTS or newer and a PostgreSQL database. Run these commands from the project root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
cd server
npm ci
Copy-Item .env.example .env
```

Set `DATABASE_URL` in `server/.env` to your PostgreSQL connection string. Create the database first. Set `JWT_SECRET` to a random value of at least 32 bytes. You can generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep both values on the backend.

From `server`, apply the migrations, generate Prisma Client, and start the API:

```powershell
npm run db:migrate
npm run db:generate
npm start
```

The API listens on port 3000 by default. `GET http://localhost:3000/health` should return a JSON status. Set `WEB_ORIGINS` to a comma-separated list to restrict browser origins. The default permits any browser origin for local testing and uses bearer authentication.

In the root `.env`, set `EXPO_PUBLIC_API_URL` for the device you use. Use `http://localhost:3000` for web or an iOS simulator, `http://10.0.2.2:3000` for an Android emulator, and `http://YOUR_COMPUTER_LAN_IP:3000` for a physical device on the same network. If you use another backend port, update both places. From the project root in a second terminal:

```powershell
npx expo start
```

Press `w` to open Expo web, or open the project in a compatible Expo Go or development build. Keep the API running. Restart Expo after changing the public API address. Use an HTTPS API address outside a trusted local development network.

## Accounts and lifts

Choose **Create an account** on the login screen. Enter an email address and a password of at least eight characters, then sign in. Use a second email address to create another account. Each account can list, view, create, update and delete its own lifts. Search and exercise filtering apply to the loaded log. Signing out clears the session. After restarting Expo, log in again to reopen the same PostgreSQL-backed log.

The optional Friend Challenges screen compares your account's actual logged lifts against explicitly labeled demo targets.

## API

| Method | Path | Authentication |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET, POST | `/lifts` | Bearer token |
| GET, PUT, DELETE | `/lifts/:id` | Bearer token |

Registration and login accept `email` and `password`. Login returns the user ID, email, and a JWT. Lift writes accept `exercise`, `weightKg`, `sets`, `reps`, `date` as YYYY-MM-DD, and `notes`. Responses wrap successful results in `data`. Failures return an `error` object with a code, message and field errors when applicable. A lift ID outside the authenticated account returns 404.

Prisma models the one-to-many relationship as `User.lifts` and `Lift.userId`. The API validates incoming bodies with Zod and derives the owner from the verified JWT. It never takes ownership from the request body. The migration and Prisma schema are in `server/prisma`.

## Testing environment

The app ran on Windows using Expo Web (Expo SDK 58, `expo` 58.0.22) in Google Chrome with a mobile-sized viewport. The Express API ran locally on Node.js 24.21.0. Prisma connected to a temporary, in-memory PostgreSQL database using PGlite and the project migration.

The browser checks covered registration, login and navigation through all eight screens. Three sample lifts were added through the API and displayed in the app. These checks did not cover Expo Go, native builds, emulators, physical devices or persistence after a database restart.

## Testing

Run `npm test` and `npm run typecheck` from the root. Run the backend integration test from `server` after applying migrations to a separate test database. Set `TEST_DATABASE_URL` to that database's connection string, then run `npm test`. Check registration, login, authorization with two accounts, and persistence after restarting Expo and the API when testing the complete app.

## Known limitations

- Friend Challenges uses fixed demo targets. It does not connect to other users' accounts.
- Restarting the app or refreshing the browser clears the sign-in session. Sign in again to access saved lifts.
- Loading or changing lifts requires a connection to the API. The app cannot save changes offline.
- The backend integration test is skipped when `TEST_DATABASE_URL` is unset. Check the test output for skipped tests.

## Credits

The class example's component license is included in [CLASS-LICENSE.txt](CLASS-LICENSE.txt).

## AI Usage

I used AI to assist with code review, project organization, backend integration, diagram preparation and for creating the Screen flow diagram and Database relationship diagram
