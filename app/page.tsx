'use client';

import dynamic from 'next/dynamic';
import { useState, useCallback, useEffect } from 'react';
import { RiceMill, DEFAULT_STARTING_LOCATION, INITIAL_MILLS } from './data/mills';
import { optimizeRoute, autoSelectMills, OptimizedRoute, LocationPoint } from './utils/routeOptimizer';
import SidePanel from './components/SidePanel';
import RouteDrawer from './components/RouteDrawer';
import { OpenLocationCode } from 'open-location-code';

const MapView = dynamic(() => import('./components/MapView'), { ssr: false });

export default function RoutePlannerPage() {
  const [mills, setMills] = useState<RiceMill[]>(INITIAL_MILLS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visitedIds, setVisitedIds] = useState<Set<string>>(new Set());
  const [optimizedRoute, setOptimizedRoute] = useState<OptimizedRoute | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [hasOptimized, setHasOptimized] = useState(false);
  
  const [startingLocation, setStartingLocation] = useState<LocationPoint>(DEFAULT_STARTING_LOCATION);
  const [isAddMillModalOpen, setIsAddMillModalOpen] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ck_mills');
      if (saved && saved !== '[]') {
        setMills(JSON.parse(saved));
      } else {
        setMills(INITIAL_MILLS);
        localStorage.setItem('ck_mills', JSON.stringify(INITIAL_MILLS));
      }

      const savedVisited = localStorage.getItem('ck_visited_mills');
      if (savedVisited) {
        setVisitedIds(new Set(JSON.parse(savedVisited)));
      }
    } catch (e) {
      console.error('Failed to load data from storage', e);
    }

    // Get real location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setStartingLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            name: "আমার বর্তমান অবস্থান",
            address: "Live Location",
          });
        },
        (error) => {
          console.warn("Geolocation failed or denied. Using default Ishwarganj location.", error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, []);

  // Save mills to local storage when changed
  useEffect(() => {
    localStorage.setItem('ck_mills', JSON.stringify(mills));
  }, [mills]);

  // Save visited to local storage when changed
  useEffect(() => {
    localStorage.setItem('ck_visited_mills', JSON.stringify(Array.from(visitedIds)));
  }, [visitedIds]);

  const handleToggleMill = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setHasOptimized(false);
    setOptimizedRoute(null);
  }, []);

  const handleToggleVisited = useCallback((id: string) => {
    setVisitedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleAutoSelect = useCallback(() => {
    const ids = autoSelectMills(mills, 10);
    setSelectedIds(new Set(ids));
    setHasOptimized(false);
    setOptimizedRoute(null);
  }, [mills]);

  const handleClearAll = useCallback(() => {
    setSelectedIds(new Set());
    setOptimizedRoute(null);
    setHasOptimized(false);
    setDrawerOpen(false);
  }, []);

  const handleOptimize = useCallback(() => {
    if (selectedIds.size === 0) return;
    const selected = mills.filter((m) => selectedIds.has(m.id));
    const route = optimizeRoute(selected, startingLocation);
    setOptimizedRoute(route);
    setHasOptimized(true);
    setDrawerOpen(true);
  }, [selectedIds, mills, startingLocation]);

  useEffect(() => {
    if (hasOptimized && selectedIds.size > 0) {
      const selected = mills.filter((m) => selectedIds.has(m.id));
      const route = optimizeRoute(selected, startingLocation);
      setOptimizedRoute(route);
    }
  }, [selectedIds, hasOptimized, mills, startingLocation]);

  // Add Mill Form State
  const [newMillName, setNewMillName] = useState('');
  const [newMillLocation, setNewMillLocation] = useState('');
  const [newMillPriority, setNewMillPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [newMillType, setNewMillType] = useState<'auto' | 'semi-auto' | 'manual'>('auto');

  const handleAddMill = () => {
    let lat: number, lng: number;
    let locStr = newMillLocation.trim();

    // Try parsing as Lat, Lng
    if (locStr.includes(',')) {
      const parts = locStr.split(',');
      lat = parseFloat(parts[0]);
      lng = parseFloat(parts[1]);
      if (isNaN(lat) || isNaN(lng)) {
        alert('অক্ষাংশ ও দ্রাঘিমাংশ সঠিক নয়। (Lat, Lng) ফরম্যাট ব্যবহার করুন।');
        return;
      }
    } else {
      // Try decoding as Plus Code
      try {
        const decoded = OpenLocationCode.decode(locStr);
        lat = decoded.latitudeCenter;
        lng = decoded.longitudeCenter;
      } catch (e) {
        // Might be a short code without a full prefix, requires reference
        try {
          const recovered = OpenLocationCode.recoverNearest(locStr, startingLocation.lat, startingLocation.lng);
          const decoded = OpenLocationCode.decode(recovered);
          lat = decoded.latitudeCenter;
          lng = decoded.longitudeCenter;
        } catch (err) {
           alert('লোকেশন কোড (Plus Code) সঠিক নয় বা চেনা যাচ্ছে না।');
           return;
        }
      }
    }

    const newMill: RiceMill = {
      id: 'RM_' + Date.now().toString(),
      name: newMillName || 'নতুন মিল',
      owner: '',
      address: 'ম্যানুয়াল এন্ট্রি',
      area: 'অজানা',
      lat,
      lng,
      type: newMillType,
      priority: newMillPriority,
    };

    setMills((prev) => [...prev, newMill]);
    setIsAddMillModalOpen(false);
    setNewMillName('');
    setNewMillLocation('');
  };

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative',
        background: 'var(--bg-primary)',
      }}
    >
      {/* ── Desktop Sidebar ── */}
      <div
        style={{
          width: 320,
          height: '100%',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
        className="hidden-mobile"
        id="desktop-sidebar"
      >
        <SidePanel
          mills={mills}
          selectedIds={selectedIds}
          visitedIds={visitedIds}
          optimizedRoute={optimizedRoute}
          onToggleMill={handleToggleMill}
          onToggleVisited={handleToggleVisited}
          onAutoSelect={handleAutoSelect}
          onClearAll={handleClearAll}
          onOptimize={handleOptimize}
          filterPriority={filterPriority}
          onFilterChange={setFilterPriority}
          startingLocation={startingLocation}
          onAddMillClick={() => setIsAddMillModalOpen(true)}
        />
      </div>

      {/* ── Map Area ── */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <MapView
          mills={mills}
          selectedIds={selectedIds}
          visitedIds={visitedIds}
          optimizedRoute={optimizedRoute}
          onToggleMill={handleToggleMill}
          startingLocation={startingLocation}
        />

        {/* Top HUD bar */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: '14px',
            right: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 800,
            pointerEvents: 'none',
          }}
        >
          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="hidden-desktop"
            style={{
              width: 44,
              height: 44,
              background: 'var(--bg-glass)',
              backdropFilter: 'blur(12px)',
              border: '1px solid var(--border-accent)',
              borderRadius: 12,
              color: 'var(--accent-primary)',
              fontSize: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              pointerEvents: 'auto',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            ☰
          </button>

          <div
            style={{
              background: 'var(--bg-glass)',
              backdropFilter: 'blur(12px)',
              border: '1px solid var(--border-accent)',
              borderRadius: 14,
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: 'var(--shadow-card)',
              pointerEvents: 'auto',
            }}
          >
            <span style={{ fontSize: 16 }}>🌾</span>
            <span
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                fontSize: 14,
                color: 'var(--accent-primary)',
                letterSpacing: '-0.2px',
              }}
            >
              ChaalKhata
            </span>
            <div
              style={{
                width: 1,
                height: 16,
                background: 'var(--border-color)',
                margin: '0 2px',
              }}
            />
            <span
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                fontWeight: 600,
              }}
              className="hidden-mobile"
            >
              রুট প্ল্যানার
            </span>
            {selectedIds.size > 0 && (
              <span
                style={{
                  background: 'var(--accent-primary)',
                  color: '#0d1a12',
                  borderRadius: 20,
                  padding: '2px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {selectedIds.size}টি
              </span>
            )}
          </div>

          <div className="hidden-desktop" style={{ width: 44 }} />
        </div>

        {/* Mobile bottom bar */}
        <div
          id="mobile-bottom-bar"
          className="visible-mobile"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'var(--bg-glass)',
            backdropFilter: 'blur(12px)',
            borderTop: '1px solid var(--border-color)',
            padding: '12px 16px 24px',
            display: 'none',
            gap: 8,
            zIndex: 800,
            boxShadow: '0 -4px 20px rgba(0,0,0,0.3)',
          }}
        >
          <button
            onClick={() => setMobileSidebarOpen(true)}
            style={{
              flex: 1,
              padding: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              borderRadius: 12,
              color: 'var(--text-primary)',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            🏭 মিল লিস্ট
          </button>
          
          {selectedIds.size > 0 && (
            <button
              onClick={() => {
                handleOptimize();
                setDrawerOpen(true);
              }}
              style={{
                flex: 2,
                padding: '12px',
                background: 'linear-gradient(135deg, #22c55e, #15803d)',
                border: 'none',
                borderRadius: 12,
                color: '#fff',
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              🗺️ রুট ({selectedIds.size}টি)
            </button>
          )}
        </div>

        {/* View Route FAB */}
        {optimizedRoute && optimizedRoute.stops.length > 0 && (
          <button
            id="btn-view-route"
            onClick={() => setDrawerOpen(true)}
            style={{
              position: 'absolute',
              bottom: 24,
              right: 20,
              padding: '12px 20px',
              background: 'linear-gradient(135deg, #16a34a, #15803d)',
              border: 'none',
              borderRadius: 14,
              color: '#fff',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
              zIndex: 800,
              boxShadow: '0 4px 20px rgba(22,163,74,0.5), 0 0 0 3px rgba(52,211,103,0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              animation: 'pulse-glow 2s infinite',
              transition: 'all 0.2s',
            }}
          >
            📋 রুট দেখুন
            <span
              style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: 20,
                padding: '1px 8px',
                fontSize: 12,
              }}
            >
              {optimizedRoute.stops.length}টি স্টপ
            </span>
          </button>
        )}
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <>
          <div
            onClick={() => setMobileSidebarOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              zIndex: 1100,
              animation: 'fadeIn 0.2s ease',
              backdropFilter: 'blur(4px)',
            }}
          />
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '85%',
              maxWidth: 320,
              height: '100%',
              zIndex: 1200,
              animation: 'fadeInLeft 0.3s ease',
              boxShadow: '8px 0 40px rgba(0,0,0,0.5)',
            }}
          >
            <SidePanel
              mills={mills}
              selectedIds={selectedIds}
              visitedIds={visitedIds}
              optimizedRoute={optimizedRoute}
              onToggleMill={handleToggleMill}
              onToggleVisited={handleToggleVisited}
              onAutoSelect={handleAutoSelect}
              onClearAll={handleClearAll}
              onOptimize={() => {
                handleOptimize();
                setMobileSidebarOpen(false);
              }}
              filterPriority={filterPriority}
              onFilterChange={setFilterPriority}
              startingLocation={startingLocation}
              onAddMillClick={() => {
                 setMobileSidebarOpen(false);
                 setIsAddMillModalOpen(true);
              }}
              onClose={() => setMobileSidebarOpen(false)}
            />
          </div>
        </>
      )}

      {/* Add Mill Modal */}
      {isAddMillModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={() => setIsAddMillModalOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }} />
          <div style={{ position: 'relative', width: '90%', maxWidth: 400, background: 'var(--bg-card)', border: '1px solid var(--border-accent)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-card)' }}>
             <h3 style={{ fontFamily: 'Poppins, sans-serif', color: 'var(--accent-primary)', fontSize: 18, marginBottom: 16 }}>নতুন মিল যোগ করুন</h3>
             
             <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>মিলের নাম</span>
                <input 
                   type="text" 
                   value={newMillName}
                   onChange={e => setNewMillName(e.target.value)}
                   style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white', fontFamily: 'Poppins, sans-serif' }}
                   placeholder="যেমন: রহিম অটো রাইস মিল"
                />
             </label>

             <label style={{ display: 'block', marginBottom: 16 }}>
                <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>লোকেশন (Plus Code বা Lat,Lng)</span>
                <input 
                   type="text" 
                   value={newMillLocation}
                   onChange={e => setNewMillLocation(e.target.value)}
                   style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white', fontFamily: 'Poppins, sans-serif' }}
                   placeholder="যেমন: PJ24+W54 বা 24.68, 90.59"
                />
             </label>

             <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                <label style={{ flex: 1 }}>
                   <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>অগ্রাধিকার</span>
                   <select 
                      value={newMillPriority}
                      onChange={e => setNewMillPriority(e.target.value as any)}
                      style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                      <option value="high">উচ্চ</option>
                      <option value="medium">মধ্যম</option>
                      <option value="low">কম</option>
                   </select>
                </label>
                <label style={{ flex: 1 }}>
                   <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ধরন</span>
                   <select 
                      value={newMillType}
                      onChange={e => setNewMillType(e.target.value as any)}
                      style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                      <option value="auto">অটো মিল</option>
                      <option value="semi-auto">সেমি-অটো</option>
                      <option value="manual">ম্যানুয়াল</option>
                   </select>
                </label>
             </div>

             <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button onClick={() => setIsAddMillModalOpen(false)} style={{ padding: '10px 16px', background: 'transparent', color: 'var(--text-dim)', border: 'none', borderRadius: 8, cursor: 'pointer' }}>বাতিল</button>
                <button onClick={handleAddMill} style={{ padding: '10px 20px', background: 'var(--accent-primary)', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: 8, cursor: 'pointer' }}>যোগ করুন</button>
             </div>
          </div>
        </div>
      )}

      {/* Route Drawer */}
      <RouteDrawer
        route={optimizedRoute}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        startingLocation={startingLocation}
        visitedIds={visitedIds}
        onToggleVisited={handleToggleVisited}
      />

      {/* Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: 80,
          left: 330,
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--border-color)',
          borderRadius: 12,
          padding: '10px 14px',
          zIndex: 700,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
        id="map-legend"
        className="hidden-mobile"
      >
        <p
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            fontSize: 10,
            color: 'var(--text-dim)',
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            marginBottom: 3,
          }}
        >
          লেজেন্ড
        </p>
        {[
          { color: '#34d367', label: 'উচ্চ অগ্রাধিকার' },
          { color: '#fbbf24', label: 'মধ্যম অগ্রাধিকার' },
          { color: '#94a3b8', label: 'কম অগ্রাধিকার' },
        ].map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: item.color,
                flexShrink: 0,
              }}
            />
            <p style={{ fontSize: 10.5, color: 'var(--text-dim)' }}>{item.label}</p>
          </div>
        ))}
        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 4, paddingTop: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width: 24,
                height: 3,
                background: 'var(--accent-primary)',
                borderRadius: 2,
                backgroundImage:
                  'repeating-linear-gradient(90deg, #34d367 0px, #34d367 8px, transparent 8px, transparent 14px)',
                flexShrink: 0,
              }}
            />
            <p style={{ fontSize: 10.5, color: 'var(--text-dim)' }}>অপ্টিমাইজড রুট</p>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #desktop-sidebar { display: none !important; }
          #mobile-bottom-bar { display: flex !important; }
          #btn-view-route { bottom: 80px; right: 14px; }
        }
        .hidden-mobile {
          display: flex;
        }
        @media (max-width: 768px) {
          .hidden-mobile { display: none; }
        }
      `}</style>
    </div>
  );
}
