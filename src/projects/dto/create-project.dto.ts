import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

// DTO used to validate data when creating a project
export class CreateProjectDto {
  @IsString()
  @IsNotEmpty({ message: 'Project name must not be empty' })
  @MaxLength(150)
  name: string;
}