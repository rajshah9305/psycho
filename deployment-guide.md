# Phoenix AI - Universal AI Interface

A sophisticated, production-ready web interface that works with any AI provider. Built with React, TypeScript, and modern web technologies.

## 🌟 Features

- **Universal AI Compatibility**: Works with Anthropic, OpenAI, Google, Cohere, local models, and more
- **Real-time Streaming**: Live response streaming with full conversation context
- **Smart Fallbacks**: Automatic failover between AI providers
- **Professional UI**: Modern, accessible interface with export capabilities
- **Phase Management**: Structured workflow for development projects
- **Configuration**: Extensive customization options for AI behavior
- **Error Handling**: Robust error management with retry logic
- **Export Options**: Save conversations as Markdown, JSON, or PDF

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- At least one AI provider API key

### Installation

```bash
# Clone the repository
git clone https://github.com/your-repo/phoenix-ai
cd phoenix-ai

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Configure your AI providers (see Configuration section)
nano .env.local

# Start development server
npm run dev
```

## 📋 Package.json

```json
{
  "name": "phoenix-ai",
  "version": "1.0.0",
  "description": "Universal AI interface for development and design",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:ai-providers": "node scripts/test-providers.js",
    "setup": "node scripts/setup.js",
    "deploy:vercel": "vercel --prod",
    "deploy:netlify": "netlify deploy --prod"
  },
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "typescript": "^5.0.0",
    "tailwindcss": "^3.3.0",
    "lucide-react": "^0.263.1",
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0"
  },
  "devDependencies": {
    "eslint": "^8.45.0",
    "eslint-config-next": "^14.0.0",
    "autoprefixer": "^10.4.14",
    "postcss": "^8.4.24",
    "jest": "^29.5.0",
    "jest-environment-jsdom": "^29.5.0",
    "@testing-library/react": "^13.4.0",
    "@testing-library/jest-dom": "^5.16.5"
  }
}
```

## 🔧 Configuration

### Environment Variables

Create `.env.local` with your AI provider credentials:

```bash
# Required: At least one AI provider
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENAI_API_KEY=your_openai_key_here
GOOGLE_API_KEY=your_google_key_here

# Optional: Additional providers
COHERE_API_KEY=your_cohere_key_here
HUGGINGFACE_API_KEY=your_hf_key_here

# Azure OpenAI (Enterprise)
AZURE_OPENAI_API_KEY=your_azure_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/

# Local AI Configuration
LOCAL_AI_ENDPOINT=http://localhost:11434

# Phoenix Configuration
PHOENIX_DEFAULT_PROVIDER=anthropic
PHOENIX_DEFAULT_MODEL=claude-3-5-sonnet-20241022
PHOENIX_ENABLE_FALLBACK=true
PHOENIX_ENABLE_STREAMING=true
PHOENIX_SELECTION_STRATEGY=quality

# Optional: Analytics & Monitoring
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
SENTRY_DSN=your_sentry_dsn
```

### Provider Setup

