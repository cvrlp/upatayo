import {
  Session,
  type SessionStore,
  type TokenService,
  type TokenSet,
} from "./session";

const NOW = 1_000_000;
const MINUTE = 60_000;

function tokens(name: string, expiresIn = 5 * MINUTE): TokenSet {
  return {
    accessToken: `${name}-access`,
    refreshToken: `${name}-refresh`,
    expiresAt: NOW + expiresIn,
  };
}

function setUp({ saved = null }: { saved?: string | null } = {}) {
  const phone = { saved };
  const store = {
    read: jest.fn<ReturnType<SessionStore["read"]>, []>(
      async () => phone.saved,
    ),
    write: jest.fn(async (refreshToken: string) => {
      phone.saved = refreshToken;
    }),
    clear: jest.fn(async () => {
      phone.saved = null;
    }),
  };
  const service = {
    refresh: jest.fn<ReturnType<TokenService["refresh"]>, [string]>(async () =>
      tokens("new"),
    ),
    revoke: jest.fn(async (_refreshToken: string) => {}),
  };
  const session = new Session(store, service, () => NOW);
  return { phone, store, service, session };
}

describe("getAccessToken", () => {
  it("returns null when nobody signed in", async () => {
    const { service, session } = setUp();

    expect(await session.getAccessToken()).toBeNull();
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it("uses the current token while it lasts", async () => {
    const { service, session } = setUp();
    await session.start(tokens("first", MINUTE + 1));

    expect(await session.getAccessToken()).toBe("first-access");
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it("renews when the token ends within 60 seconds", async () => {
    const { phone, service, session } = setUp();
    await session.start(tokens("first", MINUTE));

    expect(await session.getAccessToken()).toBe("new-access");
    expect(service.refresh).toHaveBeenCalledWith("first-refresh");
    expect(phone.saved).toBe("new-refresh");
  });

  it("stays signed in after the app is closed and opened again", async () => {
    const { service, session } = setUp({ saved: "saved-refresh" });

    expect(await session.getAccessToken()).toBe("new-access");
    expect(service.refresh).toHaveBeenCalledWith("saved-refresh");
  });

  it("five requests at once renew only once", async () => {
    const { service, session } = setUp({ saved: "saved-refresh" });

    const results = await Promise.all(
      Array.from({ length: 5 }, () => session.getAccessToken()),
    );

    expect(results).toEqual(Array(5).fill("new-access"));
    expect(service.refresh).toHaveBeenCalledTimes(1);
  });

  it("keeps the refresh token when the login server sends no new one", async () => {
    const { phone, service, session } = setUp({ saved: "saved-refresh" });
    service.refresh.mockResolvedValue({
      ...tokens("new", MINUTE),
      refreshToken: null,
    });

    await session.getAccessToken();
    await session.getAccessToken();

    expect(phone.saved).toBe("saved-refresh");
    expect(service.refresh).toHaveBeenLastCalledWith("saved-refresh");
  });

  it("signs out when renewal is refused", async () => {
    const { phone, service, session } = setUp({ saved: "saved-refresh" });
    service.refresh.mockResolvedValue(null);

    expect(await session.getAccessToken()).toBeNull();
    expect(phone.saved).toBeNull();
  });

  it("keeps the sign-in when the phone is offline", async () => {
    const { phone, service, session } = setUp({ saved: "saved-refresh" });
    service.refresh.mockRejectedValueOnce(new Error("offline"));

    await expect(session.getAccessToken()).rejects.toThrow("offline");
    expect(phone.saved).toBe("saved-refresh");
    expect(await session.getAccessToken()).toBe("new-access");
  });

  it("still works when the phone refuses to store the token", async () => {
    const { store, session } = setUp();
    store.write.mockRejectedValue(new Error("storage is full"));

    await session.start(tokens("first"));

    expect(await session.getAccessToken()).toBe("first-access");
  });

  it("asks to sign in again when the phone cannot read the saved token", async () => {
    const { store, session } = setUp({ saved: "saved-refresh" });
    store.read.mockRejectedValue(new Error("cannot decrypt"));

    expect(await session.getAccessToken()).toBeNull();
  });
});

describe("end", () => {
  it("forgets the sign-in on the phone and at the login server", async () => {
    const { phone, service, session } = setUp();
    await session.start(tokens("first"));

    await session.end();

    expect(phone.saved).toBeNull();
    expect(service.revoke).toHaveBeenCalledWith("first-refresh");
    expect(await session.getAccessToken()).toBeNull();
  });

  it("signs out right after the app is opened", async () => {
    const { phone, service, session } = setUp({ saved: "saved-refresh" });

    await session.end();

    expect(phone.saved).toBeNull();
    expect(service.revoke).toHaveBeenCalledWith("saved-refresh");
  });

  it("signs out on the phone even when it is offline", async () => {
    const { phone, service, session } = setUp();
    service.revoke.mockRejectedValue(new Error("offline"));
    await session.start(tokens("first"));

    await session.end();

    expect(phone.saved).toBeNull();
    expect(await session.getAccessToken()).toBeNull();
  });

  it("stays signed out when a renewal finishes afterwards", async () => {
    const { phone, service, session } = setUp({ saved: "saved-refresh" });
    let finish = (_: TokenSet) => {};
    service.refresh.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const renewal = session.getAccessToken();
    await Promise.resolve();

    await session.end();
    finish(tokens("late"));

    expect(await renewal).toBeNull();
    expect(phone.saved).toBeNull();
    expect(service.revoke).toHaveBeenLastCalledWith("late-refresh");
  });
});
