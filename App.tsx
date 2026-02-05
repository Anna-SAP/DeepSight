import React, { useState, useCallback, useRef } from 'react';
import { 
  Search, 
  Loader2, 
  Sparkles, 
  Paperclip, 
  X, 
  Image as ImageIcon, 
  Video, 
  FileAudio,
  Download
} from './components/Icons';
import { analyzeQuery } from './services/geminiService';
import { AnalysisResult, LoadingState, Attachment } from './types';
import ResultsDashboard from './components/ResultsDashboard';

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // File handling state
  const [selectedFiles, setSelectedFiles] = useState<{file: File, preview: string}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map((file: File) => ({
        file,
        preview: URL.createObjectURL(file)
      }));
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
    // Reset input so same file can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles(prev => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[index].preview);
      newFiles.splice(index, 1);
      return newFiles;
    });
  }, []);

  const fileToGenerativePart = async (file: File): Promise<Attachment> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve({
            inlineData: {
              data: reader.result.split(',')[1],
              mimeType: file.type,
            },
          });
        } else {
          reject(new Error("Failed to read file"));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSearch = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim() && selectedFiles.length === 0) return;

    setLoadingState(LoadingState.SEARCHING);
    setError(null);
    setResult(null);

    // Simulate multi-stage loading for UX
    setTimeout(() => setLoadingState(LoadingState.SYNTHESIZING), 2000);

    try {
      // Process files
      const attachments = await Promise.all(selectedFiles.map(f => fileToGenerativePart(f.file)));
      
      const data = await analyzeQuery(query, attachments);
      if (!data.data) {
        throw new Error("Unable to synthesize data from search results.");
      }
      setResult(data);
      setLoadingState(LoadingState.COMPLETE);
    } catch (err: any) {
      console.error(err);
      setError("DeepSight 无法获取有效洞察。话题可能过于冷门，或网络连接中断。");
      setLoadingState(LoadingState.ERROR);
    }
  }, [query, selectedFiles]);

  const handleDownloadMarkdown = useCallback(() => {
    if (!result?.data) return;

    const { data } = result;
    const date = new Date().toLocaleDateString('zh-CN');
    // Sanitize filename
    const safeQuery = (query || 'DeepSight_Report').replace(/[^a-z0-9\u4e00-\u9fa5]/gi, '_');
    const filename = `DeepSight_${safeQuery}_${new Date().toISOString().split('T')[0]}.md`;

    const tags = data.stats.relatedKeywords.map(k => `#${k}`).join(' ');

    // Construct Markdown content
    const mdContent = `# 深度调研报告：${query || '未命名主题'}

> **核心摘要 (TL;DR)**
> ${data.summary.tldr}

**标签**: ${tags}
**情感倾向**: ${data.summary.sentimentScore}% (${data.summary.sentimentLabel})

## 它是什么？
${data.deepDive.what}

## 为什么关注？
${data.deepDive.why}

## 运作原理
${data.deepDive.how}

## 优势 (PROS)
${data.analysis.pros.map(p => `- ${p}`).join('\n')}

## 劣势 (CONS)
${data.analysis.cons.map(c => `- ${c}`).join('\n')}

---
*生成的平台：DeepSight | ${date}*
`;

    // Trigger download
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [result, query]);

  const isIdle = loadingState === LoadingState.IDLE;
  const isLoading = loadingState === LoadingState.SEARCHING || loadingState === LoadingState.SYNTHESIZING;
  const isComplete = loadingState === LoadingState.COMPLETE;

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon size={14} className="text-blue-400" />;
    if (mimeType.startsWith('video/')) return <Video size={14} className="text-purple-400" />;
    if (mimeType.startsWith('audio/')) return <FileAudio size={14} className="text-orange-400" />;
    return <Paperclip size={14} className="text-slate-400" />;
  };

  return (
    <div className="min-h-screen bg-brand-900 text-slate-200 selection:bg-brand-accent selection:text-brand-900 flex flex-col">
      
      {/* Header / Sticky Search */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${!isIdle ? 'bg-brand-900/80 backdrop-blur-lg border-b border-slate-800 shadow-xl' : 'bg-transparent pt-20'}`}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className={`flex flex-col items-center transition-all duration-500 ${isIdle ? 'gap-8' : 'flex-row gap-6 justify-between'}`}>
            
            {/* Logo */}
            <div className={`flex items-center gap-3 ${isIdle ? 'scale-150 mb-4' : 'scale-100'}`}>
               <div className="relative">
                 <div className="absolute inset-0 bg-brand-accent blur-lg opacity-20 rounded-full animate-pulse-fast"></div>
                 <Sparkles className="w-8 h-8 text-brand-accent relative z-10" />
               </div>
               <h1 className="font-bold text-2xl tracking-tighter text-white">
                 Deep<span className="text-brand-accent">Sight</span>
               </h1>
            </div>

            {/* Search Container */}
            <div className={`relative w-full transition-all duration-500 flex flex-col gap-2 ${isIdle ? 'max-w-2xl' : 'max-w-lg'}`}>
              
              {/* File Previews */}
              {selectedFiles.length > 0 && (
                <div className="flex gap-2 overflow-x-auto py-1 px-1 custom-scrollbar">
                  {selectedFiles.map((item, index) => (
                    <div key={index} className="relative group shrink-0">
                      <div className="h-16 w-16 rounded-lg border border-slate-700 bg-slate-800 flex items-center justify-center overflow-hidden">
                        {item.file.type.startsWith('image/') ? (
                          <img src={item.preview} alt="preview" className="h-full w-full object-cover" />
                        ) : (
                          getFileIcon(item.file.type)
                        )}
                      </div>
                      <button 
                        onClick={() => removeFile(index)}
                        className="absolute -top-2 -right-2 bg-slate-700 hover:bg-red-500 text-white rounded-full p-0.5 shadow-lg border border-slate-600 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSearch} className="relative w-full">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-accent to-brand-glow rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                  <div className="relative flex items-center bg-slate-900 rounded-xl border border-slate-700 focus-within:border-brand-accent/50 overflow-hidden shadow-2xl">
                    
                    {/* Attach Button */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ml-3 p-2 text-slate-400 hover:text-brand-accent hover:bg-slate-800 rounded-lg transition-colors"
                      title="上传图片、音频或视频"
                      disabled={isLoading}
                    >
                      <Paperclip size={20} />
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      className="hidden" 
                      multiple 
                      accept="image/*,audio/*,video/*"
                    />

                    <Search className="ml-2 text-slate-500" size={20} />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={selectedFiles.length > 0 ? "添加描述（可选）..." : "输入新术语、产品、趋势或上传图片..."}
                      className="w-full bg-transparent border-none focus:ring-0 text-white placeholder-slate-500 py-4 px-3 text-lg"
                      disabled={isLoading}
                    />
                    <button 
                      type="submit"
                      disabled={isLoading || (!query.trim() && selectedFiles.length === 0)}
                      className="mr-2 px-6 py-2 bg-brand-accent/10 hover:bg-brand-accent/20 text-brand-accent font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={20} /> : '深度洞察'}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Right Action Area (Replaces Spacer) */}
            {!isIdle ? (
              <div className="hidden md:flex w-32 justify-end items-center">
                {isComplete && result && (
                  <button
                    onClick={handleDownloadMarkdown}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/50 hover:bg-brand-accent/20 border border-slate-700 hover:border-brand-accent/50 text-slate-400 hover:text-brand-accent transition-all group"
                    title="下载为 Markdown"
                  >
                    <Download size={18} className="group-hover:-translate-y-0.5 transition-transform" />
                    <span className="text-sm font-medium">MD</span>
                  </button>
                )}
              </div>
            ) : (
               <div className="hidden md:block w-32"></div>
            )}
          </div>
          
          {/* Tagline (Only on Idle) */}
          {isIdle && (
            <div className="text-center mt-6 animate-[fadeIn_1s_ease-out]">
              <p className="text-slate-400 text-lg">
                面向现代网络的 <span className="text-slate-200 font-medium">全网新事物深度洞察引擎</span>
              </p>
              <p className="text-slate-500 text-sm mt-2">
                支持文本、图片、音频及视频的多模态输入分析
              </p>
              <div className="flex gap-3 justify-center mt-6 flex-wrap">
                {["Claude 3.7", "React Server Components", "DeepSeek", "Cursor Editor"].map((term) => (
                  <button 
                    key={term}
                    onClick={() => { setQuery(term); }}
                    className="px-3 py-1.5 rounded-full border border-slate-700 bg-slate-800/50 hover:bg-slate-700 hover:border-brand-accent/30 text-xs text-slate-400 transition-all"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow px-4 py-8">
        
        {/* Loading State Display */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center mt-20 space-y-6 animate-[fadeIn_0.5s_ease-out]">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-slate-800 border-t-brand-accent rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 bg-brand-accent/20 rounded-full animate-pulse"></div>
              </div>
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-xl font-medium text-white">
                {loadingState === LoadingState.SEARCHING ? '正在扫描全网数据...' : '正在生成智能综述...'}
              </h2>
              <p className="text-slate-500 text-sm">
                {loadingState === LoadingState.SEARCHING ? '正在接入通用网页、社交媒体及技术社区数据源' : '利用 AI 结构化整理优缺点与核心观点'}
              </p>
            </div>
          </div>
        )}

        {/* Error Display */}
        {loadingState === LoadingState.ERROR && (
          <div className="max-w-2xl mx-auto mt-10 p-6 bg-red-500/10 border border-red-500/20 rounded-xl text-center">
             <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/20 mb-4">
                <span className="text-2xl">⚠️</span>
             </div>
             <h3 className="text-xl text-red-200 font-semibold mb-2">分析失败</h3>
             <p className="text-red-300/80">{error}</p>
             <button 
                onClick={() => handleSearch()}
                className="mt-6 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg transition-colors"
             >
               重试
             </button>
          </div>
        )}

        {/* Results */}
        {loadingState === LoadingState.COMPLETE && result && (
          <ResultsDashboard result={result} />
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} DeepSight 引擎 | 由 Google Gemini 驱动</p>
        </div>
      </footer>
    </div>
  );
};

export default App;