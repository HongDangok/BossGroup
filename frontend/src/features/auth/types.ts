export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  tenantId: string;
  tenantCode: string;
  roles: string[];
  permissions: string[];
};

export type AuthResponse = {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: string;
  user: SessionUser;
};

export type LoginInput = {
  username: string;
  password: string;
  remember: boolean;
};

export type AccountRole = {
  code: string;
  name: string;
};

export type AccountView = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  active: boolean;
  roles: string[];
};

export type CreateAccountInput = {
  username: string;
  displayName: string;
  email?: string;
  password: string;
  roleCodes: string[];
};
