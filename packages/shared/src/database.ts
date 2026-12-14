import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export type SupportedDbType = 'mysql' | 'postgres' | 'oracle' | 'mssql';

const DEFAULT_PORTS: Record<SupportedDbType, number> = {
  mysql: 3306,
  postgres: 5432,
  oracle: 1521,
  mssql: 1433,
};

export interface DatabaseEnvOptions {
  databaseName: string;
  entities: NonNullable<TypeOrmModuleOptions['entities']>;
}

/**
 * Builds TypeORM options from env vars so services can target MySQL,
 * PostgreSQL, Oracle, or SQL Server without changing repository code.
 */
export function createTypeOrmConfig(options: DatabaseEnvOptions): TypeOrmModuleOptions {
  const rawType = (process.env.DB_TYPE || 'mysql').toLowerCase() as SupportedDbType;
  const dbType: SupportedDbType = rawType in DEFAULT_PORTS ? rawType : 'mysql';
  const port = Number(process.env.DB_PORT) || DEFAULT_PORTS[dbType];

  const baseConfig = {
    host: process.env.DB_HOST || 'localhost',
    port,
    username: process.env.DB_USERNAME || 'dexa_user',
    password: process.env.DB_PASSWORD || 'dexa_password',
    database: options.databaseName,
    entities: options.entities,
    synchronize: process.env.DB_SYNCHRONIZE !== 'false',
    logging: process.env.DB_LOGGING === 'true',
    retryAttempts: 10,
    retryDelay: 3000,
  };

  if (dbType === 'oracle') {
    return {
      ...baseConfig,
      type: 'oracle',
      sid: process.env.ORACLE_SID,
      serviceName: process.env.ORACLE_SERVICE_NAME || options.databaseName,
    };
  }

  if (dbType === 'mssql') {
    return {
      ...baseConfig,
      type: 'mssql',
      options: {
        encrypt: process.env.MSSQL_ENCRYPT === 'true',
        trustServerCertificate: true,
      },
    };
  }

  if (dbType === 'postgres') {
    return {
      ...baseConfig,
      type: 'postgres',
    };
  }

  return {
    ...baseConfig,
    type: 'mysql',
    charset: 'utf8mb4',
    timezone: '+07:00',
    extra: {
      allowPublicKeyRetrieval: true,
    },
  };
}
