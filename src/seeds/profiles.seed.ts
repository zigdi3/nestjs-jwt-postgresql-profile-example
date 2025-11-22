import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { Profile } from '../users/entities/profile.entity';
import { v7 as uuidv7 } from 'uuid';

config();

const configService = new ConfigService();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: configService.get('DB_HOST', 'localhost'),
  port: configService.get('DB_PORT', 5432),
  username: configService.get('DB_USERNAME', ''),
  password: configService.get('DB_PASSWORD', ''),
  database: configService.get('DB_DATABASE', ''),
  entities: [Profile],
  synchronize: false,
});

const defaultProfiles = [
  {
    id: uuidv7(),
    name: 'Admin',
    slug: 'admin',
    description: 'Administrator with full access to all features',
    color: 'red',
    permissions: [
      'users.view',
      'users.create',
      'users.edit',
      'users.delete',
      'profiles.view',
      'profiles.create',
      'profiles.edit',
      'profiles.delete',
      'settings.view',
      'settings.manage',
    ],
    isSystem: true,
  },
  {
    id: uuidv7(),
    name: 'User',
    slug: 'user',
    description: 'Standard user with basic access',
    color: 'blue',
    permissions: [
      'users.view',
      'settings.view',
    ],
    isSystem: true,
  },
  {
    id: uuidv7(),
    name: 'Premium',
    slug: 'premium',
    description: 'Premium user with extended features',
    color: 'gold',
    permissions: [
      'users.view',
      'users.create',
      'users.edit',
      'profiles.view',
      'settings.view',
    ],
    isSystem: true,
  },
];

async function seed() {
  try {
    await AppDataSource.initialize();
    console.log('Data Source initialized');

    const profileRepository = AppDataSource.getRepository(Profile);

    for (const profileData of defaultProfiles) {
      const existingProfile = await profileRepository.findOne({
        where: { slug: profileData.slug },
      });

      if (existingProfile) {
        console.log(`Profile '${profileData.name}' already exists. Skipping...`);
        continue;
      }

      const profile = profileRepository.create(profileData);
      await profileRepository.save(profile);
      console.log(`Profile '${profileData.name}' created successfully`);
    }

    console.log('\nSeed completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
  }
}

seed();
