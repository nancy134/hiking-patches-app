// app/patch/[id]/PatchDetailClient.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { generateClient } from 'aws-amplify/api';
import { listUserMountains } from '@/graphql/queries';
import { Patch, UserPatch, UserMountain } from '@/API';
import Header from '@/components/Header';
import { useAuth } from '@/context/auth-context';
import type { GraphQLResult } from '@aws-amplify/api';
import { UpdateUserPatchMutation, CreateUserPatchMutation } from '@/API';
import {
  getPatchWithMountainsPaged,
  userPatchesByUserByPatchFull,
  patchOwnersByPatch as patchOwnersByPatchQuery,
  listMyOwnerRequestsForPatch,
} from '@/graphql/custom-queries';
import Link from 'next/link';
import PatchOwnerRequestModal from '@/components/PatchOwnerRequestModal';
import PatchMountains from '@/components/PatchMountains';
import PatchHowTo from '@/components/PatchHowTo';
import ReferenceLinks from '@/components/ReferenceLinks';
import PatchProgress from '@/components/PatchProgress';
import ProgressSummary from '@/components/ProgressSummary';
import PatchTrails from '@/components/PatchTrails';
import PatchYears from '@/components/PatchYears';
import PatchGrid from '@/components/PatchGrid';
import { usePatchProgressSummary } from '@/hooks/usePatchProgressSummary';
import { useRelatedPatches } from '@/hooks/useRelatedPatches';
import { useOwnerEditingEnabled } from '@/lib/featureFlags';
import { formatWindow, hasDateWindow, patchDisplayName } from '@/lib/patchYears';

type UserMountainMap = {
  [mountainID: string]: UserMountain[];
};

const client = generateClient();

const customCreateUserPatch = `
  mutation CreateUserPatch($input: CreateUserPatchInput!) {
    createUserPatch(input: $input) {
      id
      patchID
      userID
      dateCompleted
      inProgress
      notes
      difficulty
      imageUrl
      createdAt
      updatedAt
    }
  }
`;

const customUpdateUserPatch = `
  mutation UpdateUserPatch($input: UpdateUserPatchInput!) {
    updateUserPatch(input: $input) {
      id
      patchID
      userID
      dateCompleted
      inProgress
      notes
      difficulty
      imageUrl
      createdAt
      updatedAt
    }
  }
`;

const customCreateUserMountain = `
mutation CreateUserMountain($input: CreateUserMountainInput!) {
  createUserMountain(input: $input) {
    id
    userID
    mountainID
    dateClimbed
  }
}
`;

