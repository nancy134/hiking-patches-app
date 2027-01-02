import * as APITypes from "../API";
import type { ListPatchEditionsQuery, PatchesByMountainQuery, PatchesByMountainQueryVariables } from "./custom-types";

// Brands a hand-written operation string the same way the generated queries.ts
// does, so `client.graphql()` picks the typed overload and returns
// GraphQLResult<T> instead of the untyped GraphQLResult<any> | Subscription
// union. Without this, assigning the result to GraphQLResult<ListXQuery> is a
// type error (TS2322).
type GeneratedQuery<InputType, OutputType> = string & {
  __generatedQueryInput: InputType;
  __generatedQueryOutput: OutputType;
};

// Custom query backed by an AppSync resolver (not in the model schema), so it
// must live here — keeping it in the auto-generated queries.ts gets it wiped on
// every `amplify push` codegen.
export const getRelatedPatches = /* GraphQL */ `query GetRelatedPatches($limit: Int, $patchId: ID!) {
  getRelatedPatches(limit: $limit, patchId: $patchId) {
    description
    difficulty
    hasPeaks
    hasTrails
    id
    imageUrl
    isPurchasable
    matchScore
    name
    popularity
    regions
    __typename
  }
}
`;

export const listUserPatchesWithPatch = /* GraphQL */ `
  query ListUserPatchesWithPatch($filter: ModelUserPatchFilterInput, $limit: Int, $nextToken: String) {
    listUserPatches(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        patchID
        userID
        dateCompleted
        notes
        difficulty
        imageUrl
        inProgress
	wishlisted
        createdAt
        updatedAt
        patch {
          id
          name
          description
          howToGet
          imageUrl
          regions
          difficulty
	  hasPeaks
          createdAt
          updatedAt
        }
      }
      nextToken
    }
  }
`;

export const getPatchWithMountainsPaged = /* GraphQL */ `
  query GetPatchWithMountains($id: ID!, $limit: Int, $nextToken: String) {
    getPatch(id: $id) {
      id
      name
      description
      howToGet
      imageUrl
      websiteUrl
      facebookUrl
      alltrailsUrl
      purchaseUrl
      formUrl
      regions
      difficulty
      popularity
      hasPeaks
      hasTrails
      completionRule
      isPurchasable
      seriesKey
      yearLabel
      startDate
      endDate
      patchMountains(limit: $limit, nextToken: $nextToken) {
        items {
          id
	  delisted
          mountain {
            id
            name
            elevation
            latitude
            longitude
            city
            state
          }
        }
        nextToken
      }
    }
  }
`;

export const listPatchMountainsWithMountain = /* GraphQL */ `
  query ListPatchMountainsWithMountain(
    $filter: ModelPatchMountainFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listPatchMountains(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        createdAt
        updatedAt
	delisted
        patchPatchMountainsId
        mountainPatchMountainsId
        mountain {
          id
          name
          elevation
	  city
	  state
	  latitude
	  longitude
        }
      }
      nextToken
    }
  }
`;

export const listPatchMountainsWithPatch = /* GraphQL */ `
  query ListPatchMountainsWithPatch(
    $filter: ModelPatchMountainFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listPatchMountains(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        createdAt
        updatedAt
        patchPatchMountainsId
        mountainPatchMountainsId
        patch {
          id
          name
        }
      }
      nextToken
    }
  }
`;

export const getPatchCompletionRule = /* GraphQL */ `
  query GetPatchCompletionRule($id: ID!) {
    getPatch(id: $id) {
      id
      name
      completionRule
    }
  }
`;

export const createUserPatchLite = /* GraphQL */ `
  mutation CreateUserPatchLite($input: CreateUserPatchInput!) {
    createUserPatch(input: $input) {
      id patchID userID wishlisted inProgress dateCompleted
    }
  }
`;

export const updateUserPatchLite = /* GraphQL */ `
  mutation UpdateUserPatchLite($input: UpdateUserPatchInput!) {
    updateUserPatch(input: $input) {
      id patchID userID wishlisted inProgress dateCompleted
    }
  }
`;

export const customCreateUserPatch = `
  mutation customCreateUserPatch($input: CreateUserPatchInput!) {
    createUserPatch(input: $input) {
      id
      patchID
      userID
      dateCompleted
      inProgress
      notes
      difficulty
      imageUrl
      wishlisted
      createdAt
      updatedAt
    }
  }
`;

