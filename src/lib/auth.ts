export type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  verified: boolean;
  contactNumber?: string | null;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
};

const API_URL =
  import.meta.env?.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const AUTH_STORAGE_KEY = "casafind-auth-session";

export function readStoredAuth(): AuthSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function persistAuth(session: AuthSession | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (!session) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export async function graphqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  session?: AuthSession | null,
): Promise<T> {
  const response = await fetch(`${API_URL}/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();

  if (!response.ok || payload.errors?.length) {
    throw new Error(payload.errors?.[0]?.message ?? "Authentication request failed");
  }

  return payload.data as T;
}

export type SavedProperty = {
  id: string;
  title: string;
  description: string | null;
  listingType: "sale" | "rent";
  propertyType: "condo" | "house" | "townhouse" | "apartment" | "commercial" | "land";
  property_type?: "condo" | "house" | "townhouse" | "apartment" | "commercial" | "land";
  price: number;
  roomCount: number;
  bathroomCount: number;
  parkingCount: number;
  propertySize: number | null;
  lotSize: number | null;
  imageUrl: string | null;
  detailImageUrl: string | null;
  address: string | null;
  yearBuilt: number | null;
  furnishing: string | null;
};

const SAVED_PROPERTY_FIELDS = `
  id
  title
  description
  listingType
  propertyType
  price
  roomCount
  bathroomCount
  parkingCount
  propertySize
  lotSize
  imageUrl
  detailImageUrl
  address
  yearBuilt
  furnishing
`;

export async function getSavedProperties(session: AuthSession): Promise<SavedProperty[]> {
  const data = await graphqlRequest<{ savedProperties: Array<Record<string, unknown>> }>(
    `query { savedProperties { ${SAVED_PROPERTY_FIELDS} } }`,
    undefined,
    session,
  );
  const approvedPropertyTypes = new Set([
    "condo",
    "house",
    "townhouse",
    "apartment",
    "commercial",
    "land",
  ]);

  return (data.savedProperties ?? []).map((item) => {
    const propertyType =
      (item.propertyType as string | undefined) ??
      (item.property_type as string | undefined);

    return {
      ...item,
      id: String(item.id),
      listingType: (item.listingType as "sale" | "rent") ?? "sale",
      propertyType: approvedPropertyTypes.has(propertyType ?? "")
        ? (propertyType as SavedProperty["propertyType"])
        : "house",
    } as SavedProperty;
  });
}

export async function saveProperty(propertyId: string, session: AuthSession): Promise<boolean> {
  const data = await graphqlRequest<{ saveProperty: boolean }>(
    `mutation saveProperty($propertyId: String!) { saveProperty(propertyId: $propertyId) }`,
    { propertyId },
    session,
  );
  return data.saveProperty;
}

export async function unsaveProperty(propertyId: string, session: AuthSession): Promise<boolean> {
  const data = await graphqlRequest<{ unsaveProperty: boolean }>(
    `mutation unsaveProperty($propertyId: String!) { unsaveProperty(propertyId: $propertyId) }`,
    { propertyId },
    session,
  );
  return data.unsaveProperty;
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const data = await graphqlRequest<{ login: { token: string; user: AuthUser } }>(`
    mutation {
      login(email: ${JSON.stringify(email)}, password: ${JSON.stringify(password)}) {
        token
        user {
          id
          firstName
          lastName
          email
          role
          verified
          contactNumber
        }
      }
    }
  `);

  if (!data.login) {
    throw new Error("Unable to sign in.");
  }

  return {
    token: data.login.token,
    user: data.login.user,
  };
}

export type SignUpRole = "SEEKER" | "LISTER";

export async function signUp(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  role: SignUpRole = "SEEKER",
): Promise<AuthSession> {
  const data = await graphqlRequest<{ register: { token: string; user: AuthUser } }>(`
    mutation {
      register(
        firstName: ${JSON.stringify(firstName)},
        lastName: ${JSON.stringify(lastName)},
        email: ${JSON.stringify(email)},
        password: ${JSON.stringify(password)},
        role: ${JSON.stringify(role)}
      ) {
        token
        user {
          id
          firstName
          lastName
          email
          role
          verified
          contactNumber
        }
      }
    }
  `);

  if (!data.register) {
    throw new Error("Unable to create account.");
  }

  return {
    token: data.register.token,
    user: data.register.user,
  };
}
