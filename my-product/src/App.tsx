import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  apiErrorMessage,
  clearAuth,
  deleteProduct,
  fetchMe,
  fetchProducts,
  hasToken,
  loadStoredUser,
  setUnauthorizedHandler,
} from './api/client';
import type { User } from './types/auth';
import type { Product, SortOrder } from './types/product';
import Landing from './components/Landing';
import AuthModal from './components/AuthModal';
import ProductGrid from './components/ProductGrid';
import ProductModal from './components/ProductModal';
import ProductFormModal from './components/ProductFormModal';
import SortToggle from './components/SortToggle';
import SearchBar from './components/SearchBar';
import EmptyState from './components/EmptyState';
import AddProductButton from './components/AddProductButton';

type AuthState = { mode: 'login' | 'register' } | null;
type FormState = { product: Product | null } | null;

const LogoMark = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 7 12 3 4 7l8 4 8-4Z" />
    <path d="m4 7 8 4v10L4 17V7Z" />
    <path d="M20 7v10l-8 4" />
  </svg>
);

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-white/5 bg-surface"
        >
          <div className="aspect-[4/3] animate-pulse bg-white/5" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-white/5" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-white/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  // Seed from cache during render so the effect never sets state synchronously.
  const [user, setUser] = useState<User | null>(() =>
    hasToken() ? loadStoredUser() : null,
  );
  const [booting, setBooting] = useState(() => hasToken());

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [query, setQuery] = useState('');

  const [selected, setSelected] = useState<Product | null>(null);
  const [formState, setFormState] = useState<FormState>(null);
  const [authState, setAuthState] = useState<AuthState>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await fetchProducts());
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  /* Confirm an existing session on first load, then load the vault. */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setProducts([]);
      toast.error('Your session expired. Please sign in again.');
    });

    if (!hasToken()) {
      return () => setUnauthorizedHandler(null);
    }

    let cancelled = false;
    void (async () => {
      try {
        const fresh = await fetchMe();
        if (!cancelled) setUser(fresh);
      } catch {
        // A 401 already cleared the token via the interceptor → log out.
        // Other errors (e.g. server down) keep the cached session.
        if (!cancelled && !hasToken()) setUser(null);
      } finally {
        if (!cancelled) setBooting(false);
      }
      if (!cancelled && hasToken()) {
        await loadProducts();
      }
    })();

    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, [loadProducts]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? products.filter((product) => product.name.toLowerCase().includes(q))
      : products;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const da = new Date(a.purchaseDate).getTime();
      const db = new Date(b.purchaseDate).getTime();
      return sortOrder === 'newest' ? db - da : da - db;
    });
    return copy;
  }, [products, query, sortOrder]);

  const handleAuthed = useCallback(
    (next: User) => {
      setUser(next);
      setAuthState(null);
      setBooting(false);
      void loadProducts();
    },
    [loadProducts],
  );

  const handleLogout = useCallback(() => {
    clearAuth();
    setUser(null);
    setProducts([]);
    setQuery('');
    setSelected(null);
    setFormState(null);
    toast.success('Signed out.');
  }, []);

  const openEdit = useCallback((product: Product) => {
    setSelected(null);
    setFormState({ product });
  }, []);

  const handleSaved = useCallback((saved: Product) => {
    setProducts((prev) => {
      const exists = prev.some((item) => item._id === saved._id);
      return exists
        ? prev.map((item) => (item._id === saved._id ? saved : item))
        : [saved, ...prev];
    });
    setSelected((current) =>
      current && current._id === saved._id ? saved : current,
    );
  }, []);

  const handleDelete = useCallback(async (product: Product) => {
    const confirmed = window.confirm(
      `Delete “${product.name}”? This cannot be undone.`,
    );
    if (!confirmed) return;
    try {
      await deleteProduct(product._id);
      setProducts((prev) => prev.filter((item) => item._id !== product._id));
      setSelected((current) =>
        current && current._id === product._id ? null : current,
      );
      toast.success('Product deleted.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete the product.'));
    }
  }, []);

  /* ---- Booting ------------------------------------------------------ */
  if (booting) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-3 text-white/50">
          <span className="grid h-11 w-11 animate-pulse place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300">
            <LogoMark />
          </span>
          <p className="text-sm">Opening your vault…</p>
        </div>
      </div>
    );
  }

  /* ---- Logged out: landing ------------------------------------------ */
  if (!user) {
    return (
      <>
        <Landing
          onGetStarted={() => setAuthState({ mode: 'register' })}
          onLogin={() => setAuthState({ mode: 'login' })}
        />
        {authState && (
          <AuthModal
            initialMode={authState.mode}
            onClose={() => setAuthState(null)}
            onAuthed={handleAuthed}
          />
        )}
      </>
    );
  }

  /* ---- Logged in: the vault ----------------------------------------- */
  const firstName = user.name.split(' ')[0];
  const hasProducts = products.length > 0;
  const searching = query.trim().length > 0;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-void/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <LogoMark />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Product Vault
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-white/50 sm:inline">
              Hi, <span className="text-white/80">{firstName}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-white/10 px-3.5 py-2 text-sm text-white/60 transition hover:border-white/25 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-7 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Your vault
          </h1>
          <p className="text-sm text-white/50">
            {loading
              ? 'Loading your collection…'
              : `${products.length} ${products.length === 1 ? 'item' : 'items'} tracked`}
          </p>
        </div>

        {hasProducts && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="sm:max-w-sm sm:flex-1">
              <SearchBar
                value={query}
                onChange={setQuery}
                resultCount={searching ? visible.length : undefined}
              />
            </div>
            <div className="sm:ml-auto">
              <SortToggle
                order={sortOrder}
                onToggle={() =>
                  setSortOrder((order) => (order === 'newest' ? 'oldest' : 'newest'))
                }
              />
            </div>
          </div>
        )}

        <div className="mt-7">
          {loading ? (
            <SkeletonGrid />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-500/20 bg-rose-500/5 px-6 py-16 text-center">
              <p className="text-sm text-rose-200">{error}</p>
              <p className="mt-1 text-xs text-white/40">
                Make sure the API server is running on the URL in your .env file.
              </p>
              <button
                type="button"
                onClick={() => void loadProducts()}
                className="mt-5 rounded-full bg-white/10 px-5 py-2 text-sm font-medium text-white transition hover:bg-white/15"
              >
                Try again
              </button>
            </div>
          ) : !hasProducts ? (
            <EmptyState onAdd={() => setFormState({ product: null })} />
          ) : visible.length === 0 ? (
            <EmptyState
              variant="no-results"
              query={query.trim()}
              onClear={() => setQuery('')}
            />
          ) : (
            <ProductGrid
              products={visible}
              onOpen={setSelected}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          )}
        </div>
      </main>

      <AddProductButton onClick={() => setFormState({ product: null })} />

      <ProductModal
        product={selected}
        onClose={() => setSelected(null)}
        onEdit={openEdit}
        onDelete={handleDelete}
      />

      {formState && (
        <ProductFormModal
          product={formState.product}
          onClose={() => setFormState(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
