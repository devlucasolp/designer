'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, RefreshCw, X, Loader2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import styles from './referencias.module.css';
import { useState, useEffect, useRef } from 'react';
import { api, ApiError } from '@/lib/api';

interface Reference {
  id: string;
  name: string;
  status: 'PENDING' | 'ANALYZED' | 'FAILED';
  insights: number;
  insightsText?: string;
  analysisUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export default function ReferenciasPage() {
  const params = useParams();
  const slug = params.marca as string;

  const [refs, setRefs] = useState<Reference[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRef, setSelectedRef] = useState<Reference | null>(null);

  // Nova Análise modal
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  const fetchRefs = () => {
    api.get<Reference[]>(`/settings/${slug}/referencias`)
      .then((data) => setRefs(data ?? []))
      .catch(() => setRefs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRefs(); }, [slug]);

  useEffect(() => {
    if (showModal) setTimeout(() => nameRef.current?.focus(), 50);
  }, [showModal]);

  // Poll for PENDING refs every 5s until all are resolved
  useEffect(() => {
    const hasPending = refs.some((r) => r.status === 'PENDING');
    if (!hasPending) return;
    const timer = setTimeout(fetchRefs, 5000);
    return () => clearTimeout(timer);
  }, [refs]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setCreateError('');
    try {
      const ref = await api.post<Reference>(`/settings/${slug}/referencias`, {
        name: newName.trim(),
        analysisUrl: newUrl.trim() || undefined,
      });
      setRefs((prev) => [ref, ...prev]);
      setShowModal(false);
      setNewName('');
      setNewUrl('');
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Erro ao criar referência.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/settings/${slug}/referencias/${id}`).catch(() => {});
    setRefs((prev) => prev.filter((r) => r.id !== id));
    if (selectedRef?.id === id) setSelectedRef(null);
  };

  const statusLabel = (status: Reference['status']) => {
    if (status === 'ANALYZED') return 'Analisado';
    if (status === 'FAILED') return 'Falhou';
    return 'Pendente';
  };

  const statusClass = (status: Reference['status']) => {
    if (status === 'ANALYZED') return styles.badgeDone;
    if (status === 'FAILED') return styles.badgeFailed;
    return styles.badgePending;
  };

  return (
    <div>
      <Link href={`/${params.marca}/configuracoes`} className={styles.backLink}>
        <ArrowLeft size={16} />
        Voltar para configurações
      </Link>

      <PageHeader
        title="Referências & Benchmarks"
        description="Análises de marcas concorrentes geradas automaticamente pelo Gemini."
        actions={
          <Button size="sm" onClick={() => setShowModal(true)}>
            <RefreshCw size={14} />
            Nova Análise
          </Button>
        }
      />

      {loading ? (
        <div className={styles.loadingState}>
          <Loader2 className={styles.spinner} />
          <p>Carregando referências...</p>
        </div>
      ) : (
        <div className={styles.list}>
          {refs.length === 0 && (
            <p className={styles.empty}>Nenhuma referência adicionada. Clique em "Nova Análise" para começar.</p>
          )}
          {refs.map((ref) => (
            <Card key={ref.id} hover padding="md">
              <div className={styles.refRow}>
                <div className={styles.refInfo}>
                  <h3 className={styles.refName}>{ref.name}</h3>
                  <span className={styles.refDate}>
                    {ref.status === 'PENDING'
                      ? 'Analisando...'
                      : new Date(ref.updatedAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <div className={styles.refMeta}>
                  {ref.status === 'PENDING' && <Loader2 size={14} className={styles.spinnerSmall} />}
                  <span className={[styles.badge, statusClass(ref.status)].join(' ')}>
                    {statusLabel(ref.status)}
                  </span>
                  {ref.insights > 0 && (
                    <span className={styles.insights}>{ref.insights} seções</span>
                  )}
                  {ref.insightsText && (
                    <button className={styles.viewBtn} onClick={() => setSelectedRef(ref)} title="Ver insights">
                      <ExternalLink size={14} />
                    </button>
                  )}
                  <button className={styles.deleteBtn} onClick={() => handleDelete(ref.id)} title="Remover">
                    <X size={14} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Nova Análise Modal */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Nova Análise</h2>
              <button className={styles.modalClose} onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Nome da referência</label>
                <input
                  ref={nameRef}
                  className={styles.formInput}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Concorrente Alpha"
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>URL (opcional)</label>
                <input
                  className={styles.formInput}
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://concorrente.com"
                  type="url"
                />
              </div>
              {createError && <p className={styles.formError}>{createError}</p>}
              <p className={styles.formHint}>
                O Gemini irá analisar a referência em background e gerar insights automáticos.
              </p>
              <div className={styles.modalActions}>
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={creating || !newName.trim()}>
                  {creating ? 'Criando...' : 'Iniciar Análise'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Insights Drawer */}
      {selectedRef && (
        <div className={styles.modalOverlay} onClick={() => setSelectedRef(null)}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>{selectedRef.name}</h2>
              <button className={styles.modalClose} onClick={() => setSelectedRef(null)}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.insightsBody}>
              <pre className={styles.insightsPre}>{selectedRef.insightsText}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
