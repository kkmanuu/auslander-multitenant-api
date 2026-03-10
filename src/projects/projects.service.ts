import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { TenantsService } from '../tenants/tenants.service';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    private readonly tenantsService: TenantsService,
  ) {}

  // Create a new project for a tenant
  async create(dto: CreateProjectDto, tenantId: string): Promise<Project> {
    // Ensure the tenant exists
    await this.tenantsService.findOne(tenantId);

    const project = this.projectsRepository.create({
      name: dto.name,
      tenantId,
    });

    return this.projectsRepository.save(project);
  }

  // List all projects belonging to a tenant
  async findAllByTenant(
    requestedTenantId: string,
    authenticatedTenantId: string,
  ): Promise<Project[]> {
    // Prevent access to other tenants' projects
    if (requestedTenantId !== authenticatedTenantId) {
      throw new ForbiddenException(
        'You do not have access to projects of another tenant',
      );
    }

    return this.projectsRepository.find({
      where: { tenantId: requestedTenantId },
      order: { createdAt: 'DESC' },
    });
  }
}