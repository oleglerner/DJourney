export const logger = {
    log: (...args: any[]) => {
        Deno.stdout.writeSync(new TextEncoder().encode(`[LOG] ${args.join(' ')}\n`));
    },
    error: (...args: any[]) => {
        Deno.stderr.writeSync(new TextEncoder().encode(`[ERROR] ${args.join(' ')}\n`));
    },
    debug: (...args: any[]) => {
        Deno.stderr.writeSync(new TextEncoder().encode(`[DEBUG] ${args.join(' ')}\n`));
    }
}; 