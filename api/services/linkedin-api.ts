/**
 * LinkedIn Official API Service
 * All operations use LinkedIn's approved API endpoints only.
 * Zero scraping. Zero browser automation. Zero ToS violations.
 */

const LINKEDIN_API_BASE = "https://api.linkedin.com/rest";
const LINKEDIN_VERSION = "202604";

interface LinkedInHeaders extends Record<string, string> {
  Authorization: string;
  "Linkedin-Version": string;
  "X-Restli-Protocol-Version": string;
  "Content-Type": string;
}

function getHeaders(accessToken: string): LinkedInHeaders {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Linkedin-Version": LINKEDIN_VERSION,
    "X-Restli-Protocol-Version": "2.0.0",
    "Content-Type": "application/json",
  };
}

// ── Post Publishing ──────────────────────────

export interface CreatePostOptions {
  authorUrn: string;
  commentary: string;
  visibility?: "PUBLIC" | "CONNECTIONS";
}

export async function createTextPost(
  accessToken: string,
  opts: CreatePostOptions
) {
  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn text post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

export async function createImagePost(
  accessToken: string,
  opts: CreatePostOptions & { imageUrns: string[] }
) {
  const content =
    opts.imageUrns.length === 1
      ? { media: { id: opts.imageUrns[0] } }
      : {
          multiImage: {
            images: opts.imageUrns.map((id) => ({ id })),
          },
        };

  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content,
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn image post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

export async function createVideoPost(
  accessToken: string,
  opts: CreatePostOptions & { videoUrn: string }
) {
  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: { media: { id: opts.videoUrn } },
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn video post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

export async function createDocumentPost(
  accessToken: string,
  opts: CreatePostOptions & { documentUrn: string }
) {
  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: { media: { id: opts.documentUrn } },
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn document post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

export async function createPollPost(
  accessToken: string,
  opts: CreatePostOptions & {
    options: string[];
    durationHours?: number;
  }
) {
  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: {
      poll: {
        options: opts.options.map((text) => ({ text })),
        duration: (opts.durationHours || 72) * 3600 * 1000,
      },
    },
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn poll post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

export async function createLinkPost(
  accessToken: string,
  opts: CreatePostOptions & { linkUrl: string }
) {
  const body = {
    author: opts.authorUrn,
    commentary: opts.commentary,
    visibility: opts.visibility || "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: {
      article: {
        source: opts.linkUrl,
        title: opts.commentary.slice(0, 200),
      },
    },
    lifecycleState: "PUBLISHED",
  };

  const res = await fetch(`${LINKEDIN_API_BASE}/posts`, {
    method: "POST",
    headers: getHeaders(accessToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn link post failed: ${res.status} ${err}`);
  }

  return {
    urn: res.headers.get("x-restli-id") || "",
    status: res.status,
  };
}

// ── Media Upload ─────────────────────────────

export async function uploadImage(
  accessToken: string,
  imageBuffer: Buffer,
  ownerUrn: string,
  filename = "image.jpg"
): Promise<string> {
  // Step 1: Register upload
  const registerRes = await fetch(
    `${LINKEDIN_API_BASE}/images?action=initializeUpload`,
    {
      method: "POST",
      headers: getHeaders(accessToken),
      body: JSON.stringify({
        initializeUploadRequest: {
          owner: ownerUrn,
          fileSizeBytes: imageBuffer.length,
          filename,
        },
      }),
    }
  );

  if (!registerRes.ok) {
    const err = await registerRes.text();
    throw new Error(`LinkedIn image upload init failed: ${registerRes.status} ${err}`);
  }

  const registerData = await registerRes.json() as any;
  const uploadUrl = registerData.value?.uploadUrl;
  const imageUrn = registerData.value?.image;

  if (!uploadUrl || !imageUrn) {
    throw new Error("Failed to get upload URL from LinkedIn");
  }

  // Step 2: Upload binary
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: imageBuffer as any,
  });

  if (!uploadRes.ok) {
    throw new Error(`LinkedIn image binary upload failed: ${uploadRes.status}`);
  }

  return imageUrn;
}

// ── Engagement (Compliant) ───────────────────

export async function likePost(
  accessToken: string,
  postUrn: string,
  actorUrn: string
) {
  const body = {
    actor: actorUrn,
    object: postUrn,
  };

  const res = await fetch(
    `${LINKEDIN_API_BASE}/socialActions/${postUrn}/likes`,
    {
      method: "POST",
      headers: getHeaders(accessToken),
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn like failed: ${res.status} ${err}`);
  }

  return { success: true, urn: res.headers.get("x-restli-id") };
}

export async function commentOnPost(
  accessToken: string,
  postUrn: string,
  text: string,
  actorUrn: string
) {
  const body = {
    actor: actorUrn,
    object: postUrn,
    message: { text },
  };

  const res = await fetch(
    `${LINKEDIN_API_BASE}/socialActions/${postUrn}/comments`,
    {
      method: "POST",
      headers: getHeaders(accessToken),
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn comment failed: ${res.status} ${err}`);
  }

  return { success: true, urn: res.headers.get("x-restli-id") };
}

// ── Profile ──────────────────────────────────

export async function getProfile(accessToken: string) {
  const res = await fetch(
    `${LINKEDIN_API_BASE}/me?projection=(id,localizedFirstName,localizedLastName,profilePicture(displayImage~:playableStreams),headline,vanityName)`,
    {
      headers: getHeaders(accessToken),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn profile fetch failed: ${res.status} ${err}`);
  }

  return res.json() as any;
}

export async function getEmailAddress(accessToken: string) {
  const res = await fetch(
    `${LINKEDIN_API_BASE}/emailAddress?q=members&projection=(elements*(handle~))`,
    { headers: getHeaders(accessToken) }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn email fetch failed: ${res.status} ${err}`);
  }

  return res.json() as any;
}

// ── OAuth ────────────────────────────────────

export function getLinkedInAuthUrl(state: string, scopes: string[], redirectUri: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.LINKEDIN_CLIENT_ID || "",
    redirect_uri: redirectUri,
    scope: scopes.join(" "),
    state,
  });

  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

export async function exchangeLinkedInCode(
  code: string,
  redirectUri: string
): Promise<{
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  scope?: string;
}> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: process.env.LINKEDIN_CLIENT_ID || "",
    client_secret: process.env.LINKEDIN_CLIENT_SECRET || "",
    redirect_uri: redirectUri,
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn token exchange failed: ${res.status} ${err}`);
  }

  return res.json() as any;
}

export async function refreshLinkedInToken(
  refreshToken: string
): Promise<{
  access_token: string;
  expires_in: number;
  refresh_token?: string;
}> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: process.env.LINKEDIN_CLIENT_ID || "",
    client_secret: process.env.LINKEDIN_CLIENT_SECRET || "",
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn token refresh failed: ${res.status} ${err}`);
  }

  return res.json() as any;
}

// ── Delete Post ──────────────────────────────

export async function deletePost(accessToken: string, postUrn: string) {
  const res = await fetch(`${LINKEDIN_API_BASE}/posts/${encodeURIComponent(postUrn)}`, {
    method: "DELETE",
    headers: getHeaders(accessToken),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LinkedIn delete post failed: ${res.status} ${err}`);
  }

  return { success: true };
}
