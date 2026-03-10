import React, { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    LineChart, Line, CartesianGrid, AreaChart, Area, Cell, PieChart as RePieChart, Pie,
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend
} from 'recharts';
import {
    Activity, Award, Clock, Droplets, MapPin,
    Package, Scissors, Shield, Swords, TrendingUp, Zap,
    BarChart2, PieChart, ChevronRight, Menu, X, Terminal,
    Flame, Hammer, Waves, Filter, Info, Target, Heart, Eye, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Event {
    time: string;
    type: string;
    player: string;
    target?: string;
    aggressor?: string;
    helper?: string;
}

interface ZoneData {
    zone: number;
    surge_percent: number;
}

interface Player {
    name: string;
    damage: number;
    eliminations: number;
    time_alive?: string;
    storm_damage?: number;
    builds_placed?: number;
    wood?: number;
    stone?: number;
    metal?: number;
    damage_received?: number;
    accuracy?: number;
    headshots?: number;
    health_healed?: number;
    shield_healed?: number;
}

interface Game {
    game_id: string;
    placement: string;
    date: string;
    players: Player[];
    zones: ZoneData[];
    events: Event[];
}

interface Benchmark {
    avg_damage: number;
    avg_damage_received: number;
    avg_elims: number;
    avg_accuracy: number;
    avg_heals: number;
}

interface DataStructure {
    games: Game[];
    benchmarks: {
        bottom_bracket: Benchmark;
    };
}

const Tag = ({ label, icon, variant = 'primary' }: { label: string | number, icon?: React.ReactNode, variant?: 'primary' | 'secondary' }) => (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${variant === 'primary' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-white/5 text-gray-400 border-white/10'}`}>
        {icon}
        {label}
    </div>
);

const App: React.FC = () => {
    const [data, setData] = useState<DataStructure | null>(null);
    const [selectedGameId, setSelectedGameId] = useState<string>('game1');

    useEffect(() => {
        fetch('/data.json')
            .then(res => res.json())
            .then(d => {
                setData(d);
            });
    }, []);

    if (!data) return <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-primary font-black uppercase tracking-[0.3em] text-xs">Initializing Dossier...</p>
        </div>
    </div>;

    const { games, benchmarks } = data;
    const benchmark = benchmarks.bottom_bracket;
    const selectedGame = games.find(g => g.game_id === selectedGameId) || games[0];

    const getTeamDamage = (game: Game) => game.players.reduce((sum, p) => sum + p.damage, 0);
    const getTeamElims = (game: Game) => game.players.reduce((sum, p) => sum + p.eliminations, 0);

    const totalDamage = games.reduce((sum, g) => sum + getTeamDamage(g), 0);
    const totalElims = games.reduce((sum, g) => sum + getTeamElims(g), 0);

    const avgPlacement = games.reduce((sum, g) => sum + parseInt(g.placement), 0) / games.length;

    const chartData = games.map(g => ({
        name: g.game_id.toUpperCase(),
        damage: getTeamDamage(g),
        elims: getTeamElims(g),
        placement: parseInt(g.placement)
    }));

    const zoneDataForChart = selectedGame.zones.map(z => ({
        name: `Z${z.zone}`,
        percent: z.surge_percent,
        color: z.surge_percent > 80 ? '#ef4444' : z.surge_percent > 40 ? '#3b82f6' : '#f59e0b'
    }));

    const teamAvgDamage = totalDamage / games.length;
    const teamAvgElims = totalElims / games.length;
    const teamAvgAccuracy = games.reduce((sum, g) => sum + (g.players.reduce((pSum, p) => pSum + (p.accuracy || 0), 0) / 2), 0) / games.length;
    const teamAvgDamageTaken = games.reduce((sum, g) => sum + g.players.reduce((ps, p) => ps + (p.damage_received || 0), 0), 0) / games.length;

    const radarDataA = {
        damage: getTeamDamage(selectedGame),
        damageTaken: selectedGame.players.reduce((sum, p) => sum + (p.damage_received || 0), 0),
        elims: getTeamElims(selectedGame),
        accuracy: selectedGame.players.reduce((sum, p) => sum + (p.accuracy || 0), 0) / 2,
        heals: selectedGame.players.reduce((sum, p) => sum + (p.health_healed || 0) + (p.shield_healed || 0), 0) / 2
    };

    const comparisonData = [
        { subject: 'Dmg Dealt', A: radarDataA.damage, B: benchmark.avg_damage, fullMark: 1200 },
        { subject: 'Dmg Taken', A: radarDataA.damageTaken, B: benchmark.avg_damage_received || 400, fullMark: 1200 },
        { subject: 'Elims', A: radarDataA.elims * 100, B: benchmark.avg_elims * 100, fullMark: 500 },
        { subject: 'Accuracy', A: radarDataA.accuracy * 10, B: benchmark.avg_accuracy * 10, fullMark: 300 },
        { subject: 'Heals', A: radarDataA.heals, B: benchmark.avg_heals / 2, fullMark: 500 },
    ];

    const radarTotalA = {
        damage: teamAvgDamage,
        damageTaken: teamAvgDamageTaken,
        elims: teamAvgElims,
        accuracy: teamAvgAccuracy,
        heals: games.reduce((sum, g) => sum + g.players.reduce((ps, p) => ps + (p.health_healed || 0) + (p.shield_healed || 0), 0), 0) / games.length / 2
    };

    const globalComparisonData = [
        { subject: 'Dmg Dealt', A: radarTotalA.damage, B: benchmark.avg_damage, fullMark: 1200 },
        { subject: 'Dmg Taken', A: radarTotalA.damageTaken, B: benchmark.avg_damage_received || 400, fullMark: 1200 },
        { subject: 'Elims', A: radarTotalA.elims * 100, B: benchmark.avg_elims * 100, fullMark: 500 },
        { subject: 'Accuracy', A: radarTotalA.accuracy * 10, B: benchmark.avg_accuracy * 10, fullMark: 300 },
        { subject: 'Heals', A: radarTotalA.heals, B: benchmark.avg_heals / 2, fullMark: 500 },
    ];

    return (
        <div className="min-h-screen p-4 md:p-8 flex flex-col gap-8 max-w-[1700px] mx-auto overflow-x-hidden text-gray-100 font-sans">
            <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2.5 bg-primary/20 rounded-xl border border-primary/30">
                            <Terminal className="w-7 h-7 text-primary" />
                        </div>
                        <h1 className="text-5xl font-black tracking-tighter gradient-text uppercase italic">The Qualifier Audit</h1>
                    </div>
                    <p className="text-gray-400 font-medium">Deep meta analysis for NAC Division 5 Tournament Performance</p>
                </div>
                <div className="flex flex-nowrap gap-4 overflow-x-auto hide-scrollbar w-full xl:w-auto pb-4 xl:pb-0">
                    <StatBox icon={<Flame className="w-5 h-5 text-orange-500" />} label="Avg Place" value={`#${Math.round(avgPlacement)}`} trend={-12} tooltip="Your average placement across all 10 tournament games." />
                    <StatBox icon={<Swords className="w-5 h-5 text-red-500" />} label="Avg Damage" value={Math.round(teamAvgDamage).toLocaleString()} tooltip="Your team's average total damage per match." />
                    <StatBox icon={<Award className="w-5 h-5 text-yellow-500" />} label="Avg Elims" value={teamAvgElims.toFixed(1)} tooltip="Your team's average eliminations per match." />
                    <StatBox icon={<Target className="w-5 h-5 text-blue-500" />} label="Avg Accuracy" value={`${teamAvgAccuracy.toFixed(1)}%`} tooltip="Your team's combined average accuracy." />
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Sidebar */}
                <div className="lg:col-span-2 flex flex-col gap-4">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Match Vault</h3>
                        <span className="text-[9px] text-gray-400 uppercase font-black">{games.length} LOGS</span>
                    </div>
                    <div className="flex flex-col gap-2 overflow-y-auto max-h-[850px] pr-2 custom-scrollbar">
                        {[...games].sort((a, b) => parseInt(a.game_id.replace('game', '')) - parseInt(b.game_id.replace('game', ''))).map((game) => (
                            <button
                                key={game.game_id}
                                onClick={() => setSelectedGameId(game.game_id)}
                                className={`glass p-4 text-left transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] group relative overflow-hidden flex flex-col gap-2 border-white/5 ${selectedGameId === game.game_id ? 'border-primary/50 bg-primary/10 shadow-[0_0_20px_rgba(139,92,246,0.1)]' : 'hover:bg-white/5'}`}
                            >
                                <div className="flex justify-between items-center relative z-10">
                                    <span className={`font-black tracking-tighter text-xl ${selectedGameId === game.game_id ? 'text-primary' : ''}`}>{game.game_id.toUpperCase()}</span>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded italic border ${parseInt(game.placement) <= 10 ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                        {game.placement.toUpperCase()}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Dashboard Main */}
                <div className="lg:col-span-10 grid grid-cols-1 xl:grid-cols-12 gap-8">
                    <div className="xl:col-span-8 flex flex-col gap-8">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={selectedGameId}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="glass p-8 relative overflow-hidden border-white/10"
                            >
                                <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-6 border-b border-white/5 pb-8">
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-4xl font-black tracking-tighter italic uppercase">{selectedGame.game_id} Dossier</h2>
                                        <p className="text-sm text-gray-500 font-medium">Recorded at {selectedGame.date} • Match Duration: {selectedGame.players[0].time_alive}</p>
                                    </div>
                                    <div className="text-right glass px-8 py-3 bg-primary/5 border-primary/20 rounded-2xl">
                                        <div className="text-5xl font-black italic text-primary tracking-tighter">{selectedGame.placement.split(' ')[0]}</div>
                                        <div className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-black mt-1">Final Standing</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                                    <MiniStat icon={<Swords className="text-red-400" />} label="Team Aggression" value={getTeamDamage(selectedGame)} meta="Damage Dealt" tooltip="Total damage dealt to opponents." />
                                    <MiniStat icon={<Award className="text-yellow-400" />} label="Efficiency" value={getTeamElims(selectedGame)} meta="Elims" tooltip="Total players eliminated." />
                                    <MiniStat icon={<Target className="text-blue-400" />} label="Precision" value={`${((selectedGame.players[0].accuracy || 0) + (selectedGame.players[1]?.accuracy || 0)) / 2}%`} meta="Avg Accuracy" tooltip="Average shot accuracy of the team." />
                                    <MiniStat icon={<Heart className="text-pink-400" />} label="Mitigation" value={selectedGame.players.reduce((s, p) => s + (p.health_healed || 0) + (p.shield_healed || 0), 0)} meta="Total Healed" tooltip="Total health and shield regenerated." />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                                    {selectedGame.players.map((p, idx) => (
                                        <div key={idx} className="bg-white/[0.02] rounded-3xl p-6 border border-white/5 flex flex-col gap-6 hover:bg-white/[0.04] transition-all">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-black text-xl tracking-tight uppercase italic truncate">{p.name}</h4>
                                                <div className="text-right">
                                                    <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest whitespace-nowrap">Dmg Ratio</div>
                                                    <div className="text-lg font-black italic text-white leading-tight">{((p.damage / Math.max(1, getTeamDamage(selectedGame))) * 100).toFixed(0)}%</div>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                                                <StatLine label="Damage Dealt" value={p.damage} />
                                                <StatLine label="Damage Taken" value={p.damage_received || 0} color="text-red-400" />
                                                <StatLine label="Eliminations" value={p.eliminations} />
                                                <StatLine label="Accuracy" value={`${p.accuracy}%`} color="text-blue-400" />
                                            </div>
                                            <div className="flex gap-2 pt-2 border-t border-white/5">
                                                <Tag label={`${p.health_healed} HP`} icon={<Heart className="w-3 h-3" />} />
                                                <Tag label={`${p.shield_healed} SHD`} icon={<Shield className="w-3 h-3" />} />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    <div className="flex flex-col gap-4">
                                        <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2">
                                            <Waves className="w-4 h-4 text-primary" /> Surge Retention
                                        </h3>
                                        <div className="h-[180px] w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={zoneDataForChart} margin={{ left: -20 }}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                                    <XAxis dataKey="name" stroke="#555" fontSize={10} axisLine={false} tickLine={false} />
                                                    <YAxis stroke="#555" fontSize={10} axisLine={false} tickLine={false} unit="%" />
                                                    <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                                                    <Bar dataKey="percent">
                                                        {zoneDataForChart.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-4">
                                        <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2 text-red-500">
                                            <Activity className="w-4 h-4" /> Aggression Log
                                        </h3>
                                        <div className="flex flex-col gap-2 overflow-y-auto h-[180px] pr-2 custom-scrollbar">
                                            {selectedGame.events.map((ev, i) => (
                                                <div key={i} className="flex items-center justify-between text-[11px] bg-white/[0.02] border border-white/5 p-2 rounded-lg">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-gray-600 font-mono">{ev.time}</span>
                                                        <span className="font-black uppercase tracking-tighter">{ev.player}</span>
                                                    </div>
                                                    <span className={`font-black italic uppercase px-1.5 py-0.5 rounded-sm ${ev.type.includes('eliminated') ? 'text-red-500 bg-red-500/10' : 'text-orange-400 bg-orange-400/10'}`}>
                                                        {ev.type.replace('got ', 'RECEIVED ').toUpperCase()}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="glass p-8">
                                <h3 className="text-sm font-black uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                                    <BarChart2 className="w-5 h-5 text-primary" /> Kill/Dmg Volatility
                                </h3>
                                <div className="h-[250px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                                            <YAxis stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                                            <Tooltip contentStyle={{ background: '#0a0a0f', border: 'none' }} />
                                            <Line type="monotone" dataKey="damage" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                                            <Line type="monotone" dataKey="elims" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="glass p-8">
                                <h3 className="text-sm font-black uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                                    <TrendingUp className="w-5 h-5 text-green-500" /> Placement Stability
                                </h3>
                                <div className="h-[250px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                                            <YAxis reversed domain={[1, 100]} stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                                            <Tooltip contentStyle={{ background: '#0a0a0f', border: 'none' }} />
                                            <Area type="step" dataKey="placement" stroke="#10b981" fill="#10b981" fillOpacity={0.1} strokeWidth={3} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="xl:col-span-4 flex flex-col gap-8">
                        <div className="glass p-8 border-l-4 border-primary bg-primary/[0.02]">
                            <h3 className="text-xl font-black italic uppercase tracking-tighter mb-8 flex items-center gap-2">
                                <Target className="w-5 h-5 text-primary" /> Analysis Radar
                            </h3>
                            <div className="flex flex-col gap-12">
                                <div>
                                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl mb-4">
                                        <span className="text-sm font-black italic text-primary uppercase">{selectedGame.game_id}</span>
                                        <span className="text-sm font-black italic text-red-500 uppercase">vs Benchmark</span>
                                    </div>
                                    <div className="h-[280px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={comparisonData}>
                                                <PolarGrid stroke="rgba(255,255,255,0.05)" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#666', fontSize: 10, fontWeight: 800 }} />
                                                <Tooltip content={<CustomRadarTooltip />} />
                                                <Radar name="You" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} />
                                                <Radar name="Bench" dataKey="B" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} />
                                                <Legend />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="border-t border-white/5 pt-8">
                                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl mb-4">
                                        <span className="text-sm font-black italic text-green-500 uppercase">Session Total</span>
                                        <span className="text-sm font-black italic text-red-500 uppercase">vs Benchmark</span>
                                    </div>
                                    <div className="h-[280px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={globalComparisonData}>
                                                <PolarGrid stroke="rgba(255,255,255,0.05)" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#666', fontSize: 10, fontWeight: 800 }} />
                                                <Tooltip content={<CustomRadarTooltip />} />
                                                <Radar name="Total" dataKey="A" stroke="#10b981" fill="#10b981" fillOpacity={0.4} />
                                                <Radar name="Bench" dataKey="B" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} />
                                                <Legend />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/5">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-[10px] font-black text-gray-500 uppercase text-xs">Damage Ratio</span>
                                    <span className={`text-xs font-black ${radarDataA.damage > radarDataA.damageTaken ? 'text-green-400' : 'text-red-400'}`}>
                                        {(radarDataA.damage / Math.max(1, radarDataA.damageTaken)).toFixed(2)}x
                                    </span>
                                </div>
                                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-primary" style={{ width: `${Math.min(100, (radarDataA.damage / Math.max(1, radarDataA.damageTaken)) * 50)}%` }}></div>
                                </div>
                            </div>
                        </div>

                        <div className="glass p-8 border-l-4 border-yellow-500 bg-yellow-500/[0.01]">
                            <h3 className="text-sm font-black uppercase tracking-[0.2em] mb-6 flex items-center gap-2 text-yellow-500">
                                <AlertTriangle className="w-5 h-5" /> Strategic Audit
                            </h3>
                            <div className="flex flex-col gap-6">
                                <InsightItem title="Surge Threshold Alert" text="In Game 1, you hit a 'Danger' state in Zone 1. Adjust drop spots for safer early tags." impact="CRITICAL" />
                                <InsightItem title="Aggression Window" text="Your damage is spread out, leading to less efficient storm surge tags." impact="MEDIUM" />
                                <InsightItem title="Material Economy" text="Individual build counts are below tournament averages for top duos." impact="HIGH" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const CustomRadarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const p0 = payload[0].payload;
        return (
            <div className="bg-gray-900 border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md">
                <p className="text-xs font-black uppercase tracking-widest text-white mb-3 border-b border-white/5 pb-2">{p0.subject}</p>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-8">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">You</span>
                        <span className="text-sm font-black italic text-white">
                            {p0.subject.includes('Accuracy') ? (payload[0].value / 10).toFixed(1) + '%' : p0.subject.includes('Elims') ? (payload[0].value / 100).toFixed(1) : Math.round(payload[0].value).toLocaleString()}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-8">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Bench</span>
                        <span className="text-sm font-black italic text-red-500">
                            {p0.subject.includes('Accuracy') ? (payload[1].value / 10).toFixed(1) + '%' : p0.subject.includes('Elims') ? (payload[1].value / 100).toFixed(1) : Math.round(payload[1].value).toLocaleString()}
                        </span>
                    </div>
                </div>
            </div>
        );
    }
    return null;
};

const CustomBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-900 border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-2">Zone {label.replace('Z', '')} Status</p>
                <div className="flex items-center gap-4">
                    <span className="text-2xl font-black italic text-white leading-none">{payload[0].value}%</span>
                    <div className="flex flex-col">
                        <span className={`text-[9px] font-black uppercase ${payload[0].value > 80 ? 'text-red-500' : 'text-green-500'}`}>
                            {payload[0].value > 80 ? 'DANGER' : 'STABLE'}
                        </span>
                        <span className="text-[8px] text-gray-500 font-bold uppercase">THRESHOLD RELATIVE</span>
                    </div>
                </div>
            </div>
        );
    }
    return null;
};

const StatBox = ({ icon, label, value, trend, tooltip }: { icon: any, label: string, value: string | number, trend?: number, tooltip: string }) => (
    <div className="glass px-6 py-4 flex flex-col gap-1 min-w-[160px] border-white/5 hover:bg-white/5 transition-all cursor-help relative group">
        <div className="flex items-center gap-2 mb-1">
            {icon}
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{label}</span>
        </div>
        <div className="flex items-end gap-2">
            <span className="text-3xl font-black italic text-white tracking-tighter leading-none">{value}</span>
            {trend && <span className={`text-[10px] font-black ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>{trend > 0 ? '↑' : '↓'}{Math.abs(trend)}%</span>}
        </div>
        <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-gray-900 border border-white/10 rounded-lg text-[10px] text-gray-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-2xl">
            {tooltip}
        </div>
    </div>
);

const MiniStat = ({ icon, label, value, meta, tooltip }: { icon: any, label: string, value: string | number, meta: string, tooltip: string }) => (
    <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col gap-1 hover:bg-white/[0.04] transition-all cursor-help group relative">
        <div className="flex items-center gap-2 mb-1">
            {icon}
            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">{label}</span>
        </div>
        <span className="text-2xl font-black italic text-white leading-none">{value === 0 ? 'N/A' : value}</span>
        <span className="text-[9px] text-gray-600 font-bold uppercase">{meta}</span>
        <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-gray-900 border border-white/10 rounded-lg text-[10px] text-gray-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {tooltip}
        </div>
    </div>
);

const StatLine = ({ label, value, color = "text-white" }: { label: string, value: string | number, color?: string }) => (
    <div className="flex justify-between items-center text-[11px] py-1 border-b border-white/[0.03]">
        <span className="font-bold text-gray-500 uppercase tracking-wider">{label}</span>
        <span className={`font-black italic ${color}`}>{value === 0 || value === "0%" ? "N/A" : value}</span>
    </div>
);

const InsightItem = ({ title, text, impact }: { title: string, text: string, impact: string }) => (
    <div className="flex flex-col gap-2 p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all">
        <div className="flex justify-between items-center">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">{title}</h4>
            <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${impact === 'CRITICAL' ? 'bg-red-500/20 text-red-500 border-red-500/30' : impact === 'HIGH' ? 'bg-orange-500/20 text-orange-500 border-orange-500/30' : 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30'}`}>{impact}</span>
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed font-medium">{text}</p>
    </div>
);

export default App;
