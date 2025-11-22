import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Profile } from '../users/entities/profile.entity';
import { User } from '../users/entities/user.entity';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private profilesRepository: Repository<Profile>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) { }

  async create(createProfileDto: CreateProfileDto): Promise<Profile> {
    const existingProfile = await this.profilesRepository.findOne({
      where: { name: createProfileDto.name },
    });

    if (existingProfile) {
      throw new ConflictException('Profile with this name already exists');
    }

    const profile = this.profilesRepository.create(createProfileDto);
    return this.profilesRepository.save(profile);
  }

  async findAll(): Promise<Profile[]> {
    return this.profilesRepository.find();
  }

  async findOne(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({
      where: { id },
    });
    if (!profile) {
      throw new NotFoundException(`Profile with ID ${id} not found`);
    }
    return profile;
  }

  async update(
    id: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<Profile> {
    const profile = await this.findOne(id);

    if (
      profile.isSystem &&
      Object.keys(updateProfileDto).some((k) => k !== 'description')
    ) {
      throw new BadRequestException(
        'System profiles can only have their description updated',
      );
    }

    Object.assign(profile, updateProfileDto);
    return this.profilesRepository.save(profile);
  }

  async remove(id: string): Promise<void> {
    const profile = await this.findOne(id);

    if (profile.isSystem) {
      throw new BadRequestException('System profiles cannot be deleted');
    }

    // Check if any users are associated with this profile
    const userCount = await this.usersRepository.count({
      where: { profileId: id },
    });

    if (userCount > 0) {
      throw new ConflictException(
        'Cannot delete profile with associated users',
      );
    }

    await this.profilesRepository.remove(profile);
  }
}
