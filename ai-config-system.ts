// config/ai-providers.ts
export const AI_PROVIDER_CONFIG = {
  // Anthropic Configuration
  anthropic: {
    enabled: true,
    apiKey: process.env.ANTHROPIC_API_KEY,
    baseUrl: 'https://api.anthropic.com',
    models: {
      'claude-3-5-sonnet-20241022': {
        name: 'Claude 3.5 Sonnet',
        tier: 'premium',
        strengths: ['reasoning', 'code', 'analysis'],
        contextWindow: 200000,
        maxOutputTokens: 8192,
        pricing: { input: 3, output: 15 } // per 1M tokens
      },
      'claude-3-haiku-20240307': {
        name: 'Claude 3 Haiku',
        tier: 'fast',
        strengths: ['speed', 'cost'],
        contextWindow: 200000,
        maxOutputTokens: 4096,
        pricing: { input: 0.25, output: 1.25 }
      }
    }
  },

  // OpenAI Configuration
  openai: {
    enabled: true,
    apiKey: process.env.OPENAI_API_KEY,
    baseUrl: 'https://api.openai.com',
    models: {
      'gpt-4-turbo-preview': {
        name: 'GPT-4 Turbo',
        tier: 'premium',
        strengths: ['multimodal', 'speed', 'general'],
        contextWindow: 128000,
        maxOutputTokens: 4096,
        pricing: { input: 10, output: 30 }
      },
      'gpt-3.5-turbo': {
        name: 'GPT-3.5 Turbo',
        tier: 'fast',
        strengths: ['speed', 'cost'],
        contextWindow: 16385,
        maxOutputTokens: 4096,
        pricing: { input: 0.5, output: 1.5 }
      }
    }
  },

  // Google Configuration
  google: {
    enabled: true,
    apiKey: process.env.GOOGLE_API_KEY,
    baseUrl: 'https://generativelanguage.googleapis.com',
    models: {
      'gemini-pro': {
        name: 'Gemini Pro',
        tier: 'premium',
        strengths: ['multimodal', 'reasoning'],
        contextWindow: 32768,
        maxOutputTokens: 2048,
        pricing: { input: 0.5, output: 1.5 }
      }
    }
  },

  // Cohere Configuration
  cohere: {
    enabled: false, // Disabled by default
    apiKey: process.env.COHERE_API_KEY,
    baseUrl: 'https://api.cohere.ai',
    models: {
      'command-r-plus': {
        name: 'Command R+',
        tier: 'premium',
        strengths: ['reasoning', 'tools'],
        contextWindow: 128000,
        maxOutputTokens: 4096,
        pricing: { input: 3, output: 15 }
      }
    }
  },

  // Local Models Configuration
  local: {
    enabled: true,
    apiKey: null, // No API key needed
    baseUrl: process.env.LOCAL_AI_ENDPOINT || 'http://localhost:11434',
    models: {
      'llama3:70b': {
        name: 'Llama 3 70B',
        tier: 'opensource',
        strengths: ['privacy', 'cost'],
        contextWindow: 8192,
        maxOutputTokens: 2048,
        pricing: { input: 0, output: 0 } // Free for local
      },
      'mixtral:8x7b': {
        name: 'Mixtral 8x7B',
        tier: 'opensource',
        strengths: ['code', 'efficiency'],
        contextWindow: 32768,
        maxOutputTokens: 2048,
        pricing: { input: 0, output: 0 }
      }
    }
  },

  // Azure OpenAI Configuration
  azure: {
    enabled: false,
    apiKey: process.env.AZURE_OPENAI_API_KEY,
    baseUrl: process.env.AZURE_OPENAI_ENDPOINT,
    apiVersion: '2024-02-15-preview',
    models: {
      'gpt-4': {
        name: 'GPT-4 (Azure)',
        tier: 'premium',
        strengths: ['enterprise', 'security'],
        contextWindow: 8192,
        maxOutputTokens: 4096,
        pricing: { input: 30, output: 60 }
      }
    }
  },

  // Hugging Face Configuration
  huggingface: {
    enabled: false,
    apiKey: process.env.HUGGINGFACE_API_KEY,
    baseUrl: 'https://api-inference.huggingface.co',
    models: {
      'meta-llama/Llama-2-70b-chat-hf': {
        name: 'Llama 2 70B Chat',
        tier: 'opensource',
        strengths: ['opensource', 'chat'],
        contextWindow: 4096,
        maxOutputTokens: 2048,
        pricing: { input: 0.7, output: 0.8 }
      }
    }
  }
};

