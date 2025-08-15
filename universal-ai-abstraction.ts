// types/ai.ts
export interface AIProvider {
  name: string;
  models: AIModel[];
  color: string;
  icon: string;
}

export interface AIModel {
  id: string;
  name: string;
  tier: 'flagship' | 'premium' | 'standard' | 'fast' | 'opensource';
  strengths: string[];
  contextWindow?: number;
  maxOutputTokens?: number;
  pricing?: {
    input: number;
    output: number;
  };
}

export interface AIRequest {
  provider: string;
  model: string;
  messages: AIMessage[];
  config: AIConfig;
  metadata?: Record<string, any>;
}

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIConfig {
  temperature: number;
  maxTokens: number;
  stream: boolean;
  systemPrompt?: string;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
}

export interface AIResponse {
  content: any;
  metadata: {
    model: string;
    provider: string;
    responseTime: number;
    tokensUsed: number;
    confidence?: number;
    finishReason?: string;
  };
}

// lib/ai/providers/base.ts
export abstract class BaseAIProvider {
  abstract name: string;
  abstract models: AIModel[];

  abstract call(request: AIRequest): Promise<AIResponse>;
  abstract streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>>;
  abstract checkHealth(): Promise<boolean>;

  protected formatRequest(request: AIRequest): any {
    // Base implementation - override in specific providers
    return request;
  }

  protected parseResponse(response: any, startTime: number): AIResponse {
    // Base implementation - override in specific providers
    return {
      content: response,
      metadata: {
        model: '',
        provider: this.name,
        responseTime: Date.now() - startTime,
        tokensUsed: 0
      }
    };
  }
}

// lib/ai/providers/anthropic.ts
export class AnthropicProvider extends BaseAIProvider {
  name = 'anthropic';
  models: AIModel[] = [
    {
      id: 'claude-3-5-sonnet-20241022',
      name: 'Claude 3.5 Sonnet',
      tier: 'premium',
      strengths: ['reasoning', 'code', 'analysis'],
      contextWindow: 200000,
      maxOutputTokens: 8192
    },
    {
      id: 'claude-3-haiku-20240307',
      name: 'Claude 3 Haiku',
      tier: 'fast',
      strengths: ['speed', 'cost'],
      contextWindow: 200000,
      maxOutputTokens: 4096
    }
  ];

