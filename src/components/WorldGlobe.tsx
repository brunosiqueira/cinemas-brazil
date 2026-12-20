import { useEffect, useMemo, useRef, useState } from 'react';
import { interpolateRgb, scaleSequentialSqrt } from 'd3';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldTopology from 'world-atlas/countries-110m.json';
import { useTranslation } from 'react-i18next';
import type { DistributorRevenueDataset } from '../data/distributor-revenue';

const topology = worldTopology as unknown as Topology<{ countries: GeometryCollection }>;
const worldGeoJson = feature(topology, topology.objects.countries);
const interpolateRevenue = interpolateRgb('#3d7658', '#83d6b1');
const dragThreshold = 5;

type WorldGlobeProps = {
  dataset: DistributorRevenueDataset;
};

type HoveredCountry = {
  name: string;
  revenue: number | null;
  records: number | null;
  x: number;
  y: number;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export default function WorldGlobe({ dataset }: WorldGlobeProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'pt-BR';
  const svgRef = useRef<SVGSVGElement>(null);
  const pointerGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startingRotation: [number, number, number];
    countryName: string | null;
    didDrag: boolean;
  } | null>(null);
  const [rotation, setRotation] = useState<[number, number, number]>([-52, -14, 0]);
  const [viewport, setViewport] = useState({ width: 900, height: 520 });
  const [zoomFactor, setZoomFactor] = useState(1);
  const [hovered, setHovered] = useState<HoveredCountry | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<(typeof dataset.countries)[number] | null>(null);

  const currencyFormat = useMemo(() => new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
    currencyDisplay: 'code',
    maximumFractionDigits: 0,
  }), [locale]);
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const revenueByMapName = useMemo(
    () => new Map(
      dataset.countries
        .filter((country): country is typeof country & { mapName: string } => country.mapName !== null)
        .map((country) => [country.mapName, country]),
    ),
    [dataset],
  );

  const maximumRevenue = Math.max(
    0,
    ...[...revenueByMapName.values()].map((country) => country.totalRevenue),
  );
  const colorScale = useMemo(
    () => scaleSequentialSqrt(
      [0, maximumRevenue || 1],
      interpolateRevenue,
    ),
    [maximumRevenue],
  );

  const globeRadius = Math.min(viewport.width, viewport.height) * 0.46;
  const projection = useMemo(
    () => geoOrthographic()
      .translate([viewport.width / 2, viewport.height / 2])
      .scale(globeRadius * zoomFactor)
      .rotate(rotation)
      .clipAngle(90),
    [globeRadius, rotation, viewport.height, viewport.width, zoomFactor],
  );
  const path = useMemo(() => geoPath(projection), [projection]);
  const graticule = useMemo(() => geoGraticule10(), []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const updateSize = () => {
      const { width, height } = svg.getBoundingClientRect();
      if (width > 0 && height > 0) setViewport({ width, height });
    };
    const observer = new ResizeObserver(updateSize);
    observer.observe(svg);
    updateSize();

    return () => observer.disconnect();
  }, []);

  function getCountryName(featureObject: unknown): string {
    if (typeof featureObject !== 'object' || featureObject === null) return '';
    const properties = (featureObject as { properties?: Record<string, unknown> }).properties;
    return typeof properties?.name === 'string' ? properties.name : '';
  }

  function showTooltip(
    event: React.PointerEvent<SVGPathElement>,
    countryName: string,
  ) {
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const country = revenueByMapName.get(countryName);
    setHovered({
      name: countryName,
      revenue: country?.totalRevenue ?? null,
      records: country?.records ?? null,
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    });
  }

  function openCountryPanel(countryName: string) {
    const country = revenueByMapName.get(countryName);
    if (!country) return;
    setHovered(null);
    setSelectedCountry(country);
  }

  useEffect(() => {
    if (!selectedCountry) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedCountry(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [selectedCountry]);

  function handleWheel(event: React.WheelEvent<SVGSVGElement>) {
    event.preventDefault();
    setZoomFactor((current) => clamp(
      current * (event.deltaY > 0 ? 0.92 : 1.08),
      0.65,
      1.65,
    ));
  }

  function handlePointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const target = event.target;
    pointerGestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startingRotation: rotation,
      countryName: target instanceof SVGPathElement
        ? target.dataset.countryName ?? null
        : null,
      didDrag: false,
    };
    setHovered(null);
  }

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const gesture = pointerGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    event.preventDefault();
    if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) >= dragThreshold) {
      gesture.didDrag = true;
    }
    if (!gesture.didDrag) return;
    setRotation([
      gesture.startingRotation[0] + (event.clientX - gesture.startX) * 0.3,
      clamp(gesture.startingRotation[1] - (event.clientY - gesture.startY) * 0.3, -89, 89),
      gesture.startingRotation[2],
    ]);
  }

  function endPointerGesture(event: React.PointerEvent<SVGSVGElement>, activateCountry: boolean) {
    const gesture = pointerGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    pointerGestureRef.current = null;
    const didDrag = gesture.didDrag
      || Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) >= dragThreshold;
    if (activateCountry && !didDrag && gesture.countryName) {
      openCountryPanel(gesture.countryName);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  const legendMinimum = 0;
  const legendMaximum = maximumRevenue;

  return (
    <div className="world-globe-content">
      <div className="world-controls">
        <button
          type="button"
          className="map-control"
          onClick={() => setZoomFactor((current) => clamp(current * 1.12, 0.65, 1.65))}
          aria-label={t('world.zoomIn')}
        >
          +
        </button>
        <button
          type="button"
          className="map-control"
          onClick={() => setZoomFactor((current) => clamp(current * 0.88, 0.65, 1.65))}
          aria-label={t('world.zoomOut')}
        >
          -
        </button>
        <button
          type="button"
          className="map-control reset-control"
          onClick={() => {
            setRotation([-52, -14, 0]);
            setZoomFactor(1);
          }}
        >
          {t('world.reset')}
        </button>
      </div>

      <div className="world-globe-wrap">
        <svg
          ref={svgRef}
          className="world-globe"
          viewBox={`0 0 ${viewport.width} ${viewport.height}`}
          role="img"
          aria-label={t('world.mapAria')}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => endPointerGesture(event, true)}
          onPointerCancel={(event) => endPointerGesture(event, false)}
          onLostPointerCapture={() => {
            pointerGestureRef.current = null;
          }}
        >
          <defs>
            <radialGradient id="globe-ocean" cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#1d3229" />
              <stop offset="100%" stopColor="#0a100d" />
            </radialGradient>
          </defs>
          <circle
            cx={viewport.width / 2}
            cy={viewport.height / 2}
            r={globeRadius * zoomFactor}
            fill="url(#globe-ocean)"
          />
          <path
            d={path(graticule) ?? undefined}
            fill="none"
            stroke="#4a6255"
            strokeOpacity="0.32"
            strokeWidth="0.7"
          />
          {worldGeoJson.features.map((countryFeature, index) => {
            const countryName = getCountryName(countryFeature);
            const country = revenueByMapName.get(countryName);
            return (
              <path
                key={`${countryName}-${index}`}
                d={path(countryFeature) ?? undefined}
                fill={country
                  ? colorScale(Math.max(0, country.totalRevenue))
                  : '#5d6661'}
                stroke="#101713"
                strokeWidth="0.55"
                className="globe-country"
                data-country-name={country ? countryName : undefined}
                tabIndex={country ? 0 : -1}
                aria-label={country
                  ? t('world.countryTooltip', {
                      country: countryName,
                      amount: currencyFormat.format(country.totalRevenue),
                      records: numberFormat.format(country.records),
                    })
                  : `${countryName}: ${t('world.noData')}`}
                onPointerEnter={(event) => showTooltip(event, countryName)}
                onPointerMove={(event) => showTooltip(event, countryName)}
                onPointerLeave={() => setHovered(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openCountryPanel(countryName);
                  }
                }}
              >
                {country && (
                  <title>
                    {countryName}: {currencyFormat.format(country.totalRevenue)}
                  </title>
                )}
              </path>
            );
          })}
        </svg>

        {selectedCountry && (
          <aside className="country-movie-panel" aria-live="polite">
            <button
              type="button"
              className="country-movie-close"
              onClick={() => setSelectedCountry(null)}
              aria-label={t('world.closeMoviePanel')}
              title={t('world.closeMoviePanel')}
            >
              ×
            </button>
            <p className="eyebrow">{t('world.moviePanelEyebrow', { country: selectedCountry.country })}</p>
            <h2>{t('world.moviePanelTitle')}</h2>
            <p className="country-movie-subtitle">{t('world.moviePanelSubtitle')}</p>
            {selectedCountry.movies.length > 0 ? (
              <ol className="country-movie-list">
                {selectedCountry.movies.slice(0, 10).map((movie, index) => (
                  <li key={`${movie.title}-${movie.distributor}-${movie.year}-${index}`}>
                    <div className="country-movie-heading">
                      <span className="country-movie-rank" aria-label={`Rank ${index + 1}`}>
                        {index + 1}
                      </span>
                      <strong>{movie.title}</strong>
                      <span>{currencyFormat.format(movie.revenue)}</span>
                    </div>
                    <div className="country-movie-meta">
                      <span>{t('world.movieDistributor')}: {movie.distributor}</span>
                      <span>{t('world.movieYear')}: {movie.year}</span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="country-movie-empty">{t('world.noMovies')}</p>
            )}
            <p className="country-movie-note">{t('world.movieProfitNote')}</p>
          </aside>
        )}

        {hovered && (
          <div
            className="globe-tooltip"
            style={{ left: hovered.x, top: hovered.y }}
            role="status"
          >
            <strong>{hovered.name}</strong>
            {hovered.revenue !== null ? (
              <>
                <span>{currencyFormat.format(hovered.revenue)}</span>
                <span>{t('world.tooltipRecords', { count: hovered.records ?? 0 })}</span>
              </>
            ) : (
              <span>{t('world.noData')}</span>
            )}
          </div>
        )}
      </div>

      <div className="world-map-footer">
        <p className="map-instructions">{t('world.dragInstructions')}</p>
        <div className="world-legend-group">
          <div className="world-legend" aria-label={t('world.legendAria')}>
            <span>{t('world.lowRevenue')}</span>
            <div className="legend-gradient" />
            <span>{t('world.highRevenue')}</span>
            <span className="legend-no-data"><i /> {t('world.noData')}</span>
          </div>
          <p className="chart-note">
            {t('world.legendRange', {
              minimum: currencyFormat.format(legendMinimum),
              maximum: currencyFormat.format(legendMaximum),
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
