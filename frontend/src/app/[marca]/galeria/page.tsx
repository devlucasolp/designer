'use client';

import { useParams } from 'next/navigation';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { ArrowLeft, Download, EyeOff } from 'lucide-react';
import Link from 'next/link';
import styles from './brand-galeria.module.css';
import { useBrandPosts } from '@/lib/hooks';

function formatPostType(type: string) {
  switch (type) {
    case 'CAROUSEL': return 'Carrossel';
    case 'ANIMATION': return 'Animação';
    case 'SINGLE_IMAGE': return 'Post Único';
    default: return type;
  }
}

export default function BrandGaleriaPage() {
  const params = useParams();
  const marca = decodeURIComponent(params.marca as string);
  const { posts, loading, error } = useBrandPosts(marca);

  return (
    <div>
      <Link href="/galeria" className={styles.backLink}>
        <ArrowLeft size={16} />
        Voltar
      </Link>

      <PageHeader
        title={marca}
        description="Histórico de artes e criativos gerados para esta marca."
        actions={
          <Button variant="secondary" size="sm">
            <Download size={14} />
            Exportar
          </Button>
        }
      />

      {loading ? (
        <p>Carregando galeria...</p>
      ) : error ? (
        <p className={styles.error}>Erro ao carregar: {error}</p>
      ) : posts.length === 0 ? (
        <div className={styles.empty}>Nenhum post gerado ainda. Vá até a Fábrica para criar!</div>
      ) : (
        <div className={styles.grid}>
          {posts.map((post) => (
            <Link key={post.id} href={`/${params.marca}/editor?postId=${post.id}`} className={styles.postLink}>
              <Card hover padding="none">
                <div className={styles.postThumb}>
                  <span className={styles.postType}>{formatPostType(post.type)}</span>
                </div>
                <div className={styles.postBody}>
                  <span className={styles.postId}>{post.id.split('-')[0]}...</span>
                  <span className={styles.postDate}>{new Date(post.createdAt).toLocaleDateString()}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
