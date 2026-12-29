import React, { useEffect, useRef, useState } from 'react';
import type { ShootingMode } from '../types/camera';
import { MODES } from '../lib/modes';

interface Props {
  current: ShootingMode;
  onChange: (mode: ShootingMode) => void;
}

export function ModeCarousel({ current, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [scrollStart, setScrollStart] = useState(0);
  const dragMoved = useRef(false);

  const handleDragStart = (clientX: number) => {
    dragMoved.current = false;
    setDragStart(clientX);
    setScrollStart(containerRef.current?.scrollLeft ?? 0);
  };

  const handleDragMove = (clientX: number) => {
    if (dragStart === null || !containerRef.current) return;
    const dx = clientX - dragStart;
    if (Math.abs(dx) > 5) dragMoved.current = true;
    containerRef.current.scrollLeft = scrollStart - dx;
  };

  const handleDragEnd = () => setDragStart(null);

  const handleMouseDown = (e: React.MouseEvent) => handleDragStart(e.clientX);
  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragStart === null) return;
    handleDragMove(e.clientX);
  };
  const handleTouchStart = (e: React.TouchEvent) => handleDragStart(e.touches[0].clientX);
  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragStart === null) return;
    // Prevent the page from scrolling while dragging the carousel horizontally.
    e.preventDefault();
    handleDragMove(e.touches[0].clientX);
  };

  const currentIdx = MODES.findIndex((m) => m.id === current);

  useEffect(() => {
    const active = buttonRefs.current[currentIdx];
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentIdx]);

  return (
    <div className="relative w-full bg-black/40 backdrop-blur-sm border-t border-white/10">
      {/* Mode indicator line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-yellow-400 rounded-full" />

      <div
        ref={containerRef}
        className="flex items-center gap-1 overflow-x-auto scrollbar-hide px-[calc(50%_-_60px)] py-2 cursor-grab active:cursor-grabbing select-none touch-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleDragEnd}
        onTouchCancel={handleDragEnd}
        style={{ scrollBehavior: dragStart === null ? 'smooth' : 'auto', WebkitOverflowScrolling: 'touch' }}
      >
        {MODES.map((mode, idx) => {
          const isActive = mode.id === current;
          const dist = Math.abs(idx - currentIdx);
          const opacity = dist === 0 ? 1 : dist === 1 ? 0.7 : 0.4;
          const scale = isActive ? 1 : 0.85;

          return (
            <button
              key={mode.id}
              ref={(el) => { buttonRefs.current[idx] = el; }}
              type="button"
              aria-label={`${mode.label} mode`}
              aria-pressed={isActive}
              onClick={() => { if (!dragMoved.current) onChange(mode.id); }}
              style={{ opacity, transform: `scale(${scale})`, transition: 'all 0.2s ease' }}
              className="flex flex-col items-center gap-0.5 min-w-[72px] py-1 rounded-xl"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl transition-all duration-200 ${
                  isActive ? 'shadow-lg shadow-current/30' : ''
                }`}
                style={{
                  background: isActive
                    ? `linear-gradient(135deg, ${mode.color}33, ${mode.color}11)`
                    : 'transparent',
                  border: isActive ? `1.5px solid ${mode.color}66` : '1.5px solid transparent',
                }}
              >
                {mode.icon}
              </div>
              <span
                className="text-[9px] font-bold tracking-widest"
                style={{ color: isActive ? mode.color : '#9ca3af' }}
              >
                {mode.label}
              </span>
              {isActive && (
                <div className="w-1 h-1 rounded-full" style={{ backgroundColor: mode.color }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
