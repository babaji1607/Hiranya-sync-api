import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Dynamically loads and merges all feature-specific OpenAPI snippets
 * into a single OpenAPI 3.0 specification.
 */
export const getOpenApiSpec = () => {
  const baseSpec = {
    openapi: '3.0.0',
    info: {
      title: 'HiranyaAPI Documentation',
      version: '1.0.0',
      description: 'Automatically generated API documentation for Hiranya Backend Services.',
    },
    servers: [
      {
        url: '/',
        description: 'Current Server (Ngrok / Localhost)',
      },
      {
        url: 'http://localhost:3000',
        description: 'Development Server',
      },
    ],
    security: [
      {
        bearerAuth: [],
      },
    ],
    paths: {},
    components: {
      schemas: {},
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  };

  const featuresDir = path.join(__dirname, '../features');
  
  if (fs.existsSync(featuresDir)) {
    const features = fs.readdirSync(featuresDir);
    console.log(`[Swagger] Found features directory. Scanning ${features.length} entries...`);

    features.forEach((feature) => {
      const featurePath = path.join(featuresDir, feature);
      if (fs.statSync(featurePath).isDirectory()) {
        const files = fs.readdirSync(featurePath);
        
        files.forEach((file) => {
          if (file.endsWith('.openapi.json')) {
            console.log(`[Swagger] Loading snippet: ${feature}/${file}`);
            try {
              const snippet = JSON.parse(fs.readFileSync(path.join(featurePath, file), 'utf8'));
              
              // Merge paths
              if (snippet.paths) {
                baseSpec.paths = { ...baseSpec.paths, ...snippet.paths };
              }
              
              // Merge schemas
              if (snippet.components?.schemas) {
                baseSpec.components.schemas = { 
                  ...baseSpec.components.schemas, 
                  ...snippet.components.schemas 
                };
              }
            } catch (err) {
              console.error(`Failed to parse OpenAPI snippet at ${file}:`, err);
            }
          }
        });
      }
    });
  }

  return baseSpec;
};
