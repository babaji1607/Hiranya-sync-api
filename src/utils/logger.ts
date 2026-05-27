import pino from 'pino';

// Define the transport for pretty logging in development
const transport = pino.transport({
    target: 'pino-pretty',
    options: {
        colorize: true, // Colorize the output
        levelFirst: true, // Show the log level before other fields
        translateTime: 'SYS:standard', // Format the timestamp nicely
        ignore: 'pid,hostname', // Remove cluttering properties
    },
});

// Create the logger instance
export const logger = pino(
    {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
    // Only use pretty transport if not in production
    process.env.NODE_ENV === 'production' ? undefined : transport
);
