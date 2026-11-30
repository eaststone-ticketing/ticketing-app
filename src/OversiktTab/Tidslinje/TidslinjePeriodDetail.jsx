import { useState } from 'react'
import { IoArrowForward } from 'react-icons/io5'
import interpretPrice from '../../Helpers/interpretPrice.js'
import getTypes from '../../Helpers/getTypes.js'
import linkToArende from '../../Helpers/linkToArende.js'
import { useArendeTyper } from '../../Helpers/ArendeTyperContext.jsx'
import { formatArendeTypLabel } from '../../Helpers/arendeTypeOptions.js'
import './TidslinjePeriodDetail.css'

const FALLBACK_COLOR = 'var(--element-darkest)'
const GAP_DEG = 3
const CHART_SIZE = 140
const OUTER_R = 56
const INNER_R = 44

function colorsForTyp(arendeTyp, typeColorMap) {
  const types = getTypes(arendeTyp)
  const colors = types.map((t) => typeColorMap[t]?.[0]).filter(Boolean)
  return colors.length ? colors : [FALLBACK_COLOR]
}

function aggregateByTyp(arenden, valueFn, catalog) {
  const map = new Map()
  arenden.forEach((a) => {
    const value = valueFn(a)
    if (value === undefined || value === null || Number.isNaN(value) || value <= 0) return
    const key = a.arendeTyp?.trim() ? a.arendeTyp : '—'
    map.set(key, (map.get(key) || 0) + value)
  })
  return [...map.entries()].map(([key, value]) => ({
    key,
    label: key === '—' ? '—' : (formatArendeTypLabel(key, catalog) || key),
    value,
  }))
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function donutSlicePath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  let sweep = endAngle - startAngle
  if (sweep <= 0) return null
  // A full 360° arc collapses to a point in SVG; split into two halves.
  if (sweep >= 359.9) {
    const mid = startAngle + 180
    const o1 = polarToCartesian(cx, cy, rOuter, startAngle)
    const o2 = polarToCartesian(cx, cy, rOuter, mid)
    const o3 = polarToCartesian(cx, cy, rOuter, startAngle + 360)
    const i1 = polarToCartesian(cx, cy, rInner, startAngle + 360)
    const i2 = polarToCartesian(cx, cy, rInner, mid)
    const i3 = polarToCartesian(cx, cy, rInner, startAngle)
    return [
      `M ${o1.x} ${o1.y}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${o2.x} ${o2.y}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${o3.x} ${o3.y}`,
      `L ${i1.x} ${i1.y}`,
      `A ${rInner} ${rInner} 0 1 0 ${i2.x} ${i2.y}`,
      `A ${rInner} ${rInner} 0 1 0 ${i3.x} ${i3.y}`,
      'Z',
    ].join(' ')
  }
  const largeArc = sweep > 180 ? 1 : 0
  const o1 = polarToCartesian(cx, cy, rOuter, startAngle)
  const o2 = polarToCartesian(cx, cy, rOuter, endAngle)
  const i1 = polarToCartesian(cx, cy, rInner, endAngle)
  const i2 = polarToCartesian(cx, cy, rInner, startAngle)
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${o2.x} ${o2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${i2.x} ${i2.y}`,
    'Z',
  ].join(' ')
}

function RingPie({ slices, formatValue, idPrefix }) {
  const [hovered, setHovered] = useState(null)
  const { typeColorMap } = useArendeTyper()
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const cx = CHART_SIZE / 2
  const cy = CHART_SIZE / 2

  const statusText = hovered
    ? `${hovered.label}: ${formatValue(hovered.value)}`
    : (total > 0 ? formatValue(total) : '—')

  if (!slices.length || total <= 0) {
    return (
      <div className="tidslinje-pie-block-inner">
        <div className="tidslinje-pie-wrap">
          <svg width={CHART_SIZE} height={CHART_SIZE} viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}>
            <circle
              cx={cx}
              cy={cy}
              r={(OUTER_R + INNER_R) / 2}
              fill="none"
              stroke="var(--element-darkest)"
              strokeWidth={OUTER_R - INNER_R}
            />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="middle"
              className="tidslinje-pie-nodata"
            >
              No data
            </text>
          </svg>
        </div>
        <p className="tidslinje-pie-status">—</p>
      </div>
    )
  }

  const useGap = slices.length > 1
  let angle = 0
  const paths = slices.map((slice, i) => {
    const sweep = (slice.value / total) * 360
    const start = angle + (useGap ? GAP_DEG / 2 : 0)
    const end = angle + sweep - (useGap ? GAP_DEG / 2 : 0)
    angle += sweep
    const path = donutSlicePath(cx, cy, OUTER_R, INNER_R, start, end)
    const colors = colorsForTyp(slice.key === '—' ? '' : slice.key, typeColorMap)
    const gradId = `${idPrefix}-grad-${i}`
    return { slice, path, colors, gradId, i }
  })

  return (
    <div className="tidslinje-pie-block-inner">
      <div className="tidslinje-pie-wrap">
        <svg width={CHART_SIZE} height={CHART_SIZE} viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}>
          <defs>
            {paths.map(({ colors, gradId }) =>
              colors.length > 1 ? (
                <linearGradient key={gradId} id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  {colors.map((color, ci) => (
                    <stop
                      key={ci}
                      offset={`${(ci / (colors.length - 1)) * 100}%`}
                      stopColor={color}
                    />
                  ))}
                </linearGradient>
              ) : null
            )}
          </defs>
          {paths.map(({ slice, path, colors, gradId, i }) => {
            if (!path) return null
            const fill = colors.length > 1 ? `url(#${gradId})` : colors[0]
            return (
              <path
                key={i}
                d={path}
                fill={fill}
                className="tidslinje-pie-slice"
                onMouseEnter={() => setHovered(slice)}
                onMouseLeave={() => setHovered(null)}
              />
            )
          })}
        </svg>
      </div>
      <p className="tidslinje-pie-status">{statusText}</p>
    </div>
  )
}

