import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../tenants/tenant.entity';

// Project entity representing projects under a tenant
@Entity('projects')
export class Project {
  // Unique project ID
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Project name
  @Column()
  name: string;

  // Foreign key referencing the tenant
  @Column({ name: 'tenant_id' })
  tenantId: string;

  // Relationship: many projects belong to one tenant
  @ManyToOne(() => Tenant, (tenant) => tenant.projects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  // Automatically stores project creation time
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}