#### Anthropic (Recommended)
1. Visit [console.anthropic.com](https://console.anthropic.com/)
2. Create account → API Keys → Generate new key
3. Add `ANTHROPIC_API_KEY` to `.env.local`

#### OpenAI
1. Visit [platform.openai.com](https://platform.openai.com/)
2. API keys → Create new secret key
3. Add `OPENAI_API_KEY` to `.env.local`

#### Google Gemini
1. Visit [makersuite.google.com](https://makersuite.google.com/)
2. Create project → Enable Generative AI API
3. Create API key → Add `GOOGLE_API_KEY` to `.env.local`

#### Local Models (Ollama)
1. Install [Ollama](https://ollama.ai/)
2. Pull models: `ollama pull llama3:70b`
3. Start service: `ollama serve`
4. Verify at `http://localhost:11434`

### Testing Configuration

Test your AI providers:

```bash
npm run test:ai-providers
```

This will verify all configured providers are working correctly.

## 🏗️ Project Structure

```
phoenix-ai/
├── components/
│   ├── PhoenixAI.tsx           # Main interface component
│   ├── ui/                     # Reusable UI components
│   └── providers/              # Provider-specific components
├── hooks/
│   ├── useAI.ts               # Main AI hook
│   ├── useAIChat.ts           # Chat-specific hook
│   └── useAIAnalysis.ts       # Analysis-specific hook
├── lib/
│   ├── ai/
│   │   ├── router.ts          # AI provider router
│   │   ├── providers/         # Provider implementations
│   │   └── config-manager.ts  # Configuration management
│   └── utils/                 # Utility functions
├── pages/
│   ├── api/
│   │   ├── ai/
│   │   │   ├── chat.ts        # Chat API endpoint
│   │   │   ├── health.ts      # Health check endpoint
│   │   │   └── providers.ts   # Providers API
│   │   └── ...
│   ├── index.tsx              # Main page
│   └── ...
├── config/
│   ├── ai-providers.ts        # Provider configurations
│   └── ai-routing.ts          # Routing configurations
├── scripts/
│   ├── setup.js              # Setup script
│   └── test-providers.js     # Provider testing
└── styles/
    └── globals.css           # Global styles
```

## 🚀 Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
npm run deploy:vercel
```

**Environment Variables in Vercel:**
1. Go to Project Settings → Environment Variables
2. Add all your `.env.local` variables
3. Set as Production environment

### Netlify

```bash
# Install Netlify CLI
npm i -g netlify-cli

# Build and deploy
npm run build
npm run deploy:netlify
```

### Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t phoenix-ai .
docker run -p 3000:3000 --env-file .env.local phoenix-ai
```

### Self-Hosted

```bash
# Build for production
npm run build

# Start production server
npm start

# Or use PM2 for process management
npm i -g pm2
pm2 start npm --name "phoenix-ai" -- start
```

## 🔒 Security Considerations

### API Key Security
- **Never commit API keys** to version control
- Use environment variables for all secrets
- Rotate API keys regularly
- Monitor API usage for anomalies

### Rate Limiting
```typescript
// Implement rate limiting in your API routes
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});
```

### CORS Configuration
```typescript
// pages/api/ai/chat.ts
export default function handler(req, res) {
  // Only allow requests from your domain
  const allowedOrigins = ['https://your-domain.com'];
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  
  // ... rest of your API logic
}
```

## 📊 Monitoring & Analytics

### Error Tracking (Sentry)

```bash
npm install @sentry/nextjs
```

```typescript
// sentry.client.config.js
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### Analytics

```typescript
// lib/analytics.ts
export const trackAIUsage = (provider: string, model: string, tokensUsed: number) => {
  // Track AI usage metrics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'ai_query', {
      provider,
      model,
      tokens_used: tokensUsed,
    });
  }
};
```

### Performance Monitoring

```typescript
// lib/monitoring.ts
export const monitorAPIPerformance = async (provider: string, startTime: number) => {
  const duration = Date.now() - startTime;
  
  // Log slow responses
  if (duration > 5000) {
    console.warn(`Slow AI response: ${provider} took ${duration}ms`);
  }
  
  // Track metrics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'timing_complete', {
      name: 'ai_response',
      value: duration,
      custom_map: { provider }
    });
  }
};
```

## 🧪 Testing

### Unit Tests

```typescript
// __tests__/ai-router.test.ts
import { AIRouter } from '@/lib/ai/router';

describe('AIRouter', () => {
  it('should route requests to correct provider', async () => {
    const router = new AIRouter();
    const request = {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet',
      messages: [{ role: 'user', content: 'Hello' }],
      config: { temperature: 0.7, maxTokens: 100 }
    };
    
    const response = await router.call(request);
    expect(response.metadata.provider).toBe('anthropic');
  });
});
```

### Integration Tests

```typescript
// __tests__/api/chat.test.ts
import { createMocks } from 'node-mocks-http';
import handler from '@/pages/api/ai/chat';