export default function TidslinjePeriodDetail({
  arenden = [],
  label,
  setActiveTab,
  setActiveArende,
}) {
  const { arendeTyper } = useArendeTyper()
  const countSlices = aggregateByTyp(arenden, () => 1, arendeTyper)
  const revenueSlices = aggregateByTyp(arenden, (a) => interpretPrice(a.pris), arendeTyper)

  return (
    <div className="tidslinje-period-detail">
      <h4 className="tidslinje-period-detail-title">{label}</h4>

      <div className="tidslinje-pies-panel">
        <div className="tidslinje-pies">
          <div className="tidslinje-pie-block">
            <span className="tidslinje-pie-caption">Ärenden per typ</span>
            <RingPie
              slices={countSlices}
              formatValue={(v) => String(v)}
              idPrefix="count"
            />
          </div>
          <div className="tidslinje-pie-block">
            <span className="tidslinje-pie-caption">Intäkt per typ</span>
            <RingPie
              slices={revenueSlices}
              formatValue={(v) => `${v.toLocaleString('sv-SE')} kr`}
              idPrefix="revenue"
            />
          </div>
        </div>
      </div>

      <div className="tidslinje-period-list">
        <div className="tidslinje-period-list-header">
          <span>Avliden</span>
          <span>Typ</span>
          <span>Kyrkogård</span>
          <span aria-hidden="true" />
        </div>
        {arenden.map((arende) => (
          <div className="tidslinje-period-list-row" key={arende.id}>
            <span className="tidslinje-period-list-primary">{arende.avlidenNamn || '—'}</span>
            <span>{formatArendeTypLabel(arende.arendeTyp, arendeTyper) || '—'}</span>
            <span>{arende.kyrkogard || '—'}</span>
            <button
              type="button"
              className="tidslinje-period-list-arrow"
              aria-label={`Öppna ärende ${arende.id}`}
              onClick={() => linkToArende(setActiveTab, setActiveArende, arende)}
            >
              <IoArrowForward />
            </button>
          </div>
        ))}
        {arenden.length === 0 && (
          <p className="tidslinje-period-list-empty">Inga ärenden i perioden.</p>
        )}
      </div>
    </div>
  )
}
