# Brazilian Cinemas

Live app: [brunosiqueira.github.io/cinemas-brazil](https://brunosiqueira.github.io/cinemas-brazil/)

A bilingual static data-visualization app built with React, TypeScript, Vite, Apache ECharts, and D3.

## Views

The root route (`/`) opens the full-screen **World map**. It visualizes reported theatrical-release revenue (`RENDA_TOTAL`) for commercial films, grouped by the film's country of origin (`PAIS_OBRA`) and distributor (`RAZAO_SOCIAL_DISTRIBUIDORA`), not by producer. These are revenue values, not profit; the dataset describes film releases, not government activity or Brazilian national cinema. Drag the globe to rotate it, use the scroll wheel or controls to zoom, and hover over a country to inspect its data. Countries without data appear in gray.

Clicking a country hides its hover tooltip and opens a left-side panel that lists the top 10 movie releases for that country by reported `RENDA_TOTAL`. The dataset has no cost or profit field, so this ranking is revenue rather than actual profitability. Use the `X` button or the Escape key to close the panel.

The **National overview** is available at `/overview`. It presents annual records for Brazilian cinema complexes by status: open, closed, and temporarily closed. These are yearly snapshots of each complex, not a history of opening and closing events. The page also lets you compare distributor revenue by country using a map or list, including the 20 highest-revenue distributors.

## Data sources and interpretation

The app loads the official ANCINE datasets:

- [Cinema complexes — annual status](https://dados.ancine.gov.br/dados-abertos/complexos-cinematograficos-evolucao-anual.json)
- [Commercial film releases by distributor](https://dados.ancine.gov.br/dados-abertos/lancamentos-comerciais-por-distribuidoras.json)

The two datasets answer different questions: the first describes Brazilian cinema complexes over time; the second reports theatrical-release revenue by film country of origin and distributor. The release dataset should not be interpreted as producer earnings, profit, government activity, or a measure of Brazilian national cinema.

Country and distributor names from the source records are displayed as supplied. Monetary values are formatted in BRL.

## Languages

The interface supports Brazilian Portuguese (`pt-BR`) and US English (`en-US`). It selects Portuguese for browsers configured in Portuguese and English for browsers configured in English; other languages default to Portuguese. A language selector is available in development mode only.

## Local development

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Vite prints the local development URL when the server starts.

## Build and preview

```sh
npm run build
npm run preview
```

The production build is written to `dist/`.

## ANCINE data refresh and cleanup

To clean the distributor dataset locally, run:

```sh
npm run clean:distributor-data
```

The script is idempotent and removes only distributor records for Cabo Verde, Singapore, Hong Kong, and Monaco, whose countries are not represented in the map geometry. Run its focused tests with:

```sh
npm run test:cleanup
```

The GitHub Actions workflow at `.github/workflows/refresh-ancine-data.yml` downloads both official datasets every Monday at 08:00 UTC. It can also be started manually from **Actions > Refresh ANCINE datasets > Run workflow**. The workflow validates the downloaded files, runs the distributor cleanup and its tests, and builds the site. It opens a pull request only when the filtered dataset files have changed; it does not update `main` directly.

## GitHub Pages deployment

The `.github/workflows/deploy-pages.yml` workflow builds and deploys the site to GitHub Pages from `main`. For the initial setup, select **GitHub Actions** as the publishing source in **Settings > Pages**. The Vite configuration uses `/cinemas-brazil/` as the project base path, and `public/404.html` redirects direct route visits—such as `/overview`—back to the app.
