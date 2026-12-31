# Deploy
The site is GitHub Pages, published by hand. Pushing never publishes.

1. Once: repo Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Actions tab > **Deploy to GitHub Pages** > Run workflow (branch `main`). It runs the tests, builds and publishes `dist/`.

CI is thin on purpose: `checks.yml` runs tests and a build on pushes to `main` and on pull requests. Determinism, fingerprints, the smoke run and the sideways-phone menu check run locally with `npm run check`.
