# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

## Moving the store and administrator setup

Apply the checked-in database migrations to the destination backend and configure authentication and storage before running the store. Migrations include the protected owner allowlist and automatically grant `admin` to its email-verified accounts, including existing verified accounts when the bootstrap migration runs.

Authentication identities are not included in a code export. Import accounts through the destination's supported auth administration tools, or register the owner account and verify its email once. Existing passwords and sessions are not recreated by these migrations. Never add an owner password to the frontend, database migrations, or repository. Use the password-reset flow when necessary.

Frontend email matching is never authorization: both the menu and `/admin` check the authenticated Cloud role; mutations remain protected by database policies and admin-checked functions.

## Technology

- TanStack Start
- TypeScript
- React
- Tailwind CSS
