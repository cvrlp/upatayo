# upatayo

An apartment rental marketplace for the Philippines, with a website, an Android app and an iPhone app.

[![ci](https://github.com/cvrlp/upatayo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cvrlp/upatayo/actions/workflows/ci.yml)

## Stack

- **Backend:** Kotlin and Spring Boot, in `backend`.
- **Website and admin site:** Next.js and Tailwind CSS, in `apps/web` and `apps/admin`.
- **Mobile app:** React Native with Expo and Tailwind CSS, in `apps/mobile`.
- **Shared code:** the API client, sign-in, colors, the look of the websites, and the rules for prices and searches, in `packages`.
- **Database:** PostgreSQL with PostGIS, with Flyway migrations and jOOQ queries.
- **Files:** RustFS on your computer, which works like Amazon S3.
- **Login:** Keycloak on your computer, with test accounts in `dev/keycloak`.

The reasons behind the big choices are in [docs/decisions](docs/decisions).

## Local development

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop/)
- [Java 21](https://adoptium.net/temurin/releases/?version=21). Gradle downloads Java 25 for the backend by itself.
- [Node 26](https://nodejs.org/) and [pnpm](https://pnpm.io/installation)

### First run

```sh
pnpm install
pnpm generate
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

### Start everything

Start the database, the login service, the file storage and the backend:

```sh
docker compose up --detach --wait
./backend/gradlew -p backend bootRun
```

In a second terminal, start the websites:

```sh
pnpm dev
```

| Site | Address | Test account | Password |
| --- | --- | --- | --- |
| Website | http://localhost:3000 | `tenant@upatayo.test` or `landlord@upatayo.test` | in `dev/keycloak/upatayo-realm.json` |
| Admin site | http://localhost:3001 | `admin@upatayo.test` | in `dev/keycloak/upatayo-staff-realm.json` |

The first start adds 13 sample homes with photos from `dev/samples`. They exist only on your computer.

### Everyday commands

| Command | What it does |
| --- | --- |
| `pnpm check` | Checks the style, types and tests of the websites, the mobile app and the shared code |
| `./backend/gradlew -p backend check` | Checks the style and tests of the backend. The tests start their own database and file storage in Docker. |
| `pnpm e2e` | Signs in to both websites in a real browser. It uses the backend and websites you have running, or starts them. |
| `pnpm format` | Fixes the style of the TypeScript code |
| `./backend/gradlew -p backend ktlintFormat` | Fixes the style of the Kotlin code |
| `./backend/gradlew -p backend test -PupdateApiDefinition` | Updates `openapi.json` after you change the API. Run `pnpm generate` after it. |
| `./backend/gradlew -p backend dependencies --write-locks` | Updates `gradle.lockfile` after you add or update a backend library |
| `docker compose stop` | Stops the database, the login service and the file storage. The data stays. |

The first `pnpm e2e` needs a browser. Install it with `pnpm --filter e2e exec playwright install chromium`.

### Android app

Install [Android Studio](https://developer.android.com/studio), create a virtual phone in its Device Manager and start it. Set `ANDROID_HOME` to the folder of the Android SDK, and add its `platform-tools` folder to your `PATH`.

On Windows, the path of the project folder can be at most 25 characters long, such as `C:\projects\upatayo`. The build fails when file paths get too long.

With the login service and the backend running:

```sh
cp apps/mobile/.env.example apps/mobile/.env.local
adb reverse tcp:8080 tcp:8080
adb reverse tcp:8180 tcp:8180
adb reverse tcp:9000 tcp:9000
pnpm --filter mobile android
```

The first build downloads at least 860 MB and takes several minutes. Run the three `adb` commands again each time the phone restarts.

The iPhone app needs a Mac and has not been tried yet.
