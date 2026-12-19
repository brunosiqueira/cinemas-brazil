import { open, readFile, rename, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';

const datasetPath = fileURLToPath(
  new URL('../public/data/lancamentos-comerciais-por-distribuidoras.json', import.meta.url),
);

const countriesWithoutMapGeometry = new Set([
  'CABO VERDE, REPUBLICA DE',
  'CINGAPURA',
  'HONG KONG',
  'MONACO',
]);

function normalizeCountry(country) {
  return country
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toUpperCase();
}

export function cleanDistributorDataset(dataset) {
  if (!dataset || typeof dataset !== 'object' || Array.isArray(dataset) || !Array.isArray(dataset.data)) {
    throw new TypeError('Expected a distributor dataset object with a data array.');
  }

  for (const [index, row] of dataset.data.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || !Object.hasOwn(row, 'PAIS_OBRA')) {
      throw new TypeError(`Expected distributor record ${index} to have a PAIS_OBRA field.`);
    }
    if (row.PAIS_OBRA !== null && typeof row.PAIS_OBRA !== 'string') {
      throw new TypeError(`Expected distributor record ${index} PAIS_OBRA to be a string or null.`);
    }
  }

  const data = dataset.data.filter((row) => (
    row.PAIS_OBRA === null
      || !countriesWithoutMapGeometry.has(normalizeCountry(row.PAIS_OBRA))
  ));

  return {
    dataset: { ...dataset, data },
    removedCount: dataset.data.length - data.length,
  };
}

async function main() {
  const source = await readFile(datasetPath, 'utf8');
  const { dataset, removedCount } = cleanDistributorDataset(JSON.parse(source));

  if (removedCount === 0) {
    console.log('No distributor records for countries without map geometry were found.');
    return;
  }

  const temporaryPath = `${datasetPath}.${randomUUID()}.tmp`;
  let temporaryFileCreated = false;
  try {
    const temporaryFile = await open(temporaryPath, 'wx');
    temporaryFileCreated = true;
    try {
      await temporaryFile.writeFile(`${JSON.stringify(dataset)}\n`);
    } finally {
      await temporaryFile.close();
    }
    await rename(temporaryPath, datasetPath);
    temporaryFileCreated = false;
  } finally {
    if (temporaryFileCreated) {
      await rm(temporaryPath, { force: true });
    }
  }

  console.log(`Removed ${removedCount} distributor record(s) for countries without map geometry.`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
