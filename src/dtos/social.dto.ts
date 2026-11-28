import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PostType } from '../entities/post.entity';
import { PrivacyLevel } from '../entities/social-profile.entity';
import { SocialReportTargetType } from '../entities/social-report.entity';

export class UpdateSocialProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsEnum(PrivacyLevel)
  privacy?: PrivacyLevel;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  avatarUrl?: string;
}

export class UploadMediaDto {
  @IsString()
  fileType: string;

  @IsString()
  contentType: string;
}

export class CreatePostDto {
  @IsEnum(PostType)
  type: PostType;

  @IsOptional()
  @IsString()
  @MaxLength(2200)
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  mediaUrl?: string;

  @IsOptional()
  @IsNumber()
  referenceId?: number;
}

export class CreateStoryDto {
  @IsString()
  @MaxLength(512)
  mediaUrl: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}

export class CreateCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  text: string;

  @IsOptional()
  @IsNumber()
  parentId?: number;
}

export class CreateHighlightDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  coverImageUrl?: string;
}

export enum LikeTargetType {
  POST = 'POST',
  STORY = 'STORY',
}

export class ToggleLikeDto {
  @IsNumber()
  targetId: number;

  @IsEnum(LikeTargetType)
  targetType: LikeTargetType;
}

export class CreateSocialReportDto {
  @IsEnum(SocialReportTargetType)
  targetType: SocialReportTargetType;

  @IsNumber()
  targetId: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
