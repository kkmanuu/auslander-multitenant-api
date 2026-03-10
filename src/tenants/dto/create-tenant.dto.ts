import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

 // class-validator decorators enforce the shape of the incoming request body.
export class CreateTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'Tenant name must not be empty' })
  @MaxLength(100)
  name: string;
}