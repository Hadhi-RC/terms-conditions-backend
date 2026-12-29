import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { AdminRole } from '../db/index.js';

export type CaslAction = 'manage' | 'create' | 'read' | 'update' | 'delete';
export type CaslSubject =
  | 'all'
  | 'Tenant'
  | 'User'
  | 'Agreement'
  | 'AgreementVersion'
  | 'AcceptanceRecord'
  | 'AuditLog';

export type AppAbility = MongoAbility<[CaslAction, CaslSubject]>;

export interface RequiredPermission {
  action: CaslAction;
  subject: CaslSubject;
}

@Injectable()
export class CaslAbilityFactory {
  createForRole(role: AdminRole): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    switch (role) {
      case 'Super Admin':
        can('manage', 'all');
        break;
      case 'Legal Administrator':
        can('read', 'Tenant');
        can('manage', 'Agreement');
        can('manage', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
      case 'Support / Operations':
        can('read', 'Tenant');
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('create', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
      case 'Organization Admin':
        can('read', 'Tenant');
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('create', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
      case 'Read-only Auditor':
        can('read', 'Tenant');
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
    }

    return build();
  }
}
