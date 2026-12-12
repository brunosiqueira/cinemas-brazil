import type { EChartsOption } from 'echarts';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import { useTranslation } from 'react-i18next';
import { echarts } from './echarts';
import type { AnnualStatusCounts } from '../data/annual-status';

interface AnnualChartProps {
  counts: AnnualStatusCounts[];
}

function AnnualChart({ counts }: AnnualChartProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'pt-BR';
  const numberFormat = new Intl.NumberFormat(locale);
  const openLabel = t('annual.statusOpen');
  const closedLabel = t('annual.statusClosed');
  const temporarilyClosedLabel = t('annual.statusTemporarilyClosed');

  const option: EChartsOption = {
    aria: { enabled: true },
    animationDuration: 450,
    backgroundColor: 'transparent',
    grid: { top: 16, right: 12, bottom: 58, left: 12, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#202c25',
      borderColor: '#3a4b40',
      borderWidth: 1,
      textStyle: { color: '#e6eee9', fontSize: 13 },
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255, 255, 255, 0.045)' } },
      valueFormatter: (value) => numberFormat.format(Number(value)),
    },
    legend: {
      data: [openLabel, closedLabel, temporarilyClosedLabel],
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      textStyle: { color: '#bdc9c1', fontSize: 13 },
    },
    xAxis: {
      type: 'category',
      data: counts.map(({ year }) => String(year)),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#a4b1a9', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: '#a4b1a9',
        fontSize: 12,
        formatter: (value) => numberFormat.format(Number(value)),
      },
      splitLine: { lineStyle: { color: '#2b3931' } },
    },
    series: [
      {
        name: openLabel,
        type: 'bar',
        data: counts.map(({ ABERTO }) => ABERTO),
        barMaxWidth: 24,
        itemStyle: { color: '#48c996', borderRadius: [3, 3, 0, 0] },
      },
      {
        name: closedLabel,
        type: 'bar',
        data: counts.map(({ FECHADO }) => FECHADO),
        barMaxWidth: 24,
        itemStyle: { color: '#ff786e', borderRadius: [3, 3, 0, 0] },
      },
      {
        name: temporarilyClosedLabel,
        type: 'bar',
        data: counts.map(({ FECHADO_TEMPORARIAMENTE }) => FECHADO_TEMPORARIAMENTE),
        barMaxWidth: 24,
        itemStyle: { color: '#f1b84b', borderRadius: [3, 3, 0, 0] },
      },
    ],
  };

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      style={{ width: '100%', height: '100%' }}
    />
  );
}

export default AnnualChart;
