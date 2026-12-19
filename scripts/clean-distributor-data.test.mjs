import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanDistributorDataset } from './clean-distributor-data.mjs';

test('removes only the four countries without map geometry, ignoring case and accents', () => {
  const dataset = {
    metadata: { source: 'ANCINE' },
    data: [
      { PAIS_OBRA: 'CABO VERDE, REPUBLICA DE', TITULO_ORIGINAL: 'A' },
      { PAIS_OBRA: 'cInGaPuRa', TITULO_ORIGINAL: 'B' },
      { PAIS_OBRA: 'HONG KONG', TITULO_ORIGINAL: 'C' },
      { PAIS_OBRA: 'mônaco', TITULO_ORIGINAL: 'D' },
      { PAIS_OBRA: 'BRASIL', TITULO_ORIGINAL: 'E' },
      { PAIS_OBRA: null, TITULO_ORIGINAL: 'F' },
    ],
  };

  const { dataset: cleaned, removedCount } = cleanDistributorDataset(dataset);

  assert.equal(removedCount, 4);
  assert.deepEqual(cleaned, {
    metadata: { source: 'ANCINE' },
    data: [
      { PAIS_OBRA: 'BRASIL', TITULO_ORIGINAL: 'E' },
      { PAIS_OBRA: null, TITULO_ORIGINAL: 'F' },
    ],
  });
  assert.equal(dataset.data.length, 6);
});

test('is idempotent', () => {
  const dataset = {
    data: [
      { PAIS_OBRA: 'MÔNACO' },
      { PAIS_OBRA: 'ESTADOS UNIDOS' },
    ],
  };

  const { dataset: cleaned } = cleanDistributorDataset(dataset);
  const { dataset: cleanedAgain, removedCount } = cleanDistributorDataset(cleaned);

  assert.equal(removedCount, 0);
  assert.deepEqual(cleanedAgain, cleaned);
});

test('rejects malformed or schema-changed distributor data', () => {
  assert.throws(() => cleanDistributorDataset([]), /data array/);
  assert.throws(() => cleanDistributorDataset({ data: [{}] }), /PAIS_OBRA field/);
  assert.throws(() => cleanDistributorDataset({ data: [{ PAIS_OBRA: 42 }] }), /string or null/);
});
