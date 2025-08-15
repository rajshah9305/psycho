// hooks/useAI.ts
import { useState, useEffect, useCallback, useRef } from 'react';

interface AIMessage {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: any;
  timestamp: Date;
  model?: string;
  metadata?: any;
}

interface AIConfig {
  temperature: number;
  maxTokens: number;
  stream: boolean;
  fallbackEnabled: boolean;
  systemPrompt?: string;
}

interface AIProvider {
  name: string;
  models: AIModel[];
  color: string;
  icon: string;
  status: 'online' | 'offline' | 'checking' | 'unknown';
}

interface AIModel {
  id: string;
  name: string;
  tier: string;
  strengths: string[];
}

interface UseAIOptions {
  defaultProvider?: string;
  defaultModel?: string;
  autoRetry?: boolean;
  maxRetries?: number;
  onError?: (error: Error) => void;
  onSuccess?: (response: any) => void;
}

export const useAI = (options: UseAIOptions = {}) => {
  const {
    defaultProvider = 'anthropic',
    defaultModel = 'claude-3-5-sonnet-20241022',
    autoRetry = true,
    maxRetries = 3,
    onError,
    onSuccess
  } = options;

  // State
  const [providers, setProviders] = useState<Record<string, AIProvider>>({});
  const [selectedProvider, setSelectedProvider] = useState(defaultProvider);
  const [selectedModel, setSelectedModel] = useState(defaultModel);
  const [config, setConfig] = useState<AIConfig>({
    temperature: 0.7,
    maxTokens: 4000,
    stream: true,
    fallbackEnabled: true
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  
  // Refs
  const abortControllerRef = useRef<AbortController | null>(null);
  const retryCountRef = useRef(0);

  // Load providers on mount
  useEffect(() => {
    loadProviders();
    checkProviderHealth();
    
    // Set up periodic health checks
    const healthCheckInterval = setInterval(checkProviderHealth, 30000);
    return () => clearInterval(healthCheckInterval);
  }, []);

  // Load available providers and models
  const loadProviders = async () => {
    try {
      const response = await fetch('/api/ai/providers');
      if (response.ok) {
        const providersData = await response.json();
        setProviders(providersData);
      }
    } catch (error) {
      console.error('Failed to load providers:', error);
    }
  };

  // Check health of all providers
  const checkProviderHealth = async () => {
    try {
      const response = await fetch('/api/ai/health');
      if (response.ok) {
        const health = await response.json();
        
        setProviders(prev => {
          const updated = { ...prev };
          Object.keys(updated).forEach(provider => {
            if (updated[provider]) {
              updated[provider].status = health[provider] ? 'online' : 'offline';
            }
          });
          return updated;
        });
      }
    } catch (error) {
      console.error('Health check failed:', error);
    }
  };

  // Send message to AI
  const sendMessage = useCallback(async (
    content: string,
    phase?: string,
    projectContext?: any
  ): Promise<AIMessage | null> => {
    if (isLoading) return null;

    // Create user message
    const userMessage: AIMessage = {
      id: Date.now().toString(),
      type: 'user',
      content,
      timestamp: new Date(),
      model: `${selectedProvider}/${selectedModel}`
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    retryCountRef.current = 0;

    // Create abort controller
    abortControllerRef.current = new AbortController();

    try {
      const response = await makeAIRequest(userMessage, phase, projectContext);
      
      if (response) {
        setMessages(prev => [...prev, response]);
        onSuccess?.(response);
        return response;
      }
    } catch (error) {
      handleError(error as Error);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }

    return null;
  }, [selectedProvider, selectedModel, config, isLoading, onSuccess]);

  // Make AI request with retry logic
  const makeAIRequest = async (
    userMessage: AIMessage,
    phase?: string,
    projectContext?: any
  ): Promise<AIMessage | null> => {
    const requestBody = {
      provider: selectedProvider,
      model: selectedModel,
      messages: [...messages, userMessage].map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      })),
      config: {
        ...config,
        systemPrompt: buildSystemPrompt(phase, projectContext)
      },
      metadata: {
        phase,
        projectContext,
        timestamp: new Date().toISOString()
      }
    };

    try {
      if (config.stream) {
        return await handleStreamingResponse(requestBody);
      } else {
        return await handleRegularResponse(requestBody);
      }
    } catch (error) {
      if (autoRetry && retryCountRef.current < maxRetries) {
        retryCountRef.current++;
        console.log(`Retrying request (${retryCountRef.current}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCountRef.current));
        return makeAIRequest(userMessage, phase, projectContext);
      }
      throw error;
    }
  };

  // Handle streaming response
  const handleStreamingResponse = async (requestBody: any): Promise<AIMessage> => {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: abortControllerRef.current?.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response stream available');

    let accumulatedContent = '';
    let assistantMessage: AIMessage = {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: { type: 'text', content: '' },
      timestamp: new Date(),
      model: `${selectedProvider}/${selectedModel}`
    };

    // Add initial message to state
    setMessages(prev => [...prev, assistantMessage]);

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') return assistantMessage;

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.content?.type === 'text_delta') {
                accumulatedContent += parsed.content.text;
                
                // Update message in state
                setMessages(prev => prev.map(msg => 
                  msg.id === assistantMessage.id 
                    ? { ...msg, content: { type: 'text', content: accumulatedContent } }
                    : msg
                ));
              } else if (parsed.content) {
                // Complete structured response
                assistantMessage.content = parsed.content;
                assistantMessage.metadata = parsed.metadata;
                
                setMessages(prev => prev.map(msg => 
                  msg.id === assistantMessage.id ? assistantMessage : msg
                ));
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return assistantMessage;
  };

  // Handle regular (non-streaming) response
  const handleRegularResponse = async (requestBody: any): Promise<AIMessage> => {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...requestBody, config: { ...requestBody.config, stream: false } }),
      signal: abortControllerRef.current?.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    return {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: data.content,
      timestamp: new Date(),
      model: `${selectedProvider}/${selectedModel}`,
      metadata: data.metadata
    };
  };

  // Build system prompt based on phase and context
  const buildSystemPrompt = (phase?: string, projectContext?: any): string => {
    let prompt = `You are Phoenix, an elite Principal Development & Design Architect. You represent the pinnacle of digital product creation, combining deep technical knowledge with sophisticated design thinking.`;

    if (phase) {
      const phasePrompts = {
        discovery: 'You are in the Discovery phase. Focus on thorough analysis, requirements gathering, and strategic planning.',
        concept: 'You are in the Conceptualization phase. Generate innovative concepts with detailed technical and design specifications.',
        implement: 'You are in the Implementation phase. Provide production-ready code and detailed implementation guidance.',
        integrate: 'You are in the Integration phase. Focus on system integration, optimization, and deployment strategies.'
      };
      prompt += ` Current phase: ${phase}. ${phasePrompts[phase] || ''}`;
    }

    if (projectContext) {
      prompt += ` Project context: ${JSON.stringify(projectContext)}`;
    }

    prompt += ` Always provide structured, professional responses that reflect your elite expertise.`;

    return prompt;
  };

  // Handle errors
  const handleError = (error: Error) => {
    console.error('AI request failed:', error);
    setError(error.message);
    onError?.(error);

    // Add error message to conversation
    const errorMessage: AIMessage = {
      id: Date.now().toString(),
      type: 'system',
      content: `Error: ${error.message}. ${config.fallbackEnabled ? 'Attempting fallback...' : ''}`,
      timestamp: new Date(),
      model: 'error'
    };

    setMessages(prev => [...prev, errorMessage]);
  };

  // Cancel current request
  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  }, []);

  // Clear conversation
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  // Update configuration
  const updateConfig = useCallback((newConfig: Partial<AIConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  // Switch provider/model
  const switchProvider = useCallback((provider: string, model?: string) => {
    setSelectedProvider(provider);
    if (model) {
      setSelectedModel(model);
    } else {
      // Auto-select first available model
      const firstModel = providers[provider]?.models[0]?.id;
      if (firstModel) {
        setSelectedModel(firstModel);
      }
    }
  }, [providers]);

  // Get current model info
  const getCurrentModel = useCallback(() => {
    return providers[selectedProvider]?.models.find(m => m.id === selectedModel);
  }, [providers, selectedProvider, selectedModel]);

  // Get provider status
  const getProviderStatus = useCallback((provider: string) => {
    return providers[provider]?.status || 'unknown';
  }, [providers]);

  // Estimate cost (if pricing info available)
  const estimateCost = useCallback((tokensUsed: number) => {
    const model = getCurrentModel();
    // This would calculate based on model pricing - simplified for example
    return {
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      tokensUsed
    };
  }, [getCurrentModel]);

  return {
    // State
    providers,
    selectedProvider,
    selectedModel,
    config,
    isLoading,
    error,
    messages,

    // Actions
    sendMessage,
    cancelRequest,
    clearMessages,
    updateConfig,
    switchProvider,

    // Utilities
    getCurrentModel,
    getProviderStatus,
    estimateCost,
    checkProviderHealth,

    // Provider management
    loadProviders,
    
    // Status
    isConnected: Object.keys(providers).length > 0,
    hasHealthyProvider: Object.values(providers).some(p => p.status === 'online')
  };
};

// Example usage in React component
export const ExampleUsage = () => {
  const {
    providers,
    selectedProvider,
    selectedModel,
    config,
    isLoading,
    messages,
    sendMessage,
    switchProvider,
    updateConfig,
    getCurrentModel,
    getProviderStatus
  } = useAI({
    defaultProvider: 'anthropic',
    defaultModel: 'claude-3-5-sonnet-20241022',
    onError: (error) => console.error('AI Error:', error),
    onSuccess: (response) => console.log('AI Success:', response)
  });

  const handleSend = async () => {
    const response = await sendMessage(
      "Design a React component for user authentication",
      "implement", // current phase
      { framework: "React", styling: "Tailwind" } // project context
    );
    
    if (response) {
      console.log('Response received:', response);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-4">
        <h2>AI Provider: {providers[selectedProvider]?.name}</h2>
        <p>Model: {getCurrentModel()?.name}</p>
        <p>Status: {getProviderStatus(selectedProvider)}</p>
      </div>

      <div className="mb-4">
        <select 
          value={selectedProvider}
          onChange={(e) => switchProvider(e.target.value)}
        >
          {Object.entries(providers).map(([key, provider]) => (
            <option key={key} value={key}>{provider.name}</option>
          ))}
        </select>
      </div>

      <div className="mb-4">
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={config.temperature}
          onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
        />
        <span>Temperature: {config.temperature}</span>
      </div>

      <button 
        onClick={handleSend}
        disabled={isLoading || getProviderStatus(selectedProvider) !== 'online'}
        className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {isLoading ? 'Sending...' : 'Send Message'}
      </button>

      <div className="mt-4">
        {messages.map(message => (
          <div key={message.id} className="mb-2 p-2 border rounded">
            <strong>{message.type}:</strong> {JSON.stringify(message.content)}
          </div>
        ))}
      </div>
    </div>
  );
};

// Context provider for global AI state management
import React, { createContext, useContext, ReactNode } from 'react';

interface AIContextType {
  ai: ReturnType<typeof useAI>;
}

const AIContext = createContext<AIContextType | null>(null);

export const AIProvider: React.FC<{ children: ReactNode; options?: UseAIOptions }> = ({ 
  children, 
  options 
}) => {
  const ai = useAI(options);

  return (
    <AIContext.Provider value={{ ai }}>
      {children}
    </AIContext.Provider>
  );
};

export const useAIContext = () => {
  const context = useContext(AIContext);
  if (!context) {
    throw new Error('useAIContext must be used within an AIProvider');
  }
  return context.ai;
};

// Custom hooks for specific use cases
export const useAIChat = () => {
  const ai = useAI();
  
  return {
    ...ai,
    sendChatMessage: (message: string) => ai.sendMessage(message, 'discovery'),
    sendCodeRequest: (request: string) => ai.sendMessage(request, 'implement'),
    sendDesignRequest: (request: string) => ai.sendMessage(request, 'concept')
  };
};

export const useAIAnalysis = () => {
  const ai = useAI({
    defaultProvider: 'anthropic', // Best for analysis
    autoRetry: true
  });

  return {
    ...ai,
    analyzeProject: (description: string, requirements: any) => 
      ai.sendMessage(description, 'discovery', requirements),
    generateConcepts: (analysis: any) =>
      ai.sendMessage('Generate solution concepts', 'concept', analysis)
  };
};

export const useAICode = () => {
  const ai = useAI({
    defaultProvider: 'anthropic', // Best for code
    autoRetry: true
  });

  return {
    ...ai,
    generateCode: (spec: string, tech: any) =>
      ai.sendMessage(spec, 'implement', tech),
    reviewCode: (code: string) =>
      ai.sendMessage(`Review this code: ${code}`, 'implement'),
    optimizeCode: (code: string) =>
      ai.sendMessage(`Optimize this code: ${code}`, 'implement')
  };
};
