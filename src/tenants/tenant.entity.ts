import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Project } from '../projects/project.entity';
import { User } from '../auth/user.entity';

// Tenant entity representing an organization in the system
@Entity('tenants')
export class Tenant {
  // Unique tenant ID
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Tenant name (must be unique)
  @Column({ unique: true })
  name: string;

  // Automatically stores tenant creation time
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // One tenant can have many projects
  @OneToMany(() => Project, (project) => project.tenant)
  projects: Project[];

  // One tenant can have many users
  @OneToMany(() => User, (user) => user.tenant)
  users: User[];
}