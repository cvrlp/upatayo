# 4. React Native for the mobile apps

Decided on December 28, 2026.

## Why we had to choose

upatayo needs an Android app and an iPhone app. Two separate apps would fit each phone best, but every feature would have to be built and tested twice. That is too much work for two developers.

## What we decided

Both apps come from one React Native project in `apps/mobile`, built with Expo. It uses TypeScript, like the websites, and the same generated API client.

## What it costs

- Expo decides which versions of React and React Native work together. The websites use the same React version, so they wait for Expo too.
- The screens are not shared with the websites. Only the API client is.
- iPhone apps can only be built on a Mac or with an online build service.
- Sign-in does not work in the ready-made Expo Go app. We test with our own development app, started with `pnpm --filter mobile android`.
