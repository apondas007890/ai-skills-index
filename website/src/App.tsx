import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CompareModal } from './components/CompareModal';
import { CompareProvider } from './lib/compare';
import { FavoritesProvider } from './lib/favorites';
import { HomePage } from './pages/HomePage';

const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const CategoryPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const SkillDetailPage = lazy(() => import('./pages/SkillDetailPage').then((m) => ({ default: m.SkillDetailPage })));
const SubmitSkillPage = lazy(() => import('./pages/SubmitSkillPage').then((m) => ({ default: m.SubmitSkillPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

export default function App() {
  const rawBase = import.meta.env.BASE_URL || '/';
  const basename = rawBase.endsWith('/') && rawBase.length > 1 ? rawBase.slice(0, -1) : rawBase;

  return (
    <FavoritesProvider>
      <CompareProvider>
        <BrowserRouter basename={basename}>
          <Layout>
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  Loading…
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/home" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/collections" element={<CollectionsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/submit" element={<SubmitSkillPage />} />
                <Route path="/category/:categoryId" element={<CategoryPage />} />
                <Route path="/skill/:skillId" element={<SkillDetailPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
          <CompareModal />
        </BrowserRouter>
      </CompareProvider>
    </FavoritesProvider>
  );
}
