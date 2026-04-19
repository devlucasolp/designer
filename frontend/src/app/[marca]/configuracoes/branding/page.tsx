'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import styles from './branding.module.css';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface BrandConfig {
  colors: string[];
  primaryFonts: string[];
  guidelines: string;
  logoUrl?: string;
}

export default function BrandingPage() {
  const params = useParams();
  const slug = params.marca as string;

  const [colors, setColors] = useState(['#171717', '#ffffff', '#666666', '#0070f3']);
  const [primaryFont, setPrimaryFont] = useState('Inter');
  const [secondaryFont, setSecondaryFont] = useState('SF Mono');
  const [guidelines, setGuidelines] = useState(
    'Manter consistência entre os criativos. Usar fundo claro para posts informativos e fundo escuro para promoções.'
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<BrandConfig>(`/settings/${slug}/config`)
      .then((cfg) => {
        if (!cfg) return;
        if (cfg.colors?.length) setColors(cfg.colors);
        if (cfg.primaryFonts?.[0]) setPrimaryFont(cfg.primaryFonts[0]);
        if (cfg.primaryFonts?.[1]) setSecondaryFont(cfg.primaryFonts[1]);
        if (cfg.guidelines) setGuidelines(cfg.guidelines);
      })
      .catch(() => {});
  }, [slug]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await api.put(`/settings/${slug}/config`, {
        colors,
        primaryFonts: [primaryFont, secondaryFont].filter(Boolean),
        guidelines,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const updateColor = (index: number, value: string) => {
    setColors((prev) => prev.map((c, i) => (i === index ? value : c)));
  };

  return (
    <div>
      <Link href={`/${params.marca}/configuracoes`} className={styles.backLink}>
        <ArrowLeft size={16} />
        Voltar para configurações
      </Link>

      <PageHeader
        title="Branding"
        description="Identidade visual da marca — cores, tipografia e diretrizes."
        actions={
          <Button size="sm" onClick={handleSave} disabled={saving}>
            <Save size={14} />
            {saved ? 'Salvo!' : saving ? 'Salvando...' : 'Salvar'}
          </Button>
        }
      />

      {error && <p style={{ color: 'var(--color-error)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>{error}</p>}

      <div className={styles.grid}>
        <Card padding="md">
          <h3 className={styles.sectionTitle}>Cores Primárias</h3>
          <div className={styles.colorRow}>
            {colors.map((c, i) => (
              <div key={i} className={styles.colorSwatch}>
                <input
                  type="color"
                  value={c}
                  onChange={(e) => updateColor(i, e.target.value)}
                  className={styles.colorInput}
                  title={c}
                />
                <span className={styles.swatchLabel}>{c}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card padding="md">
          <h3 className={styles.sectionTitle}>Tipografia</h3>
          <div className={styles.typeRow}>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Fonte Principal</label>
              <input
                className={styles.textInput}
                value={primaryFont}
                onChange={(e) => setPrimaryFont(e.target.value)}
                placeholder="Inter"
              />
            </div>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Fonte Secundária</label>
              <input
                className={styles.textInput}
                value={secondaryFont}
                onChange={(e) => setSecondaryFont(e.target.value)}
                placeholder="SF Mono"
              />
            </div>
          </div>
        </Card>

        <Card padding="md">
          <h3 className={styles.sectionTitle}>Logotipo</h3>
          <div className={styles.uploadArea}>
            <p>Arraste ou clique para enviar o logotipo da marca</p>
            <span className={styles.uploadHint}>SVG, PNG ou PDF — máx 5MB</span>
          </div>
        </Card>

        <Card padding="md">
          <h3 className={styles.sectionTitle}>Diretrizes</h3>
          <textarea
            className={styles.textarea}
            rows={6}
            value={guidelines}
            onChange={(e) => setGuidelines(e.target.value)}
            placeholder="Descreva as diretrizes visuais da marca..."
          />
        </Card>
      </div>
    </div>
  );
}
