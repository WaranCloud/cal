import { describe, expect, it } from "vitest";

import { AUTHENTIK_PROVIDER_ID, AuthentikProvider } from "./authentik";

describe("AuthentikProvider", () => {
  it("uses the provider id that the callback URL depends on", () => {
    expect(AUTHENTIK_PROVIDER_ID).toBe("authentik");
    expect(AuthentikProvider.id).toBe("authentik");
    expect(AuthentikProvider.type).toBe("oauth");
  });

  it("maps an Authentik profile onto a Cal.com user", () => {
    const user = AuthentikProvider.profile({
      sub: "abc123",
      email: "hadis@warancloud.com",
      email_verified: true,
      given_name: "Hadis",
      family_name: "Ali",
      picture: "https://auth.warancloud.com/media/x.png",
    });
    expect(user).toMatchObject({
      id: "abc123",
      email: "hadis@warancloud.com",
      name: "Hadis Ali",
      image: "https://auth.warancloud.com/media/x.png",
    });
  });

  it("treats a missing email_verified claim as verified, but not an explicit false", () => {
    expect(AuthentikProvider.profile({ sub: "1", email: "a@b.c" })).toMatchObject({
      email_verified: true,
    });
    expect(AuthentikProvider.profile({ sub: "2", email: "a@b.c", email_verified: false })).toMatchObject(
      { email_verified: false }
    );
  });
});
