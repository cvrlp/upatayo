export interface TokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
}

export interface SessionStore {
  read(): Promise<string | null>;
  write(refreshToken: string): Promise<void>;
  clear(): Promise<void>;
}

export interface TokenService {
  refresh(refreshToken: string): Promise<TokenSet | null>;
  revoke(refreshToken: string): Promise<void>;
}

const RENEW_BEFORE_MS = 60_000;

export class Session {
  private tokens: TokenSet | null = null;
  private renewal: Promise<string | null> | null = null;
  private signOuts = 0;

  constructor(
    private readonly store: SessionStore,
    private readonly service: TokenService,
    private readonly now: () => number = Date.now,
  ) {}

  async start(tokens: TokenSet): Promise<void> {
    this.tokens = tokens;
    if (tokens.refreshToken) {
      await this.store.write(tokens.refreshToken).catch(() => {});
    }
  }

  async getAccessToken(): Promise<string | null> {
    if (this.tokens && this.tokens.expiresAt - this.now() > RENEW_BEFORE_MS) {
      return this.tokens.accessToken;
    }
    this.renewal ??= this.renew().finally(() => {
      this.renewal = null;
    });
    return this.renewal;
  }

  async end(): Promise<void> {
    this.signOuts++;
    const refreshToken = await this.refreshToken();
    this.tokens = null;
    await this.store.clear().catch(() => {});
    await this.revoke(refreshToken);
  }

  private async renew(): Promise<string | null> {
    const signOutsBefore = this.signOuts;
    const refreshToken = await this.refreshToken();
    if (!refreshToken) return null;

    const renewed = await this.service.refresh(refreshToken);
    if (this.signOuts !== signOutsBefore) {
      await this.revoke(renewed?.refreshToken);
      return null;
    }
    if (!renewed) {
      this.tokens = null;
      await this.store.clear().catch(() => {});
      return null;
    }
    await this.start({
      ...renewed,
      refreshToken: renewed.refreshToken ?? refreshToken,
    });
    return renewed.accessToken;
  }

  private async refreshToken(): Promise<string | null> {
    return (
      this.tokens?.refreshToken ?? (await this.store.read().catch(() => null))
    );
  }

  private async revoke(refreshToken: string | null | undefined) {
    if (refreshToken) await this.service.revoke(refreshToken).catch(() => {});
  }
}
