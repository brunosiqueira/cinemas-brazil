import { DatasetValidationError } from './validation-error';

const worldMapNameByCountryKey: Record<string, string> = {
  AFEGANISTAO: 'Afghanistan',
  ALBANIA: 'Albania',
  ALEMANHA: 'Germany',
  ARGELIA: 'Algeria',
  ARGENTINA: 'Argentina',
  'ARABIA SAUDITA': 'Saudi Arabia',
  AUSTRALIA: 'Australia',
  AUSTRIA: 'Austria',
  'BELARUS REPUBLICA DA': 'Belarus',
  BELGICA: 'Belgium',
  'BOSNIA HERZEGOVINA': 'Bosnia and Herz.',
  BULGARIA: 'Bulgaria',
  BUTAO: 'Bhutan',
  BRASIL: 'Brazil',
  CAMBOJA: 'Cambodia',
  CANADA: 'Canada',
  CHADE: 'Chad',
  CHILE: 'Chile',
  'CHINA REPUBLICA POPULAR': 'China',
  COLOMBIA: 'Colombia',
  CONGO: 'Congo',
  'COREIA DO NORTE': 'North Korea',
  'COREIA DO SUL': 'South Korea',
  'COSTA RICA': 'Costa Rica',
  'CROACIA HRVATSKA': 'Croatia',
  CUBA: 'Cuba',
  DINAMARCA: 'Denmark',
  EGITO: 'Egypt',
  'EMIRADOS ARABES UNIDOS': 'United Arab Emirates',
  'ESLOVAQUIA': 'Slovakia',
  'ESLOVENIA': 'Slovenia',
  ESPANHA: 'Spain',
  'ESTADOS UNIDOS': 'United States of America',
  ESTONIA: 'Estonia',
  FINLANDIA: 'Finland',
  'FORMOSA TAIWAN': 'Taiwan',
  FRANCA: 'France',
  GRECIA: 'Greece',
  GUATEMALA: 'Guatemala',
  'HUNGRIA REPUBLICA DA': 'Hungary',
  INDIA: 'India',
  INDONESIA: 'Indonesia',
  IRA: 'Iran',
  IRAN: 'Iran',
  IRAQUE: 'Iraq',
  IRLANDA: 'Ireland',
  ISLANDIA: 'Iceland',
  ISRAEL: 'Israel',
  ITALIA: 'Italy',
  JAPAO: 'Japan',
  JORDANIA: 'Jordan',
  LIBANO: 'Lebanon',
  LUXEMBURGO: 'Luxembourg',
  'MACEDONIA REPUBLICA YUGOSLAVA': 'Macedonia',
  MALASIA: 'Malaysia',
  MEXICO: 'Mexico',
  'NOVA ZELANDIA': 'New Zealand',
  NORUEGA: 'Norway',
  'PAISES BAIXOS HOLANDA': 'Netherlands',
  PANAMA: 'Panama',
  PARAGUAI: 'Paraguay',
  PERU: 'Peru',
  FILIPINAS: 'Philippines',
  POLONIA: 'Poland',
  PORTUGAL: 'Portugal',
  'REINO UNIDO': 'United Kingdom',
  'REPUBLICA DOMINICANA': 'Dominican Rep.',
  'REPUBLICA TCHECA': 'Czechia',
  ROMENIA: 'Romania',
  RUSSIA: 'Russia',
  SERVIA: 'Serbia',
  SUECIA: 'Sweden',
  SUICA: 'Switzerland',
  TAILANDIA: 'Thailand',
  TUNISIA: 'Tunisia',
  TURQUIA: 'Turkey',
  UCRANIA: 'Ukraine',
  URUGUAI: 'Uruguay',
  VENEZUELA: 'Venezuela',
  'TERRITORIOS PALESTINOS OCUPADOS': 'Palestine',
  IEMEN: 'Yemen',
  'AFRICA DO SUL': 'South Africa',
};