// config/ai-routing.ts
export const AI_ROUTING_CONFIG = {
  // Default provider priority for fallbacks
  fallbackOrder: ['anthropic', 'openai', 'google', 'local'],
  
  // Task-specific routing
  taskRouting: {
    code_generation: ['anthropic', 'openai'], // Best for coding
    creative_writing: ['openai', 'anthropic'], // Best for creativity
    analysis: ['anthropic', 'google'], // Best for reasoning
    speed: ['local', 'google', 'openai'], // Fastest responses
    cost: ['local', 'google'], // Most cost-effective
    privacy: ['local'], // Privacy-focused
  },

  // Auto-selection rules
  autoSelection: {
    enabled: true,
    rules: [
      {
        condition: 'message_length > 10000',
        provider: 'anthropic', // Better for long contexts
        reason: 'Long context handling'
      },
      {
        condition: 'contains_code',
        provider: 'anthropic',
        reason: 'Superior code analysis'
      },
      {
        condition: 'requires_speed',
        provider: 'local',
        reason: 'Fastest response time'
      },
      {
        condition: 'cost_sensitive',
        provider: 'local',
        reason: 'Zero cost'
      }
    ]
  },

  // Load balancing
  loadBalancing: {
    enabled: true,
    strategy: 'round_robin', // 'round_robin', 'least_used', 'random'
    healthCheckInterval: 30000, // 30 seconds
  }
};

// lib/ai/config-manager.ts
import { AI_PROVIDER_CONFIG, AI_ROUTING_CONFIG } from '@/config/ai-providers';

export class AIConfigManager {
  private static instance: AIConfigManager;
  private config = AI_PROVIDER_CONFIG;
  private routing = AI_ROUTING_CONFIG;

  static getInstance(): AIConfigManager {
    if (!AIConfigManager.instance) {
      AIConfigManager.instance = new AIConfigManager();
    }
    return AIConfigManager.instance;
  }

  getEnabledProviders(): string[] {
    return Object.entries(this.config)
      .filter(([_, config]) => config.enabled)
      .map(([name]) => name);
  }

  getProviderConfig(provider: string) {
    return this.config[provider];
  }

  getModelConfig(provider: string, model: string) {
    return this.config[provider]?.models[model];
  }

  getAllModels() {
    const models = {};
    for (const [providerName, provider] of Object.entries(this.config)) {
      if (provider.enabled) {
        models[providerName] = {
          name: this.getProviderDisplayName(providerName),
          models: Object.entries(provider.models).map(([id, config]) => ({
            id,
            ...config
          })),
          color: this.getProviderColor(providerName),
          icon: this.getProviderIcon(providerName)
        };
      }
    }
    return models;
  }

  selectOptimalModel(criteria: {
    task?: string;
    priority?: 'speed' | 'quality' | 'cost';
    maxTokens?: number;
    contextLength?: number;
  }) {
    const { task, priority = 'quality', maxTokens, contextLength } = criteria;

    // Task-specific routing
    if (task && this.routing.taskRouting[task]) {
      for (const provider of this.routing.taskRouting[task]) {
        if (this.config[provider]?.enabled) {
          const model = Object.keys(this.config[provider].models)[0];
          return { provider, model };
        }
      }
    }

    // Priority-based selection
    const providers = this.getEnabledProviders();
    
    switch (priority) {
      case 'speed':
        return this.selectFastestModel(providers);
      case 'cost':
        return this.selectCheapestModel(providers);
      case 'quality':
      default:
        return this.selectBestQualityModel(providers, { maxTokens, contextLength });
    }
  }