export const customUpdateUserPatch = `
  mutation customUpdateUserPatch($input: UpdateUserPatchInput!) {
    updateUserPatch(input: $input) {
      id
      patchID
      userID
      dateCompleted
      inProgress
      notes
      difficulty
      imageUrl
      wishlisted
      createdAt
      updatedAt
    }
  }
`;

export const userPatchesByUser = /* GraphQL */ `
  query UserPatchesByUser($userID: String!, $limit: Int, $nextToken: String) {
    userPatchesByUserByPatch(userID: $userID, limit: $limit, nextToken: $nextToken) {
      items {
        id patchID userID wishlisted inProgress dateCompleted
        notes difficulty imageUrl createdAt updatedAt
      }
      nextToken
    }
  }
`;

export const userPatchesByUserByPatchLite = /* GraphQL */ `
  query UserPatchesByUserByPatchLite($userID: String!, $patchID: ID!, $limit: Int) {
    userPatchesByUserByPatch(userID: $userID, patchID: { eq: $patchID }, limit: $limit) {
      items { id patchID userID wishlisted inProgress dateCompleted }
      nextToken
    }
  }
`;

export const userPatchesByUserByPatchFull = /* GraphQL */ `
  query UserPatchesByUserByPatchFull($userID: String!, $patchID: ID!, $limit: Int) {
    userPatchesByUserByPatch(userID: $userID, patchID: { eq: $patchID }, limit: $limit) {
      items {
        id patchID userID wishlisted inProgress dateCompleted
        notes difficulty imageUrl createdAt updatedAt
      }
      nextToken
    }
  }
`;

export const listPatchTrailsWithPatch = /* GraphQL */ `
  query ListPatchTrailsWithPatch($limit: Int, $nextToken: String, $filter: ModelPatchTrailFilterInput) {
    listPatchTrails(limit: $limit, nextToken: $nextToken, filter: $filter) {
      items {
        id
        patchPatchTrailsId
        trailPatchTrailsId
        requiredMiles
        patch { id name description createdAt }
      }
      nextToken
    }
  }
`;

export const getPatchWithTrailsPaged = /* GraphQL */ `
  query GetPatchWithTrails($id: ID!, $limit: Int, $nextToken: String) {
    getPatch(id: $id) {
      id
      name
      patchTrails(limit: $limit, nextToken: $nextToken) {
        items {
          id
          requiredMiles
          trailPatchTrailsId
          trail {
            id
            name
            lengthMiles
          }
        }
        nextToken
      }
    }
  }
`;

export const listPatchTrailsWithTrail = /* GraphQL */ `
  query ListPatchTrailsWithTrail($filter: ModelPatchTrailFilterInput, $limit: Int, $nextToken: String) {
    listPatchTrails(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        requiredMiles
        patchPatchTrailsId
        trailPatchTrailsId
        trail {
          id
          name
          lengthMiles
        }
      }
      nextToken
    }
  }
`;

export const getTrailPublic = /* GraphQL */ `query GetTrailPublic($id: ID!) {
  getTrail(id: $id) {
    id
    name
    description
    lengthMiles
    alltrailsUrl
    trailLinkUrl
    createdAt
    updatedAt
    __typename
  }
}
`;

export const getMountainPublic = /* GraphQL */ `
  query GetMountainPublic($id: ID!) {
    getMountain(id: $id) {
      id
      name
      elevation
      latitude
      longitude
      city
      state
      alltrailsUrl
      peakbaggerUrl
      weatherUrl
      createdAt
      updatedAt
    }
  }
`;

// Patches a mountain counts toward — used on the mountain detail page.
export const patchesByMountain = /* GraphQL */ `
  query PatchesByMountain($mountainId: ID!, $limit: Int, $nextToken: String) {
    patchMountainsByMountain(
      mountainPatchMountainsId: $mountainId
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        id
        delisted
        patch {
          id
          name
          imageUrl
          status
          seriesKey
          yearLabel
          startDate
          endDate
        }
      }
      nextToken
    }
  }
` as GeneratedQuery<PatchesByMountainQueryVariables, PatchesByMountainQuery>;

// Just enough of each patch to work out which edition of a yearly patch is current.
export const listPatchEditions = /* GraphQL */ `
  query ListPatchEditions($filter: ModelPatchFilterInput, $limit: Int, $nextToken: String) {
    listPatches(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        name
        status
        seriesKey
        yearLabel
        startDate
        endDate
      }
      nextToken
    }
  }
` as GeneratedQuery<APITypes.ListPatchesQueryVariables, ListPatchEditionsQuery>;

