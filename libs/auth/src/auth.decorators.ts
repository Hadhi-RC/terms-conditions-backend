import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import {
  AUTH_ALLOW_MUST_CHANGE_PASSWORD_KEY,
  AUTH_PERMISSIONS_KEY,
  AUTH_PUBLIC_KEY,
} from './auth.constants.js';
import type { AuthenticatedUser } from './auth.types.js';
import type { RequiredPermission } from './casl-ability.factory.js';

export const Public = () => SetMetadata(AUTH_PUBLIC_KEY, true);

export const AllowPasswordChangeRequired = () =>
  SetMetadata(AUTH_ALLOW_MUST_CHANGE_PASSWORD_KEY, true);

export const RequirePermissions = (...permissions: RequiredPermission[]) =>
  SetMetadata(AUTH_PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
