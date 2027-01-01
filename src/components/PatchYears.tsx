'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchEditions } from '@/lib/patchEditions';
import { editionsOf } from '@/lib/patchYears';
import type { PatchEdition } from '@/graphql/custom-types';

/** Buttons for moving between the years of a yearly patch. Renders nothing for a single year. */
export default function PatchYears({ patchId, seriesKey }: { patchId: string; seriesKey: string }) {
  const [editions, setEditions] = useState<PatchEdition[]>([]);

  useEffect(() => {
    let alive = true;
    fetchEditions([seriesKey])
      .then((all) => {
        if (alive) setEditions(editionsOf(all, seriesKey));
      })
      .catch((e) => console.error('Error loading other years of this patch:', e));
    return () => {
      alive = false;
    };
  }, [seriesKey]);

  if (editions.length < 2) return null;

  return (
    <nav aria-label="Other years" className="mb-3 flex flex-wrap items-center gap-2" data-testid="patch-years">
      <span className="text-sm font-semibold text-gray-700">Year:</span>
      {editions.map((p) => {
        const here = p.id === patchId;
        return (
          <Link
            key={p.id}
            href={`/patch/${p.id}`}
            aria-current={here ? 'page' : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-medium ${
              here ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white text-blue-600 hover:bg-gray-50'
            }`}
          >
            {p.yearLabel || p.name}
          </Link>
        );
      })}
    </nav>
  );
}
