import { DataSource } from 'typeorm';
import { Post } from './src/entities/post.entity';
import { User } from './src/entities/user.entity';

const AppDataSource = new DataSource({
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  username: 'root',
  password: 'AzeDen01@01@A',
  database: 'vigorpulseai',
  entities: [__dirname + '/src/entities/*.entity.ts'],
  synchronize: true, // This will create the missing columns
});

AppDataSource.initialize()
  .then(() => {
    console.log('Data Source has been initialized and synchronized!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error during Data Source initialization', err);
    process.exit(1);
  });
