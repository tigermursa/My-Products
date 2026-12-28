import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  apiErrorMessage,
  clearAuth,
  deleteProduct,
  fetchMe,
  fetchProducts,
  apiLogout,
  hasToken,
  loadStoredUser,
  setUnauthorizedHandler,
} from "./api/client";
import type { User } from "./types/auth";
import type { FilterKey, Product, SortOrder } from "./types/product";
import { daysSince, isCoverage } from "./utils/time";
import Landing from "./components/Landing";
/* Auth modal also loads on demand (landing stays eager). */
const AuthModal = lazy(() => import("./components/AuthModal").then((m) => ({ default: m.default })));
import ProductGrid from "./components/ProductGrid";
/* Heavy modals load on demand instead of bloating the initial bundle. */
const ProductModal = lazy(() => import("./components/ProductModal"));
const ProductFormModal = lazy(() => import("./components/ProductFormModal"));

function ModalFallback() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" aria-hidden="true">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg animate-pulse rounded-3xl border border-white/10 bg-surface p-6">
        <div className="h-5 w-1/3 rounded bg-white/10" />
        <div className="mt-4 h-10 rounded bg-white/5" />
        <div className="mt-3 h-10 rounded bg-white/5" />
        <div className="mt-5 h-10 w-1/2 rounded bg-white/10" />
      </div>
    </div>
  );
}
import ConfirmDialog from "./components/ConfirmDialog";
import SortToggle from "./components/SortToggle";
import FilterMenu from "./components/FilterMenu";
import SearchBar from "./components/SearchBar";
import VaultStats from "./components/VaultStats";
import EmptyState from "./components/EmptyState";
import AddProductButton from "./components/AddProductButton";

type AuthState = { mode: "login" | "register" } | null;
type FormState = { product: Product | null } | null;

const LogoMark = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 7 12 3 4 7l8 4 8-4Z" />
    <path d="m4 7 8 4v10L4 17V7Z" />
    <path d="M20 7v10l-8 4" />
  </svg>
);

