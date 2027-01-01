import { generateClient } from 'aws-amplify/api';
import { listPatchEditions } from '@/graphql/custom-queries';
import type { PatchEdition } from '@/graphql/custom-types';

const client = generateClient();

/** Every edition (any status) of the given yearly series. */
export async function fetchEditions(seriesKeys: string[]): Promise<PatchEdition[]> {
  if (!seriesKeys.length) return [];
  const out: PatchEdition[] = [];
  let nextToken: string | null | undefined = null;
  do {
    const page: Awaited<ReturnType<typeof fetchPage>> = await fetchPage(seriesKeys, nextToken);
    const conn = page.data?.listPatches;
    for (const item of conn?.items ?? []) if (item) out.push(item);
    nextToken = conn?.nextToken;
  } while (nextToken);
  return out;
}

function fetchPage(seriesKeys: string[], nextToken: string | null | undefined) {
  return client.graphql({
    query: listPatchEditions,
    variables: {
      filter: { or: seriesKeys.map((k) => ({ seriesKey: { eq: k } })) },
      limit: 1000,
      nextToken,
    },
  });
}