// ─── Patch ownership ─────────────────────────────────────────────────────────

// All owners for a patch — used on the patch detail page to derive `isOwner`.
export const patchOwnersByPatch = /* GraphQL */ `
  query PatchOwnersByPatch($patchID: ID!, $limit: Int, $nextToken: String) {
    patchOwnersByPatch(patchID: $patchID, limit: $limit, nextToken: $nextToken) {
      items { id userID userEmail patchName }
      nextToken
    }
  }
`;

// The signed-in user's own ownership requests (owner-auth auto-filters to the
// caller), narrowed to one patch — used to avoid re-showing the "Are you the
// owner?" prompt after they've already applied.
export const listMyOwnerRequestsForPatch = /* GraphQL */ `
  query ListMyOwnerRequestsForPatch($filter: ModelPatchOwnerRequestFilterInput, $limit: Int) {
    listPatchOwnerRequests(filter: $filter, limit: $limit) {
      items { id patchID status }
    }
  }
`;

// Admin view: all ownership requests with full detail.
export const listAllOwnerRequests = /* GraphQL */ `
  query ListAllOwnerRequests($limit: Int, $nextToken: String) {
    listPatchOwnerRequests(limit: $limit, nextToken: $nextToken) {
      items { id patchID patchName userID userEmail message status createdAt }
      nextToken
    }
  }
`;

// Admin view: all owner records (lightweight) — used to badge patches that
// have at least one owner.
export const listAllPatchOwners = /* GraphQL */ `
  query ListAllPatchOwners($limit: Int, $nextToken: String) {
    listPatchOwners(limit: $limit, nextToken: $nextToken) {
      items { id patchID }
      nextToken
    }
  }
`;

// Admin view: the notification feed (newest-first sorting done client-side).
export const listAdminNotificationsCustom = /* GraphQL */ `
  query ListAdminNotifications($limit: Int, $nextToken: String) {
    listAdminNotifications(limit: $limit, nextToken: $nextToken) {
      items { id type title body link read createdAt }
      nextToken
    }
  }
`;

// ─── App settings / feature flags ────────────────────────────────────────────

// Reads a single key/value setting (e.g. OWNER_EDITING_ENABLED). Any signed-in
// user may read; see src/lib/featureFlags.ts.
export const getAppSettingCustom = /* GraphQL */ `
  query GetAppSetting($key: String!) {
    getAppSetting(key: $key) { key value }
  }
`;

// ─── Admin list queries ──────────────────────────────────────────────────────
// These mirror the generated listPatches/listMountains/listTrails but ADD the
// reference-link fields (websiteUrl, facebookUrl, etc.). The admin pages feed a
// list item straight into the edit modal, so if these fields aren't selected the
// modal loads them blank and the next save wipes them. Keep field selections in
// sync with the generated queries when adding new columns.
export const listPatchesAdmin = /* GraphQL */ `
  query ListPatchesAdmin($filter: ModelPatchFilterInput, $limit: Int, $nextToken: String) {
    listPatches(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        name
        description
        howToGet
        imageUrl
        websiteUrl
        facebookUrl
        alltrailsUrl
        purchaseUrl
        formUrl
        regions
        difficulty
        latitude
        longitude
        popularity
        hasPeaks
        hasTrails
        completionRule
        isPurchasable
        status
        seasons
        isYearly
        seriesKey
        yearLabel
        startDate
        endDate
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
` as GeneratedQuery<
  APITypes.ListPatchesQueryVariables,
  APITypes.ListPatchesQuery
>;

export const listMountainsAdmin = /* GraphQL */ `
  query ListMountainsAdmin($filter: ModelMountainFilterInput, $limit: Int, $nextToken: String) {
    listMountains(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        name
        elevation
        latitude
        longitude
        city
        state
        alltrailsUrl
        peakbaggerUrl
        weatherUrl
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
` as GeneratedQuery<
  APITypes.ListMountainsQueryVariables,
  APITypes.ListMountainsQuery
>;

export const listTrailsAdmin = /* GraphQL */ `
  query ListTrailsAdmin($filter: ModelTrailFilterInput, $limit: Int, $nextToken: String) {
    listTrails(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        name
        description
        lengthMiles
        alltrailsUrl
        trailLinkUrl
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
` as GeneratedQuery<
  APITypes.ListTrailsQueryVariables,
  APITypes.ListTrailsQuery
>;
