import { time } from 'console';
import * as winston from 'winston';
import 'winston-daily-rotate-file';

// Prevent memory leaks in development by tracking global logger instance
declare global {
  var __winston_logger__: winston.Logger | undefined;
}
  
//imports the desired formats from winston
const { combine, timestamp, json, colorize, printf, align, errors } = winston.format;

/* syslog levels: 

        {
        emerg: 0,
        alert: 1,
        crit: 2,
        error: 3,
        warning: 4,
        notice: 5,
        info: 6,
        debug: 7
        }

to customize the levels: https://betterstack.com/community/guides/logging/how-to-install-setup-and-use-winston-and-morgan-to-log-node-js-applications/#customizing-log-levels-in-winston

*/

//used to filter out logs of a higher level than the one specified
const errorFilter = winston.format((info, opts) => {
    return info.level === 'error' ? info : false;
});
      

//used to rotate the log files.
/*The datePattern property controls how often the file should be rotated (every day),
 and the maxFiles property ensures that log files that are older than 14 days are automatically deleted.*/

 /*You can also listen for the following events on a rotating file transport if you want to perform some action on cue:

 // fired when a log file is created
fileRotateTransport.on('new', (filename) => {});

// fired when a log file is rotated
fileRotateTransport.on('rotate', (oldFilename, newFilename) => {});

// fired when a log file is archived
fileRotateTransport.on('archive', (zipFilename) => {});

// fired when a log file is deleted
fileRotateTransport.on('logRemoved', (removedFilename) => {});

 */

const fileRotateTransport = new winston.transports.DailyRotateFile({
    filename: 'logs/combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxFiles: '14d',
    level: 'info'
}); 

/*
to add additional metadata by creating a child logger throught the child method.
const childLogger = logger.child({ requestId: 'f9ed4675f1c53513c61a3b3b4e25b4c0' });

childLogger.info('Info message');
childLogger.info('Error message');

{"level":"info","message":"Info message","requestId":"f9ed4675f1c53513c61a3b3b4e25b4c0","service":"admin-service"}
{"level":"error","message":"Error message","requestId":"f9ed4675f1c53513c61a3b3b4e25b4c0","service":"admin-service"}


A third way to add metadata to your logs is to pass an object to the level method at its call site

const childLogger = logger.child({ requestId: 'f9ed4675f1c53513c61a3b3b4e25b4c0' });

childLogger.info('File uploaded successfully', {
  file: 'something.png',
  type: 'image/png',
  userId: 'jdn33d8h2',
});

{"file":"something.png","level":"info","message":"File uploaded successfully","requestId":"f9ed4675f1c53513c61a3b3b4e25b4c0","service":"admin-service","type":"image/png","userId":"jdn33d8h2"}

*/

// Singleton pattern to prevent multiple logger instances in development
function createLogger() {
  // Check for existing global logger in development
  if (global.__winston_logger__) {
    return global.__winston_logger__;
  }

  // Increase max listeners to prevent warnings in development
  process.setMaxListeners(20);

  // In development, disable exception and rejection handlers to prevent memory leaks
  const isDevelopment = process.env.NODE_ENV !== 'production';

  const logger = winston.createLogger({
    //defines the log levels
    levels: winston.config.syslog.levels,
    //defines the minimum level to log
    level: process.env.LOG_LEVEL || 'info',
    //defines the default meta data to be added to the logs
    defaultMeta: {
        service: process.env.SERVICE_ID || 'default-service',
      },

    //formats the logs to be written to the console
    format: combine(
        colorize({ all: true }),
        //add the error stack to the logs
        errors({ stack: true }),
        timestamp({
          format: 'YYYY-MM-DD hh:mm:ss.SSS A',
        }),
        align(),
        printf((info) => `[${info.timestamp}] ${info.level}: ${info.message}`)
      ),
    //defines the files the logs will be written to and which mimimum log levels will be logged to which files. 
    transports: [
          // Add console transport in development for better debugging
          ...(isDevelopment ? [new winston.transports.Console({
            level: 'debug'
          })] : []),
          
          fileRotateTransport,

          new winston.transports.File({
            filename: 'logs/app-error.log',
            level: 'error',
            format: combine(errorFilter(), timestamp(), json()),
          }),
          new winston.transports.File({
            filename: 'logs/app-crit.log',
            level: 'crit',
            format: combine(timestamp(), json()),
          })
    ],
    //logs unhandled exceptions and unhandled promise rejections to the specified files
    // Only add exception and rejection handlers in production to prevent memory leaks in development
    ...(isDevelopment ? {} : {
      exceptionHandlers: [
          new winston.transports.File({ filename: 'logs/exception.log' }),
        ],
      rejectionHandlers: [
          new winston.transports.File({ filename: 'logs/rejections.log' }),
      ]
    })
  });

  // Store in global for development hot reload persistence
  global.__winston_logger__ = logger;

  return logger;
}

export default createLogger();