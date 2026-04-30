'use client';

import { RiceMill } from '../data/mills';
import { OptimizedRoute, formatDistance, formatDuration, LocationPoint } from '../utils/routeOptimizer';

interface SidePanelProps {
  mills: RiceMill[];
  selectedIds: Set<string>;
  visitedIds: Set<string>;
  optimizedRoute: OptimizedRoute | null;
  onToggleMill: (id: string) => void;
  onToggleVisited: (id: string) => void;
  onAutoSelect: () => void;
  onClearAll: () => void;
  onOptimize: () => void;
  filterPriority: 'all' | 'high' | 'medium' | 'low';
  onFilterChange: (f: 'all' | 'high' | 'medium' | 'low') => void;
  startingLocation: LocationPoint;
  onAddMillClick: () => void;
  onClose?: () => void;
  onDeleteMill: (id: string) => void;
  onEditMill: (mill: RiceMill) => void;
}

const priorityColor: Record<string, string> = {
  high: '#34d367',
  medium: '#fbbf24',
  low: '#94a3b8',
};

const priorityBg: Record<string, string> = {
  high: 'rgba(52,211,103,0.12)',
  medium: 'rgba(251,191,36,0.12)',
  low: 'rgba(148,163,184,0.10)',
};

const priorityLabel: Record<string, string> = {
  high: 'উচ্চ',
  medium: 'মধ্যম',
  low: 'কম',
};

const typeLabel: Record<string, string> = {
  auto: 'অটো',
  'semi-auto': 'সেমি-অটো',
  manual: 'ম্যানুয়াল',
};

