export declare class AppController {
    getHealth(): {
        name: string;
        version: string;
        status: string;
        timestamp: string;
        documentation: string;
        endpoints: {
            auth: string;
            doctors: string;
            patients: string;
            appointments: string;
            admin: string;
        };
    };
}
