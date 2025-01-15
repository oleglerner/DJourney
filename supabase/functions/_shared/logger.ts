export const logger = {
    log: (...args: any[]) => {
        console.log(`[LOG] ${args.join(" ")}`);
    },
    error: (...args: any[]) => {
        console.log(`[LOG] ${args.join(" ")}`);
    },
    debug: (...args: any[]) => {
        console.log(`[LOG] ${args.join(" ")}`);
    },
};
