# 1. Kotlin and Spring Boot for the backend

Decided on December 28, 2026.

## Why we had to choose

The backend holds all business rules and, later, rent payments. A mistake there can cost people money, so we wanted tools that catch many mistakes before the code runs. We also wanted to learn Kotlin.

| Option | Good | Not so good |
|---|---|---|
| TypeScript for everything | One language, easy to share code | No chance to learn Kotlin |
| Kotlin for everything | One language | Fewer web libraries, and websites that search engines find less easily |
| Kotlin backend, TypeScript apps | Mature backend tools and strict checks | Two languages |

## What we decided

The backend is Kotlin with Spring Boot. The websites and the mobile app are TypeScript.

## What it costs

- We learn and maintain two languages.
- The backend and the apps cannot share code. The backend describes its API in `packages/api-client/openapi.json`, and the TypeScript client is generated from that file.
- Fewer developers know Kotlin than TypeScript.