export default function PatchDetailClient({ id }: { id: string }) {
  const [patch, setPatch] = useState<Patch | null>(null);
  const [loadingPatch, setLoadingPatch] = useState(true);
  const [dateCompleted, setDateCompleted] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [userPatch, setUserPatch] = useState<UserPatch | null>(null);
  const [isInProgress, setIsInProgress] = useState<boolean | null>(null);
  const [dates, setDates] = useState<{ [mountainId: string]: string }>({});
  const [userMountainMap, setUserMountainMap] = useState<UserMountainMap>({});
  const [isOwner, setIsOwner] = useState(false);
  const [hasOwnerRequest, setHasOwnerRequest] = useState(false);
  const [showOwnerModal, setShowOwnerModal] = useState(false);

  const { user } = useAuth();
  const { enabled: ownerEditingEnabled } = useOwnerEditingEnabled();

  useEffect(() => {
    const fetchPatch = async () => {
      try {
        const response = await client.graphql({
          query: getPatchWithMountainsPaged,
          variables: { id },
        });
        if ('data' in response) {
          setPatch((response.data?.getPatch as Patch) ?? null);
        }
      } catch (error) {
        console.error('Error fetching patch:', error);
      } finally {
        setLoadingPatch(false);
      }
    };

    if (id) fetchPatch();
    else setLoadingPatch(false);
  }, [id]);

  const fetchUserPatch = useCallback(async () => {
    if (!user?.userId || !id) return;
    try {
      const response = await client.graphql({
        query: userPatchesByUserByPatchFull,
        variables: { userID: user.userId, patchID: id, limit: 10 },
        authMode: 'userPool',
      });
      const items: UserPatch[] =
        (response as any).data?.userPatchesByUserByPatch?.items ?? [];
      // If duplicates exist, prefer the record with the most meaningful status
      const match = items.sort((a, b) => {
        const score = (p: UserPatch) =>
          p.dateCompleted ? 2 : p.inProgress ? 1 : 0;
        return score(b) - score(a);
      })[0] as UserPatch | undefined;
      if (match) {
        setUserPatch(match);
        if (match.dateCompleted) setDateCompleted(match.dateCompleted);
        else setDateCompleted(null);
        setDifficulty(match.difficulty?.toString() || '');
        setNotes(match.notes || '');
        setIsInProgress(match.inProgress !== undefined ? match.inProgress : null);
      } else {
        setUserPatch(null);
      }
    } catch (err) {
      console.error('Error fetching userPatch:', err);
    }
  }, [user, id]);

  useEffect(() => {
    fetchUserPatch();
  }, [fetchUserPatch]);

  useEffect(() => {
    const fetchOwnership = async () => {
      if (!user?.userId || !id) return;
      try {
        const ownersRes = await client.graphql({
          query: patchOwnersByPatchQuery,
          variables: { patchID: id, limit: 100 },
          authMode: 'userPool',
        });
        const owners = (ownersRes as any).data?.patchOwnersByPatch?.items ?? [];
        setIsOwner(owners.some((o: any) => o.userID === user.userId));

        // Only check for an existing request if they aren't already an owner.
        if (!owners.some((o: any) => o.userID === user.userId)) {
          const reqRes = await client.graphql({
            query: listMyOwnerRequestsForPatch,
            variables: { filter: { patchID: { eq: id } }, limit: 1 },
            authMode: 'userPool',
          });
          const reqs = (reqRes as any).data?.listPatchOwnerRequests?.items ?? [];
          setHasOwnerRequest(reqs.length > 0);
        }
      } catch (err) {
        console.error('Error fetching patch ownership:', err);
      }
    };
    fetchOwnership();
  }, [user, id]);

  const handleDateChange = (mountainId: string, value: string) => {
    setDates((prev) => ({ ...prev, [mountainId]: value }));
  };

  const handleSave = async (mountainId: string) => {
    const dateCompleted = dates[mountainId];
    if (!dateCompleted || !user?.username) return;

    try {
      await client.graphql({
        query: customCreateUserMountain,
        variables: {
          input: {
            userID: user.username,
            mountainID: mountainId,
            dateClimbed: dateCompleted,
          },
        },
        authMode: 'userPool',
      });
      alert('Saved!');
    } catch (err) {
      console.error('Error saving UserMountain:', err);
      alert('Failed to save');
    }
  };

  useEffect(() => {
    const fetchUserMountains = async () => {
      if (!user?.userId) return;
      try {
        const response = await client.graphql({
          query: listUserMountains,
          variables: { filter: { userID: { eq: user.userId } } },
          authMode: 'userPool',
        });
        const c_userMountainMap: Record<string, UserMountain[]> = {};
        response.data?.listUserMountains?.items?.forEach((um: UserMountain | null) => {
          if (um?.mountainID) {
            if (!c_userMountainMap[um.mountainID]) {
              c_userMountainMap[um.mountainID] = [];
            }
            c_userMountainMap[um.mountainID].push(um);
          }
        });
        setUserMountainMap(c_userMountainMap);
      } catch (err) {
        console.error('Error fetching user mountains:', err);
      }
    };

    fetchUserMountains();
  }, [user]);

  const handleInProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setIsInProgress(checked);
    if (checked) {
      setDateCompleted('');
    }
  };

  const canSubmit =
    isInProgress !== null && (isInProgress || Boolean(dateCompleted));

  const handleSubmit = async () => {
    if (!patch || !user?.userId) {
      setMessage('❌ Missing patch or user information.');
      return;
    }

    const input = {
      patchID: patch.id,
      userID: user.userId,
      dateCompleted: isInProgress ? null : dateCompleted || null,
      difficulty: difficulty ? parseInt(difficulty) : null,
      inProgress: isInProgress,
      notes: notes ? notes : null,
      ...(userPatch && { id: userPatch.id }),
    };

    try {
      const mutation = userPatch ? customUpdateUserPatch : customCreateUserPatch;
      const response = (await client.graphql({
        query: mutation,
        variables: { input },
        authMode: 'userPool',
      })) as GraphQLResult<UpdateUserPatchMutation | CreateUserPatchMutation>;

      let updatedUserPatch;

      if (userPatch) {
        const updateResponse = response as GraphQLResult<UpdateUserPatchMutation>;
        updatedUserPatch = updateResponse.data?.updateUserPatch;
      } else {
        const createResponse = response as GraphQLResult<CreateUserPatchMutation>;
        updatedUserPatch = createResponse.data?.createUserPatch;
      }

      if (updatedUserPatch) setUserPatch(updatedUserPatch as UserPatch);
      setMessage('🎉 Patch progress updated!');
      setShowModal(false);
    } catch (err) {
      console.error('Error submitting UserPatch:', err);
      setMessage('❌ Failed to mark patch as completed.');
    }
  };

  const {
    progress,
    loading: loadingProgress,
    refreshing: refreshingProgress,
    refresh: refreshProgress,
  } = usePatchProgressSummary(patch?.id ?? null, user?.userId ?? null);

  const { patches: relatedPatches, loading: loadingRelated } = useRelatedPatches(patch?.id ?? null, 4);

  const progressUnit = useMemo<'miles' | null>(() => {
    const raw: unknown = (patch as any)?.completionRule;
    if (!raw) return null;
    try {
      const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return obj?.type === 'trailMilesTarget' ? 'miles' : null;
    } catch {
      return null;
    }
  }, [patch]);

  if (loadingPatch) return <div className="p-4">Loading patch…</div>;

  if (!patch) return <div className="p-4">Patch not found.</div>;

  return (
    <>
      <div className="min-h-screen bg-gray-100">
        <div className="w-full max-w-6xl mx-auto p-4">
          <Header />

        <div className="flex flex-col md:flex-row md:items-start gap-6 mb-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2">{patchDisplayName(patch)}</h1>
            {patch.seriesKey && <PatchYears patchId={patch.id} seriesKey={patch.seriesKey} />}
            <p className="text-lg mb-2">{patch.description}</p>

            {Array.isArray(patch.regions) && patch.regions.length > 0 && (
              <p className="text-gray-700">
                <strong>Regions:</strong> {patch.regions.filter(Boolean).join(', ')}
              </p>
            )}

            {/* Overall Patch Status — your progress, boxed and set apart from the links */}
            {user && (
              <div className="mt-3 rounded-lg bg-gray-50 ring-1 ring-gray-200 p-3">
                <PatchProgress
                  patchId={patch.id}
                  userId={user.userId}
                  initialUserPatch={userPatch}
                  progressPercent={progress?.percent ?? null}
                  hasPeaks={!!patch.hasPeaks}
                  hasTrails={!!patch.hasTrails}
                  onUpdate={(newPatch) => {
                    setUserPatch(newPatch);
                    if (newPatch?.dateCompleted) {
                      setDateCompleted(newPatch.dateCompleted);
                    }
                  }}
                />
              </div>
            )}
          </div>

          {patch.imageUrl && (
            <img
              src={patch.imageUrl}
              alt={patch.name}
              className="w-40 h-auto"
            />
          )}
        </div>

        <PatchHowTo
          className="mt-6"
          howToGet={patch.howToGet}
          links={{
            website: patch.websiteUrl,
            facebook: patch.facebookUrl,
            alltrails: patch.alltrailsUrl,
            purchase: patch.purchaseUrl,
            form: patch.formUrl,
          }}
        />

        <ReferenceLinks
          className="mt-6"
          links={{
            website: (patch as any).websiteUrl,
            facebook: (patch as any).facebookUrl,
            alltrails: (patch as any).alltrailsUrl,
            purchase: (patch as any).purchaseUrl,
            form: (patch as any).formUrl,
          }}
        />

        {hasDateWindow(patch) && (
          <p className="mt-6 text-sm text-gray-700" data-testid="patch-window">
            <strong>Dates that count:</strong> {formatWindow(patch)}
          </p>
        )}

        {user ? (
          <>
            {(!!patch.hasPeaks || !!patch.hasTrails) && (
              <div className="bg-white p-4 rounded shadow mt-6">
                <ProgressSummary
                  loading={loadingProgress}
                  refreshing={refreshingProgress}
                  completed={progress?.completed ?? null}
                  denom={progress?.denom ?? null}
                  percent={progress?.percent ?? null}
                  note={progress?.note ?? null}
                  unit={progressUnit}
                  isPurchasable={patch.isPurchasable}
                  patchId={patch.id}
                />
              </div>
            )}

            {patch.hasPeaks && (
              <div className="bg-white p-4 rounded shadow mt-6">
                <PatchMountains
                  patchId={patch.id}
                  userId={user.userId}
                  startDate={patch.startDate}
                  endDate={patch.endDate}
                  onProgressShouldRefresh={() => { refreshProgress(); fetchUserPatch(); }}
                />
              </div>
            )}

            {patch.hasTrails && (
              <div className="bg-white p-4 rounded shadow mt-6">
                <PatchTrails
                  patchId={patch.id}
                  userId={user.userId}
                  startDate={patch.startDate}
                  endDate={patch.endDate}
                  onProgressShouldRefresh={() => { refreshProgress(); fetchUserPatch(); }}
                />
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mt-6 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className="text-2xl leading-none" aria-hidden>🥾</span>
                  <div>
                    <p className="text-lg font-semibold">Track your progress on this patch</p>
                    <p className="text-sm text-emerald-50">
                      Log every ascent and trail mile, and watch your patch fill in — it&apos;s free.
                    </p>
                  </div>
                </div>
                <Link
                  href={`/auth?redirect=/patch/${patch.id}`}
                  className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50 transition-colors text-center"
                >
                  Sign in — it&apos;s free
                </Link>
              </div>
            </div>

            {patch.hasPeaks && (
              <div className="bg-white p-4 mt-6 rounded shadow">
                <PatchMountains patchId={patch.id} />
              </div>
            )}

            {patch.hasTrails && (
              <div className="bg-white p-4 mt-6 rounded shadow">
                <PatchTrails patchId={patch.id} />
              </div>
            )}
          </>
        )}

        {!loadingRelated && relatedPatches.length > 0 && (
          <div className="bg-white p-4 rounded shadow mt-6">
            <h2 className="text-lg font-semibold mb-3">Related Patches</h2>
            <PatchGrid patches={relatedPatches} compact />
          </div>
        )}

        {user && ownerEditingEnabled && (
          <div className="mt-8 pt-4 border-t text-center">
            {isOwner ? (
              <Link
                href={`/owner/${patch.id}`}
                className="inline-block text-blue-600 underline font-medium"
              >
                Owner Dashboard →
              </Link>
            ) : hasOwnerRequest ? (
              <p className="text-sm text-gray-400">Your ownership request is under review.</p>
            ) : (
              <button
                onClick={() => setShowOwnerModal(true)}
                className="text-sm text-gray-500 underline hover:text-gray-700"
              >
                Are you the owner of this patch?
              </button>
            )}
          </div>
        )}
        </div>
      </div>

      {user && ownerEditingEnabled && (
        <PatchOwnerRequestModal
          open={showOwnerModal}
          onClose={() => setShowOwnerModal(false)}
          patchId={patch.id}
          patchName={patch.name}
          onSubmitted={() => setHasOwnerRequest(true)}
        />
      )}
    </>
  );
}

