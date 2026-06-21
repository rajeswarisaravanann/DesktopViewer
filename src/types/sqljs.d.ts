declare module 'sql.js' {
  export type SqlValue = number | string | null | Uint8Array;

  export interface Statement {
    bind(params?: any[]): void;
    step(): boolean;
    get(): any[];
    getAsObject(): { [k: string]: any };
    free(): void;
  }

  export interface Database {
    run(sql: string, params?: any[]): void;
    exec(sql: string): any;
    prepare(sql: string): Statement;
    export(): Uint8Array;
  }

  export interface SqlJsStatic {
    Database: {
      new (data?: Uint8Array | ArrayBuffer | null): Database;
    };
  }

  function initSqlJs(config?: any): Promise<SqlJsStatic>;
  export default initSqlJs;

  export { Database };
}
