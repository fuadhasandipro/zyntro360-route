'use client';

import dynamic from 'next/dynamic';
import { useState, useCallback, useEffect } from 'react';
import { RiceMill, DEFAULT_STARTING_LOCATION } from './data/mills';
import { optimizeRoute, autoSelectMills, OptimizedRoute, LocationPoint } from './utils/routeOptimizer';
import SidePanel from './components/SidePanel';
import RouteDrawer from './components/RouteDrawer';
import { OpenLocationCode } from 'open-location-code';
import { millService } from './lib/millService';

const MapView = dynamic(() => import('./components/MapView'), { ssr: false });

export default function RoutePlannerPage() {
  const [mills, setMills] = useState<RiceMill[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visitedIds, setVisitedIds] = useState<Set<string>>(new Set());
  const [optimizedRoute, setOptimizedRoute] = useState<OptimizedRoute | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [hasOptimized, setHasOptimized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [startingLocation, setStartingLocation] = useState<LocationPoint>(DEFAULT_STARTING_LOCATION);
  const [mapCenter, setMapCenter] = useState<{lat: number, lng: number}>({ 
    lat: DEFAULT_STARTING_LOCATION.lat, 
    lng: DEFAULT_STARTING_LOCATION.lng 
  });
  const [isAddMillModalOpen, setIsAddMillModalOpen] = useState(false);

  // Fetch mills from Firebase
  const fetchMills = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await millService.getAllMills();
      setMills(data);
      
      // Sync visitedIds from the fetched mills
      const visited = new Set(data.filter(m => m.isVisited).map(m => m.id));
      setVisitedIds(visited);
    } catch (e) {
      console.error('Failed to fetch mills', e);
      alert('ডাটাবেস থেকে তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMills();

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
          console.warn("Geolocation failed or denied. Using default location.", error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, [fetchMills]);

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

  const handleToggleVisited = useCallback(async (id: string) => {
    // Find current state
    const mill = mills.find(m => m.id === id);
    if (!mill) return;

    const newVisitedState = !mill.isVisited;

    // Optimistic update
    setMills(prev => prev.map(m => m.id === id ? { ...m, isVisited: newVisitedState } : m));
    setVisitedIds(prev => {
      const next = new Set(prev);
      if (newVisitedState) next.add(id);
      else next.delete(id);
      return next;
    });

    try {
      await millService.toggleVisited(id, newVisitedState);
    } catch (e) {
      console.error('Failed to toggle visited state in Firebase', e);
      // Revert on error
      setMills(prev => prev.map(m => m.id === id ? { ...m, isVisited: !newVisitedState } : m));
      setVisitedIds(prev => {
        const next = new Set(prev);
        if (!newVisitedState) next.add(id);
        else next.delete(id);
        return next;
      });
      alert('ভিজিট স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  }, [mills]);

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
  const [newMillOwner, setNewMillOwner] = useState('');
  const [newMillPhone, setNewMillPhone] = useState('');
  const [newMillAddress, setNewMillAddress] = useState('');
  const [newMillArea, setNewMillArea] = useState('');
  const [newMillNotes, setNewMillNotes] = useState('');

  // Edit Mill State
  const [editingMill, setEditingMill] = useState<RiceMill | null>(null);


  const handleAddMill = async () => {
    let lat: number = 0;
    let lng: number = 0;
    let locStr = newMillLocation.trim();
    let plusCode: string | undefined = undefined;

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
      // Extract the plus code part (the one containing '+')
      const words = locStr.split(/\s+/);
      const codePart = words.find(w => w.includes('+')) || words[0];
      
      // Also extract area if there's text after the plus code (like "PJ65+C2 Ishwarganj")
      const extractedArea = locStr.includes(' ') ? locStr.split(/\s+/).slice(1).join(' ') : '';
      if (extractedArea && !newMillArea) {
        setNewMillArea(extractedArea);
      }

      const olc = new (OpenLocationCode as any)();
      
      // Try decoding as Plus Code
      try {
        const decoded = olc.decode(codePart);
        lat = decoded.latitudeCenter;
        lng = decoded.longitudeCenter;
        plusCode = codePart;
      } catch (e) {
        // Might be a short code without a full prefix, requires reference
        try {
          const recovered = olc.recoverNearest(codePart, mapCenter.lat, mapCenter.lng);
          const decoded = olc.decode(recovered);
          lat = decoded.latitudeCenter;
          lng = decoded.longitudeCenter;
          plusCode = recovered; // Use recovered full code for DB
        } catch (err: any) {
           alert(`লোকেশন কোড (Plus Code) সঠিক নয় বা চেনা যাচ্ছে না। এরর: ${err.message}`);
           return;
        }
      }
    }

    const newMillData: Omit<RiceMill, "id"> = {
      name: newMillName || 'নতুন মিল',
      owner: newMillOwner || '',
      phone: newMillPhone || '',
      address: newMillAddress || 'ম্যানুয়াল এন্ট্রি',
      area: (locStr.includes(' ') ? locStr.split(/\s+/).slice(1).join(' ') : '') || newMillArea || 'অজানা',
      lat,
      lng,
      plusCode,
      type: newMillType,
      priority: newMillPriority,
      notes: newMillNotes || '',
      isVisited: false
    };

    try {
      await millService.addMill(newMillData);
      await fetchMills(); // Refresh list
      setIsAddMillModalOpen(false);
      setNewMillName('');
      setNewMillLocation('');
      setNewMillOwner('');
      setNewMillPhone('');
      setNewMillAddress('');
      setNewMillArea('');
      setNewMillNotes('');
    } catch (e: any) {
      alert(e.message || 'মিল যোগ করতে সমস্যা হয়েছে।');
    }
  };

  const handleUpdateMill = async () => {
    if (!editingMill) return;

    try {
      await millService.updateMill(editingMill.id, editingMill);
      await fetchMills();
      setEditingMill(null);
    } catch (e) {
      console.error('Failed to update mill', e);
      alert('মিল আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  const handleDeleteMill = async (id: string) => {
    try {
      await millService.deleteMill(id);
      setMills(prev => prev.filter(m => m.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (e) {
      console.error('Failed to delete mill', e);
      alert('ডিলিট করতে সমস্যা হয়েছে।');
    }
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
          onDeleteMill={handleDeleteMill}
          onEditMill={setEditingMill}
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
          onDeleteMill={handleDeleteMill}
          onEditMill={setEditingMill}
          onMapMove={(lat, lng) => setMapCenter({ lat, lng })}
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
              onDeleteMill={handleDeleteMill}
              onEditMill={setEditingMill}
            />
          </div>
        </>
      )}

      {/* Add Mill Modal */}
      {isAddMillModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={() => setIsAddMillModalOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }} />
          <div style={{ position: 'relative', width: '100%', maxWidth: 500, background: 'var(--bg-card)', border: '1px solid var(--border-accent)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-card)', maxHeight: '90vh', overflowY: 'auto' }}>
             <h3 style={{ fontFamily: 'Poppins, sans-serif', color: 'var(--accent-primary)', fontSize: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
               <span>🏭</span> নতুন মিল যোগ করুন
             </h3>
             
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
               <label style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>মিলের নাম *</span>
                  <input type="text" value={newMillName} onChange={e => setNewMillName(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} placeholder="রহিম অটো রাইস মিল" />
               </label>

               <label style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>লোকেশন (Plus Code বা Lat,Lng) *</span>
                  <input type="text" value={newMillLocation} onChange={e => setNewMillLocation(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} placeholder="PJ24+W54 বা 24.68, 90.59" />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>মালিকের নাম</span>
                  <input type="text" value={newMillOwner} onChange={e => setNewMillOwner(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ফোন নম্বর</span>
                  <input type="text" value={newMillPhone} onChange={e => setNewMillPhone(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ঠিকানা</span>
                  <input type="text" value={newMillAddress} onChange={e => setNewMillAddress(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>এলাকা</span>
                  <input type="text" value={newMillArea} onChange={e => setNewMillArea(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>অগ্রাধিকার</span>
                  <select value={newMillPriority} onChange={e => setNewMillPriority(e.target.value as any)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                    <option value="high">উচ্চ</option>
                    <option value="medium">মধ্যম</option>
                    <option value="low">কম</option>
                  </select>
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ধরন</span>
                  <select value={newMillType} onChange={e => setNewMillType(e.target.value as any)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                    <option value="auto">অটো মিল</option>
                    <option value="semi-auto">সেমি-অটো</option>
                    <option value="manual">ম্যানুয়াল</option>
                  </select>
               </label>

               <label style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>নোটস</span>
                  <textarea value={newMillNotes} onChange={e => setNewMillNotes(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white', minHeight: 60 }} />
               </label>
             </div>

             <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
                <button onClick={() => setIsAddMillModalOpen(false)} style={{ padding: '10px 16px', background: 'transparent', color: 'var(--text-dim)', border: 'none', cursor: 'pointer' }}>বাতিল</button>
                <button onClick={handleAddMill} style={{ padding: '10px 24px', background: 'var(--accent-primary)', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: 8, cursor: 'pointer', boxShadow: '0 4px 12px rgba(52, 211, 103, 0.2)' }}>যোগ করুন</button>
             </div>
          </div>
        </div>
      )}

      {/* Edit Mill Modal */}
      {editingMill && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={() => setEditingMill(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }} />
          <div style={{ position: 'relative', width: '100%', maxWidth: 500, background: 'var(--bg-card)', border: '1px solid var(--border-accent)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-card)', maxHeight: '90vh', overflowY: 'auto' }}>
             <h3 style={{ fontFamily: 'Poppins, sans-serif', color: 'var(--accent-primary)', fontSize: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
               <span>✏️</span> মিল এডিট করুন
             </h3>
             
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
               <label style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>মিলের নাম</span>
                  <input type="text" value={editingMill.name} onChange={e => setEditingMill({...editingMill, name: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>মালিকের নাম</span>
                  <input type="text" value={editingMill.owner} onChange={e => setEditingMill({...editingMill, owner: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ফোন নম্বর</span>
                  <input type="text" value={editingMill.phone} onChange={e => setEditingMill({...editingMill, phone: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ঠিকানা</span>
                  <input type="text" value={editingMill.address} onChange={e => setEditingMill({...editingMill, address: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>এলাকা</span>
                  <input type="text" value={editingMill.area} onChange={e => setEditingMill({...editingMill, area: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }} />
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>অগ্রাধিকার</span>
                  <select value={editingMill.priority} onChange={e => setEditingMill({...editingMill, priority: e.target.value as any})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                    <option value="high">উচ্চ</option>
                    <option value="medium">মধ্যম</option>
                    <option value="low">কম</option>
                  </select>
               </label>

               <label>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>ধরন</span>
                  <select value={editingMill.type} onChange={e => setEditingMill({...editingMill, type: e.target.value as any})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white' }}>
                    <option value="auto">অটো মিল</option>
                    <option value="semi-auto">সেমি-অটো</option>
                    <option value="manual">ম্যানুয়াল</option>
                  </select>
               </label>

               <label style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4, display: 'block' }}>নোটস</span>
                  <textarea value={editingMill.notes} onChange={e => setEditingMill({...editingMill, notes: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'white', minHeight: 60 }} />
               </label>
             </div>

             <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
                <button onClick={() => setEditingMill(null)} style={{ padding: '10px 16px', background: 'transparent', color: 'var(--text-dim)', border: 'none', cursor: 'pointer' }}>বাতিল</button>
                <button onClick={handleUpdateMill} style={{ padding: '10px 24px', background: 'var(--accent-primary)', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: 8, cursor: 'pointer', boxShadow: '0 4px 12px rgba(52, 211, 103, 0.2)' }}>আপডেট করুন</button>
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
