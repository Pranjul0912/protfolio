# Pranjul Gupta — Developer Portfolio

Multi-page personal portfolio for **Pranjul Gupta** (Software Developer & Digital Product Builder, B.Tech Computer Science and Engineering at Lovely Professional University).

## Routes

- `/` — Home
- `/about` — About Me
- `/skills` — Technical Skills
- `/projects` — Selected Projects
- `/projects/findit` — FindIt Case Study
- `/projects/peergear` — PeerGear Case Study
- `/projects/saathi` — Saathi Case Study
- `/projects/shopwise-ai-agent` — ShopWise AI Agent Case Study
- `/education` — Education
- `/contact` — Contact & API Form

## Project Structure

- `server.ts` — Express server with Vite dev middleware, static production serving, SPA route fallback, and `POST /api/contact`
- `src/data/` — Centralized editable data (`profile.ts`, `skills.ts`, `projects.ts`)
- `src/components/` — Reusable navigation, footer, layout, lightbox, and project mockup frames
- `src/pages/` — Independent multi-page route views
- `src/lib/` — Validation, SEO route metadata, and portfolio lookup helpers with unit tests
- `src/assets/images/` — Local generated portfolio visual assets
- `public/resume/` — Resume PDF placeholder (`Pranjul_Gupta_Resume_Placeholder.pdf`)

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example` and optionally fill in your SMTP details if you want live email delivery from `/contact`:
   ```bash
   cp .env.example .env
   ```

3. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```

4. Run unit tests & type checks:
   ```bash
   npx tsx --test src/lib/validation.test.ts src/lib/portfolio.test.ts
   npm run lint
   npm run build
   ```

## Replacing Placeholders

- **Profile & Social Links**: Update `src/data/profile.ts` (GitHub, LinkedIn, email).
- **Projects & Links**: Update `src/data/projects.ts` (GitHub URLs, live demo URLs, screenshots).
- **Resume PDF**: Replace `public/resume/Pranjul_Gupta_Resume_Placeholder.pdf` with your final PDF and optionally update `profile.resume` in `src/data/profile.ts`.

## Uploading to GitHub

1. Initialize Git (if not already initialized) and stage your files:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio release"
   ```
2. Create a new repository on GitHub and push:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## Deploying

### Node / Full-Stack Host (Recommended for Express `/api/contact`)
1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Set environment variables (`NODE_ENV=production`, `PORT=3000`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`).
3. Start the server:
   ```bash
   npm start
   ```

### Vercel Deployment
1. Push your repository to GitHub and import it in [Vercel](https://vercel.com).
2. Set the build command to `npm run build` and output directory to `dist` (add a `vercel.json` rewrite `/(.*) -> /index.html` if deploying purely as a static SPA, or wrap `/api/contact` as a Vercel Serverless Function in `api/contact.ts`).
3. Add your SMTP environment variables under **Project Settings → Environment Variables**.
