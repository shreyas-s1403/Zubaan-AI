# Zubaan — Voice-First Witness for Spoken Work Agreements

Zubaan is a mobile-first web application prototype that listens to spoken work agreements, extracts structured terms, reads them back to both worker and employer in their own languages, collects separate confirmations, computes a local SHA-256 evidence card in the browser (persisted in IndexedDB), tracks daily/weekly check-ins, and assists with dispute resolution and legal-aid complaint drafting.

## Requirements (Version-Pinned)
- **Node.js**: `22.23.5` (minimum `>=22.14.0`, see `.nvmrc` and `package.json` `engines`)
- **npm**: `>=10.0.0` (with `package-lock.json` committed for reproducible installs)
- **Environment Variable**: `GEMINI_API_KEY` (required only for the server-bridged Gemini Live voice assistant prototype)

## Local Development
```bash
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm ci
npm run dev
```
Open `http://localhost:3000`.

## Run with Docker
```bash
export GEMINI_API_KEY=your_api_key_here
docker compose up --build
```
Or build and run directly:
```bash
docker build -t zubaan .
docker run -p 3000:3000 -e GEMINI_API_KEY=your_api_key_here zubaan
```

## Prototype Honesty Notice
Voice matching, document name matching, and button-phone telephony are simulated in this prototype. Evidence cards state clearly: *"This is evidence of what was agreed. It is not a legal judgement."*
