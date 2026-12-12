import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldTopology from 'world-atlas/countries-110m.json';
import type { EChartsOption } from 'echarts';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import type {
  CountryDistributorRevenue,
  DistributorRevenueDataset,
} from '../data/distributor-revenue';
import { useTranslation } from 'react-i18next';
import { echarts } from './echarts';

const worldMapName = 'cinemas-world';
const topology = worldTopology as unknown as Topology<{ countries: GeometryCollection }>;
const worldGeoJson = feature(topology, topology.objects.countries);
echarts.registerMap(
  worldMapName,
  worldGeoJson as unknown as Parameters<typeof echarts.registerMap>[1],
);

interface CountryRevenueChartProps {
  dataset: DistributorRevenueDataset;
  selectedCountry: string;
  onSelectCountry: (country: string) => void;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function CountryRevenueChart({
  dataset,
  selectedCountry,
  onSelectCountry,
}: CountryRevenueChartProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'pt-BR';
  const numberFormat = new Intl.NumberFormat(locale);
  const compactCurrencyFormat = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
    currencyDisplay: 'code',
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const currencyFormat = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
    currencyDisplay: 'code',
    maximumFractionDigits: 2,
  });
  const country = dataset.countries.find((item) => item.country === selectedCountry)
    ?? dataset.countries[0];
  const matchedCountries = dataset.countries.filter(
    (item): item is CountryDistributorRevenue & { mapName: string } => item.mapName !== null,
  );
  const countryByMapName = new Map(
    matchedCountries.map((item) => [item.mapName, item.country]),
  );
  const topDistributors = (country?.distributors ?? []).slice(0, 20);

  const mapOption: EChartsOption = {
    aria: { enabled: true },
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: '#202c25',
      borderColor: '#3a4b40',
      borderWidth: 1,
      textStyle: { color: '#e6eee9', fontSize: 13 },
      formatter: (params) => {
        const item = Array.isArray(params) ? params[0] : params;
        if (!isObject(item) || typeof item.name !== 'string') return '';
        const name = countryByMapName.get(item.name);
        if (!name) return '';
        const records = typeof item.value === 'number' ? item.value : Number(item.value);
        if (!Number.isFinite(records)) return name;
        return t('revenue.mapTooltip', {
          country: name,
          count: records,
          formattedCount: numberFormat.format(records),
        });
      },
    },
    series: [
      {
        type: 'map',
        map: worldMapName,
        roam: true,
        zoom: 1.3,
        itemStyle: {
          areaColor: '#17211c',
          borderColor: '#3b5044',
          borderWidth: 0.6,
        },
        emphasis: {
          label: { show: false },
          itemStyle: { areaColor: '#3d7658' },
        },
        data: matchedCountries.map((item) => ({
          name: item.mapName,
          value: item.records,
          itemStyle: {
            areaColor: item.country === country?.country ? '#48c996' : '#294337',
            borderColor: item.country === country?.country ? '#c7f8df' : '#4a6455',
            borderWidth: item.country === country?.country ? 1 : 0.6,
          },
        })),
      },
    ],
  };

  const revenueOption: EChartsOption = {
    aria: { enabled: true },
    backgroundColor: 'transparent',
    animationDuration: 450,
    grid: { top: 8, right: 24, bottom: 30, left: 280, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#202c25',
      borderColor: '#3a4b40',
      borderWidth: 1,
      textStyle: { color: '#e6eee9', fontSize: 13 },
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255, 255, 255, 0.045)' } },
      valueFormatter: (value) => currencyFormat.format(Number(value)),
    },
    xAxis: {
      type: 'value',
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: '#a4b1a9',
        fontSize: 12,
        formatter: (value) => compactCurrencyFormat.format(Number(value)),
      },
      splitLine: { lineStyle: { color: '#2b3931' } },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: topDistributors.map(({ name }) => name),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: '#bdc9c1',
        fontSize: 11,
        width: 260,
        overflow: 'truncate',
      },
    },
    series: [
      {
        type: 'bar',
        name: t('revenue.revenueSeries'),
        data: topDistributors.map(({ revenue }) => revenue),
        barMaxWidth: 20,
        itemStyle: { color: '#48c996', borderRadius: [0, 4, 4, 0] },
      },
    ],
  };

  const mapEvents = {
    click: (params: unknown) => {
      if (!isObject(params) || typeof params.name !== 'string') return;
      const selected = countryByMapName.get(params.name);
      if (selected) onSelectCountry(selected);
    },
  };

  return (
    <div className="country-revenue-content">
      <label className="country-selector">
        <span>{t('revenue.countryLabel')}</span>
        <select
          value={country?.country ?? ''}
          onChange={(event) => onSelectCountry(event.target.value)}
        >
          {dataset.countries.map((item) => (
            <option key={item.country} value={item.country}>
              {item.country} ·{' '}
              {t('revenue.recordCount', {
                count: item.records,
                formattedCount: numberFormat.format(item.records),
              })}
            </option>
          ))}
        </select>
      </label>

      <p className="map-instructions">{t('revenue.mapInstructions')}</p>
      <div
        className="world-map-wrap"
        role="img"
        aria-label={t('revenue.mapAria')}
      >
        <ReactEChartsCore
          echarts={echarts}
          option={mapOption}
          onEvents={mapEvents}
          style={{ width: '100%', height: '100%' }}
        />
      </div>

      {dataset.missingCountryRows > 0 && (
        <p className="data-note">
          {t('revenue.missingCountry', {
            count: dataset.missingCountryRows,
            formattedCount: numberFormat.format(dataset.missingCountryRows),
          })}
        </p>
      )}
      {dataset.unmatchedMapCountries.length > 0 && (
        <p className="data-note">
          {t('revenue.unmatchedMapCountries', {
            countries: dataset.unmatchedMapCountries.join(', '),
          })}
        </p>
      )}

      {country && (
        <>
          <div className="distributor-chart-heading">
            <div>
              <p className="eyebrow">{t('revenue.distributorsEyebrow')}</p>
              <h3>{t('revenue.topDistributors', { country: country.country })}</h3>
            </div>
            <p className="revenue-total">
              {t('revenue.total', { amount: currencyFormat.format(country.totalRevenue) })}
            </p>
          </div>
          <p className="chart-note">{t('revenue.showingTop')}</p>
          <div
            className="distributor-chart-wrap"
            role="img"
            aria-label={t('revenue.chartAria', { country: country.country })}
          >
            <ReactEChartsCore
              echarts={echarts}
              option={revenueOption}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        </>
      )}

      <p className="map-attribution">{t('revenue.mapAttribution')}</p>
    </div>
  );
}

export default CountryRevenueChart;
