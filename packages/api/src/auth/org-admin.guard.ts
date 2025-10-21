import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class OrgAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = (req as any).user as { organization_role?: string } | undefined;
    if (user?.organization_role === 'admin') return true;
    throw new ForbiddenException('Requires admin role');
  }
}

