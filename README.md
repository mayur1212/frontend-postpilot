# PostPilot AI mobile app

Expo SDK 58 app for Android, iOS, and Web. See the [workspace guide](../README.md) for API setup, physical-device connectivity, and APK generation.

```sh
npm ci
cp -n .env.example .env.local
npm start
npm run typecheck
npm run lint
```

Set `EXPO_PUBLIC_API_URL` to the PostPilot API reachable from the client. The API and background worker are separate processes in `postpilot-backend`.
