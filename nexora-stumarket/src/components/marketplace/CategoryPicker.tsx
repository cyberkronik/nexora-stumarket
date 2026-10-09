import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Sparkles, X } from 'lucide-react';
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

  const categories_list = [
    { id: 'all' as const, label: 'All Categories', count: total, subtitle: 'Browse everything' },
    ...categoryMeta.map(c => ({
      id: c.id as ProductCategory,
      label: c.label,
      count: counts[c.id] ?? 0,
      subtitle: null,
    })),
  ];

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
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
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 md:bg-transparent"
              onClick={() => setOpen(false)}
            />

            {/* Bottom sheet on mobile, dropdown on desktop */}
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="
                fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-3xl border-t border-border bg-card shadow-2xl
                md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:mt-2 md:w-80 md:max-h-[70vh] md:rounded-2xl md:border
              "
            >
              {/* Drag handle — mobile only */}
              <div className="flex justify-center pt-3 pb-1 md:hidden">
                <div className="h-1.5 w-12 rounded-full bg-border" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" /> Browse by category
                </p>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* List */}
              <div className="p-2 pb-8 md:pb-2">
                {categories_list.map(item => {
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                        isActive
                          ? 'bg-primary/10 text-foreground'
                          : 'hover:bg-secondary/60 text-foreground'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${isActive ? 'font-bold' : 'font-medium'}`}>
                          {item.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.subtitle
                            ? item.subtitle
                            : `${item.count} ${item.count === 1 ? 'listing' : 'listings'}`}
                        </p>
                      </div>
                      {isActive && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default CategoryPicker;