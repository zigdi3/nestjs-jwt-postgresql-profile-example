import { Test, TestingModule } from '@nestjs/testing';
import { ProfilesController } from './profiles.controller';
import { ProfilesService } from './profiles.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';

describe('ProfilesController', () => {
  let controller: ProfilesController;
  let service: ProfilesService;

  const mockProfilesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProfilesController],
      providers: [
        {
          provide: ProfilesService,
          useValue: mockProfilesService,
        },
      ],
    }).compile();

    controller = module.get<ProfilesController>(ProfilesController);
    service = module.get<ProfilesService>(ProfilesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a profile', async () => {
      const createProfileDto: CreateProfileDto = { name: 'Test Profile', slug: 'test-profile', description: 'A test profile', permissions: [] };
      const expectedProfile = { id: '1', ...createProfileDto, isSystem: false, users: [] };

      mockProfilesService.create.mockResolvedValue(expectedProfile);

      const result = await controller.create(createProfileDto);
      expect(result).toEqual(expectedProfile);
      expect(mockProfilesService.create).toHaveBeenCalledWith(createProfileDto);
    });

    it('should throw a ConflictException if profile already exists', async () => {
      const createProfileDto: CreateProfileDto = { name: 'Test Profile', slug: 'test-profile', description: 'A test profile', permissions: [] };
      mockProfilesService.create.mockRejectedValue(new ConflictException());

      await expect(controller.create(createProfileDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return an array of profiles', async () => {
      const expectedProfiles = [{ id: '1', name: 'Admin', description: 'Administrator' }];
      mockProfilesService.findAll.mockResolvedValue(expectedProfiles);

      const result = await controller.findAll();
      expect(result).toEqual(expectedProfiles);
    });
  });

  describe('findOne', () => {
    it('should return a single profile', async () => {
      const expectedProfile = { id: '1', name: 'Admin', description: 'Administrator' };
      mockProfilesService.findOne.mockResolvedValue(expectedProfile);

      const result = await controller.findOne('1');
      expect(result).toEqual(expectedProfile);
    });

    it('should throw a NotFoundException if profile does not exist', async () => {
      mockProfilesService.findOne.mockRejectedValue(new NotFoundException());

      await expect(controller.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a profile', async () => {
      const updateProfileDto: UpdateProfileDto = { description: 'New Description' };
      const expectedProfile = { id: '1', name: 'Test', description: 'New Description' };

      mockProfilesService.update.mockResolvedValue(expectedProfile);

      const result = await controller.update('1', updateProfileDto);
      expect(result).toEqual(expectedProfile);
      expect(mockProfilesService.update).toHaveBeenCalledWith('1', updateProfileDto);
    });

    it('should throw a BadRequestException when updating a system profile with restricted fields', async () => {
      const updateProfileDto: UpdateProfileDto = { name: 'New Name' };
      mockProfilesService.update.mockRejectedValue(new BadRequestException());

      await expect(controller.update('1', updateProfileDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('should remove a profile', async () => {
      mockProfilesService.remove.mockResolvedValue(undefined);

      await controller.remove('1');
      expect(mockProfilesService.remove).toHaveBeenCalledWith('1');
    });

    it('should throw a BadRequestException when trying to delete a system profile', async () => {
      mockProfilesService.remove.mockRejectedValue(new BadRequestException());

      await expect(controller.remove('1')).rejects.toThrow(BadRequestException);
    });

    it('should throw a ConflictException when trying to delete a profile with associated users', async () => {
      mockProfilesService.remove.mockRejectedValue(new ConflictException());

      await expect(controller.remove('1')).rejects.toThrow(ConflictException);
    });
  });
});
