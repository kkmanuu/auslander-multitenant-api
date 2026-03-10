import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './tenant.entity';
import { CreateTenantDto } from './dto/create-tenant.dto';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantsRepository: Repository<Tenant>,
  ) {}

  // Create a new tenant; throws ConflictException if name already exists
  async create(dto: CreateTenantDto): Promise<Tenant> {
    const existing = await this.tenantsRepository.findOne({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException(`Tenant with name "${dto.name}" already exists`);
    }

    const tenant = this.tenantsRepository.create(dto);
    return this.tenantsRepository.save(tenant);
  }

  // Find a tenant by its UUID; throws NotFoundException if not found
  async findOne(id: string): Promise<Tenant> {
    const tenant = await this.tenantsRepository.findOne({ where: { id } });

    if (!tenant) {
      throw new NotFoundException(`Tenant with ID "${id}" not found`);
    }

    return tenant;
  }
}