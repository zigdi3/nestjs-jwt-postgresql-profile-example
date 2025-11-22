import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { UserDto } from './dto/user.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

// Mock the argon2 library
jest.mock('argon2', () => ({
    hash: jest.fn(),
}));

const mockUserRepository = () => ({
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    remove: jest.fn(),
    delete: jest.fn(),
});

describe('UsersService', () => {
    let service: UsersService;
    let repository: Repository<User>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UsersService,
                {
                    provide: getRepositoryToken(User),
                    useFactory: mockUserRepository,
                },
            ],
        }).compile();

        service = module.get<UsersService>(UsersService);
        repository = module.get<Repository<User>>(getRepositoryToken(User));
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('create', () => {
        it('should create a user', async () => {
            const createUserDto: UserDto = { name: 'Test', email: 'test@test.com', password: 'password', profileId: '1' };
            const hashedPassword = 'hashedpassword';
            const user = { id: '1', ...createUserDto, password: hashedPassword };

            (repository.findOne as jest.Mock).mockResolvedValue(null);
            (argon2.hash as jest.Mock).mockResolvedValue(hashedPassword);
            (repository.create as jest.Mock).mockReturnValue(user);
            (repository.save as jest.Mock).mockResolvedValue(user);

            const createdUser = await service.create(createUserDto);
            expect(createdUser).toEqual(user);
        });

        it('should throw a conflict exception if user already exists', async () => {
            const createUserDto: UserDto = { name: 'Test', email: 'test@test.com', password: 'password', };
            (repository.findOne as jest.Mock).mockResolvedValue({ id: '1' });

            await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
        });
    });

    describe('findAll', () => {
        it('should return an array of users', async () => {
            const users = [{ id: '1', name: 'Test' }];
            (repository.find as jest.Mock).mockResolvedValue(users);

            const result = await service.findAll();
            expect(result).toEqual(users);
        });
    });

    describe('findOne', () => {
        it('should return a single user', async () => {
            const user = { id: '1', name: 'Test' };
            (repository.findOne as jest.Mock).mockResolvedValue(user);

            const result = await service.findOne('1');
            expect(result).toEqual(user);
        });

        it('should throw a not found exception if user does not exist', async () => {
            (repository.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
        });
    });

    describe('findByEmail', () => {
        it('should return a user by email', async () => {
            const user = { id: '1', email: 'test@test.com' };
            (repository.findOne as jest.Mock).mockResolvedValue(user);

            const result = await service.findByEmail('test@test.com');
            expect(result).toEqual(user);
        });
    });

    describe('update', () => {
        it('should update a user', async () => {
            const updateUserDto = { name: 'Updated Name' } as any;
            const user = { id: '1', name: 'Old Name' };

            jest.spyOn(service, 'findOne').mockResolvedValue(user as User);
            (repository.save as jest.Mock).mockResolvedValue({ ...user, ...updateUserDto });

            const updatedUser = await service.update('1', updateUserDto);

            expect(updatedUser).toEqual({ ...user, ...updateUserDto });
        });

        it('should hash password if provided', async () => {
            const updateUserDto = { password: 'newpassword' } as any;
            const user = { id: '1', password: 'oldpassword' };
            const hashedPassword = 'hashedpassword';

            jest.spyOn(service, 'findOne').mockResolvedValue(user as User);
            (argon2.hash as jest.Mock).mockResolvedValue(hashedPassword);
            (repository.save as jest.Mock).mockResolvedValue({ ...user, password: hashedPassword });

            await service.update('1', updateUserDto);
            expect(argon2.hash).toHaveBeenCalledWith('newpassword');
        });
    });

    describe('remove', () => {
        it('should remove a user', async () => {
            (repository.delete as jest.Mock).mockResolvedValue({ affected: 1 });

            await service.remove('1');
            expect(repository.delete).toHaveBeenCalledWith('1');
        });

        it('should throw a not found exception if user does not exist', async () => {
            (repository.delete as jest.Mock).mockResolvedValue({ affected: 0 });

            await expect(service.remove('1')).rejects.toThrow(NotFoundException);
        });
    }
    );
});