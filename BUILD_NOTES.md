# The Avengers 🏙️ — Messenger Game Update

This update replaces the original single five-tab screen with a multi-screen, mobile-first messenger-game interface.

## Screens included
- Stark Tower home dashboard
- Group chatroom list and live chat screen
- Private DM list and individual chats
- Phone directory, incoming call UI, call history
- Email inbox and message detail view
- Branching introductory visual-novel scene
- In-person event list and event scenes
- Notifications center
- Friendship / hearts / trust / heartbreak tracker
- Player profile editor
- Memory gallery
- Settings and local progress reset

## Progress storage
The app uses browser `localStorage` for chat history, profile, relationships, notifications, emails, calls, gallery entries, unlocked events, and event history. This is local to the browser/device and is not cloud-synced.

## Runtime notes
- Character chat responses continue to use the existing TanStack server function and Lovable AI Gateway integration. Gateway quotas/credits may apply.
- Simulated random DMs and bulletin alerts run only while the app is open in the foreground. They are not OS push notifications or guaranteed scheduled events.
- The phone screen is an in-app call UI prototype; it does not connect to real voice calling.
- The email and gallery are local game features; they do not connect to an external email account or device photo library.
- The new project build could not be verified in this environment because dependencies were not installed and `npm install` timed out. Run `npm install` and `npm run build` in the project environment before publishing.