export default function SidePanel({
  mills,
  selectedIds,
  visitedIds,
  optimizedRoute,
  onToggleMill,
  onToggleVisited,
  onAutoSelect,
  onClearAll,
  onOptimize,
  filterPriority,
  onFilterChange,
  startingLocation,
  onAddMillClick,
  onClose,
  onDeleteMill,
  onEditMill,
}: SidePanelProps) {
  const filteredMills =
    filterPriority === 'all' ? mills : mills.filter((m) => m.priority === filterPriority);

  const selectedCount = selectedIds.size;

  return (
    <aside
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-color)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '20px 20px 16px',
          borderBottom: '1px solid var(--border-color)',
          background: 'var(--bg-card)',
          flexShrink: 0,
          position: 'relative',
        }}
      >
        {onClose && (
          <button
            onClick={onClose}
            className="hidden-desktop"
            style={{
              position: 'absolute',
              top: 15,
              right: 15,
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-dim)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 10,
            }}
          >
            ✕
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span style={{ fontSize: 26 }}>🌾</span>
          <div>
            <h1
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 800,
                fontSize: 18,
                color: 'var(--accent-primary)',
                lineHeight: 1.2,
                letterSpacing: '-0.3px',
              }}
            >
              ChaalKhata
            </h1>
            <p style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 500 }}>
              রাইস মিল রুট প্ল্যানার
            </p>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
            background: 'rgba(52,211,103,0.07)',
            border: '1px solid var(--border-color)',
            borderRadius: 8,
            marginTop: 12,
          }}
        >
          <span style={{ fontSize: 13 }}>📍</span>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 11, color: 'var(--accent-primary)', fontWeight: 600 }}>শুরুর স্থান</p>
            <p style={{ fontSize: 11, color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {startingLocation.name}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-color)',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <button
          onClick={onAddMillClick}
          style={{
            width: '100%',
            padding: '9px',
            background: 'var(--bg-card)',
            border: '1px dashed var(--accent-primary)',
            borderRadius: 9,
            color: 'var(--accent-primary)',
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 600,
            fontSize: 12,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-card-hover)')
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-card)')
          }
        >
          ➕ নতুন মিল যোগ করুন
        </button>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            id="btn-auto-select"
            onClick={onAutoSelect}
            style={{
              flex: 1,
              padding: '9px 10px',
              background: 'linear-gradient(135deg, #16a34a, #15803d)',
              border: 'none',
              borderRadius: 9,
              color: '#fff',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(22,163,74,0.3)',
            }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)')
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)')
            }
          >
            ✨ স্মার্ট সিলেক্ট
          </button>
          <button
            id="btn-clear-all"
            onClick={onClearAll}
            style={{
              padding: '9px 14px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 9,
              color: '#f87171',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.2)')
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)')
            }
          >
            ✕ মুছুন
          </button>
        </div>

        <button
          id="btn-optimize-route"
          onClick={onOptimize}
          disabled={selectedCount === 0}
          style={{
            width: '100%',
            padding: '10px',
            background:
              selectedCount > 0
                ? 'linear-gradient(135deg, rgba(52,211,103,0.2), rgba(16,185,129,0.15))'
                : 'rgba(255,255,255,0.03)',
            border: `1px solid ${selectedCount > 0 ? 'var(--accent-primary)' : 'var(--border-color)'}`,
            borderRadius: 9,
            color: selectedCount > 0 ? 'var(--accent-primary)' : 'var(--text-dim)',
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            fontSize: 13,
            cursor: selectedCount > 0 ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          🗺️ রুট অপ্টিমাইজ করুন
          {selectedCount > 0 && (
            <span
              style={{
                background: 'var(--accent-primary)',
                color: '#0d1a12',
                borderRadius: 20,
                padding: '1px 8px',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {selectedCount}টি মিল
            </span>
          )}
        </button>
      </div>

      {/* Route Summary */}
      {optimizedRoute && optimizedRoute.stops.length > 0 && (
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-color)',
            flexShrink: 0,
            background: 'rgba(52,211,103,0.05)',
            animation: 'fadeInUp 0.4s ease',
          }}
        >
          <p
            style={{
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 700,
              fontSize: 12,
              color: 'var(--accent-primary)',
              marginBottom: 10,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            📊 রুট সারসংক্ষেপ
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            {[
              { label: 'মিলের সংখ্যা', value: optimizedRoute.stops.length, icon: '🏭' },
              { label: 'মোট দূরত্ব', value: formatDistance(optimizedRoute.totalDistance), icon: '📏' },
              { label: 'সম্ভাব্য সময়', value: formatDuration(optimizedRoute.estimatedTime), icon: '⏱️' },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 10,
                  padding: '8px 6px',
                  textAlign: 'center',
                }}
              >
                <p style={{ fontSize: 16, marginBottom: 3 }}>{stat.icon}</p>
                <p
                  style={{
                    fontFamily: 'Poppins, sans-serif',
                    fontWeight: 700,
                    fontSize: 13,
                    color: 'var(--accent-primary)',
                  }}
                >
                  {stat.value}
                </p>
                <p style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 2, lineHeight: 1.3 }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid var(--border-color)',
          flexShrink: 0,
          display: 'flex',
          gap: 6,
        }}
      >
        {(['all', 'high', 'medium', 'low'] as const).map((f) => {
          const labels = { all: 'সব', high: 'উচ্চ', medium: 'মধ্যম', low: 'কম' };
          const isActive = filterPriority === f;
          return (
            <button
              key={f}
              onClick={() => onFilterChange(f)}
              style={{
                flex: 1,
                padding: '5px 4px',
                background: isActive
                  ? f === 'all'
                    ? 'rgba(52,211,103,0.2)'
                    : `${priorityBg[f]}`
                  : 'transparent',
                border: `1px solid ${isActive ? (f === 'all' ? 'var(--accent-primary)' : priorityColor[f]) : 'var(--border-color)'}`,
                borderRadius: 7,
                color: isActive
                  ? f === 'all'
                    ? 'var(--accent-primary)'
                    : priorityColor[f]
                  : 'var(--text-dim)',
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 600,
                fontSize: 10,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {labels[f]}
            </button>
          );
        })}
      </div>

      {/* Mills List */}
      <div
        id="mills-list"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        {filteredMills.map((mill) => {
          const isSelected = selectedIds.has(mill.id);
          const isVisited = visitedIds.has(mill.id);
          const routeStop = optimizedRoute?.stops.find((s) => s.mill.id === mill.id);

          return (
            <div
              key={mill.id}
              id={`mill-card-${mill.id}`}
              onClick={() => onToggleMill(mill.id)}
              style={{
                background: isSelected ? 'rgba(52,211,103,0.08)' : 'var(--bg-card)',
                border: `1.5px solid ${isSelected ? 'rgba(52,211,103,0.45)' : 'var(--border-color)'}`,
                borderRadius: 11,
                padding: '10px 12px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                position: 'relative',
                opacity: isVisited ? 0.6 : 1,
                animation: 'fadeInUp 0.3s ease',
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  (e.currentTarget as HTMLDivElement).style.background = 'var(--bg-card-hover)';
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-accent)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  (e.currentTarget as HTMLDivElement).style.background = 'var(--bg-card)';
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-color)';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                {/* Order badge */}
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: routeStop
                      ? 'var(--accent-primary)'
                      : isSelected
                      ? 'rgba(52,211,103,0.2)'
                      : 'rgba(255,255,255,0.05)',
                    border: `1.5px solid ${routeStop ? 'var(--accent-primary)' : isSelected ? 'rgba(52,211,103,0.4)' : 'var(--border-color)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                    color: routeStop ? '#0d1a12' : isSelected ? 'var(--accent-primary)' : 'var(--text-dim)',
                    fontFamily: 'Poppins, sans-serif',
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {routeStop ? routeStop.order : isSelected ? '✓' : '○'}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <p
                      style={{
                        fontFamily: 'Poppins, sans-serif',
                        fontWeight: 700,
                        fontSize: 12,
                        color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                        lineHeight: 1.4,
                        marginBottom: 2,
                        textDecoration: isVisited ? 'line-through' : 'none',
                      }}
                    >
                      {mill.name}
                    </p>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisited(mill.id);
                        }}
                        title={isVisited ? "ভিজিট বাতিল করুন" : "ভিজিট মার্ক করুন"}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0',
                          fontSize: 16,
                          opacity: isVisited ? 1 : 0.4,
                          transition: 'opacity 0.2s',
                          filter: isVisited ? 'none' : 'grayscale(100%)',
                        }}
                      >
                        ✅
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditMill(mill);
                        }}
                        title="এডিট করুন"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0',
                          fontSize: 14,
                          opacity: 0.4,
                          transition: 'opacity 0.2s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('আপনি কি নিশ্চিত যে আপনি এই মিলটি ডিলিট করতে চান?')) {
                            onDeleteMill(mill.id);
                          }
                        }}
                        title="ডিলিট করুন"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0',
                          fontSize: 14,
                          opacity: 0.4,
                          transition: 'opacity 0.2s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: 10.5, color: 'var(--text-dim)', marginBottom: 4 }}>
                    {mill.area}
                  </p>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: 20,
                        background: priorityBg[mill.priority],
                        color: priorityColor[mill.priority],
                        border: `1px solid ${priorityColor[mill.priority]}44`,
                      }}
                    >
                      {priorityLabel[mill.priority]}
                    </span>
                    <span
                      style={{
                        fontSize: 9.5,
                        padding: '2px 7px',
                        borderRadius: 20,
                        background: 'rgba(255,255,255,0.05)',
                        color: 'var(--text-dim)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      {typeLabel[mill.type]}
                    </span>
                    {mill.capacity && (
                      <span
                        style={{
                          fontSize: 9.5,
                          color: 'var(--text-dim)',
                        }}
                      >
                        ⚙️ {mill.capacity}
                      </span>
                    )}
                  </div>
                  {routeStop && (
                    <p
                      style={{
                        fontSize: 10,
                        color: 'var(--text-muted)',
                        marginTop: 4,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span>📏</span>
                      <span>পূর্ববর্তী থেকে {formatDistance(routeStop.distanceFromPrev)}</span>
                      <span style={{ color: 'var(--text-dim)' }}>•</span>
                      <span>মোট {formatDistance(routeStop.cumulativeDistance)}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-color)',
          flexShrink: 0,
          background: 'var(--bg-card)',
        }}
      >
        <p style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center' }}>
          {mills.length}টি মিল দেখানো হচ্ছে • {selectedCount}টি সিলেক্ট করা হয়েছে
        </p>
      </div>
    </aside>
  );
}
