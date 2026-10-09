import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { categories } from '@/data/mockData';
import { categoryIcon } from '@/lib/categoryIcons';
import type { ProductCategory } from '@/types';

interface Props {
  active: ProductCategory | 'all';
  onChange: (cat: ProductCategory | 'all') => void;
}

const CategoryPicker = ({ active, onChange }: Props) => {
  const [open, setOpen] = useState(false);

  const activeLabel = active === 'all'
    ? 'All Categories'
    : categories.find(c => c.id === active)?.label || 'All';
  const ActiveIcon = active === 'all' ? LayoutGrid : categoryIcon(active);

  const handleSelect = (cat: ProductCategory | 'all') => {
    onChange(cat);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2.5 rounded-2xl border px-5 py-3 text-sm font-medium transition-all ${
          open
            ? 'border-primary bg-primary/10 text-foreground shadow-md'
            : 'border-border bg-card text-foreground hover:border-primary/40 hover:shadow-sm'
        }`}
      >
        <ActiveIcon className="h-4 w-4 text-primary" />
        <span className="font-heading font-semibold">{activeLabel}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute left-0 top-full mt-2 z-50 w-64 rounded-2xl border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-border">
                <p className="font-heading text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <LayoutGrid className="h-3 w-3" /> Browse by category
                </p>
              </div>

              <div className="p-2">
                {/* All option */}
                <button
                  onClick={() => handleSelect('all')}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                    active === 'all'
                      ? 'bg-primary/10 text-foreground'
                      : 'hover:bg-secondary/60 text-foreground'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                    <LayoutGrid className="h-5 w-5 text-primary" />
                  </span>
                  <div className="flex-1">
                    <p className={`text-sm ${active === 'all' ? 'font-bold' : 'font-medium'}`}>All Categories</p>
                    <p className="text-xs text-muted-foreground">Browse everything</p>
                  </div>
                  {active === 'all' && (
                    <span className="h-2 w-2 rounded-full bg-primary" />
                  )}
                </button>

                {/* Category options */}
                {categories.map(cat => {
                  const Icon = categoryIcon(cat.id);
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
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                        <Icon className="h-5 w-5 text-primary" />
                      </span>
                      <div className="flex-1">
                        <p className={`text-sm ${active === cat.id ? 'font-bold' : 'font-medium'}`}>{cat.label}</p>
                        <p className="text-xs text-muted-foreground">{cat.count} listings</p>
                      </div>
                      {active === cat.id && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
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
