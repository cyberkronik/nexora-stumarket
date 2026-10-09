import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Sparkles } from 'lucide-react';
import { categories as categoryMeta } from '@/data/mockData';
import type { ProductCategory } from '@/types';

interface Props {
  active: ProductCategory | 'all';
  onChange: (cat: ProductCategory | 'all') => void;
  counts?: Record<string, number>;
  totalCount?: number;
}

const CategoryPicker = ({ active, onChange, counts = {}, totalCount }: Props) => {
  const [open, setOpen] = useState(false);

  const activeCfg = active === 'all'
    ? { label: 'All Categories' }
    : categoryMeta.find(c => c.id === active) || { label: 'All' };

  const handleSelect = (cat: ProductCategory | 'all') => {
    onChange(cat);
    setOpen(false);
  };

  const total = totalCount ?? 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2.5 rounded-xl border px-5 py-3 text-sm font-medium transition-all ${
          open
            ? 'border-primary bg-primary/10 text-foreground shadow-md'
            : 'border-border bg-card text-foreground hover:border-primary/40 hover:shadow-sm'
        }`}
      >
        <span className="font-heading font-semibold">
          {active === 'all' ? 'All Categories' : activeCfg.label}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-border">
                <p className="font-heading text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" /> Browse by category
                </p>
              </div>

              <div className="p-2">
                <button
                  onClick={() => handleSelect('all')}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                    active === 'all'
                      ? 'bg-primary/10 text-foreground'
                      : 'hover:bg-secondary/60 text-foreground'
                  }`}
                >
                  <div className="flex-1">
                    <p className={`text-sm ${active === 'all' ? 'font-bold' : 'font-medium'}`}>All Categories</p>
                    <p className="text-xs text-muted-foreground">
                      {total} {total === 1 ? 'listing' : 'listings'}
                    </p>
                  </div>
                  {active === 'all' && <span className="h-2 w-2 rounded-full bg-primary" />}
                </button>

                {categoryMeta.map(cat => {
                  const count = counts[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleSelect(cat.id as ProductCategory)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                        active === cat.id
                          ? 'bg-primary/10 text-foreground'
                          : 'hover:bg-secondary/60 text-foreground'
                      }`}
                    >
                      <div className="flex-1">
                        <p className={`text-sm ${active === cat.id ? 'font-bold' : 'font-medium'}`}>
                          {cat.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {count} {count === 1 ? 'listing' : 'listings'}
                        </p>
                      </div>
                      {active === cat.id && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CategoryPicker;