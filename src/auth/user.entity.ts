import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../tenants/tenant.entity';

// User entity representing users in the system
@Entity('users')
export class User {
  // Unique user ID
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // User email (must be unique)
  @Column({ unique: true })
  email: string;

  // Hashed password (not returned in queries by default)
  @Column({ select: false })
  password: string;

  // Foreign key referencing the tenant
  @Column({ name: 'tenant_id' })
  tenantId: string;

  // Relationship: many users belong to one tenant
  @ManyToOne(() => Tenant, (tenant) => tenant.users)
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;
}