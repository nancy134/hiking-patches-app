'use client';

import { useState } from 'react';
import { generateClient } from 'aws-amplify/api';
import type { Patch } from '@/API';
import { createPatch, createPatchMountain, createPatchTrail, updatePatch } from '@/graphql/mutations';
import { patchMountainsByPatch, patchTrailsByPatch } from '@/graphql/queries';
import { PatchStatus } from '@/graphql/custom-types';
import { addYear, patchDisplayName, todayYmd } from '@/lib/patchYears';

const client = generateClient();

type Year = { label: string; start: string; end: string };

// "2026" -> "2027", "2026-27" -> "2027-28", "Winter 2026" -> "Winter 2027"
const nextLabel = (label: string) =>
  label.replace(/\d+/g, (n) => String(Number(n) + 1).padStart(n.length, '0'));

async function fetchAll(query: string, variables: Record<string, unknown>, field: string) {
  const out: any[] = [];
  let nextToken: string | null = null;
  do {
    const r: any = await client.graphql({ query, variables: { ...variables, limit: 200, nextToken } });
    out.push(...(r.data?.[field]?.items ?? []).filter(Boolean));
    nextToken = r.data?.[field]?.nextToken ?? null;
  } while (nextToken);
  return out;
}

/**
 * Copies a yearly patch, with its peaks and trails, into a draft for the next year.
 * The first time, it also records which year the existing patch is for.
 */
export default function NewYearModal({
  patch,
  onClose,
  onCreated,
}: {
  patch: Patch;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [thisYear, setThisYear] = useState<Year>(() => {
    const y = Number(todayYmd().slice(0, 4)) - 1;
    return {
      label: patch.yearLabel || String(y),
      start: patch.startDate || `${y}-01-01`,
      end: patch.endDate || `${y}-12-31`,
    };
  });
  const [newYear, setNewYear] = useState<Year>(() => ({
    label: nextLabel(thisYear.label),
    start: addYear(thisYear.start),
    end: addYear(thisYear.end),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (thisYear.end < thisYear.start || newYear.end < newYear.start) {
      setError('The last day must be after the first day.');
      return;
    }
    if (newYear.start <= thisYear.start) {
      setError('The new year must start after the existing one.');
      return;
    }
    setError(null);
    setSaving(true);

    const seriesKey = patch.seriesKey || (patch.name ?? '').trim();
    let newId: string | undefined;
    try {
      // Read everything first, so a failed read leaves nothing behind.
      const [mountains, trails] = await Promise.all([
        fetchAll(patchMountainsByPatch, { patchPatchMountainsId: patch.id }, 'patchMountainsByPatch'),
        fetchAll(patchTrailsByPatch, { patchPatchTrailsId: patch.id }, 'patchTrailsByPatch'),
      ]);

      const created: any = await client.graphql({
        query: createPatch,
        variables: {
          input: {
            name: patch.name,
            description: patch.description,
            howToGet: patch.howToGet,
            imageUrl: patch.imageUrl,
            websiteUrl: patch.websiteUrl,
            facebookUrl: patch.facebookUrl,
            alltrailsUrl: patch.alltrailsUrl,
            purchaseUrl: patch.purchaseUrl,
            formUrl: patch.formUrl,
            regions: patch.regions,
            difficulty: patch.difficulty,
            latitude: patch.latitude,
            longitude: patch.longitude,
            popularity: patch.popularity,
            hasPeaks: patch.hasPeaks,
            hasTrails: patch.hasTrails,
            completionRule: patch.completionRule,
            isPurchasable: patch.isPurchasable,
            seasons: patch.seasons,
            // Draft until the admin has checked it, so the old year stays on show.
            status: PatchStatus.DRAFT,
            isYearly: true,
            seriesKey,
            yearLabel: newYear.label.trim(),
            startDate: newYear.start,
            endDate: newYear.end,
          },
        },
        authMode: 'userPool',
      });
      newId = created.data?.createPatch?.id;
      if (!newId) throw new Error('The new patch was not created.');

      for (const m of mountains) {
        await client.graphql({
          query: createPatchMountain,
          variables: {
            input: {
              patchPatchMountainsId: newId,
              mountainPatchMountainsId: m.mountainPatchMountainsId,
              delisted: m.delisted,
            },
          },
          authMode: 'userPool',
        });
      }
      for (const t of trails) {
        await client.graphql({
          query: createPatchTrail,
          variables: {
            input: {
              patchPatchTrailsId: newId,
              trailPatchTrailsId: t.trailPatchTrailsId,
              requiredMiles: t.requiredMiles,
            },
          },
          authMode: 'userPool',
        });
      }

      await client.graphql({
        query: updatePatch,
        variables: {
          input: {
            id: patch.id,
            seriesKey,
            yearLabel: thisYear.label.trim(),
            startDate: thisYear.start,
            endDate: thisYear.end,
          },
        },
        authMode: 'userPool',
      });
      onCreated();
    } catch (err) {
      console.error('Error starting a new year:', err);
      const detail = (err as any)?.errors?.[0]?.message ?? (err instanceof Error ? err.message : '');
      setError(
        newId
          ? `The new year was only partly copied. Delete the draft "${patchDisplayName({
              name: patch.name,
              yearLabel: newYear.label,
            })}" and try again. ${detail}`
          : `Could not start a new year. ${detail}`
      );
      setSaving(false);
    }
  };

  const fields = (title: string, year: Year, set: (y: Year) => void) => (
    <fieldset className="rounded border p-3 space-y-2">
      <legend className="px-1 font-semibold">{title}</legend>
      <label className="block text-sm">
        Year shown
        <input
          value={year.label}
          onChange={(e) => set({ ...year, label: e.target.value })}
          required
          className="mt-1 w-full rounded border p-2"
        />
      </label>
      <label className="block text-sm">
        First day
        <input
          type="date"
          value={year.start}
          onChange={(e) => set({ ...year, start: e.target.value })}
          required
          className="mt-1 w-full rounded border p-2"
        />
      </label>
      <label className="block text-sm">
        Last day
        <input
          type="date"
          value={year.end}
          onChange={(e) => set({ ...year, end: e.target.value })}
          required
          className="mt-1 w-full rounded border p-2"
        />
      </label>
    </fieldset>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-year-title"
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded bg-white p-6 shadow-lg"
      >
        <h2 id="new-year-title" className="text-xl font-bold">
          Start a new year: {patch.name}
        </h2>
        <p className="text-sm text-gray-600">
          This copies the patch and its peaks and trails into a new draft. Hikers keep seeing the existing year until you
          publish the draft and its first day arrives.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields('Existing patch', thisYear, setThisYear)}
          {fields('New patch', newYear, setNewYear)}
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded border px-4 py-2">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Copying…' : 'Create draft'}
          </button>
        </div>
      </form>
    </div>
  );
}
