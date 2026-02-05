import React from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  RadialBarChart, 
  RadialBar 
} from 'recharts';
import { 
  CheckCircle, 
  XCircle, 
  Zap, 
  Brain, 
  TrendingUp, 
  BookOpen 
} from './Icons';
import InsightCard from './InsightCard';
import SourceBadge from './SourceBadge';
import { AnalysisResult } from '../types';

interface ResultsDashboardProps {
  result: AnalysisResult;
}

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result }) => {
  const { data, sources } = result;

  if (!data) return null;

  const sentimentData = [
    {
      name: 'Sentiment',
      uv: data.summary.sentimentScore,
      fill: data.summary.sentimentScore > 70 ? '#22c55e' : data.summary.sentimentScore < 40 ? '#ef4444' : '#f59e0b',
    },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.5s_ease-out]">
      
      {/* 1. Hero / TLDR Section */}
      <InsightCard variant="highlight" className="relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 text-brand-accent">
              <Zap size={20} className="animate-pulse" />
              <span className="font-bold tracking-wider text-sm uppercase">核心摘要 (TL;DR)</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">
              {data.summary.tldr}
            </h1>
            <div className="flex flex-wrap gap-2">
              {data.stats.relatedKeywords.map((kw, i) => (
                <span key={i} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-400 border border-slate-700">
                  #{kw}
                </span>
              ))}
            </div>
          </div>
          
          {/* Sentiment Mini-Chart */}
          <div className="shrink-0 flex flex-col items-center justify-center p-4 bg-slate-900/50 rounded-xl border border-slate-700/50 backdrop-blur-md">
             <div className="w-24 h-24 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart 
                    innerRadius="80%" 
                    outerRadius="100%" 
                    barSize={10} 
                    data={sentimentData} 
                    startAngle={90} 
                    endAngle={-270}
                  >
                    <RadialBar background dataKey="uv" cornerRadius={10} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-2xl font-bold text-white">{data.summary.sentimentScore}%</span>
                </div>
             </div>
             <span className="text-xs font-medium text-slate-400 mt-2 uppercase tracking-widest">{data.summary.sentimentLabel}</span>
          </div>
        </div>
      </InsightCard>

      {/* 2. Deep Dive Grid (What, Why, How) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <InsightCard title="它是什么？" icon={<Brain size={20} />} variant="glass">
          {data.deepDive.what}
        </InsightCard>
        <InsightCard title="为什么关注？" icon={<TrendingUp size={20} />} variant="glass">
          {data.deepDive.why}
        </InsightCard>
        <InsightCard title="运作原理" icon={<BookOpen size={20} />} variant="glass">
          {data.deepDive.how}
        </InsightCard>
      </div>

      {/* 3. Analysis & Trends Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Pros & Cons */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <InsightCard title="优势 (Pros)" icon={<CheckCircle size={20} className="text-green-500"/>} className="bg-green-500/5 border-green-500/20">
             <ul className="space-y-3">
               {data.analysis.pros.map((pro, i) => (
                 <li key={i} className="flex items-start gap-2">
                   <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                   <span>{pro}</span>
                 </li>
               ))}
             </ul>
          </InsightCard>
          <InsightCard title="劣势 (Cons)" icon={<XCircle size={20} className="text-red-500"/>} className="bg-red-500/5 border-red-500/20">
            <ul className="space-y-3">
               {data.analysis.cons.map((con, i) => (
                 <li key={i} className="flex items-start gap-2">
                   <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                   <span>{con}</span>
                 </li>
               ))}
             </ul>
          </InsightCard>
        </div>

        {/* Trend Chart */}
        <InsightCard title="关注度趋势" icon={<TrendingUp size={20} />}>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.stats.interestOverTime}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                  itemStyle={{ color: '#06b6d4' }}
                />
                <Area type="monotone" dataKey="value" stroke="#06b6d4" fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 mt-2 text-center">
            *基于全网搜索热度的估算值
          </p>
        </InsightCard>
      </div>

      {/* 4. Sources */}
      <div className="pt-6 border-t border-slate-800">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-4">全网数据源 (Omni-Search Sources)</h3>
        <div className="flex flex-wrap gap-3">
          {sources.length > 0 ? sources.map((source, i) => (
            <SourceBadge key={i} source={source} />
          )) : (
             <span className="text-slate-600 italic">未检测到直接数据源，结果由 AI 基于通用知识生成。</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsDashboard;