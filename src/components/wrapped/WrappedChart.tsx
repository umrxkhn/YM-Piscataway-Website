import type { CSSProperties } from "react";
import type { SceneChart } from "@/lib/wrapped-scenes";

const delay = (index: number, step = 90, base = 350): CSSProperties => ({ animationDelay: `${base + index * step}ms` });

const WrappedChart = ({ chart }: { chart: SceneChart }) => {
  const items = chart.items ?? [];
  const max = Math.max(1, ...items.map((item) => item.value ?? 0));
  const pieTotal = Math.max(1, items.reduce((sum, item) => sum + (item.value ?? 0), 0));

  return (
    <div className="wrapped-chart" data-testid="wrapped-chart" data-chart={chart.type}>
      {chart.heading && <p className="wrapped-chart-heading">{chart.heading}</p>}

      {chart.type === "bars" && (
        <ol className={`wrapped-bars ${items.length > 7 ? "wrapped-bars--dense" : ""}`}>
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`} className={`wrapped-bar-row ${(chart.active ? item.label === chart.active : index === 0) ? "wrapped-bar-row--lead" : ""}`}>
              {chart.ranked && <span className="wrapped-bar-rank">{item.rank ?? index + 1}</span>}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm sm:text-base">{item.label}</span>
                  <span className="wrapped-bar-value">{item.display ?? item.value}</span>
                </div>
                <div className="wrapped-bar-track">
                  <div className="wrapped-bar-fill" style={{ width: `${Math.max(3, ((item.value ?? 0) / max) * 100)}%`, ...delay(index) }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {chart.type === "columns" && (
        <div className="wrapped-columns">
          {items.map((item, index) => (
            <div key={item.label} className="wrapped-column">
              <span className="wrapped-column-value">{item.value}</span>
              <div className="wrapped-column-bar" style={{ height: `${Math.max(4, ((item.value ?? 0) / max) * 72)}%`, ...delay(index, 60) }} />
              <span className="wrapped-column-label">{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {chart.type === "ladder" && (
        <ol className="wrapped-ladder">
          {items.map((item, index) => (
            <li key={item.label} className={`wrapped-ladder-row ${item.label === chart.active ? "wrapped-ladder-row--on" : ""}`} style={delay(index, 80)}>
              <span>{item.label}</span>
              <span>{item.display}</span>
            </li>
          ))}
        </ol>
      )}

      {chart.type === "tiles" && (
        <div className="wrapped-tiles">
          {items.map((item, index) => (
            <div key={item.label} className="wrapped-tile" style={delay(index, 120)}>
              <p className={`wrapped-tile-value ${String(item.display ?? item.value ?? "").length > 4 ? "wrapped-tile-value--wide" : ""}`}>{item.display ?? item.value}</p>
              <p className="wrapped-tile-label">{item.label}</p>
            </div>
          ))}
        </div>
      )}

      {chart.type === "split" && items.length === 2 && (
        <div>
          <div className="flex items-end justify-between gap-4">
            {items.map((item, index) => (
              <div key={item.label} className={index === 1 ? "text-right" : ""}>
                <p className={`wrapped-tile-value ${index === 1 ? "!text-[hsl(var(--wrapped-foreground)/0.85)]" : ""}`}>{item.value}</p>
                <p className="wrapped-tile-label">{item.label}</p>
              </div>
            ))}
          </div>
          <div className="wrapped-split">
            <div className="wrapped-split-lead" style={{ width: `${((items[0].value ?? 0) / Math.max(1, (items[0].value ?? 0) + (items[1].value ?? 0))) * 100}%` }} />
          </div>
        </div>
      )}

      {chart.type === "chips" && (
        <ul className="wrapped-chips">
          {items.map((item, index) => (
            <li key={item.label} className="wrapped-chip" style={delay(index, 70)}>
              {item.label}
            </li>
          ))}
        </ul>
      )}

      {chart.type === "dots" && (
        <div className="wrapped-dots" role="img" aria-label={`${chart.filled ?? 0} of ${chart.total ?? 0}`}>
          {Array.from({ length: chart.total ?? 0 }, (_, index) => (
            <span key={index} className={`wrapped-dot ${index < (chart.filled ?? 0) ? "wrapped-dot--on" : ""}`} style={delay(index, 22)} />
          ))}
        </div>
      )}

      {chart.type === "pie" && (
        <div className="wrapped-pie">
          <div className="wrapped-pie-figure">
            <svg viewBox="0 0 120 120" role="img" aria-label={items.map((item) => `${item.label} ${item.value ?? 0}`).join(", ")}>
              {items.map((item, index) => {
                const before = items.slice(0, index).reduce((sum, other) => sum + (other.value ?? 0), 0);
                const share = ((item.value ?? 0) / pieTotal) * 100;
                return (
                  <circle
                    key={item.label}
                    cx="60"
                    cy="60"
                    r="46"
                    pathLength={100}
                    className={`wrapped-pie-slice wrapped-pie-slice--${index % 5}`}
                    strokeDasharray={`${Math.max(0, share - 0.8)} 100`}
                    strokeDashoffset={-(before / pieTotal) * 100}
                    style={delay(index, 140, 250)}
                  />
                );
              })}
            </svg>
            {chart.display && <p className="wrapped-pie-center">{chart.display}</p>}
          </div>
          <ul className="wrapped-pie-legend">
            {items.map((item, index) => (
              <li key={item.label}>
                <span className={`wrapped-pie-swatch wrapped-pie-slice--${index % 5}`} />
                <span className="min-w-0 flex-1">{item.label}</span>
                <span className="wrapped-pie-value">{item.display ?? item.value}</span>
                <span className="wrapped-pie-share">{Math.round(((item.value ?? 0) / pieTotal) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {chart.type === "ring" && (
        <div className="wrapped-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" className="wrapped-ring-track" />
            <circle
              cx="60"
              cy="60"
              r="52"
              pathLength={100}
              className="wrapped-ring-fill"
              style={{ "--wrapped-ring-value": Math.min(100, Math.max(0, chart.value ?? 0)) } as CSSProperties}
            />
          </svg>
          {chart.display && <p className="wrapped-ring-label">{chart.display}</p>}
        </div>
      )}
    </div>
  );
};

export default WrappedChart;
