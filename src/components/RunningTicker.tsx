import { Radio } from 'lucide-react';
import type { TickerItem } from '../types/wacana.ts';

interface RunningTickerProps {
  items: TickerItem[];
  onNavigate: (href: string) => void;
}

export function RunningTicker({ items, onNavigate }: RunningTickerProps) {
  if (!items.length) return null;

  const doubled = [...items, ...items];

  return (
    <section
      aria-label="Siaran terkini"
      className="border-b border-[#D0A64B]/20 bg-[#541344] text-[#FFFFFF]"
    >
      <div className="mx-auto flex h-9 sm:h-10 max-w-7xl items-center gap-2.5 sm:gap-4 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 border-r border-[#D0A64B]/25 pr-2.5 sm:pr-4">
          <span className="wacana-icon-glossy flex h-6 w-6 items-center justify-center rounded-md border text-[#D0A64B]">
            <Radio className="h-3.5 w-3.5 wacana-icon-shine" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#D0A64B] whitespace-nowrap">
            <span className="sm:hidden">Terkini</span>
            <span className="hidden sm:inline">Siaran Terkini</span>
          </span>
        </div>

        <div className="marquee-mask relative flex-1 overflow-hidden">
          <div className="animate-marquee items-center gap-8">
            {doubled.map((item, idx) => (
              <a
                key={`${item.id}-${idx}`}
                href={item.link || '#agenda'}
                onClick={(e) => {
                  if (item.link?.startsWith('#')) {
                    e.preventDefault();
                    onNavigate(item.link);
                  }
                }}
                className="group inline-flex items-center gap-2.5 text-xs text-[#FFFFFF]/90 transition-colors hover:text-[#D0A64B] whitespace-nowrap shrink-0"
              >
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D0A64B]">
                  {item.category}
                </span>
                <span aria-hidden="true" className="text-[#D0A64B]/45">
                  ·
                </span>
                <span className="group-hover:underline underline-offset-4">{item.text}</span>
                <span aria-hidden="true" className="ml-4 text-[#D0A64B]/55">
                  ◆
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
