// src/components/MountainPatches.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { generateClient } from 'aws-amplify/api';
import { patchesByMountain } from '@/graphql/custom-queries';
import { PatchStatus } from '@/graphql/custom-types';
import { fetchEditions } from '@/lib/patchEditions';
import { otherEditionIds, patchDisplayName } from '@/lib/patchYears';

const client = generateClient();

type MountainPatch = {
  id: string;
  name: string;
  imageUrl?: string | null;
  delisted: boolean;
};

async function fetchPatches(mountainId: string): Promise<MountainPatch[]> {
  // Keyed by patch id so a mountain attached twice to one patch lists it once.
  const byId = new Map<string, MountainPatch>();
  const seriesKeys = new Set<string>();
  let nextToken: string | null | undefined = null;

  do {
    const res: Awaited<ReturnType<typeof fetchPage>> = await fetchPage(mountainId, nextToken);
    const page = res.data?.patchMountainsByMountain;
    for (const item of page?.items ?? []) {
      const patch = item?.patch;
      if (!patch) continue;
      // Missing status means published, as on the home page.
      if (patch.status === PatchStatus.DRAFT || patch.status === PatchStatus.ARCHIVED) continue;
      byId.set(patch.id, {
        id: patch.id,
        name: patchDisplayName(patch),
        imageUrl: patch.imageUrl,
        delisted: !!item?.delisted,
      });
      if (patch.seriesKey) seriesKeys.add(patch.seriesKey);
    }
    nextToken = page?.nextToken;
  } while (nextToken);

  // Show only the current year of a yearly patch. This needs every year, not just
  // the ones with this mountain: a peak dropped this year shouldn't show last year's.
  for (const id of otherEditionIds(await fetchEditions([...seriesKeys]))) byId.delete(id);

  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function fetchPage(mountainId: string, nextToken: string | null | undefined) {
  return client.graphql({
    query: patchesByMountain,
    variables: { mountainId, limit: 100, nextToken },
  });
}

/** Every visible patch this mountain counts toward. Renders nothing if there are none. */
export default function MountainPatches({ mountainId }: { mountainId: string }) {
  const [patches, setPatches] = useState<MountainPatch[]>([]);

  useEffect(() => {
    let alive = true;
    setPatches([]);

    fetchPatches(mountainId)
      .then((result) => {
        if (alive) setPatches(result);
      })
      .catch((e) => console.error('Error loading patches for mountain:', e));

    return () => {
      alive = false;
    };
  }, [mountainId]);

  if (!patches.length) return null;

  return (
    <section className="bg-white rounded shadow p-4 mt-6" data-testid="mountain-patches">
      <h2 className="text-lg font-semibold mb-3">Patches With This Mountain ({patches.length})</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {patches.map((patch) => (
          <li key={patch.id}>
            <Link
              href={`/patch/${patch.id}`}
              className="flex h-full items-center gap-3 rounded border border-gray-200 p-2 hover:bg-gray-50 hover:shadow-sm transition"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center">
                {patch.imageUrl ? (
                  // Decorative: the patch name is right beside it.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={patch.imageUrl} alt="" className="max-h-full max-w-full rounded object-contain" />
                ) : null}
              </span>
              <span className="font-medium text-blue-600">
                {patch.name}
                {patch.delisted ? (
                  <span className="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-700">Delisted</span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
