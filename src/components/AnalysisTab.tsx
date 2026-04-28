import React, { useMemo, useState } from "react";
import { Tooltip } from 'react-tooltip';
import type { TransportData } from "../types/transport";

const weekdays = ["Dilluns", "Dimarts", "Dimecres", "Dijous", "Divendres", "Dissabte", "Diumenge"];
const weekdaysShort = ["Dl", "Dt", "Dc", "Dj", "Dv", "Ds", "Dg"];

interface Props {
    data: TransportData[];
}

const formatMonth = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const formatLocalDateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDdMmYyyy = (value: string) => {
    const [dd, mm, yyyy] = value.split("/").map(Number);
    if (!dd || !mm || !yyyy) return null;
    return new Date(yyyy, mm - 1, dd);
};
const formatDdMmYyyyFromKey = (key: string) => {
    const [yyyy, mm, dd] = key.split("-");
    if (!yyyy || !mm || !dd) return key;
    return `${dd}/${mm}/${yyyy}`;
};
const formatBarAxisLabel = (label: string, mode: 'week' | 'month' | 'year') => {
    if (mode === 'year') return label;
    if (mode === 'month') {
        const [yyyy, mm] = label.split('-');
        if (yyyy && mm) return `${mm}/${yyyy}`;
        return label;
    }
    // week: "2023-W03" → dd/mm/yyyy of that Monday
    const weekMatch = label.match(/^(\d{4})-W(\d{2})$/);
    if (weekMatch) {
        const year = parseInt(weekMatch[1], 10);
        const week = parseInt(weekMatch[2], 10);
        // ISO week 1 = week containing first Thursday of the year
        const jan4 = new Date(year, 0, 4); // Jan 4 is always in week 1
        const monday = new Date(jan4);
        monday.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (week - 1) * 7);
        const dd = String(monday.getDate()).padStart(2, '0');
        const mm = String(monday.getMonth() + 1).padStart(2, '0');
        const yy = String(monday.getFullYear()).slice(2);
        return `${dd}/${mm}/${yy}`;
    }
    return label;
};

