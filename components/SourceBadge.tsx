import React from 'react';
import { Globe, MessageCircle, Code, ExternalLink } from './Icons';
import { GroundingSource } from '../types';

const SourceBadge: React.FC<{ source: GroundingSource }> = ({ source }) => {
  const getIcon = () => {
    switch (source.sourceType) {
      case 'Social': return <MessageCircle size={14} className="text-pink-400" />;
      case 'Technical': return <Code size={14} className="text-green-400" />;
      default: return <Globe size={14} className="text-blue-400" />;
    }
  };

  const getBorderColor = () => {
    switch (source.sourceType) {
      case 'Social': return 'border-pink-500/20 hover:border-pink-500/50 bg-pink-500/5';
      case 'Technical': return 'border-green-500/20 hover:border-green-500/50 bg-green-500/5';
      default: return 'border-blue-500/20 hover:border-blue-500/50 bg-blue-500/5';
    }
  };

  return (
    <a 
      href={source.uri} 
      target="_blank" 
      rel="noopener noreferrer"
      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${getBorderColor()} text-slate-300 hover:text-white truncate max-w-full`}
    >
      <span className="shrink-0">{getIcon()}</span>
      <span className="truncate">{source.title}</span>
      <ExternalLink size={12} className="shrink-0 opacity-50" />
    </a>
  );
};

export default SourceBadge;