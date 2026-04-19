'use client';

import React, { useState, useEffect } from 'react';
import { Rnd } from 'react-rnd';

export interface Layer {
  id: string;
  type: 'text' | 'image' | 'shape';
  content?: string;
  url?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  zIndex: number;
}

interface CanvasEditorProps {
  initialLayers: Layer[];
  onLayerSelect?: (layer: Layer | null) => void;
  onLayersChange?: (layers: Layer[]) => void;
  width?: number;
  height?: number;
}

export default function CanvasEditor({ 
  initialLayers, 
  onLayerSelect, 
  onLayersChange, 
  width = 1080, 
  height = 1080 
}: CanvasEditorProps) {
  const [layers, setLayers] = useState<Layer[]>(initialLayers);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Sync state if initialLayers prop changes (e.g. after a fetch)
  // But ONLY if the user hasn't started editing (or if it's a new ID)
  useEffect(() => {
    if (initialLayers.length > 0) {
      setLayers(initialLayers);
    }
  }, [initialLayers]);

  const handleSelect = (layer: Layer) => {
    setSelectedId(layer.id);
    onLayerSelect?.(layer);
  };

  const updateLayer = (id: string, overrides: Partial<Layer>) => {
    const updated = layers.map(l => l.id === id ? { ...l, ...overrides } : l);
    setLayers(updated);
    onLayersChange?.(updated);
  };

  // Sort layers by zIndex for correct rendering order
  const sortedLayers = [...layers].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  return (
    <div 
      className="canvas-container" 
      onClick={() => {
        setSelectedId(null);
        onLayerSelect?.(null);
      }}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e6e6e6',
        overflow: 'hidden'
      }}
    >
      <div 
        id="export-target"
        style={{
          width,
          height,
          backgroundColor: '#ffffff',
          position: 'relative',
          transform: 'scale(0.5)', // Scale down for preview
          transformOrigin: 'center center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}
        onClick={(e) => e.stopPropagation()} // Prevent deselect when clicking canvas background
      >
        {sortedLayers.map((layer, index) => (
          <Rnd
            key={`${layer.id}-${index}`}
            size={{ width: layer.width, height: layer.height }}
            position={{ x: layer.x, y: layer.y }}
            onDragStop={(e, d) => updateLayer(layer.id, { x: d.x, y: d.y })}
            onResizeStop={(e, direction, ref, delta, position) => {
              updateLayer(layer.id, {
                width: parseInt(ref.style.width, 10),
                height: parseInt(ref.style.height, 10),
                ...position,
              });
            }}
            bounds="parent"
            style={{
              zIndex: layer.zIndex,
              outline: selectedId === layer.id ? '2px solid #00f' : 'none',
              cursor: 'move',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: layer.type === 'shape' ? layer.color : 'transparent',
              color: layer.color || '#000',
              opacity: layer.type === 'image' && !layer.url ? 0.2 : 1,
              fontFamily: layer.fontFamily || 'sans-serif',
              fontSize: layer.fontSize ? layer.fontSize + 'px' : '16px',
              fontWeight: layer.fontWeight || 'normal'
            }}
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              handleSelect(layer);
            }}
          >
            {layer.type === 'text' && (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>{layer.content}</div>
            )}
            {layer.type === 'image' && layer.url && (
              <img src={layer.url} alt="layer" style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
            )}
            {layer.type === 'image' && !layer.url && (
              <div style={{ width: '100%', height: '100%', border: '1px dashed #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Img</div>
            )}
          </Rnd>
        ))}
      </div>
    </div>
  );
}
