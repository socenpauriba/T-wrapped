import React from 'react';
import { Tooltip } from 'react-tooltip';
import { CalendarDays } from 'lucide-react';

// Data point type
export interface CalendarDay {
  date: string; // ISO yyyy-MM-dd
  count: number;
}

interface ValidationsCalendarProps {
  data: CalendarDay[];
}

const ValidationsCalendar: React.FC<ValidationsCalendarProps> = ({ data }) => {
  if (!data || data.length === 0) return null;

  const lastDateStr = data.reduce((max, d) => (d.date > max ? d.date : max), data[0].date);
  const firstDateStr = data.reduce((min, d) => (d.date < min ? d.date : min), data[0].date);
  const lastDate = new Date(lastDateStr);
  const startDate = new Date(firstDateStr);

  // Determine if range spans multiple years
  const firstYear = startDate.getFullYear();
  const lastYear = lastDate.getFullYear();
  const years: number[] = [];
  for (let y = firstYear; y <= lastYear; y += 1) years.push(y);

  const renderHeatmap = (year: number) => {
    const SQUARE = 12;
    const GUTTER = 2;
    const CELL = SQUARE + GUTTER;
    const DAY_LABEL_W = 22;
    const MONTH_LABEL_H = 16;

    const monthLabels = ["Gen", "Feb", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Des"];
    const weekdayAbbrv = ["Dl", "Dt", "Dc", "Dj", "Dv", "Ds", "Dg"];

    const dataMap = new Map(data.map(d => [d.date, d.count]));

    // Grid start: Monday of the week containing Jan 1 (setmanes comencen en dilluns)
    const jan1 = new Date(year, 0, 1);
    const gridStart = new Date(jan1);
    gridStart.setDate(gridStart.getDate() - ((gridStart.getDay() + 6) % 7));

    // Grid end: Sunday of the week containing Dec 31
    const dec31 = new Date(year, 11, 31);
    const gridEnd = new Date(dec31);
    const mondayBased = (dec31.getDay() + 6) % 7;
    gridEnd.setDate(gridEnd.getDate() + ((6 - mondayBased + 7) % 7));

    type GridCell = { key: string; count: number; col: number; row: number; inYear: boolean; dd: string; mm: string; yyyy: string };
    const cells: GridCell[] = [];
    const monthPositions: { label: string; col: number }[] = [];
    let prevMonth = -1;

    const cur = new Date(gridStart);
    let col = 0, row = 0;
    while (cur <= gridEnd) {
      const yyyy = String(cur.getFullYear());
      const mm = String(cur.getMonth() + 1).padStart(2, '0');
      const dd = String(cur.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const inYear = cur.getFullYear() === year;
      const count = dataMap.get(key) || 0;

      if (inYear && cur.getMonth() !== prevMonth) {
        // Place label at this column, or next column if mid-column to avoid overlap
        monthPositions.push({ label: monthLabels[cur.getMonth()], col: row === 0 ? col : col + 1 });
        prevMonth = cur.getMonth();
      }

      cells.push({ key, count, col, row, inYear, dd, mm, yyyy });
      row++;
      if (row === 7) { row = 0; col++; }
      cur.setDate(cur.getDate() + 1);
    }

    const totalCols = row === 0 ? col : col + 1;
    const svgWidth = DAY_LABEL_W + totalCols * CELL;
    const svgHeight = MONTH_LABEL_H + 7 * CELL;

    const colorForCount = (count: number, inYear: boolean): string => {
      if (!inYear || count === 0) return '#ebedf0';
      if (count === 1) return '#9be9a8';
      if (count === 2) return '#40c463';
      if (count === 3) return '#30a14e';
      return '#216e39';
    };

    return (
      <div key={year} className="mb-8 overflow-x-auto">
        {years.length > 1 && (
          <h4 className="text-lg font-semibold text-gray-700 mb-2">{year}</h4>
        )}
        <svg width={svgWidth} height={svgHeight} style={{ display: 'block' }}>
          {/* Month labels */}
          {monthPositions.map(({ label, col: c }) => (
            <text key={label} x={DAY_LABEL_W + c * CELL} y={11} fontSize={10} fill="#4b5563">
              {label}
            </text>
          ))}
          {/* Weekday labels – odd rows only (Dt, Dj, Ds) to avoid cramping */}
          {weekdayAbbrv.map((label, i) =>
            i % 2 === 1 ? (
              <text
                key={label}
                x={DAY_LABEL_W - 3}
                y={MONTH_LABEL_H + i * CELL + SQUARE - 1}
                fontSize={9}
                fill="#6b7280"
                textAnchor="end"
              >
                {label}
              </text>
            ) : null
          )}
          {/* Cells – fila 0 = Dilluns, fila 6 = Diumenge */}
          {cells.map(({ key, count, col: c, row: r, inYear, dd, mm, yyyy }) => {
            const tip = inYear
              ? (count === 0
                ? `Sense validacions el ${dd}/${mm}/${yyyy}`
                : `${count} ${count === 1 ? 'validació' : 'validacions'} el ${dd}/${mm}/${yyyy}`)
              : '';
            return (
              <rect
                key={key}
                x={DAY_LABEL_W + c * CELL}
                y={MONTH_LABEL_H + r * CELL}
                width={SQUARE}
                height={SQUARE}
                rx={2}
                fill={colorForCount(count, inYear)}
                stroke={inYear ? '#cbd5e1' : 'none'}
                strokeWidth={0.5}
                data-tooltip-id="cal-tip"
                data-tooltip-content={tip}
                style={{ cursor: inYear && count > 0 ? 'pointer' : 'default' }}
              />
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="hidden md:block p-8 bg-gradient-to-br from-[#86c04d]/10 to-[#009889]/10 rounded-lg border border-[#86c04d]/20 mt-8">
      <h3 className="flex items-center space-x-4 mb-6">
        <CalendarDays className="w-8 h-8 text-[#86c04d]" />
        <span className="text-xl md:text-2xl font-semibold text-gray-800">Calendari de Validacions</span>
      </h3>
      {years.map(renderHeatmap)}
      <Tooltip id="cal-tip" delayShow={150} place="top" />
    </div>
  );
};

export default ValidationsCalendar;