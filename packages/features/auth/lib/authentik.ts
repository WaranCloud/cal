import type { OAuthConfig } from "next-auth/providers/oauth";

/**
 * Generic OIDC login against an Authentik (or any OIDC) identity provider.
 *
 * Cal.com's own SAML/OIDC support lives in packages/features/ee/sso and is
 * licensed separately; this is an independent, community-edition provider that
 * talks plain OIDC to the issuer named by AUTHENTIK_OIDC_ISSUER.
 *
 * Env:
 *   AUTHENTIK_OIDC_ISSUER         e.g. https://auth.example.com/application/o/calcom/
 *   AUTHENTIK_OIDC_CLIENT_ID
 *   AUTHENTIK_OIDC_CLIENT_SECRET
 *   AUTHENTIK_OIDC_ONLY=true      hide the local email/password form (break-glass: /auth/login?local=1)
 */

const issuer = (process.env.AUTHENTIK_OIDC_ISSUER || "").trim().replace(/\/+$/, "");
const clientId = (process.env.AUTHENTIK_OIDC_CLIENT_ID || "").trim();
const clientSecret = (process.env.AUTHENTIK_OIDC_CLIENT_SECRET || "").trim();

/** Provider id is part of the redirect URI: /api/auth/callback/authentik */
export const AUTHENTIK_PROVIDER_ID = "authentik";

export const isAuthentikLoginEnabled = Boolean(issuer && clientId && clientSecret);

export const isAuthentikLoginOnly =
  isAuthentikLoginEnabled && process.env.AUTHENTIK_OIDC_ONLY === "true";

type AuthentikProfile = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  preferred_username?: string;
  picture?: string;
};

export const AuthentikProvider: OAuthConfig<AuthentikProfile> = {
  id: AUTHENTIK_PROVIDER_ID,
  name: "Authentik",
  type: "oauth",
  wellKnown: `${issuer}/.well-known/openid-configuration`,
  authorization: { params: { scope: "openid email profile" } },
  checks: ["pkce", "state"],
  clientId,
  clientSecret,
  client: { id_token_signed_response_alg: "RS256" },
  allowDangerousEmailAccountLinking: false,
  profile(profile) {
    // Cal.com's User type wants a numeric id, and NextAuth stores this value as
    // account.providerAccountId — so the provider must use Authentik's
    // `user_id` sub mode (the numeric Authentik user pk), not a hashed sub.
    const userId = Number(profile.sub);
    if (!Number.isFinite(userId) || userId <= 0) {
      throw new Error(`authentik: expected a numeric sub (user_id mode), got "${profile.sub}"`);
    }
    return {
      id: userId,
      name:
        profile.name ||
        [profile.given_name, profile.family_name].filter(Boolean).join(" ") ||
        profile.preferred_username ||
        profile.email ||
        "",
      email: profile.email || "",
      image: profile.picture || null,
      // The signIn callback refuses unverified OAuth emails; Authentik asserts
      // verified addresses (email_verified may be omitted by some versions).
      email_verified: profile.email_verified !== false,
    };
  },
};
