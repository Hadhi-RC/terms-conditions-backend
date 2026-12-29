import { describe, expect, it } from 'vitest';
import { CaslAbilityFactory } from './casl-ability.factory.js';

describe('CaslAbilityFactory', () => {
  const factory = new CaslAbilityFactory();

  it('grants Super Admin full manage permissions', () => {
    const ability = factory.createForRole('Super Admin');
    expect(ability.can('manage', 'all')).toBe(true);
    expect(ability.can('create', 'User')).toBe(true);
    expect(ability.can('create', 'Tenant')).toBe(true);
  });

  it('grants Legal Administrator agreement management but not user/tenant creation', () => {
    const ability = factory.createForRole('Legal Administrator');
    expect(ability.can('manage', 'Agreement')).toBe(true);
    expect(ability.can('manage', 'AgreementVersion')).toBe(true);
    expect(ability.can('read', 'AuditLog')).toBe(true);
    expect(ability.can('create', 'User')).toBe(false);
    expect(ability.can('create', 'Tenant')).toBe(false);
    expect(ability.can('archive', 'Agreement')).toBe(false);
  });

  it('grants Organization Admin read access and acceptance creation, but not agreement management', () => {
    const ability = factory.createForRole('Organization Admin');
    expect(ability.can('read', 'Tenant')).toBe(true);
    expect(ability.can('create', 'AcceptanceRecord')).toBe(true);
    expect(ability.can('manage', 'Agreement')).toBe(false);
    expect(ability.can('create', 'User')).toBe(true);
    expect(ability.can('archive', 'Agreement')).toBe(true);
  });

  it('restricts Read-only Auditor to read-only actions', () => {
    const ability = factory.createForRole('Read-only Auditor');
    expect(ability.can('read', 'Tenant')).toBe(false);
    expect(ability.can('read', 'Agreement')).toBe(true);
    expect(ability.can('read', 'AcceptanceRecord')).toBe(true);
    expect(ability.can('read', 'AuditLog')).toBe(true);
    expect(ability.can('archive', 'Agreement')).toBe(false);
    expect(ability.can('create', 'AcceptanceRecord')).toBe(false);
    expect(ability.can('update', 'Agreement')).toBe(false);
  });
});
