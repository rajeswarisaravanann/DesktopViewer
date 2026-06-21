export declare function send<T = any>(channel: string, data: any): Promise<T>;
export declare function receive(channel: string, listener: (data: any) => void): void;
//# sourceMappingURL=ipc.d.ts.map