export const AnalysisTab: React.FC<Props> = ({ data }) => {
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");
    const [barViewMode, setBarViewMode] = useState<'week' | 'month' | 'year'>('week');

    const getISOWeekStr = (d: Date) => {
        const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        const dayNr = (target.getUTCDay() + 6) % 7;
        target.setUTCDate(target.getUTCDate() - dayNr + 3);
        const firstThursday = target.valueOf();
        const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
        const weekNumber = Math.floor((firstThursday - yearStart.valueOf()) / (7 * 24 * 60 * 60 * 1000)) + 1;
        return `${target.getUTCFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
    };

    const filtered = useMemo(() => {
        if (!startDate && !endDate) return data;
        let start: Date | null = null;
        let end: Date | null = null;

        if (startDate) {
            start = parseDdMmYyyy(startDate);
        }
        if (endDate) {
            end = parseDdMmYyyy(endDate);
            if (end) {
                end.setHours(23, 59, 59, 999);
            }
        }

        return data.filter((d) => {
            const dt = new Date(d.date);
            if (start && dt < start) return false;
            if (end && dt > end) return false;
            return true;
        });
    }, [data, startDate, endDate]);

    // Heatmap matrix dayOfWeek x hour
    const heatmap = useMemo(() => {
        const mat: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
        filtered.forEach((entry) => {
            const dt = new Date(entry.date);
            const rawDay = dt.getDay();
            const day = (rawDay + 6) % 7;
            const hour = dt.getHours();
            mat[day][hour] += 1;
        });
        return mat;
    }, [filtered]);

    const tripsPerWeekday = useMemo(() => {
        const arr = Array(7).fill(0);
        filtered.forEach((entry) => {
            const raw = new Date(entry.date).getDay();
            const idx = (raw + 6) % 7;
            arr[idx]++;
        });
        return arr;
    }, [filtered]);

    const tripsPerYear = useMemo(() => {
        const map = new Map<string, number>();
        filtered.forEach((entry) => {
            const y = String(new Date(entry.date).getFullYear());
            map.set(y, (map.get(y) || 0) + 1);
        });
        return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [filtered]);

    const tripsPerMonth = useMemo(() => {
        const map = new Map<string, number>();
        filtered.forEach((entry) => {
            const m = formatMonth(new Date(entry.date));
            map.set(m, (map.get(m) || 0) + 1);
        });
        const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        return sorted;
    }, [filtered]);

    const validationsByDay = useMemo(() => {
        const map = new Map<string, number>();
        filtered.forEach((entry) => {
            const key = formatLocalDateKey(new Date(entry.date));
            map.set(key, (map.get(key) || 0) + 1);
        });
        return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [filtered]);

    const topDays = useMemo(() => {
        return [...validationsByDay].sort((a, b) => b[1] - a[1]).slice(0, 5);
    }, [validationsByDay]);

    // Aggregated data for bar chart based on barViewMode
    const aggregatedBars = useMemo(() => {
        if (barViewMode === 'year') return tripsPerYear.map(([y, c]) => [y, c]);
        if (barViewMode === 'month') return tripsPerMonth.map(([m, c]) => [m, c]);
        // week mode
        const weekMap = new Map<string, number>();
        filtered.forEach((entry) => {
            const dt = new Date(entry.date);
            const iso = getISOWeekStr(dt);
            weekMap.set(iso, (weekMap.get(iso) || 0) + 1);
        });
        return Array.from(weekMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [barViewMode, tripsPerYear, tripsPerMonth, validationsByDay, filtered]);

    const maxAggregatedBars = aggregatedBars.length ? Math.max(...aggregatedBars.map((c) => Number(c[1]) || 0)) : 1;

    const totals = filtered.length;
    const daysSpan = useMemo(() => {
        if (filtered.length === 0) return 0;
        const dates = filtered.map((d) => new Date(d.date).getTime()).sort((a, b) => a - b);
        const spanDays = Math.max(1, Math.round((dates[dates.length - 1] - dates[0]) / (1000 * 60 * 60 * 24)));
        return spanDays;
    }, [filtered]);

    const avgDaily = daysSpan ? +(totals / (daysSpan || 1)).toFixed(2) : 0;
    const weeks = Math.max(1, Math.round((daysSpan || 1) / 7));
    const avgWeekly = +(totals / weeks).toFixed(2);
    const months = Math.max(1, Math.round((daysSpan || 30) / 30));
    const avgMonthly = +(totals / months).toFixed(2);

    const maxHeat = Math.max(...heatmap.flat(), 1);
    const sectionCardClass = "p-5 md:p-6 bg-gradient-to-br from-[#86c04d]/10 to-[#009889]/10 rounded-lg border border-[#86c04d]/20";

    // Render bar chart
    const renderBarChart = () => {
        if (aggregatedBars.length === 0) return <div className="text-gray-500 py-8">No hi ha dades</div>;

        const chartHeight = 180;
        const barWidth = Math.max(16, Math.min(52, 1200 / aggregatedBars.length));
        const chartWidth = Math.max(560, barWidth * aggregatedBars.length + 64);
        // Adaptive label step: show fewer labels when there are many bars
        const n = aggregatedBars.length;
        const labelStep = n <= 12 ? 1 : n <= 30 ? 3 : n <= 60 ? 5 : Math.ceil(n / 12);

        return (
            <div className="w-full overflow-x-auto pb-2">
                <div className="flex min-w-[560px] gap-3 items-start">
                    {/* Y-axis labels */}
                    <div className="flex flex-col justify-between text-xs md:text-sm text-gray-600" style={{ width: 44, height: chartHeight + 24 }}>
                        <div>{Math.round(maxAggregatedBars)}</div>
                        <div>{Math.round(maxAggregatedBars / 2)}</div>
                        <div>0</div>
                    </div>
                    {/* Chart container */}
                    <div className="flex-1 min-w-0">
                        {/* paddingTop reserves space for value labels so tall bars never overflow */}
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: chartHeight + 24, width: chartWidth, paddingRight: 16 }}>
                            {aggregatedBars.map(([label, count], idx) => {
                                const num = Number(count) || 0;
                                const barHeight = Math.max(4, (num / Math.max(maxAggregatedBars, 1)) * chartHeight);
                                return (
                                    <div key={`${label}-${idx}`} className="flex flex-col items-center" style={{ width: barWidth }}>
                                        <div className="text-[11px] md:text-xs text-gray-700 mb-1 leading-none" style={{ minHeight: 14 }}>{num}</div>
                                        <div
                                            title={`${label}: ${num}`}
                                            style={{
                                                height: barHeight,
                                                width: barWidth - 4,
                                                background: '#009889',
                                                borderRadius: 2,
                                            }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                        {/* X-axis labels - angled to prevent overlap */}
                        <svg style={{ width: chartWidth, height: 64, marginTop: 8, paddingRight: 16 }}>
                            {aggregatedBars.map(([label], idx) => {
                                if (idx % labelStep !== 0) return null;
                                const x = (barWidth / 2) + idx * barWidth;
                                const labelStr = String(label);
                                const normalizedLabel = formatBarAxisLabel(labelStr, barViewMode);
                                // Only truncate month labels; week/year labels are already concise
                                const labelText = barViewMode === 'month' && normalizedLabel.length > 10
                                    ? `${normalizedLabel.slice(0, 9)}...`
                                    : normalizedLabel;
                                return (
                                    <g key={`label-${idx}`}>
                                        <text
                                            x={x}
                                            y={15}
                                            fontSize="10"
                                            fill="#666"
                                            textAnchor="start"
                                            transform={`rotate(45 ${x} 15)`}
                                            style={{ pointerEvents: 'none' }}
                                        >
                                            {labelText}
                                        </text>
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="w-full max-w-6xl mx-auto">
            <div className="p-6 md:p-8 bg-white rounded-xl shadow-xl space-y-6">
                <h2 className="text-2xl md:text-3xl font-bold text-center bg-gradient-to-r from-[#86c04d] to-[#009889] text-transparent bg-clip-text pb-2">
                    Anàlisi dels teus viatges
                </h2>
                {/* Date filters */}
                <div className={`${sectionCardClass}`}>
                    <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6">
                        <div className="w-full md:w-auto">
                            <label className="block text-sm font-medium text-gray-700">Data inicial</label>
                            <input
                                type="text"
                                placeholder="dd/mm/yyyy"
                                value={startDate}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '');
                                    let formatted = '';
                                    if (val.length > 0) formatted = val.slice(0, 2);
                                    if (val.length > 2) formatted += '/' + val.slice(2, 4);
                                    if (val.length > 4) formatted += '/' + val.slice(4, 8);
                                    if (formatted.length <= 10) setStartDate(formatted);
                                }}
                                className="mt-1 p-2 border border-gray-300 rounded-lg w-full md:w-36 text-sm focus:outline-none focus:ring-2 focus:ring-[#009889]/30"
                            />
                        </div>
                        <div className="w-full md:w-auto">
                            <label className="block text-sm font-medium text-gray-700">Data final</label>
                            <input
                                type="text"
                                placeholder="dd/mm/yyyy"
                                value={endDate}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '');
                                    let formatted = '';
                                    if (val.length > 0) formatted = val.slice(0, 2);
                                    if (val.length > 2) formatted += '/' + val.slice(2, 4);
                                    if (val.length > 4) formatted += '/' + val.slice(4, 8);
                                    if (formatted.length <= 10) setEndDate(formatted);
                                }}
                                className="mt-1 p-2 border border-gray-300 rounded-lg w-full md:w-36 text-sm focus:outline-none focus:ring-2 focus:ring-[#009889]/30"
                            />
                        </div>
                        <div className="md:ml-auto w-full md:w-auto">
                            <button
                                onClick={() => { setStartDate(""); setEndDate(""); }}
                                className="w-full md:w-auto px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                            >
                                Restableix
                            </button>
                        </div>
                    </div>
                </div>

                {/* Heatmap - full width */}
                <div className={sectionCardClass}>
                    <h3 className="text-lg md:text-xl font-semibold text-gray-800 mb-3">Heatmap (dia × hora)</h3>
                    <div className="w-full overflow-x-auto pb-2">
                        <div className="text-xs text-gray-600 mb-2">Intensitat segons nombre de validacions</div>
                        <div
                            className="grid gap-1 min-w-[760px]"
                            style={{ gridTemplateColumns: `120px repeat(24, minmax(24px, 1fr))` }}
                        >
                            <div />
                            {Array.from({ length: 24 }).map((_, h) => (
                                <div key={`h-${h}`} className="text-[10px] md:text-xs text-center text-gray-600">{h}</div>
                            ))}
                            {heatmap.map((row, d) => (
                                <React.Fragment key={`r-${d}`}>
                                    <div className="text-xs md:text-sm font-medium flex items-center pl-2 text-gray-700">{weekdays[d]}</div>
                                    {row.map((val, h) => {
                                        const intensity = val / maxHeat;
                                        const bg = `rgba(0,152,137,${0.12 + 0.88 * intensity})`;
                                        return (
                                            <div
                                                key={`cell-${d}-${h}`}
                                                data-tooltip-id="analysis-tip"
                                                data-tooltip-content={val > 0 ? `${val} ${val === 1 ? 'validació' : 'validacions'} – ${weekdays[d]} a les ${h}h` : `Cap validació – ${weekdays[d]} a les ${h}h`}
                                                className="rounded-sm cursor-pointer hover:opacity-80 transition"
                                                style={{ background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 28 }}
                                            >
                                                {val > 0 ? <span className="text-[10px] md:text-xs font-medium text-white">{val}</span> : null}
                                            </div>
                                        );
                                    })}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main bar chart - full width */}
                <div className={sectionCardClass}>
                    <h3 className="text-lg md:text-xl font-semibold text-gray-800 mb-3">Viatges per període (selecciona visualització)</h3>

                    <div className="flex flex-wrap gap-2 mb-4">
                        <button
                            onClick={() => setBarViewMode('week')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${barViewMode === 'week' ? 'bg-[#009889] text-white shadow-sm' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                        >
                            Per setmana
                        </button>
                        <button
                            onClick={() => setBarViewMode('month')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${barViewMode === 'month' ? 'bg-[#009889] text-white shadow-sm' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                        >
                            Per mes
                        </button>
                        <button
                            onClick={() => setBarViewMode('year')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${barViewMode === 'year' ? 'bg-[#009889] text-white shadow-sm' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                        >
                            Per any
                        </button>
                    </div>

                    {renderBarChart()}
                </div>

                {/* Stats and Weekday sidebar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={sectionCardClass}>
                        <h4 className="text-lg md:text-xl font-semibold text-gray-800 mb-4">Mitjanes</h4>
                        <div className="grid grid-cols-3 gap-3 md:gap-4 text-center mb-6">
                            <div>
                                <div className="text-2xl md:text-3xl font-bold text-[#009889]">{avgDaily}</div>
                                <div className="text-xs text-gray-500 mt-1">Diària</div>
                            </div>
                            <div>
                                <div className="text-2xl md:text-3xl font-bold text-[#009889]">{avgWeekly}</div>
                                <div className="text-xs text-gray-500 mt-1">Setmanal</div>
                            </div>
                            <div>
                                <div className="text-2xl md:text-3xl font-bold text-[#009889]">{avgMonthly}</div>
                                <div className="text-xs text-gray-500 mt-1">Mensual</div>
                            </div>
                        </div>

                        <h4 className="text-base md:text-lg font-semibold text-gray-800 mb-3">Viatges per dia de la setmana</h4>
                        <div className="flex gap-1.5 md:gap-2 items-end h-36 md:h-40">
                            {(() => {
                                const maxWeekday = Math.max(...tripsPerWeekday, 1);
                                return tripsPerWeekday.map((v, i) => {
                                    const h = Math.round((v / maxWeekday) * 100);
                                    return (
                                        <div key={i} className="flex-1 text-center">
                                            <div className="text-xs md:text-sm font-medium text-gray-700 mb-1">{v}</div>
                                            <div
                                                className="mx-auto bg-[#009889] rounded-sm transition hover:opacity-80"
                                                style={{ height: `${Math.max(h, 8)}px`, width: '100%' }}
                                            />
                                            <div className="text-[10px] md:text-xs text-gray-600 mt-2 font-medium">{weekdaysShort[i]}</div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    </div>

                    <div className={sectionCardClass}>
                        <h4 className="text-lg md:text-xl font-semibold text-gray-800 mb-4">Top 5 dies amb més viatges</h4>
                        {topDays.length === 0 ? (
                            <div className="text-gray-500 text-center py-8">No hi ha dades</div>
                        ) : (
                            <ol className="space-y-2">
                                {topDays.map(([date, count], i) => {
                                    const label = formatDdMmYyyyFromKey(date);
                                    return (
                                        <li key={date} className="flex items-center justify-between p-2.5 bg-white/70 border border-[#86c04d]/10 rounded-md hover:bg-white transition">
                                            <span className="text-sm md:text-base">
                                                <span className="font-bold text-[#009889] mr-3">#{i + 1}</span>
                                                <span className="text-gray-700">{label}</span>
                                            </span>
                                            <span className="font-semibold bg-[#009889] text-white px-3 py-1 rounded text-xs md:text-sm">{count}</span>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </div>
                </div>
                <Tooltip id="analysis-tip" delayShow={150} />
            </div>
        </div>
    );
};

export default AnalysisTab;
