'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import styles from './agent.module.css';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface BrandConfig {
  agentPrompt: string;
}

const DEFAULT_PROMPT = `Você é um assistente de design especializado em criação de conteúdo para redes sociais.

## Identidade
- Você trabalha para a marca [NOME_DA_MARCA]
- Segue rigorosamente a identidade visual definida
- Prioriza tipografia limpa e legibilidade

## Capacidades
- Gerar briefings detalhados para posts
- Analisar benchmarks de concorrentes
- Sugerir paletas e composições
- Criar textos publicitários

## Diretrizes
- Mantenha consistência visual entre os criativos
- Use a paleta de cores oficial da marca
- Siga as referências de design aprovadas`;

export default function AgentPage() {
  const params = useParams();
  const slug = params.marca as string;
  const marca = decodeURIComponent(slug);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<BrandConfig>(`/settings/${slug}/config`)
      .then((cfg) => { if (cfg?.agentPrompt) setPrompt(cfg.agentPrompt); })
      .catch(() => {});
  }, [slug]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await api.put(`/settings/${slug}/config`, { agentPrompt: prompt });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Link href={`/${params.marca}/configuracoes`} className={styles.backLink}>
        <ArrowLeft size={16} />
        Voltar para configurações
      </Link>

      <PageHeader
        title="Agente IA"
        description={`SystemPrompt do agente Gemini para "${marca}". Edite o contexto e comportamento da IA.`}
        actions={
          <Button size="sm" onClick={handleSave} disabled={saving}>
            <Save size={14} />
            {saved ? 'Salvo!' : saving ? 'Salvando...' : 'Salvar'}
          </Button>
        }
      />

      {error && <p style={{ color: 'var(--color-error)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>{error}</p>}

      <div className={styles.editorWrapper}>
        <label className={styles.label}>SystemPrompt</label>
        <textarea
          className={styles.textarea}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={20}
          placeholder="Defina o comportamento do agente..."
        />
        <p className={styles.hint}>
          Este prompt será usado como contexto nas interações com o Gemini na Fábrica.
        </p>
      </div>
    </div>
  );
}
