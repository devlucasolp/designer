'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { ZoomIn, ZoomOut, RotateCcw, Download, Type, Palette, Layers as LayersIcon, Loader2, Save } from 'lucide-react';
import styles from './editor.module.css';
import CanvasEditor, { Layer } from '@/components/Editor/CanvasEditor';
import { toPng } from 'html-to-image';

const TOOLS_LEFT = [
  { icon: <ZoomIn size={16} />, label: 'Zoom In' },
  { icon: <ZoomOut size={16} />, label: 'Zoom Out' },
  { icon: <RotateCcw size={16} />, label: 'Reset' },
];

function normalizeLayers(rawLayers: any[]): Layer[] {
  return rawLayers.map((l, idx) => ({
    id: l.id || l.name || `layer-${idx}`,
    type: (l.type === 'text' || l.type === 'image' || l.type === 'shape') ? l.type : 'shape',
    content: l.content || '',
    url: l.url || '',
    x: Number(l.x) || 0,
    y: Number(l.y) || 0,
    width: Number(l.width) || 200,
    height: Number(l.height) || 100,
    color: l.color || '#000000',
    fontFamily: l.fontFamily || l.font || 'Inter',
    fontSize: Number(l.fontSize) || (l.size ? parseInt(l.size) : 16),
    fontWeight: l.fontWeight || 'normal',
    zIndex: Number(l.zIndex || l['z-index']) || idx,
  }));
}

function EditorContent() {
  const searchParams = useSearchParams();
  const postId = searchParams.get('postId');
  
  const [layers, setLayers] = useState<Layer[]>([]);
  const [loading, setLoading] = useState(!!postId);
  const [saving, setSaving] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<Layer | null>(null);

  useEffect(() => {
    if (postId) {
      async function fetchPost() {
        try {
          // Add timestamp for cache-busting
          const response = await fetch(`http://localhost:4000/api/posts/${postId}?t=${Date.now()}`);
          const json = await response.json();
          if (json.data && json.data.content) {
            const content = Array.isArray(json.data.content) ? json.data.content[0] : json.data.content;
            const rawLayers = content.layers || [];
            setLayers(normalizeLayers(rawLayers));
          }
        } catch (error) {
          console.error('Failed to fetch post:', error);
        } finally {
          setLoading(false);
        }
      }
      fetchPost();
    }
  }, [postId]);

  const handleSave = async () => {
    if (!postId) return;
    setSaving(true);
    try {
      // Map back to kebab-case if necessary for the AI's preferred format, 
      // but keeping it simple for now as the DB stores the raw JSON anyway.
      const content = { layers };
      
      const response = await fetch(`http://localhost:4000/api/posts/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: [content],
          status: 'READY' // Mark as ready since user edited it
        }),
      });

      if (!response.ok) throw new Error('Falha ao salvar');
      alert('Alterações salvas com sucesso!');
    } catch (err) {
      console.error('Save error:', err);
      alert('Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleLayerSelect = (layer: Layer | null) => {
    setSelectedLayer(layer);
  };

  const handleLayersChange = (newLayers: Layer[]) => {
    setLayers(newLayers);
    if (selectedLayer) {
      const updatedMatch = newLayers.find(l => l.id === selectedLayer.id);
      if (updatedMatch) setSelectedLayer(updatedMatch);
    }
  };

  const updateSelectedProperty = (key: keyof Layer, value: any) => {
    if (!selectedLayer) return;
    const newLayers = layers.map(l => l.id === selectedLayer.id ? { ...l, [key]: value } : l);
    handleLayersChange(newLayers);
  };

  const handleExport = async () => {
    handleLayerSelect(null);
    const node = document.getElementById('export-target');
    if (!node) return;

    try {
      const originalTransform = node.style.transform;
      node.style.transform = 'scale(1)';
      const dataUrl = await toPng(node, { pixelRatio: 2 });
      node.style.transform = originalTransform;

      const link = document.createElement('a');
      link.download = `post-${postId || 'design'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Falha ao exportar imagem', err);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Editor"
        description={loading ? "Carregando design..." : "Revise e faça ajustes finais nos criativos gerados."}
        actions={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button size="sm" variant="secondary" onClick={handleSave} disabled={loading || saving}>
              {saving ? <Loader2 size={14} className={styles.spinner} /> : <Save size={14} />}
              Salvar
            </Button>
            <Button size="sm" onClick={handleExport} disabled={loading || saving}>
              <Download size={14} />
              Exportar PNG
            </Button>
          </div>
        }
      />

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', color: '#888' }}>
          <Loader2 className={styles.spinner} style={{ marginBottom: '16px', animation: 'rotate 1s linear infinite' }} />
          <p>Buscando camadas do banco de dados...</p>
        </div>
      ) : (
        <div className={styles.editorLayout}>
          {/* Left toolbar */}
          <div className={styles.toolbar}>
            {TOOLS_LEFT.map((tool, idx) => (
              <button key={`${tool.label}-${idx}`} className={styles.toolbarBtn} title={tool.label}>
                {tool.icon}
              </button>
            ))}
          </div>

          {/* Canvas area */}
          <Card padding="none" className={styles.canvas}>
            <CanvasEditor
              initialLayers={layers}
              onLayerSelect={handleLayerSelect}
              onLayersChange={handleLayersChange}
            />
          </Card>

          {/* Right panel */}
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Camadas</h3>
            <div className={styles.panelLayers}>
              {layers.map((l, idx) => (
                <div 
                  key={`${l.id}-${idx}`}
                  style={{ 
                    padding: '8px', 
                    borderBottom: '1px solid #eee', 
                    backgroundColor: selectedLayer?.id === l.id ? '#f5f5f5' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  onClick={() => handleLayerSelect(l)}
                >
                  {l.type === 'text' ? <Type size={14} style={{ marginRight: 8 }}/> : <LayersIcon size={14} style={{ marginRight: 8 }}/>}
                  {l.id}
                </div>
              ))}
              {layers.length === 0 && <p style={{ padding: '16px', fontSize: '12px', color: '#999', textAlign: 'center' }}>Nenhuma camada encontrada</p>}
            </div>

            <div className={styles.panelDivider} />
            
            <h3 className={styles.panelTitle}>Propriedades</h3>
            {!selectedLayer ? (
              <p className={styles.panelEmpty}>Nenhum elemento selecionado</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Posição X</label>
                  <input 
                    type="number" 
                    value={selectedLayer.x} 
                    onChange={(e) => updateSelectedProperty('x', parseInt(e.target.value))}
                    style={{ width: '100%', padding: '4px', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Posição Y</label>
                  <input 
                    type="number" 
                    value={selectedLayer.y} 
                    onChange={(e) => updateSelectedProperty('y', parseInt(e.target.value))}
                    style={{ width: '100%', padding: '4px', marginTop: '4px' }}
                  />
                </div>
                {selectedLayer.type === 'text' && (
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Conteúdo</label>
                    <input 
                      type="text" 
                      value={selectedLayer.content || ''} 
                      onChange={(e) => updateSelectedProperty('content', e.target.value)}
                      style={{ width: '100%', padding: '4px', marginTop: '4px' }}
                    />
                  </div>
                )}
                {(selectedLayer.type === 'text' || selectedLayer.type === 'shape') && (
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Cor</label>
                    <input 
                      type="color" 
                      value={selectedLayer.color || '#000000'} 
                      onChange={(e) => updateSelectedProperty('color', e.target.value)}
                      style={{ width: '100%', height: '32px', marginTop: '4px' }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<p>Carregando ferramentas do editor...</p>}>
      <EditorContent />
    </Suspense>
  );
}
