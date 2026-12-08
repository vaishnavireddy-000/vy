"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const dotenv = require("dotenv");
dotenv.config();
const app_module_1 = require("./app.module");
const http_exception_filter_1 = require("./common/filters/http-exception.filter");
async function bootstrap() {
    const logger = new common_1.Logger('Bootstrap');
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.setGlobalPrefix('api/v1');
    const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
    app.enableCors({
        origin: [corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.useGlobalFilters(new http_exception_filter_1.HttpExceptionFilter());
    const config = new swagger_1.DocumentBuilder()
        .setTitle('Medicare Doctor Appointment Management API')
        .setDescription('Enterprise Modular Monolith REST API for healthcare scheduling, doctor catalog, availability management, clinical records, prescriptions, and administrative governance.')
        .setVersion('1.0.0')
        .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT access token',
        in: 'header',
    }, 'bearer')
        .addTag('Authentication', 'User registration, login, token refresh, and profile retrieval')
        .addTag('Patients', 'Patient profile management and clinical record history')
        .addTag('Doctors', 'Doctor discovery catalog, search filters, and scheduling')
        .addTag('Doctor Availability', 'Doctor working rules and calendar exceptions')
        .addTag('Appointments', 'Concurrency-safe booking, rescheduling, cancellations, and status')
        .addTag('Medical Records', 'SOAP clinical consultation documentation')
        .addTag('Prescriptions', 'Structured medication prescription management')
        .addTag('Admin Management', 'Doctor verification and platform compliance')
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('api/docs', app, document, {
        customSiteTitle: 'Medicare API Docs',
        swaggerOptions: { persistAuthorization: true },
    });
    const port = process.env.PORT || 4000;
    await app.listen(port);
    logger.log(`Medicare API is running on http://localhost:${port}/api/v1`);
    logger.log(`OpenAPI Swagger documentation available at http://localhost:${port}/api/docs`);
}
bootstrap();
//# sourceMappingURL=main.js.map