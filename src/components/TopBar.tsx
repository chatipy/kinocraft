import { StudioTab } from '../types/studio';

interface TopBarProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: { id: StudioTab; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'templates', label: 'Templates' },
  { id: 'style-builder', label: 'Style Builder' },
  { id: 'library', label: 'Asset Library' },
  { id: 'sfx', label: 'SFX Deck' },
];

export function TopBar({ activeTab, onSelectTab, onOpenExport }: TopBarProps) {
  const isHome = activeTab === 'home';

  return (
    <header className="sticky top-0 z-40 h-14 bg-[#0D0F14]/95 backdrop-blur-md border-b border-[#1E232E] px-5 lg:px-7 flex items-center justify-between gap-8">
      {/* Zone 1: Single text element wordmark returning to Home */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className={`font-display text-lg font-bold tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm ${
          isHome ? 'text-amber-400' : 'text-[#F5F6F8] hover:text-amber-400'
        }`}
      >
        KinoCraft
      </button>

      {/* Zone 2: 5 clean single-line text navigation links */}
      <nav aria-label="Studio workspace navigation" className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm ${
                active ? 'text-[#F5F6F8]' : 'text-[#8C95A8] hover:text-[#E2E6EF]'
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-amber-500" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="shrink-0">
        {isHome ? (
          <button
            type="button"
            onClick={() => onSelectTab('studio')}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#090A0D] bg-amber-500 hover:bg-amber-400 active:bg-amber-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0F14]"
          >
            Open Studio
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenExport}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#090A0D] bg-amber-500 hover:bg-amber-400 active:bg-amber-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0F14]"
          >
            Export Video
          </button>
        )}
      </div>
    </header>
  );
}
