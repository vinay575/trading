declare module "express-mysql-session" {
  import type { SessionOptions, Store } from "express-session";
  import type { ConnectionOptions } from "mysql2";

  type ExpressMysqlSession = (
    session: (options?: SessionOptions) => any,
  ) => new (options?: ConnectionOptions & {
    clearExpired?: boolean;
    expiration?: number;
    createDatabaseTable?: boolean;
    schema?: {
      tableName?: string;
      columnNames?: {
        session_id?: string;
        expires?: string;
        data?: string;
      };
    };
  }) => Store;

  const fn: ExpressMysqlSession;
  export default fn;
}

