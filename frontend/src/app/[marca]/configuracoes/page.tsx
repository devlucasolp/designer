'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Bot, Palette, Eye, ChevronRight } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import styles from './configuracoes.module.css';

const CONFIG_SECTIONS = [
  {
    key: 'agent',
    label: 'Agente IA',
    description: 'Configure o SystemPrompt e contexto do Gemini para briefings automáticos.',
    icon: <Bot size={20} />,
  },
  {
    key: 'branding',
    label: 'Branding',
    description: 'Identidade visual, cores, tipografia e diretrizes da marca.',
    icon: <Palette size={20} />,
  },
  {
    key: 'referencias',
    label: 'Referências',
    description: 'Benchmarks e análises de marcas concorrentes via Gemini.',
    icon: <Eye size={20} />,
  },
];

export default function ConfiguracoesPage() {
  const params = useParams();
  const marca = decodeURIComponent(params.marca as string);

  return (
    <div>
      <Link href={`/${params.marca}/galeria`} className={styles.backLink}>
        <ArrowLeft size={16} />
        Voltar para galeria
      </Link>

      <PageHeader
        title="Configurações do Projeto"
        description={`Gerencie as configurações internas de "${marca}".`}
      />

      <div className={styles.infoRow}>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Slug</span>
          <code className={styles.infoValue}>{params.marca}</code>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Projeto</span>
          <span className={styles.infoValue}>{marca}</span>
        </div>
      </div>

      <div className={styles.sections}>
        {CONFIG_SECTIONS.map((section) => (
          <Link
            key={section.key}
            href={`/${params.marca}/configuracoes/${section.key}`}
            className={styles.sectionLink}
          >
            <Card hover padding="md">
              <div className={styles.sectionRow}>
                <div className={styles.sectionIcon}>{section.icon}</div>
                <div className={styles.sectionText}>
                  <h3 className={styles.sectionTitle}>{section.label}</h3>
                  <p className={styles.sectionDesc}>{section.description}</p>
                </div>
                <ChevronRight size={16} className={styles.sectionArrow} />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