describe('/api/ai/chat', () => {
  it('should return AI response', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        provider: 'anthropic',
        model: 'claude-3-5-sonnet',
        messages: [{ role: 'user', content: 'Hello' }],
        config: { temperature: 0.7, maxTokens: 100 }
      }
    });

    await handler(req, res);
    expect(res._getStatusCode()).toBe(200);
  });
});
```

## 🛠️ Customization

### Adding New AI Providers

1. Create provider class:
```typescript
// lib/ai/providers/custom.ts
export class CustomProvider extends BaseAIProvider {
  name = 'custom';
  models = [/* your models */];
  
  async call(request: AIRequest): Promise<AIResponse> {
    // Implementation
  }
}
```

2. Register in router:
```typescript
// lib/ai/router.ts
import { CustomProvider } from './providers/custom';

constructor() {
  this.registerProvider(new CustomProvider());
}
```

### Custom UI Themes

```typescript
// lib/themes.ts
export const themes = {
  default: {
    primary: 'from-violet-500 to-purple-500',
    secondary: 'from-blue-500 to-cyan-500',
    // ...
  },
  cyberpunk: {
    primary: 'from-green-400 to-blue-500',
    secondary: 'from-pink-500 to-red-500',
    // ...
  }
};
```

## 📚 Advanced Usage

### Conversation Persistence

```typescript
// lib/conversation-store.ts
export class ConversationStore {
  async saveConversation(id: string, messages: AIMessage[]) {
    // Save to database/storage
  }
  
  async loadConversation(id: string): Promise<AIMessage[]> {
    // Load from database/storage
  }
}
```

### AI Model Auto-Selection

```typescript
// lib/ai/auto-selector.ts
export const selectOptimalModel = (query: string, context: any) => {
  if (query.includes('code')) return { provider: 'anthropic', model: 'claude-3-5-sonnet' };
  if (query.length > 10000) return { provider: 'anthropic', model: 'claude-3-opus' };
  if (context.priority === 'speed') return { provider: 'openai', model: 'gpt-3.5-turbo' };
  
  return { provider: 'anthropic', model: 'claude-3-5-sonnet' };
};
```

### Batch Processing

```typescript
// lib/ai/batch-processor.ts
export class BatchProcessor {
  async processBatch(requests: AIRequest[]) {
    const results = await Promise.allSettled(
      requests.map(req => this.router.call(req))
    );
    
    return results.map((result, index) => ({
      request: requests[index],
      response: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason : null
    }));
  }
}
```

## 🔍 Troubleshooting

### Common Issues

**1. AI Provider Not Working**
```bash
# Test individual provider
npm run test:ai-providers

# Check API key format
echo $ANTHROPIC_API_KEY | wc -c  # Should be ~100 chars

# Verify endpoint accessibility
curl -I https://api.anthropic.com/v1/messages
```

**2. Streaming Not Working**
- Check browser compatibility (needs modern browser)
- Verify API endpoint supports streaming
- Check network/proxy settings

**3. High Response Times**
- Check provider status pages
- Consider switching to faster model tier
- Implement request timeout

**4. Rate Limiting**
- Implement exponential backoff
- Use multiple API keys (round-robin)
- Cache common responses

### Debug Mode

```typescript
// Enable debug mode
localStorage.setItem('phoenix-debug', 'true');

// This will log detailed information about:
// - AI requests/responses
// - Provider health checks
// - Error details
// - Performance metrics
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📞 Support

- 📧 Email: support@phoenix-ai.dev
- 💬 Discord: [Phoenix AI Community](https://discord.gg/phoenix-ai)
- 📖 Documentation: [docs.phoenix-ai.dev](https://docs.phoenix-ai.dev)
- 🐛 Issues: [GitHub Issues](https://github.com/your-repo/phoenix-ai/issues)

---

**Phoenix AI** - Transforming ideas into exceptional digital experiences through the perfect marriage of technical excellence and design mastery. 🔥