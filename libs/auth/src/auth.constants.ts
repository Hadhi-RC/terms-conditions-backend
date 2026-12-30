export const AUTH_PUBLIC_KEY = 'isPublic';
export const AUTH_ALLOW_MUST_CHANGE_PASSWORD_KEY = 'allowMustChangePassword';
export const AUTH_PERMISSIONS_KEY = 'permissions';

export const TENANT_HEADER = 'x-tenant-id';

export const REFRESH_TOKEN_BYTES = 48;
export const MIN_PASSWORD_LENGTH = 8;
export const BCRYPT_ROUNDS = 12;

export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  INVALID_TOKEN: 'Authentication token is missing or invalid',
  INVALID_REFRESH_TOKEN: 'Invalid or expired refresh token',
  ALREADY_LOGGED_OUT: 'Session is already logged out',
  INVALID_CURRENT_PASSWORD: 'Current password is incorrect',
  PASSWORD_CHANGE_REQUIRED:
    'Password change is required before accessing this resource',
  TENANT_FORBIDDEN: 'Access to the requested organization is forbidden',
  INSUFFICIENT_PERMISSIONS: 'Insufficient permissions to perform this action',
} as const;

export const AUTH_MESSAGES = {
  LOGGED_OUT: 'Logged out successfully',
} as const;