function hasAnyCoverage(product: Product): boolean {
  return isCoverage(product.warranty) || isCoverage(product.guarantee);
}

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

  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  /* Debounced query drives filtering so typing doesn't re-render the grid
     (or fire requests) on every keystroke. */
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(id);
  }, [query]);
  const loadAbortRef = useRef<AbortController | null>(null);

  const [selected, setSelected] = useState<Product | null>(null);
  const [formState, setFormState] = useState<FormState>(null);
  const [authState, setAuthState] = useState<AuthState>(null);
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    loadAbortRef.current?.abort();
    const controller = new AbortController();
    loadAbortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      setProducts(await fetchProducts(controller.signal));
    } catch (err) {
      if (controller.signal.aborted) return; // superseded by a newer load
      setError(apiErrorMessage(err, "Could not load your products."));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  /* Confirm an existing session on first load, then load the vault. */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setProducts([]);
      toast.error("Your session expired. Please sign in again.");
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

  /* The whole-vault summary is independent of search / filter. */
  const totalValue = useMemo(
    () => products.reduce((sum, p) => sum + (Number(p.price) || 0), 0),
    [products],
  );

  /* Text search first — filter counts and the grid both build on this. */
  const searched = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return q
      ? products.filter((product) => product.name.toLowerCase().includes(q))
      : products;
  }, [products, debouncedQuery]);

  const counts = useMemo<Record<FilterKey, number>>(() => {
    const c: Record<FilterKey, number> = {
      all: searched.length,
      covered: 0,
      uncovered: 0,
      year: 0,
    };
    for (const product of searched) {
      if (hasAnyCoverage(product)) c.covered += 1;
      else c.uncovered += 1;
      if (daysSince(product.purchaseDate) >= 365) c.year += 1;
    }
    return c;
  }, [searched]);

  const visible = useMemo(() => {
    const byFilter = searched.filter((product) => {
      if (filter === "covered") return hasAnyCoverage(product);
      if (filter === "uncovered") return !hasAnyCoverage(product);
      if (filter === "year") return daysSince(product.purchaseDate) >= 365;
      return true;
    });
    const copy = [...byFilter];
    copy.sort((a, b) => {
      const da = new Date(a.purchaseDate).getTime();
      const db = new Date(b.purchaseDate).getTime();
      return sortOrder === "newest" ? db - da : da - db;
    });
    return copy;
  }, [searched, filter, sortOrder]);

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
    void apiLogout();
    clearAuth();
    setUser(null);
    setProducts([]);
    setQuery("");
    setFilter("all");
    setSelected(null);
    setFormState(null);
    setConfirmTarget(null);
    toast.success("Signed out.");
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

  /* Deleting is a two-step flow: request → confirm in a styled dialog. */
  const requestDelete = useCallback((product: Product) => {
    setConfirmTarget(product);
  }, []);

  /* Optimistic delete: remove instantly, revert with a toast on failure. */
  const performDelete = useCallback(async () => {
    if (!confirmTarget) return;
    const target = confirmTarget;
    const previousProducts = products;
    const previousSelected = selected;
    setDeleting(true);
    setConfirmTarget(null);
    setProducts((prev) => prev.filter((item) => item._id !== target._id));
    setSelected((current) =>
      current && current._id === target._id ? null : current,
    );
    try {
      await deleteProduct(target._id);
      toast.success("Product deleted.", { id: `delete-${target._id}` });
    } catch (err) {
      setProducts(previousProducts);
      setSelected(previousSelected);
      toast.error(apiErrorMessage(err, "Could not delete the product."), {
        id: `delete-${target._id}`,
      });
    } finally {
      setDeleting(false);
    }
  }, [confirmTarget, products, selected]);

  const toggleSort = useCallback(() => {
    setSortOrder((order) => (order === "newest" ? "oldest" : "newest"));
  }, []);

  const resetView = useCallback(() => {
    setQuery("");
    setFilter("all");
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
      <div className="animate-fade-in">
        <Landing
          onGetStarted={() => setAuthState({ mode: "register" })}
          onLogin={() => setAuthState({ mode: "login" })}
        />
        {authState && (
          <Suspense fallback={null}>
            <AuthModal
              initialMode={authState.mode}
              onClose={() => setAuthState(null)}
              onAuthed={handleAuthed}
            />
          </Suspense>
        )}
      </div>
    );
  }

  /* ---- Logged in: the vault ----------------------------------------- */
  const firstName = user.name.split(" ")[0];
  const hasProducts = products.length > 0;
  const narrowing = query.trim().length > 0 || filter !== "all";

  let subtitle: string;
  if (loading) subtitle = "Loading your collection…";
  else if (!hasProducts) subtitle = "Nothing here yet";
  else if (narrowing)
    subtitle = `Showing ${visible.length} of ${products.length}`;
  else
    subtitle = `${products.length} ${products.length === 1 ? "item" : "items"} tracked`;

  return (
    <div className="animate-fade-in min-h-screen">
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

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1 hidden">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Your vault
          </h1>
          <p className="text-sm text-white/50">{subtitle}</p>
        </div>

        {hasProducts && (
          <>
            {/* Summary — sits above the search bar. */}
            <div className="mt-6">
              <VaultStats count={products.length} totalValue={totalValue} />
            </div>

            {/* Controls — one calm row: search, then filter + sort. */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="sm:max-w-sm sm:flex-1">
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  pending={query !== debouncedQuery}
                />
              </div>
              <div className="flex items-center gap-2 sm:ml-auto">
                <FilterMenu
                  value={filter}
                  counts={counts}
                  onChange={setFilter}
                />
                <SortToggle order={sortOrder} onToggle={toggleSort} />
              </div>
            </div>
          </>
        )}

        <div className="mt-7">
          {loading ? (
            <SkeletonGrid />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-500/20 bg-rose-500/5 px-6 py-16 text-center">
              <p className="text-sm text-rose-200">{error}</p>
              <p className="mt-1 text-xs text-white/40">
                Make sure the API server is running on the URL in your .env
                file.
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
              onClear={resetView}
            />
          ) : (
            <ProductGrid
              products={visible}
              onOpen={setSelected}
              onEdit={openEdit}
              onDelete={requestDelete}
            />
          )}
        </div>
      </main>

      <AddProductButton onClick={() => setFormState({ product: null })} />

      <Suspense fallback={null}>
        <ProductModal
          product={selected}
          onClose={() => setSelected(null)}
          onEdit={openEdit}
          onDelete={requestDelete}
        />
      </Suspense>

      {formState && (
        <Suspense fallback={<ModalFallback />}>
          <ProductFormModal
            product={formState.product}
            onClose={() => setFormState(null)}
            onSaved={handleSaved}
            onOptimistic={handleSaved}
            onRevert={handleSaved}
          />
        </Suspense>
      )}

      {confirmTarget && (
        <ConfirmDialog
          title="Delete this product?"
          message={
            <>
              “
              <span className="font-semibold text-white/80">
                {confirmTarget.name}
              </span>
              ” will be permanently removed from your vault. This can’t be
              undone.
            </>
          }
          confirmLabel="Delete"
          tone="danger"
          busy={deleting}
          onConfirm={() => void performDelete()}
          onCancel={() => {
            if (!deleting) setConfirmTarget(null);
          }}
        />
      )}
    </div>
  );
}
