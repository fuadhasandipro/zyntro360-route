'use client';

import { OptimizedRoute, formatDistance, formatDuration, LocationPoint } from '../utils/routeOptimizer';

interface RouteDrawerProps {
  route: OptimizedRoute | null;
  isOpen: boolean;
  onClose: () => void;
  startingLocation: LocationPoint;
  visitedIds: Set<string>;
  onToggleVisited: (id: string) => void;
}

export default function RouteDrawer({ route, isOpen, onClose, startingLocation, visitedIds, onToggleVisited }: RouteDrawerProps) {
  if (!isOpen || !route || route.stops.length === 0) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 999,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Drawer */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          maxWidth: 640,
          margin: '0 auto',
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--border-accent)',
          borderRadius: '20px 20px 0 0',
          zIndex: 1000,
          maxHeight: '85vh',
          overflowY: 'auto',
          animation: 'fadeInUp 0.35s ease',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.6), 0 -2px 0 var(--accent-primary)',
        }}
      >
        {/* Handle */}
        <div
          style={{
            width: 40,
            height: 4,
            background: 'var(--border-accent)',
            borderRadius: 2,
            margin: '14px auto 0',
          }}
        />

        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                fontSize: 17,
                color: 'var(--text-primary)',
                marginBottom: 3,
              }}
            >
              🗺️ ভিজিট রুট প্ল্যান
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              মোট {route.stops.length}টি মিল • {formatDistance(route.totalDistance)} • আনুমানিক{' '}
              {formatDuration(route.estimatedTime)}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 8,
              color: 'var(--text-dim)',
              fontSize: 18,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Stats Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          {[
            { icon: '🏭', label: 'মিলের সংখ্যা', value: `${route.stops.length}টি` },
            { icon: '📏', label: 'মোট দূরত্ব', value: formatDistance(route.totalDistance) },
            { icon: '⏱️', label: 'সম্ভাব্য সময়', value: formatDuration(route.estimatedTime) },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: 'rgba(52,211,103,0.06)',
                border: '1px solid var(--border-color)',
                borderRadius: 12,
                padding: '12px 10px',
                textAlign: 'center',
              }}
            >
              <p style={{ fontSize: 20, marginBottom: 5 }}>{s.icon}</p>
              <p
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontWeight: 700,
                  fontSize: 15,
                  color: 'var(--accent-primary)',
                }}
              >
                {s.value}
              </p>
              <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3 }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Itinerary */}
        <div style={{ padding: '16px 20px' }}>
          <p
            style={{
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 700,
              fontSize: 11,
              color: 'var(--text-dim)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: 14,
            }}
          >
            ভিজিটের ক্রম
          </p>

          {/* Start */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 4 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg,#22c55e,#15803d)',
                  border: '2px solid #4ade80',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  flexShrink: 0,
                  boxShadow: '0 0 14px rgba(52,211,103,0.3)',
                }}
              >
                📍
              </div>
              <div
                style={{
                  width: 2,
                  flex: 1,
                  minHeight: 20,
                  background: 'var(--border-accent)',
                  margin: '4px 0',
                  borderRadius: 1,
                }}
              />
            </div>
            <div style={{ paddingTop: 6, paddingBottom: 14 }}>
              <p
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontWeight: 700,
                  fontSize: 13,
                  color: 'var(--accent-primary)',
                }}
              >
                {startingLocation.name}
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-dim)' }}>শুরুর স্থান</p>
            </div>
          </div>

          {/* Stops */}
          {route.stops.map((stop, idx) => {
            const isLast = idx === route.stops.length - 1;
            const isVisited = visitedIds.has(stop.mill.id);
            return (
              <div key={stop.mill.id} style={{ display: 'flex', gap: 12, marginBottom: 4, opacity: isVisited ? 0.6 : 1 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: 'var(--bg-card)',
                      border: '2px solid var(--accent-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'Poppins, sans-serif',
                      fontWeight: 800,
                      fontSize: 13,
                      color: 'var(--accent-primary)',
                      flexShrink: 0,
                    }}
                  >
                    {isVisited ? '✓' : stop.order}
                  </div>
                  {!isLast && (
                    <div
                      style={{
                        width: 2,
                        flex: 1,
                        minHeight: 20,
                        background: 'var(--border-color)',
                        margin: '4px 0',
                        borderRadius: 1,
                      }}
                    />
                  )}
                </div>
                <div style={{ paddingTop: 4, paddingBottom: isLast ? 8 : 16, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <p
                      style={{
                        fontFamily: 'Poppins, sans-serif',
                        fontWeight: 700,
                        fontSize: 13,
                        color: 'var(--text-primary)',
                        marginBottom: 2,
                        textDecoration: isVisited ? 'line-through' : 'none',
                      }}
                    >
                      {stop.mill.name}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleVisited(stop.mill.id);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0 0 0 5px',
                        fontSize: 16,
                        opacity: isVisited ? 1 : 0.4,
                        transition: 'opacity 0.2s',
                        filter: isVisited ? 'none' : 'grayscale(100%)',
                      }}
                    >
                      ✅
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 5 }}>
                    👤 {stop.mill.owner || 'অজানা'} • {stop.mill.area}
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 10.5,
                        color: 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      📏 পূর্ববর্তী থেকে {formatDistance(stop.distanceFromPrev)}
                    </span>
                    <span
                      style={{
                        fontSize: 10.5,
                        color: 'var(--text-dim)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      🛣️ মোট {formatDistance(stop.cumulativeDistance)}
                    </span>
                  </div>
                  {stop.mill.notes && (
                    <p
                      style={{
                        fontSize: 10.5,
                        color: '#86efac',
                        marginTop: 5,
                        padding: '4px 8px',
                        background: 'rgba(52,211,103,0.07)',
                        borderRadius: 6,
                        borderLeft: '2px solid var(--accent-secondary)',
                        fontStyle: 'italic',
                      }}
                    >
                      💡 {stop.mill.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* Return */}
          <div style={{ display: 'flex', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'rgba(52,211,103,0.1)',
                border: '2px dashed var(--border-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                flexShrink: 0,
              }}
            >
              🏠
            </div>
            <div style={{ paddingTop: 6 }}>
              <p
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontWeight: 600,
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                {startingLocation.name}
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-dim)' }}>ফিরে আসুন</p>
            </div>
          </div>
        </div>

        {/* Share / Print Note */}
        <div
          style={{
            margin: '0 20px 20px',
            padding: '12px 16px',
            background: 'rgba(52,211,103,0.05)',
            border: '1px dashed var(--border-accent)',
            borderRadius: 10,
          }}
        >
          <p style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'center', lineHeight: 1.6 }}>
            💼 এই রুটটি আপনার{' '}
            <strong style={{ color: 'var(--accent-primary)' }}>ChaalKhata</strong> পিচিং ট্যুরের
            জন্য অপ্টিমাইজ করা হয়েছে। প্রতিটি মিলে গড়ে ২০ মিনিট সময় ধরা হয়েছে।
          </p>
        </div>
      </div>
    </>
  );
}
