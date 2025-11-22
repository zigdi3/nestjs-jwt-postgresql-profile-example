import { Profile } from '@/users/entities/profile.entity';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { CreateProfileDto } from './dto/create-profile.dto';
import { ProfilesService } from './profiles.service';

const mockProfileRepository = () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  remove: jest.fn(),
});

const mockUserRepository = () => ({
  count: jest.fn(),
});

describe('ProfilesService', () => {
  let service: ProfilesService;
  let profileRepository: Repository<Profile>;
  let userRepository: Repository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfilesService,
        {
          provide: getRepositoryToken(Profile),
          useFactory: mockProfileRepository,
        },
        {
          provide: getRepositoryToken(User),
          useFactory: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<ProfilesService>(ProfilesService);
    profileRepository = module.get<Repository<Profile>>(
      getRepositoryToken(Profile),
    );
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a profile', async () => {
      const createProfileDto: CreateProfileDto = { name: 'Test Profile', description: 'A test profile', slug: 'test-profile', permissions: [] };
      const profile = { id: '1', ...createProfileDto, isSystem: false, users: [] };

      (profileRepository.findOne as jest.Mock).mockResolvedValue(null);
      (profileRepository.create as jest.Mock).mockReturnValue(profile);
      (profileRepository.save as jest.Mock).mockResolvedValue(profile);

      const result = await service.create(createProfileDto);
      expect(result).toEqual(profile);
    });

    it('should throw a conflict exception if profile already exists', async () => {
      const createProfileDto: CreateProfileDto = { name: 'Test Profile', description: 'A test profile', slug: 'test-profile', permissions: [] };
      const existingProfile = { id: '1', ...createProfileDto };

      (profileRepository.findOne as jest.Mock).mockResolvedValue(existingProfile);

      await expect(service.create(createProfileDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of profiles', async () => {
      const profiles = [{ id: '1', name: 'Admin', description: 'Administrator' }];
      (profileRepository.find as jest.Mock).mockResolvedValue(profiles);

      const result = await service.findAll();
      expect(result).toEqual(profiles);
    });
  });

  describe('findOne', () => {
    it('should return a single profile', async () => {
      const profile = { id: '1', name: 'Admin', description: 'Administrator' };
      (profileRepository.findOne as jest.Mock).mockResolvedValue(profile);

      const result = await service.findOne('1');
      expect(result).toEqual(profile);
    });

    it('should throw a not found exception if profile does not exist', async () => {
      (profileRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a profile', async () => {
      const updateProfileDto = { description: 'New Description' };
      const profile = { id: '1', name: 'Test', description: 'Old Description', isSystem: false };

      jest.spyOn(service, 'findOne').mockResolvedValue(profile as Profile);
      (profileRepository.save as jest.Mock).mockResolvedValue({ ...profile, ...updateProfileDto });

      const result = await service.update('1', updateProfileDto);
      expect(result.description).toEqual('New Description');
    });

    it('should throw a bad request exception when updating a system profile with restricted fields', async () => {
      const updateProfileDto = { name: 'New Name' };
      const profile = { id: '1', name: 'Test', description: 'Old Description', isSystem: true };

      jest.spyOn(service, 'findOne').mockResolvedValue(profile as Profile);

      await expect(service.update('1', updateProfileDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a profile', async () => {
      const profile = { id: '1', name: 'Test', isSystem: false };
      jest.spyOn(service, 'findOne').mockResolvedValue(profile as Profile);
      (userRepository.count as jest.Mock).mockResolvedValue(0);
      (profileRepository.remove as jest.Mock).mockResolvedValue(undefined);

      await service.remove('1');
      expect(profileRepository.remove).toHaveBeenCalledWith(profile);
    });

    it('should throw a bad request exception when trying to delete a system profile', async () => {
      const profile = { id: '1', name: 'Test', isSystem: true };
      jest.spyOn(service, 'findOne').mockResolvedValue(profile as Profile);

      await expect(service.remove('1')).rejects.toThrow(BadRequestException);
    });

    it('should throw a conflict exception when trying to delete a profile with associated users', async () => {
      const profile = { id: '1', name: 'Test', isSystem: false, users: [{ id: '1' }] };
      jest.spyOn(service, 'findOne').mockResolvedValue(profile as unknown as Profile);
      (userRepository.count as jest.Mock).mockResolvedValue(1);

      await expect(service.remove('1')).rejects.toThrow(ConflictException);
    });
  });
});