# GitRadar

GitRadar is an interactive GitHub profile analysis dashboard. Enter a GitHub
username to explore repository activity, language usage, community validation,
consistency metrics, and a structured AI recruiter assessment.

Live site: [https://gitradar-delta.vercel.app](https://gitradar-delta.vercel.app)

## Features

- Full-screen 3D radar scene with pointer-reactive animation
- Interactive signal meters for repositories, stars, and consistency
- GitHub profile statistics and repository ranking
- Language spectrum and top repository cards
- Professional AI assessment powered by Gemini
- Secure Vercel serverless API so private keys are not exposed in browser code
- Responsive layout for desktop and mobile

## Tech Stack

- React
- React Three Fiber and Three.js
- Framer Motion
- Axios
- Tailwind CSS and PostCSS
- Vercel Functions

## Local Setup

Install dependencies:

```powershell
npm.cmd install
```

Create a local `.env` file:

```text
GEMINI_KEY=your_gemini_api_key
GITHUB_TOKEN=your_github_token
```

Run the app with Vercel Functions enabled:

```powershell
npx.cmd vercel dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `GEMINI_KEY` | Generates the professional AI assessment |
| `GITHUB_TOKEN` | Raises the GitHub API request limit |

Never commit `.env`. It is excluded by `.gitignore`.

## Build And Test

```powershell
npm.cmd test -- --watchAll=false
npm.cmd run build
```

## Deploy To Vercel

Link and deploy:

```powershell
npx.cmd vercel link
npx.cmd vercel env add GEMINI_KEY production --sensitive
npx.cmd vercel env add GITHUB_TOKEN production --sensitive
npx.cmd vercel deploy --prod
```

## Push To GitHub

Create an empty repository named `gitradar` on GitHub. Do not initialize it
with another README because this project already includes one.

Then run:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/gitradar.git
git branch -M main
git push -u origin main
```

For future updates:

```powershell
git add .
git commit -m "Describe your changes"
git push
```

## Security

The browser calls `/api/analyse`. The serverless function reads the API keys
privately from Vercel environment variables and calls GitHub and Gemini on the
server. API keys are not embedded in the public React bundle.
