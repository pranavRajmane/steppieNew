import { useState } from 'react';
import { GeometryViewer } from './components/GeometryViewer';
import { FaceLabel } from './types';

const LABEL_COLORS: Record<FaceLabel, string> = {
  inlet:  '#2563eb',
  riser:  '#059669',
  outlet: '#ea580c',
};

const LABELS: FaceLabel[] = ['inlet', 'riser', 'outlet'];

export default function App() {
  const [selectedFace, setSelectedFace] = useState<number | null>(null);
  const [faceLabels, setFaceLabels] = useState<Record<number, FaceLabel>>({});
  const [currentLabel, setCurrentLabel] = useState<FaceLabel>('inlet');

  // v7 logic, untouched
  const handleFaceSelect = (faceIndex: number) => {
    setSelectedFace(faceIndex);
  };

  const handleAssignLabel = () => {
    if (selectedFace !== null) {
      setFaceLabels(prev => ({ ...prev, [selectedFace]: currentLabel }));
    }
  };

  const handleClearLabel = () => {
    if (selectedFace !== null) {
      setFaceLabels(prev => {
        const next = { ...prev };
        delete next[selectedFace];
        return next;
      });
    }
  };

  // One-click: select type AND assign immediately
  const handleTypeClick = (label: FaceLabel) => {
    setCurrentLabel(label);
    if (selectedFace !== null) {
      setFaceLabels(prev => ({ ...prev, [selectedFace]: label }));
    }
  };

  const activeLabel = selectedFace !== null ? faceLabels[selectedFace] : null;
  const canClear = selectedFace !== null && faceLabels[selectedFace] !== undefined;

  return (
    <div className="w-full h-screen relative" style={{ background: '#f0ede8' }}>
      <GeometryViewer
        selectedFace={selectedFace}
        faceLabels={faceLabels}
        onFaceSelect={handleFaceSelect}
      />

      {/* Face status — top left, only when selected */}
      {selectedFace !== null && (
        <div
          className="absolute top-4 left-4 pointer-events-none"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 10px',
            background: 'rgba(255,255,255,0.72)',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: '4px',
            fontFamily: 'ui-monospace, monospace',
            fontSize: '11px',
            letterSpacing: '0.05em',
          }}
        >
          <span style={{ color: '#9ca3af' }}>face {selectedFace}</span>
          {activeLabel && (
            <>
              <span style={{ color: '#d1cdc8' }}>·</span>
              <span style={{ color: LABEL_COLORS[activeLabel] }}>{activeLabel}</span>
            </>
          )}
        </div>
      )}

      {/* Bottom toolbar */}
      <div
        className="absolute bottom-6"
        style={{
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '3px',
          background: 'rgba(255,255,255,0.78)',
          border: '1px solid rgba(0,0,0,0.09)',
          borderRadius: '8px',
          padding: '4px',
        }}
      >
        {LABELS.map(label => {
          const isActive = activeLabel === label || (!activeLabel && currentLabel === label);
          return (
            <button
              key={label}
              onClick={() => handleTypeClick(label)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '7px 16px',
                borderRadius: '5px',
                border: 'none',
                cursor: 'pointer',
                background: isActive ? LABEL_COLORS[label] : 'transparent',
                transition: 'background 0.12s',
              }}
            >
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: isActive ? 'rgba(255,255,255,0.85)' : LABEL_COLORS[label],
                flexShrink: 0,
              }} />
              <span style={{
                fontSize: '12px',
                fontFamily: 'ui-monospace, monospace',
                color: isActive ? '#fff' : '#6b7280',
                letterSpacing: '0.03em',
              }}>
                {label}
              </span>
            </button>
          );
        })}

        <div style={{ width: '1px', height: '18px', background: 'rgba(0,0,0,0.09)', margin: '0 2px' }} />

        <button
          onClick={handleClearLabel}
          disabled={!canClear}
          style={{
            padding: '7px 12px',
            borderRadius: '5px',
            border: 'none',
            cursor: canClear ? 'pointer' : 'default',
            background: 'transparent',
            fontSize: '12px',
            fontFamily: 'ui-monospace, monospace',
            color: canClear ? '#9ca3af' : '#d1cdc8',
            letterSpacing: '0.03em',
          }}
        >
          clear
        </button>
      </div>
    </div>
  );
}
