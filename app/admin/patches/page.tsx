'use client';

import { useEffect, useState } from 'react';
import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { uploadData } from 'aws-amplify/storage';
import { generateClient } from 'aws-amplify/api';
import {
  createPatch,
  updatePatch,
  deletePatch
} from '@/graphql/mutations';
import Header from '@/components/Header';
import { s3Bucket as bucket, s3Region as region } from '@/lib/config';
import { Patch, Difficulty } from '@/API';
import { useAuth } from '@/context/auth-context';
import PatchFormModal from '@/components/PatchFormModal';
import NewYearModal from '@/components/NewYearModal';
import { patchDisplayName } from '@/lib/patchYears';
import { listAllPatchOwners, listPatchesAdmin } from '@/graphql/custom-queries';
import Link from 'next/link';
const client = generateClient();

export default function AdminPage() {
  const [patches, setPatches] = useState<Patch[]>([]);
  const [ownedPatchIds, setOwnedPatchIds] = useState<Set<string>>(new Set());
  const [editingPatch, setEditingPatch] = useState<Partial<Patch> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newYearPatch, setNewYearPatch] = useState<Patch | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { user, isAdmin } = useAuth();
  const [selectedState, setSelectedState] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const uniqueStates = Array.from(
    new Set(patches.flatMap(p => p.regions ?? []).filter((r): r is string => !!r))
  ).sort();

  const patchesPerPage = 25;
  const indexOfLastPatch = currentPage * patchesPerPage;
  const indexOfFirstPatch = indexOfLastPatch - patchesPerPage;

  const filteredPatches = patches.filter(patch => {
    const matchesState =
      selectedState === 'All' || patch.regions?.includes(selectedState);

    const matchesName =
      patchDisplayName(patch).toLowerCase().includes(searchTerm.toLowerCase());

    return matchesState && matchesName;
  });

  const totalPages = Math.ceil(filteredPatches.length / patchesPerPage);
  const currentPatches = filteredPatches.slice(indexOfFirstPatch, indexOfLastPatch);

  useEffect(() => {
    fetchPatches();
    fetchOwnedPatchIds();
  }, []);

  const fetchPatches = async () => {
    // Without a limit AppSync returns only the first 100, so follow nextToken.
    const all: Patch[] = [];
    let nextToken: string | null = null;
    do {
      const r: any = await client.graphql({
        query: listPatchesAdmin,
        variables: { limit: 1000, ...(nextToken ? { nextToken } : {}) },
      });
      const page = r.data?.listPatches;
      all.push(...((page?.items ?? []).filter(Boolean) as Patch[]));
      nextToken = page?.nextToken ?? null;
    } while (nextToken);
    setPatches(all);
  };

  const fetchOwnedPatchIds = async () => {
    try {
      const ids = new Set<string>();
      let nextToken: string | null = null;
      do {
        const res = (await client.graphql({
          query: listAllPatchOwners,
          variables: { limit: 1000, nextToken },
          authMode: 'userPool',
        })) as {
          data?: {
            listPatchOwners?: {
              items?: Array<{ patchID?: string }>;
              nextToken?: string | null;
            };
          };
        };
        const conn = res.data?.listPatchOwners;
        for (const o of conn?.items ?? []) {
          if (o?.patchID) ids.add(o.patchID);
        }
        nextToken = conn?.nextToken ?? null;
      } while (nextToken);
      setOwnedPatchIds(ids);
    } catch (err) {
      console.error('Error fetching patch owners:', err);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this patch?');
    if (!confirmDelete) return;

    await client.graphql({
      query: deletePatch,
      variables: { input: { id } },
      authMode: 'userPool',
    });
    fetchPatches();
  };

  // Only from the newest year, drafts included, so the same year isn't created twice.
  const canStartNewYear = (patch: Patch) =>
    !!patch.isYearly &&
    !patches.some(
      (p) => !!patch.seriesKey && p.seriesKey === patch.seriesKey && (p.startDate ?? '') > (patch.startDate ?? '')
    );

  const handleEdit = (patch: Patch) => {
    setEditingPatch(patch);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingPatch(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPatch(null);
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  if (isAdmin === null) return <p className="p-6">Checking permissions...</p>;
  if (!isAdmin) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <Header />
        <p className="p-6 text-red-600 font-semibold">⛔ Access denied. Admins only.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Header />
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">🛠️ Admin: Manage Hiking Patches</h1>
        <button
          onClick={handleAddNew}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Add Patch
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center">
          <label htmlFor="stateFilter" className="mr-2 font-semibold">Filter by State:</label>
          <select
            id="stateFilter"
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="border px-2 py-1 rounded"
          >
            <option value="All">All</option>
            {uniqueStates.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center">
          <label htmlFor="search" className="mr-2 font-semibold">Search by Name:</label>
          <input
            id="search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border px-2 py-1 rounded w-64"
            placeholder="Enter patch name..."
          />
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <PatchFormModal
          patch={editingPatch}
          onClose={closeModal}
          onSaved={() => {
            closeModal();
            fetchPatches();
          }}
        />
      )}

      {newYearPatch && (
        <NewYearModal
          patch={newYearPatch}
          onClose={() => setNewYearPatch(null)}
          onCreated={() => {
            setNewYearPatch(null);
            fetchPatches();
          }}
        />
      )}

      <table className="w-full table-auto border border-collapse mb-4">
        <thead>
          <tr className="bg-gray-200">
            <th className="border px-4 py-2">Name</th>
            <th className="border px-4 py-2">Description</th>
            <th className="border px-4 py-2">Image</th>
            <th className="border px-4 py-2">Regions</th>
            <th className="border px-4 py-2">Difficulty</th>
            <th className="border px-4 py-2">Popularity</th>
            <th className="border px-4 py-2">Peaks</th>
            <th className="border px-4 py-2">User Progress</th>
            <th className="border px-4 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {currentPatches.map((patch) => (
            <tr key={patch.id}>
<td className="border px-4 py-2">
  <Link href={`/admin/patches/${patch.id}`} className="text-blue-600 underline">
    {patchDisplayName(patch)}
  </Link>
  {ownedPatchIds.has(patch.id) && (
    <span className="ml-2 text-xs px-2 py-0.5 rounded bg-green-100 text-green-800 font-medium">
      Owner
    </span>
  )}
  <br />
  <span className="text-xs text-gray-500">{patch.id}</span>
</td>

              <td className="border px-4 py-2">{patch.description}</td>
              <td className="border px-4 py-2">
                <div
                  className="inline-flex items-center justify-center rounded p-1"
                  style={{
                    backgroundImage: 'repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%)',
                    backgroundSize: '16px 16px',
                  }}
                >
                  <img src={patch.imageUrl ?? ''} alt={patch.name ?? 'Patch image'} className="h-16" />
                </div>
              </td>
              <td className="border px-4 py-2">{(patch.regions ?? []).join(', ')}</td>
              <td className="border px-4 py-2">{patch.difficulty}</td>
              <td className="border px-4 py-2">{patch.popularity}</td>
              <td className="border px-4 py-2">{patch.hasPeaks ? "Yes" : "No"}</td>
              <td className="border px-4 py-2">
                <Link href={`/admin/patch-progress/${patch.id}`} className="text-blue-600 underline">
                  View Progress
                </Link>
              </td>
              <td className="border px-4 py-2 space-x-2">
                <button onClick={() => handleEdit(patch)} className="text-blue-600 underline">
                  Edit
                </button><br/>
                {canStartNewYear(patch) && (
                  <>
                    <button onClick={() => setNewYearPatch(patch)} className="text-blue-600 underline">
                      Start new year
                    </button><br/>
                  </>
                )}
                <button onClick={() => handleDelete(patch.id)} className="text-red-600 underline">
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between items-center">
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-3 py-1 bg-gray-300 rounded disabled:opacity-50"
        >
          ⬅ Previous
        </button>
        <span className="text-sm text-gray-700">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="px-3 py-1 bg-gray-300 rounded disabled:opacity-50"
        >
          Next ➡
        </button>
      </div>
    </div>
  );
}

