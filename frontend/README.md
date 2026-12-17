# Aira frontend

The Next.js workspace renders the conversation and feedback table. The offline walkthrough uses a fixed snapshot of the worker's synthetic fixture. The LiveKit token route is development-only and uses server-controlled dispatch and random rooms.

See [local setup](../START-HERE.md) for environment values and launch commands.

Windows 11 · PowerShell · `C:\Projects\aira\frontend`

```powershell
corepack.cmd pnpm lint
corepack.cmd pnpm exec tsc --noEmit
corepack.cmd pnpm build --webpack
```