  private selectFastestModel(providers: string[]) {
    // Local models are typically fastest
    if (providers.includes('local')) {
      return { provider: 'local', model: Object.keys(this.config.local.models)[0] };
    }
    // Otherwise prefer fast tier models
    for (const provider of providers) {
      const fastModel = Object.entries(this.config[provider].models)
        .find(([_, config]) => config.tier === 'fast');
      if (fastModel) {
        return { provider, model: fastModel[0] };
      }
    }
    // Fallback to first available
    return { provider: providers[0], model: Object.keys(this.config[providers[0]].models)[0] };
  }

  private selectCheapestModel(providers: string[]) {
    let cheapest = null;
    let lowestCost = Infinity;

    for (const provider of providers) {
      for (const [modelId, config] of Object.entries(this.config[provider].models)) {
        const cost = config.pricing?.input || 0;
        if (cost < lowestCost) {
          lowestCost = cost;
          cheapest = { provider, model: modelId };
        }
      }
    }

    return cheapest || { provider: providers[0], model: Object.keys(this.config[providers[0]].models)[0] };
  }

  private selectBestQualityModel(providers: string[], constraints: any) {
    // Prefer flagship and premium models
    for (const tier of ['flagship', 'premium']) {
      for (const provider of providers) {
        const qualityModel = Object.entries(this.config[provider].models)
          .find(([_, config]) => {
            const meetsTokenRequirement = !constraints.maxTokens || 
              config.maxOutputTokens >= constraints.maxTokens;
            const meetsContextRequirement = !constraints.contextLength || 
              config.contextWindow >= constraints.contextLength;
            
            return config.tier === tier && meetsTokenRequirement && meetsContextRequirement;
          });
        
        if (qualityModel) {
          return { provider, model: qualityModel[0] };
        }
      }
    }

    // Fallback to first available
    return { provider: providers[0], model: Object.keys(this.config[providers[0]].models)[0] };
  }

  private getProviderDisplayName(provider: string): string {
    const names = {
      anthropic: 'Anthropic',
      openai: 'OpenAI',
      google: 'Google',
      cohere: 'Cohere',
      local: 'Local Models',
      azure: 'Azure OpenAI',
      huggingface: 'Hugging Face'
    };
    return names[provider] || provider;
  }

  private getProviderColor(provider: string): string {
    const colors = {
      anthropic: 'from-orange-500 to-red-500',
      openai: 'from-green-500 to-emerald-500',
      google: 'from-blue-500 to-indigo-500',
      cohere: 'from-purple-500 to-violet-500',
      local: 'from-gray-500 to-gray-600',
      azure: 'from-blue-600 to-blue-700',
      huggingface: 'from-yellow-500 to-orange-500'
    };
    return colors[provider] || 'from-gray-500 to-gray-600';
  }

  private getProviderIcon(provider: string): string {
    const icons = {
      anthropic: '🟠',
      openai: '🟢',
      google: '🔵',
      cohere: '🟣',
      local: '⚡',
      azure: '☁️',
      huggingface: '🤗'
    };
    return icons[provider] || '🔘';
  }

  // Dynamic configuration updates
  updateProviderStatus(provider: string, enabled: boolean) {
    if (this.config[provider]) {
      this.config[provider].enabled = enabled;
    }
  }

  addCustomProvider(name: string, config: any) {
    this.config[name] = config;
  }

  getRoutingConfig() {
    return this.routing;
  }
}

