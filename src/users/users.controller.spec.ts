import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserDto } from './dto/user.dto';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a user', async () => {
      const createUserDto: UserDto = { name: 'Test User', email: 'test@example.com', password: 'password', profileId: '1' };
      const expectedUser = { id: '1', ...createUserDto };

      mockUsersService.create.mockResolvedValue(expectedUser);

      const result = await controller.create(createUserDto);
      expect(result).toEqual(expectedUser);
      expect(mockUsersService.create).toHaveBeenCalledWith(createUserDto);
    });

    it('should throw a ConflictException if user already exists', async () => {
      const createUserDto: UserDto = { name: 'Test User', email: 'test@example.com', password: 'password', profileId: '1' };
      mockUsersService.create.mockRejectedValue(new ConflictException());

      await expect(controller.create(createUserDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return an array of users', async () => {
      const expectedUsers = [{ id: '1', name: 'Test User', email: 'test@example.com' }];
      mockUsersService.findAll.mockResolvedValue(expectedUsers);

      const result = await controller.findAll();
      expect(result).toEqual(expectedUsers);
    });
  });

  describe('findOne', () => {
    it('should return a single user', async () => {
      const expectedUser = { id: '1', name: 'Test User', email: 'test@example.com' };
      mockUsersService.findOne.mockResolvedValue(expectedUser);

      const result = await controller.findOne('1');
      expect(result).toEqual(expectedUser);
    });

    it('should throw a NotFoundException if user does not exist', async () => {
      mockUsersService.findOne.mockRejectedValue(new NotFoundException());

      await expect(controller.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const updateUserDto: UserDto = { name: 'Updated User' };
      const expectedUser = { id: '1', name: 'Updated User', email: 'test@example.com' };

      mockUsersService.update.mockResolvedValue(expectedUser);

      const result = await controller.update('1', updateUserDto);
      expect(result).toEqual(expectedUser);
      expect(mockUsersService.update).toHaveBeenCalledWith('1', updateUserDto);
    });

    it('should throw a NotFoundException if user to update does not exist', async () => {
      const updateUserDto: UserDto = { name: 'Updated User' };
      mockUsersService.update.mockRejectedValue(new NotFoundException());

      await expect(controller.update('1', updateUserDto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should remove a user', async () => {
      mockUsersService.remove.mockResolvedValue(undefined);

      await controller.remove('1');
      expect(mockUsersService.remove).toHaveBeenCalledWith('1');
    });

    it('should throw a NotFoundException if user to remove does not exist', async () => {
      mockUsersService.remove.mockRejectedValue(new NotFoundException());

      await expect(controller.remove('1')).rejects.toThrow(NotFoundException);
    });
  });
});
