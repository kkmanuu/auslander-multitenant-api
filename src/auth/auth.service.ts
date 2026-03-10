import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TenantsService } from '../tenants/tenants.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly tenantsService: TenantsService,
  ) {}

  // Register a new user under an existing tenant
  async register(dto: RegisterDto): Promise<{ message: string }> {
    // Ensure tenant exists
    await this.tenantsService.findOne(dto.tenantId);

    // Check for duplicate email
    const existing = await this.usersRepository.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    // Hash password securely
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create and save the new user
    const user = this.usersRepository.create({
      email: dto.email,
      password: hashedPassword,
      tenantId: dto.tenantId,
    });
    await this.usersRepository.save(user);

    return { message: 'User registered successfully' };
  }

  // Authenticate user and return a signed JWT
  async login(dto: LoginDto): Promise<{ access_token: string }> {
    // Find user and include password for comparison
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email: dto.email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Sign JWT with user info including tenantId for isolation
    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}