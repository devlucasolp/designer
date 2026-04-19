// designer/frontend/src/lib/hooks.ts
import { useEffect, useState } from 'react';
import { api } from './api';

export function useBrands() {
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<any[]>('/brands')
      .then(setBrands)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { brands, loading, error };
}

export function useBrand(slug: string) {
  const [brand, setBrand] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    api.get<any>(`/brands/${slug}`)
      .then(setBrand)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return { brand, loading, error };
}

export function useConfig(slug: string) {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    api.get<any>(`/settings/${slug}/config`)
      .then(setConfig)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return { config, loading, error };
}

export function useBrandPosts(slug: string) {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    api.get<any[]>(`/brands/${slug}/posts`)
      .then(setPosts)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return { posts, loading, error };
}
