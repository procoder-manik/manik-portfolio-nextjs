'use client';
import { ChevronDown } from 'lucide-react';

/* "Load more" under a grid: shows how many are still hidden. */
export default function LoadMore({ left, onClick }) {
  return (
    <div className="mt-16 flex justify-center">
      <button type="button" onClick={onClick} className="btn-ghost group">
        Load more <span className="rounded-full bg-raised px-2 py-0.5 text-xs tabular-nums text-muted">{left} more</span>
        <ChevronDown size={16} className="transition group-hover:translate-y-0.5" />
      </button>
    </div>
  );
}