function normalizeCountryName(country: string): string {
  return country
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

export interface DistributorRevenue {
  name: string;
  revenue: number;
  records: number;
}

export interface CountryMovieRevenue {
  title: string;
  distributor: string;
  year: number;
  revenue: number;
}

export interface CountryDistributorRevenue {
  country: string;
  mapName: string | null;
  records: number;
  totalRevenue: number;
  distributors: DistributorRevenue[];
  movies: CountryMovieRevenue[];
  topMovies: CountryMovieRevenue[];
}

export interface DistributorRevenueDataset {
  countries: CountryDistributorRevenue[];
  missingCountryRows: number;
  unmatchedMapCountries: string[];
  totalRows: number;
}

function parseRevenue(value: unknown, rowIndex: number): number {
  if (typeof value !== 'string') {
    throw new DatasetValidationError('invalidRevenue', rowIndex + 1);
  }

  const normalized = value
    .trim()
    .replace(/^R\$\s*/i, '')
    .replace(/\./g, '')
    .replace(',', '.');

  if (!/^-?\d+(?:\.\d{1,2})?$/.test(normalized)) {
    throw new DatasetValidationError('invalidRevenue', rowIndex + 1);
  }

  const revenue = Number(normalized);
  if (!Number.isFinite(revenue)) {
    throw new DatasetValidationError('invalidRevenue', rowIndex + 1);
  }
  return revenue;
}

function parseReleaseYear(value: unknown, rowIndex: number): number {
  if (typeof value !== 'string') {
    throw new DatasetValidationError('invalidReleaseDate', rowIndex + 1);
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) {
    throw new DatasetValidationError('invalidReleaseDate', rowIndex + 1);
  }

  const year = Number(match[3]);
  if (!Number.isInteger(year) || year < 1800) {
    throw new DatasetValidationError('invalidReleaseDate', rowIndex + 1);
  }
  return year;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getWorldMapName(country: string): string | null {
  return worldMapNameByCountryKey[normalizeCountryName(country)] ?? null;
}

export function aggregateDistributorRevenue(payload: unknown): DistributorRevenueDataset {
  if (!isObject(payload) || !Array.isArray(payload.data)) {
    throw new DatasetValidationError('revenueInvalidPayload');
  }

  const countryTotals = new Map<
    string,
    {
      records: number;
      totalRevenue: number;
      distributors: Map<string, DistributorRevenue>;
      movies: Map<string, CountryMovieRevenue>;
    }
  >();
  let missingCountryRows = 0;

  payload.data.forEach((value, index) => {
    if (!isObject(value)) {
      throw new DatasetValidationError('invalidRecord', index + 1);
    }

    const rawCountry = value.PAIS_OBRA;
    if (typeof rawCountry !== 'string' || rawCountry.trim() === '') {
      missingCountryRows += 1;
      return;
    }

    const country = rawCountry.trim();
    const rawDistributor = value.RAZAO_SOCIAL_DISTRIBUIDORA;
    if (typeof rawDistributor !== 'string' || rawDistributor.trim() === '') {
      throw new DatasetValidationError('invalidDistributor', index + 1);
    }

    const distributorName = rawDistributor.trim();
    const revenue = parseRevenue(value.RENDA_TOTAL, index);
    const rawTitle = value.TITULO_ORIGINAL;
    if (typeof rawTitle !== 'string' || rawTitle.trim() === '') {
      throw new DatasetValidationError('invalidMovieTitle', index + 1);
    }
    const title = rawTitle.trim();
    const year = parseReleaseYear(value.DATA_LANCAMENTO_OBRA, index);
    const totals = countryTotals.get(country) ?? {
      records: 0,
      totalRevenue: 0,
      distributors: new Map<string, DistributorRevenue>(),
      movies: new Map<string, CountryMovieRevenue>(),
    };
    const distributor = totals.distributors.get(distributorName) ?? {
      name: distributorName,
      revenue: 0,
      records: 0,
    };
    const movieKey = `${title}\u001f${distributorName}\u001f${year}`;
    const movie = totals.movies.get(movieKey) ?? {
      title,
      distributor: distributorName,
      year,
      revenue: 0,
    };

    distributor.revenue += revenue;
    distributor.records += 1;
    movie.revenue += revenue;
    totals.distributors.set(distributorName, distributor);
    totals.movies.set(movieKey, movie);
    totals.records += 1;
    totals.totalRevenue += revenue;
    countryTotals.set(country, totals);
  });

  const collator = new Intl.Collator('pt-BR');
  const countries = [...countryTotals.entries()]
    .map(([country, totals]) => {
      const movies = [...totals.movies.values()].sort(
        (a, b) => b.revenue - a.revenue
          || collator.compare(a.title, b.title)
          || collator.compare(a.distributor, b.distributor)
          || b.year - a.year,
      );
      return {
        country,
        mapName: getWorldMapName(country),
        records: totals.records,
        totalRevenue: totals.totalRevenue,
        distributors: [...totals.distributors.values()].sort(
          (a, b) => b.revenue - a.revenue || collator.compare(a.name, b.name),
        ),
        movies,
        topMovies: movies,
      };
    })
    .sort((a, b) => collator.compare(a.country, b.country));

  return {
    countries,
    missingCountryRows,
    unmatchedMapCountries: countries
      .filter(({ mapName }) => mapName === null)
      .map(({ country }) => country),
    totalRows: payload.data.length,
  };
}
