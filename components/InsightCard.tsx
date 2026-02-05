import React from 'react';

interface InsightCardProps {
  title?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'highlight' | 'glass';
}

const InsightCard: React.FC<InsightCardProps> = ({ 
  title, 
  icon, 
  children, 
  className = "", 
  variant = 'default' 
}) => {
  const baseClasses = "rounded-xl border p-6 transition-all duration-300";
  
  const variants = {
    default: "bg-slate-800/50 border-slate-700 hover:border-slate-600 shadow-lg",
    highlight: "bg-brand-900/80 border-brand-accent/30 shadow-[0_0_15px_rgba(6,182,212,0.1)]",
    glass: "bg-white/5 border-white/10 backdrop-blur-sm"
  };

  return (
    <div className={`${baseClasses} ${variants[variant]} ${className}`}>
      {(title || icon) && (
        <div className="flex items-center gap-3 mb-4 text-slate-200">
          {icon && <span className="text-brand-accent">{icon}</span>}
          {title && <h3 className="font-semibold text-lg tracking-wide uppercase text-slate-300">{title}</h3>}
        </div>
      )}
      <div className="text-slate-300 leading-relaxed">
        {children}
      </div>
    </div>
  );
};

export default InsightCard;