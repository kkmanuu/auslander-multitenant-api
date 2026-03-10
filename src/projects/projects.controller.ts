import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

// Controller handling project-related endpoints
@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // Create a project for the authenticated user's tenant
  @Post()
  create(@Body() dto: CreateProjectDto, @Request() req: any) {
    const tenantId: string = req.user.tenantId;
    return this.projectsService.create(dto, tenantId);
  }

  // Get all projects belonging to the authenticated user's tenant
  @Get()
  findAll(@Request() req: any) {
    const tenantId: string = req.user.tenantId;
    return this.projectsService.findAllByTenant(tenantId, tenantId);
  }
}