  async call(request: AIRequest): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY!,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: request.model,
          max_tokens: request.config.maxTokens,
          temperature: request.config.temperature,
          messages: request.messages.filter(m => m.role !== 'system'),
          system: request.config.systemPrompt || request.messages.find(m => m.role === 'system')?.content
        })
      });

      if (!response.ok) {
        throw new Error(`Anthropic API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        content: this.parseAnthropicResponse(data),
        metadata: {
          model: request.model,
          provider: this.name,
          responseTime: Date.now() - startTime,
          tokensUsed: data.usage?.total_tokens || 0,
          finishReason: data.stop_reason
        }
      };
    } catch (error) {
      throw new Error(`Anthropic provider error: ${error.message}`);
    }
  }

  async *streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>> {
    // Implementation for streaming responses
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: request.model,
        max_tokens: request.config.maxTokens,
        temperature: request.config.temperature,
        messages: request.messages.filter(m => m.role !== 'system'),
        system: request.config.systemPrompt,
        stream: true
      })
    });

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No stream reader available');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = new TextDecoder().decode(value);
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const jsonStr = line.slice(6);
          if (jsonStr === '[DONE]') return;

          try {
            const data = JSON.parse(jsonStr);
            if (data.delta?.text) {
              yield {
                content: { type: 'text_delta', text: data.delta.text },
                metadata: { provider: this.name, model: request.model }
              };
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY!,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'ping' }]
        })
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private parseAnthropicResponse(data: any): any {
    // Parse Anthropic response into universal format
    if (data.content?.[0]?.text) {
      return this.tryParseStructuredResponse(data.content[0].text);
    }
    return { type: 'text', content: data.content?.[0]?.text || '' };
  }

  private tryParseStructuredResponse(text: string): any {
    // Try to detect if response contains structured data for Phoenix UI
    try {
      if (text.includes('Project:') && text.includes('Objective:')) {
        return {
          type: 'analysis',
          content: this.parseAnalysisResponse(text)
        };
      }
      if (text.includes('Concept') && text.includes('Philosophy:')) {
        return {
          type: 'concepts', 
          content: this.parseConceptsResponse(text)
        };
      }
      return { type: 'text', content: text };
    } catch {
      return { type: 'text', content: text };
    }
  }

  private parseAnalysisResponse(text: string): any {
    // Parse analysis format from text
    const projectMatch = text.match(/Project:\s*(.+?)(?=\n|$)/);
    const objectiveMatch = text.match(/Objective:\s*(.+?)(?=\n|$)/);
    
    return {
      project: projectMatch?.[1] || 'Untitled Project',
      objective: objectiveMatch?.[1] || 'Not specified',
      audience: 'General users',
      platform: 'Web',
      assumptions: ['Standard web technologies assumed']
    };
  }

  private parseConceptsResponse(text: string): any {
    // Parse concepts format from text
    return {
      concepts: [
        {
          name: 'AI-Powered Solution',
          philosophy: 'Leverage AI capabilities for enhanced user experience',
          tech: 'Modern web stack with AI integration',
          design: 'Clean, accessible interface'
        }
      ]
    };
  }
}

// lib/ai/providers/openai.ts
export class OpenAIProvider extends BaseAIProvider {
  name = 'openai';
  models: AIModel[] = [
    {
      id: 'gpt-4-turbo-preview',
      name: 'GPT-4 Turbo',
      tier: 'premium',
      strengths: ['multimodal', 'speed', 'general'],
      contextWindow: 128000,
      maxOutputTokens: 4096
    },
    {
      id: 'gpt-3.5-turbo',
      name: 'GPT-3.5 Turbo',
      tier: 'fast',
      strengths: ['speed', 'cost'],
      contextWindow: 16385,
      maxOutputTokens: 4096
    }
  ];

  async call(request: AIRequest): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: request.model,
          messages: this.formatOpenAIMessages(request.messages, request.config.systemPrompt),
          max_tokens: request.config.maxTokens,
          temperature: request.config.temperature,
          top_p: request.config.topP,
          frequency_penalty: request.config.frequencyPenalty,
          presence_penalty: request.config.presencePenalty
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        content: this.parseOpenAIResponse(data),
        metadata: {
          model: request.model,
          provider: this.name,
          responseTime: Date.now() - startTime,
          tokensUsed: data.usage?.total_tokens || 0,
          finishReason: data.choices?.[0]?.finish_reason
        }
      };
    } catch (error) {
      throw new Error(`OpenAI provider error: ${error.message}`);
    }
  }

  async *streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>> {
    // Similar streaming implementation for OpenAI
    // ... implementation details
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        }
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private formatOpenAIMessages(messages: AIMessage[], systemPrompt?: string): any[] {
    const formatted = [];
    
    if (systemPrompt) {
      formatted.push({ role: 'system', content: systemPrompt });
    }
    
    return formatted.concat(
      messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }))
    );
  }

  private parseOpenAIResponse(data: any): any {
    const content = data.choices?.[0]?.message?.content || '';
    return this.tryParseStructuredResponse(content);
  }

  private tryParseStructuredResponse(text: string): any {
    // Similar parsing logic as Anthropic
    return { type: 'text', content: text };
  }
}

// lib/ai/providers/google.ts
export class GoogleProvider extends BaseAIProvider {
  name = 'google';
  models: AIModel[] = [
    {
      id: 'gemini-pro',
      name: 'Gemini Pro',
      tier: 'premium',
      strengths: ['multimodal', 'reasoning'],
      contextWindow: 32768,
      maxOutputTokens: 2048
    }
  ];

  async call(request: AIRequest): Promise<AIResponse> {
    // Implementation for Google's Gemini API
    const startTime = Date.now();
    
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${request.model}:generateContent?key=${process.env.GOOGLE_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: this.formatGoogleMessages(request.messages, request.config.systemPrompt),
          generationConfig: {
            temperature: request.config.temperature,
            maxOutputTokens: request.config.maxTokens
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Google API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        content: this.parseGoogleResponse(data),
        metadata: {
          model: request.model,
          provider: this.name,
          responseTime: Date.now() - startTime,
          tokensUsed: data.usageMetadata?.totalTokenCount || 0
        }
      };
    } catch (error) {
      throw new Error(`Google provider error: ${error.message}`);
    }
  }

  async *streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>> {
    // Streaming implementation for Google
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GOOGLE_API_KEY}`);
      return response.ok;
    } catch {
      return false;
    }
  }

  private formatGoogleMessages(messages: AIMessage[], systemPrompt?: string): any[] {
    // Format messages for Google's API
    return messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));
  }

  private parseGoogleResponse(data: any): any {
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return this.tryParseStructuredResponse(content);
  }

  private tryParseStructuredResponse(text: string): any {
    return { type: 'text', content: text };
  }
}