// .env.example
const ENV_TEMPLATE = `
# AI Provider API Keys
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENAI_API_KEY=your_openai_key_here
GOOGLE_API_KEY=your_google_key_here
COHERE_API_KEY=your_cohere_key_here
HUGGINGFACE_API_KEY=your_hf_key_here

# Azure OpenAI (if using)
AZURE_OPENAI_API_KEY=your_azure_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/

# Local AI Configuration
LOCAL_AI_ENDPOINT=http://localhost:11434

# Phoenix AI Configuration
PHOENIX_DEFAULT_PROVIDER=anthropic
PHOENIX_DEFAULT_MODEL=claude-3-5-sonnet-20241022
PHOENIX_ENABLE_FALLBACK=true
PHOENIX_ENABLE_STREAMING=true

# Optional: Model Selection Strategy
PHOENIX_SELECTION_STRATEGY=quality # quality, speed, cost, or auto
PHOENIX_AUTO_ROUTING=true
`;

// scripts/setup-providers.ts
export const setupInstructions = {
  anthropic: {
    steps: [
      "1. Visit https://console.anthropic.com/",
      "2. Create an account or log in",
      "3. Go to API Keys section",
      "4. Generate a new API key",
      "5. Add ANTHROPIC_API_KEY to your .env file"
    ],
    testCommand: "curl -X POST https://api.anthropic.com/v1/messages ..."
  },
  
  openai: {
    steps: [
      "1. Visit https://platform.openai.com/",
      "2. Create an account or log in",
      "3. Go to API keys",
      "4. Create new secret key",
      "5. Add OPENAI_API_KEY to your .env file"
    ],
    testCommand: "curl -X POST https://api.openai.com/v1/chat/completions ..."
  },
  
  google: {
    steps: [
      "1. Visit https://makersuite.google.com/",
      "2. Create or select a project",
      "3. Enable Generative AI API",
      "4. Create API key",
      "5. Add GOOGLE_API_KEY to your .env file"
    ],
    testCommand: "curl -X POST https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent ..."
  },
  
  local: {
    steps: [
      "1. Install Ollama: https://ollama.ai/",
      "2. Pull a model: ollama pull llama3:70b",
      "3. Start Ollama service",
      "4. Verify at http://localhost:11434",
      "5. Update LOCAL_AI_ENDPOINT if needed"
    ],
    testCommand: "curl -X POST http://localhost:11434/api/generate ..."
  }
};

// utils/ai-testing.ts
export class AIProviderTester {
  static async testAllProviders() {
    const config = AIConfigManager.getInstance();
    const providers = config.getEnabledProviders();
    const results = {};

    for (const provider of providers) {
      try {
        results[provider] = await this.testProvider(provider);
      } catch (error) {
        results[provider] = { success: false, error: error.message };
      }
    }

    return results;
  }

  static async testProvider(provider: string) {
    const config = AIConfigManager.getInstance().getProviderConfig(provider);
    
    if (!config || !config.enabled) {
      throw new Error(`Provider ${provider} not enabled`);
    }

    // Simple ping test
    const testMessage = {
      provider,
      model: Object.keys(config.models)[0],
      messages: [{ role: 'user', content: 'Hello, please respond with "OK"' }],
      config: { temperature: 0, maxTokens: 10, stream: false }
    };

    const aiRouter = new (await import('../lib/ai/router')).AIRouter();
    const response = await aiRouter.call(testMessage, false);
    
    return {
      success: true,
      responseTime: response.metadata.responseTime,
      model: response.metadata.model,
      tokensUsed: response.metadata.tokensUsed
    };
  }
}

// Installation and setup script
console.log(\`
🔥 Phoenix AI - Universal AI Interface Setup

1. Copy the environment template:
${ENV_TEMPLATE}

2. Configure your providers using the setup instructions
3. Test your configuration:
   npm run test:ai-providers

4. Start the development server:
   npm run dev

For detailed setup instructions, visit:
https://github.com/your-repo/phoenix-ai#setup
\`);

export { ENV_TEMPLATE };
