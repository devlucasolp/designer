import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import styles from './docs.module.css';

export default function DocsPage() {
  return (
    <div>
      <PageHeader
        title="Documentação"
        description="Guia de uso e referências do Design Studio."
      />

      <div className={styles.grid}>
        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>🚀 Início Rápido</h3>
          <p className={styles.cardDesc}>
            Aprenda a criar sua primeira marca, configurar o agente IA e gerar posts na Fábrica.
          </p>
        </Card>

        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>🎨 Galeria de Marcas</h3>
          <p className={styles.cardDesc}>
            Como organizar projetos, buscar marcas e visualizar o histórico de criativos.
          </p>
        </Card>

        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>⚙️ Configurações</h3>
          <p className={styles.cardDesc}>
            Configure o agente IA, identidade visual e benchmarks de concorrentes.
          </p>
        </Card>

        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>🏭 Fábrica</h3>
          <p className={styles.cardDesc}>
            Guia completo para usar o chat de criação com Gemini e Nano Banana.
          </p>
        </Card>

        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>✏️ Editor</h3>
          <p className={styles.cardDesc}>
            Como revisar, ajustar e exportar os criativos gerados.
          </p>
        </Card>

        <Card padding="md" hover>
          <h3 className={styles.cardTitle}>🔗 API & Backend</h3>
          <p className={styles.cardDesc}>
            Documentação técnica das APIs, banco de dados e integrações.
          </p>
        </Card>
      </div>
    </div>
  );
}