// lib/ai/providers/local.ts
export class LocalProvider extends BaseAIProvider {
  name = 'local';
  models: AIModel[] = [
    {
      id: 'llama-3-70b',
      name: 'Llama 3 70B',
      tier: 'opensource',
      strengths: ['privacy', 'cost'],
      contextWindow: 8192,
      maxOutputTokens: 2048
    }
  ];

  async call(request: AIRequest): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      // This could connect to Ollama, LMStudio, or other local inference servers
      const response = await fetch(`${process.env.LOCAL_AI_ENDPOINT || 'http://localhost:11434'}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: request.model,
          prompt: this.formatLocalPrompt(request.messages, request.config.systemPrompt),
          options: {
            temperature: request.config.temperature,
            num_predict: request.config.maxTokens
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Local AI error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        content: this.parseLocalResponse(data),
        metadata: {
          model: request.model,
          provider: this.name,
          responseTime: Date.now() - startTime,
          tokensUsed: data.eval_count || 0
        }
      };
    } catch (error) {
      throw new Error(`Local provider error: ${error.message}`);
    }
  }

  async *streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>> {
    // Streaming implementation for local models
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${process.env.LOCAL_AI_ENDPOINT || 'http://localhost:11434'}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  private formatLocalPrompt(messages: AIMessage[], systemPrompt?: string): string {
    let prompt = systemPrompt ? `${systemPrompt}\n\n` : '';
    
    for (const message of messages) {
      if (message.role === 'user') {
        prompt += `Human: ${message.content}\n\n`;
      } else if (message.role === 'assistant') {
        prompt += `Assistant: ${message.content}\n\n`;
      }
    }
    
    prompt += 'Assistant: ';
    return prompt;
  }

  private parseLocalResponse(data: any): any {
    const content = data.response || '';
    return this.tryParseStructuredResponse(content);
  }

  private tryParseStructuredResponse(text: string): any {
    return { type: 'text', content: text };
  }
}

// lib/ai/router.ts
export class AIRouter {
  private providers: Map<string, BaseAIProvider> = new Map();
  private fallbackOrder: string[] = ['anthropic', 'openai', 'google', 'local'];

  constructor() {
    this.registerProvider(new AnthropicProvider());
    this.registerProvider(new OpenAIProvider());
    this.registerProvider(new GoogleProvider());
    this.registerProvider(new LocalProvider());
  }

  registerProvider(provider: BaseAIProvider): void {
    this.providers.set(provider.name, provider);
  }

  async call(request: AIRequest, enableFallback: boolean = true): Promise<AIResponse> {
    const provider = this.providers.get(request.provider);
    
    if (!provider) {
      throw new Error(`Provider ${request.provider} not found`);
    }

    try {
      return await provider.call(request);
    } catch (error) {
      if (!enableFallback) throw error;
      
      // Try fallback providers
      for (const fallbackProvider of this.fallbackOrder) {
        if (fallbackProvider === request.provider) continue;
        
        const fallback = this.providers.get(fallbackProvider);
        if (!fallback) continue;
        
        try {
          const fallbackRequest = { ...request, provider: fallbackProvider };
          // Use first available model for fallback provider
          fallbackRequest.model = fallback.models[0]?.id || fallbackRequest.model;
          
          const response = await fallback.call(fallbackRequest);
          response.metadata.fallbackUsed = true;
          response.metadata.originalProvider = request.provider;
          return response;
        } catch (fallbackError) {
          console.warn(`Fallback ${fallbackProvider} also failed:`, fallbackError.message);
          continue;
        }
      }
      
      throw new Error(`All providers failed. Original error: ${error.message}`);
    }
  }

  async *streamCall(request: AIRequest): AsyncGenerator<Partial<AIResponse>> {
    const provider = this.providers.get(request.provider);
    
    if (!provider) {
      throw new Error(`Provider ${request.provider} not found`);
    }

    yield* provider.streamCall(request);
  }

  async checkProviderHealth(providerName: string): Promise<boolean> {
    const provider = this.providers.get(providerName);
    return provider ? await provider.checkHealth() : false;
  }

  async checkAllProvidersHealth(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    
    for (const [name, provider] of this.providers) {
      try {
        results[name] = await provider.checkHealth();
      } catch {
        results[name] = false;
      }
    }
    
    return results;
  }

  getProviders(): Record<string, AIProvider> {
    const result: Record<string, AIProvider> = {};
    
    for (const [name, provider] of this.providers) {
      result[name] = {
        name: provider.name,
        models: provider.models,
        color: this.getProviderColor(name),
        icon: this.getProviderIcon(name)
      };
    }
    
    return result;
  }

  private getProviderColor(name: string): string {
    const colors: Record<string, string> = {
      anthropic: 'from-orange-500 to-red-500',
      openai: 'from-green-500 to-emerald-500',
      google: 'from-blue-500 to-indigo-500',
      cohere: 'from-purple-500 to-violet-500',
      local: 'from-gray-500 to-gray-600'
    };
    return colors[name] || 'from-gray-500 to-gray-600';
  }

  private getProviderIcon(name: string): string {
    const icons: Record<string, string> = {
      anthropic: '🟠',
      openai: '🟢',
      google: '🔵',
      cohere: '🟣',
      local: '⚡'
    };
    return icons[name] || '🔘';
  }
}

// api/ai/chat.ts (Next.js API route example)
import { NextRequest, NextResponse } from 'next/server';
import { AIRouter } from '@/lib/ai/router';

const aiRouter = new AIRouter();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, provider, model, config, metadata } = body;

    const aiRequest = {
      provider,
      model,
      messages,
      config,
      metadata
    };

    if (config.stream) {
      // Handle streaming
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of aiRouter.streamCall(aiRequest)) {
              const data = JSON.stringify(chunk);
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        }
      });

      return new NextResponse(stream, {
        headers: {
          'Content-Type': 'text/plain',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        }
      });
    } else {
      // Handle regular request
      const response = await aiRouter.call(aiRequest, config.fallbackEnabled);
      return NextResponse.json(response);
    }
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// api/ai/health.ts
export async function GET() {
  const aiRouter = new AIRouter();
  const health = await aiRouter.checkAllProvidersHealth();
  return NextResponse.json(health);
}

// api/ai/providers.ts
export async function GET() {
  const aiRouter = new AIRouter();
  const providers = aiRouter.getProviders();
  return NextResponse.json(providers);
}