import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { AdminRole } from '../../core/src/db/index.js';

export type CaslAction = 'manage' | 'create' | 'read' | 'update' | 'delete' | 'export' | 'archive';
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
    const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    switch (role) {
      case 'Super Admin':
        can('manage', 'all');
        break;
      case 'Legal Administrator':
        can('manage', 'Agreement');
        can('manage', 'AgreementVersion');
        cannot('archive', 'Agreement');
        can('read', 'AcceptanceRecord');
        can('create', 'AcceptanceRecord');
        can('export', 'AcceptanceRecord');
        can('read', 'AuditLog');
        can('export', 'AuditLog');
        break;
      case 'Support / Operations':
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('create', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
      case 'Organization Admin':
        can('read', 'Tenant');
        can('update', 'Tenant');
        can('read', 'User');
        can('create', 'User');
        can('update', 'User');
        can('archive', 'Agreement');
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('create', 'AcceptanceRecord');
        can('read', 'AuditLog');
        break;
      case 'Read-only Auditor':
        can('read', 'Agreement');
        can('read', 'AgreementVersion');
        can('read', 'AcceptanceRecord');
        can('export', 'AcceptanceRecord');
        can('read', 'AuditLog');
        can('export', 'AuditLog');
        break;
    }

    return build();
  }
}
