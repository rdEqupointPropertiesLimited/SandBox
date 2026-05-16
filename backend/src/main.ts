import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as express from 'express';
import * as dotenv from 'dotenv';

dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('VFD Sandbox API')
    .setDescription('Fiscal Prism VFD Node Management & TRA Protocol Simulation API')
    .setVersion('1.0')
    .addTag('Admin', 'VFD Node Management & Registry')
    .addTag('VFD', 'TRA Protocol Endpoints (Registration, Tokens, Receipts)')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  // Enable CORS for the dashboard
  app.enableCors();

  // Robust body parsing for various XML and Form content types
  app.use(express.text({ type: ['application/xml', 'text/xml', 'application/octet-stream'], limit: '10mb' }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  
  // Custom middleware to handle cases where VFD sends data without proper Content-Type
  app.use((req, res, next) => {
    if (req.method === 'POST' && !req.body && req.readable) {
      // If body is empty but it's a POST, it might be unparsed form data
      // This is a safety net for some older VFD implementations
    }
    next();
  });

  await app.listen(process.env.PORT || 8000, '0.0.0.0');
  console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
