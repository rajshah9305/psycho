import React, { useState, useRef, useEffect } from 'react';
import { Send, Upload, Mic, Code, Palette, Settings, BarChart3, FileText, Zap, CheckCircle, Circle, Clock, ChevronDown, Cpu, Wifi, WifiOff, AlertTriangle } from 'lucide-react';

const PhoenixAI = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'system',
      content: "Welcome to Phoenix AI - your elite Principal Development & Design Architect. I'm ready to transform your ideas into exceptional digital experiences through world-class engineering and sophisticated design thinking.",
      timestamp: new Date(),
      model: 'system'
    }
  ]);
  const [input, setInput] = useState('');
  const [activePhase, setActivePhase] = useState('discovery');
  const [currentProject, setCurrentProject] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('anthropic');
  const [selectedModel, setSelectedModel] = useState('claude-3-5-sonnet');
  const [aiConfig, setAiConfig] = useState({
    temperature: 0.7,
    maxTokens: 4000,
    fallbackEnabled: true,
    streamEnabled: true
  });
  const [providerStatus, setProviderStatus] = useState({});
  const messagesEndRef = useRef(null);

  // AI Provider Configurations
  const aiProviders = {
    anthropic: {
      name: 'Anthropic',
      models: [
        { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', tier: 'premium', strengths: ['reasoning', 'code', 'analysis'] },
        { id: 'claude-3-haiku', name: 'Claude 3 Haiku', tier: 'fast', strengths: ['speed', 'cost'] },
        { id: 'claude-3-opus', name: 'Claude 3 Opus', tier: 'flagship', strengths: ['creativity', 'complex reasoning'] }
      ],
      color: 'from-orange-500 to-red-500',
      icon: '🟠'
    },
    openai: {
      name: 'OpenAI',
      models: [
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', tier: 'premium', strengths: ['multimodal', 'speed', 'general'] },
        { id: 'gpt-4', name: 'GPT-4', tier: 'premium', strengths: ['reasoning', 'creativity'] },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', tier: 'fast', strengths: ['speed', 'cost'] }
      ],
      color: 'from-green-500 to-emerald-500',
      icon: '🟢'
    },
    google: {
      name: 'Google',
      models: [
        { id: 'gemini-pro', name: 'Gemini Pro', tier: 'premium', strengths: ['multimodal', 'reasoning'] },
        { id: 'gemini-flash', name: 'Gemini Flash', tier: 'fast', strengths: ['speed', 'efficiency'] }
      ],
      color: 'from-blue-500 to-indigo-500',
      icon: '🔵'
    },
    cohere: {
      name: 'Cohere',
      models: [
        { id: 'command-r-plus', name: 'Command R+', tier: 'premium', strengths: ['reasoning', 'tools'] },
        { id: 'command-r', name: 'Command R', tier: 'standard', strengths: ['general', 'cost'] }
      ],
      color: 'from-purple-500 to-violet-500',
      icon: '🟣'
    },
    local: {
      name: 'Local Models',
      models: [
        { id: 'llama-3-70b', name: 'Llama 3 70B', tier: 'opensource', strengths: ['privacy', 'cost'] },
        { id: 'mixtral-8x7b', name: 'Mixtral 8x7B', tier: 'opensource', strengths: ['code', 'efficiency'] },
        { id: 'codellama-34b', name: 'CodeLlama 34B', tier: 'opensource', strengths: ['code', 'privacy'] }
      ],
      color: 'from-gray-500 to-gray-600',
      icon: '⚡'
    }
  };

  const phases = [
    { id: 'discovery', name: 'Discovery', icon: BarChart3, color: 'from-blue-500 to-cyan-500' },
    { id: 'concept', name: 'Conceptualization', icon: Palette, color: 'from-purple-500 to-pink-500' },
    { id: 'implement', name: 'Implementation', icon: Code, color: 'from-green-500 to-emerald-500' },
    { id: 'integrate', name: 'Integration', icon: Zap, color: 'from-orange-500 to-yellow-500' }
  ];

  const tools = [
    { name: 'AI Provider', icon: Cpu, active: true, status: providerStatus[selectedProvider] || 'unknown' },
    { name: 'Code Editor', icon: Code, active: false },
    { name: 'Design System', icon: Palette, active: false },
    { name: 'Analytics', icon: BarChart3, active: false }
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Check provider status
    checkProviderStatus();
  }, [selectedProvider]);

  const checkProviderStatus = async () => {
    // Simulate provider health check
    setProviderStatus(prev => ({
      ...prev,
      [selectedProvider]: 'checking'
    }));

    // In real implementation, this would ping the actual API
    setTimeout(() => {
      setProviderStatus(prev => ({
        ...prev,
        [selectedProvider]: Math.random() > 0.1 ? 'online' : 'offline'
      }));
    }, 1000);
  };

  const getCurrentModel = () => {
    return aiProviders[selectedProvider]?.models.find(m => m.id === selectedModel);
  };

  const buildAIRequest = (messages, config) => {
    // Universal AI request format that can be adapted to any provider
    return {
      provider: selectedProvider,
      model: selectedModel,
      messages: messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      })),
      config: {
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        stream: config.streamEnabled,
        systemPrompt: `You are Phoenix, an elite Principal Development & Design Architect. Current phase: ${activePhase}. Respond with structured, professional analysis.`
      },
      metadata: {
        phase: activePhase,
        timestamp: new Date().toISOString(),
        sessionId: 'session-' + Date.now()
      }
    };
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const newMessage = {
      id: Date.now(),
      type: 'user',
      content: input,
      timestamp: new Date(),
      model: `${selectedProvider}/${selectedModel}`
    };

    setMessages(prev => [...prev, newMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Build universal AI request
      const aiRequest = buildAIRequest([...messages, newMessage], aiConfig);
      
      // In real implementation, this would call your AI abstraction layer
      const aiResponse = await simulateAICall(aiRequest);
      
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'assistant',
        content: aiResponse.content,
        timestamp: new Date(),
        model: `${selectedProvider}/${selectedModel}`,
        metadata: aiResponse.metadata
      }]);
      
    } catch (error) {
      console.error('AI call failed:', error);
      
      if (aiConfig.fallbackEnabled) {
        // Try fallback provider
        setMessages(prev => [...prev, {
          id: Date.now() + 2,
          type: 'system',
          content: "Primary AI provider unavailable. Attempting fallback...",
          timestamp: new Date(),
          model: 'fallback'
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const simulateAICall = async (request) => {
    // Simulate different response times based on provider
    const responseTime = selectedProvider === 'local' ? 500 : 
                        selectedProvider === 'openai' ? 1500 : 2000;
    
    await new Promise(resolve => setTimeout(resolve, responseTime));
    
    const responses = [
      {
        type: 'analysis',
        content: {
          project: "Multi-Platform Design System",
          objective: "Create a unified, scalable design system for web and mobile applications",
          audience: "Development teams and product designers across multiple products",
          platform: "Cross-platform (Web, iOS, Android, Desktop)",
          assumptions: ["Teams prefer component-based architecture", "Design tokens needed for consistency"],
          modelInsights: `Optimized using ${getCurrentModel()?.name} for ${getCurrentModel()?.strengths.join(', ')}`
        }
      },
      {
        type: 'concepts',
        content: {
          concepts: [
            {
              name: "Atomic Design System",
              philosophy: "Modular, composable components built from atomic design principles",
              tech: `React/Vue/Angular components, Storybook, ${selectedProvider === 'local' ? 'Self-hosted' : 'Cloud'} deployment`,
              design: "Token-based system with semantic naming and automatic dark mode support"
            },
            {
              name: "AI-Enhanced Workflow",
              philosophy: "Intelligent design assistance with automated accessibility and optimization",
              tech: `${getCurrentModel()?.name} integration, automated testing, CI/CD pipeline`,
              design: "Dynamic theming with AI-suggested improvements and usage analytics"
            }
          ],
          providerSpecific: {
            reasoning: selectedProvider === 'anthropic' ? 'Enhanced logical analysis' :
                      selectedProvider === 'openai' ? 'Creative problem solving' :
                      selectedProvider === 'google' ? 'Multimodal insights' :
                      selectedProvider === 'local' ? 'Privacy-focused approach' : 'Balanced approach'
          }
        }
      }
    ];

    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    
    return {
      content: randomResponse,
      metadata: {
        model: selectedModel,
        provider: selectedProvider,
        responseTime: responseTime,
        tokensUsed: Math.floor(Math.random() * 1000) + 500,
        confidence: Math.random() * 0.3 + 0.7
      }
    };
  };

  const renderModelSelector = () => (
    <div className="absolute top-full left-0 mt-2 w-96 bg-gray-800 border border-gray-600 rounded-xl shadow-2xl z-50 p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-white font-semibold">AI Configuration</h3>
          <button 
            onClick={() => setShowModelSelector(false)}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>
        
        {/* Provider Selection */}
        <div className="space-y-2">
          <label className="text-sm text-gray-300">Provider</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(aiProviders).map(([key, provider]) => (
              <button
                key={key}
                onClick={() => {
                  setSelectedProvider(key);
                  setSelectedModel(provider.models[0].id);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  selectedProvider === key 
                    ? `bg-gradient-to-r ${provider.color} text-white border-transparent` 
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span>{provider.icon}</span>
                  <span className="font-medium">{provider.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Model Selection */}
        <div className="space-y-2">
          <label className="text-sm text-gray-300">Model</label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white"
          >
            {aiProviders[selectedProvider]?.models.map(model => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.tier})
              </option>
            ))}
          </select>
          
          {/* Model Info */}
          {getCurrentModel() && (
            <div className="text-xs text-gray-400 p-2 bg-gray-900/50 rounded">
              <strong>Strengths:</strong> {getCurrentModel().strengths.join(', ')}
            </div>
          )}
        </div>

        {/* Configuration */}
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-300 flex items-center justify-between">
              Temperature 
              <span className="text-gray-400">{aiConfig.temperature}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={aiConfig.temperature}
              onChange={(e) => setAiConfig(prev => ({...prev, temperature: parseFloat(e.target.value)}))}
              className="w-full mt-1"
            />
          </div>
          
          <div>
            <label className="text-sm text-gray-300 flex items-center justify-between">
              Max Tokens
              <span className="text-gray-400">{aiConfig.maxTokens}</span>
            </label>
            <input
              type="range"
              min="1000"
              max="8000"
              step="500"
              value={aiConfig.maxTokens}
              onChange={(e) => setAiConfig(prev => ({...prev, maxTokens: parseInt(e.target.value)}))}
              className="w-full mt-1"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-300">Fallback Enabled</label>
            <input
              type="checkbox"
              checked={aiConfig.fallbackEnabled}
              onChange={(e) => setAiConfig(prev => ({...prev, fallbackEnabled: e.target.checked}))}
              className="rounded"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-300">Stream Responses</label>
            <input
              type="checkbox"
              checked={aiConfig.streamEnabled}
              onChange={(e) => setAiConfig(prev => ({...prev, streamEnabled: e.target.checked}))}
              className="rounded"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderMessage = (message) => {
    if (message.type === 'system') {
      return (
        <div className="flex justify-center mb-8">
          <div className="bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 rounded-2xl p-6 max-w-2xl text-center">
            <div className="w-12 h-12 bg-gradient-to-r from-violet-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <p className="text-gray-300 leading-relaxed">{message.content}</p>
            {message.model && message.model !== 'system' && (
              <div className="text-xs text-gray-500 mt-2">Model: {message.model}</div>
            )}
          </div>
        </div>
      );
    }

    if (message.type === 'user') {
      return (
        <div className="flex justify-end mb-6">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl px-6 py-4 max-w-lg">
            <p className="text-white">{message.content}</p>
            <div className="text-xs text-blue-200 mt-2 opacity-75">
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        </div>
      );
    }

    if (message.type === 'assistant') {
      const content = message.content;
      const provider = aiProviders[selectedProvider];
      
      if (content.type === 'analysis') {
        return (
          <div className="flex justify-start mb-6">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 max-w-4xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mr-3">
                    <BarChart3 className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-white font-semibold">Project Analysis</h3>
                </div>
                <div className="flex items-center space-x-2 text-xs text-gray-400">
                  <span className={`w-2 h-2 rounded-full bg-gradient-to-r ${provider.color}`}></span>
                  <span>{getCurrentModel()?.name}</span>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-gray-300 font-medium mb-2">Project Overview</h4>
                  <p className="text-gray-400">{content.content.project}</p>
                </div>
                
                <div>
                  <h4 className="text-gray-300 font-medium mb-2">Objective</h4>
                  <p className="text-gray-400">{content.content.objective}</p>
                </div>
                
                <div>
                  <h4 className="text-gray-300 font-medium mb-2">Target Audience</h4>
                  <p className="text-gray-400">{content.content.audience}</p>
                </div>
                
                <div>
                  <h4 className="text-gray-300 font-medium mb-2">Platform</h4>
                  <p className="text-gray-400">{content.content.platform}</p>
                </div>
                
                <div>
                  <h4 className="text-gray-300 font-medium mb-2">Key Assumptions</h4>
                  <ul className="text-gray-400 space-y-1">
                    {content.content.assumptions.map((assumption, idx) => (
                      <li key={idx} className="flex items-center">
                        <Circle className="w-2 h-2 mr-2 fill-current" />
                        {assumption}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {content.content.modelInsights && (
                  <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
                    <p className="text-blue-200 text-sm">{content.content.modelInsights}</p>
                  </div>
                )}
              </div>
              
              {message.metadata && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-700/30 text-xs text-gray-500">
                  <span>Confidence: {(message.metadata.confidence * 100).toFixed(0)}%</span>
                  <span>Tokens: {message.metadata.tokensUsed}</span>
                  <span>Response: {message.metadata.responseTime}ms</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      if (content.type === 'concepts') {
        return (
          <div className="flex justify-start mb-6">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 max-w-4xl">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mr-3">
                    <Palette className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-white font-semibold">Solution Concepts</h3>
                </div>
                <div className="flex items-center space-x-2 text-xs text-gray-400">
                  <span className={`w-2 h-2 rounded-full bg-gradient-to-r ${provider.color}`}></span>
                  <span>{getCurrentModel()?.name}</span>
                </div>
              </div>
              
              <div className="space-y-6">
                {content.content.concepts.map((concept, idx) => (
                  <div key={idx} className="border border-gray-700/30 rounded-xl p-5 bg-gray-900/20">
                    <h4 className="text-white font-semibold mb-3 flex items-center">
                      <span className="w-6 h-6 bg-gradient-to-r from-violet-500 to-purple-500 rounded-full flex items-center justify-center text-xs font-bold mr-2">
                        {idx + 1}
                      </span>
                      {concept.name}
                    </h4>
                    
                    <div className="space-y-3">
                      <div>
                        <span className="text-gray-400 text-sm font-medium">Philosophy: </span>
                        <span className="text-gray-300">{concept.philosophy}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-sm font-medium">Technical Stack: </span>
                        <span className="text-gray-300">{concept.tech}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-sm font-medium">Design System: </span>
                        <span className="text-gray-300">{concept.design}</span>
                      </div>
                    </div>
                  </div>
                ))}
                
                {content.content.providerSpecific && (
                  <div className="p-4 bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 rounded-xl">
                    <p className="text-violet-200 text-sm">
                      <strong>Provider Insight ({selectedProvider}):</strong> {content.content.providerSpecific.reasoning}
                    </p>
                  </div>
                )}
              </div>
              
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl">
                <p className="text-blue-200 text-sm">
                  <strong>Architect's Recommendation:</strong> Based on {getCurrentModel()?.name}'s analysis, I recommend the AI-Enhanced Workflow approach. Shall we proceed with implementation?
                </p>
              </div>
            </div>
          </div>
        );
      }
    }

    return null;
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'online': return <Wifi className="w-4 h-4 text-green-500" />;
      case 'offline': return <WifiOff className="w-4 h-4 text-red-500" />;
      case 'checking': return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />;
      default: return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-700/50 bg-gray-800/30 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-violet-500 to-purple-500 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">
                  Phoenix AI
                </h1>
                <p className="text-sm text-gray-400">Elite Development & Design Architect</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* AI Model Selector */}
              <div className="relative">
                <button
                  onClick={() => setShowModelSelector(!showModelSelector)}
                  className="flex items-center space-x-3 px-4 py-2 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <span className={`w-3 h-3 rounded-full bg-gradient-to-r ${aiProviders[selectedProvider]?.color}`}></span>
                  <span className="text-sm font-medium">{getCurrentModel()?.name || 'Select Model'}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                
                {showModelSelector && renderModelSelector()}
              </div>
              
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                {getStatusIcon(providerStatus[selectedProvider])}
                <span className="capitalize">{providerStatus[selectedProvider] || 'Unknown'}</span>
              </div>
              
              <button className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6 h-[calc(100vh-88px)]">
        {/* Sidebar */}
        <div className="w-80 space-y-6">
          {/* Workflow Phases */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">Workflow Phases</h3>
            <div className="space-y-3">
              {phases.map((phase) => (
                <button
                  key={phase.id}
                  onClick={() => setActivePhase(phase.id)}
                  className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all ${
                    activePhase === phase.id 
                      ? 'bg-gradient-to-r ' + phase.color + ' text-white' 
                      : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
                  }`}
                >
                  <phase.icon className="w-5 h-5" />
                  <span className="font-medium">{phase.name}</span>
                  {activePhase === phase.id && <CheckCircle className="w-4 h-4 ml-auto" />}
                </button>
              ))}
            </div>
          </div>

          {/* Active Tools */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">System Status</h3>
            <div className="space-y-2">
              {tools.map((tool, idx) => (
                <div key={idx} className="flex items-center space-x-3 p-2">
                  <div className={`w-2 h-2 rounded-full ${
                    tool.name === 'AI Provider' 
                      ? providerStatus[selectedProvider] === 'online' 
                        ? 'bg-green-500' 
                        : providerStatus[selectedProvider] === 'offline' 
                        ? 'bg-red-500' 
                        : 'bg-yellow-500'
                      : tool.active 
                      ? 'bg-green-500' 
                      : 'bg-gray-600'
                  }`}></div>
                  <tool.icon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-300">{tool.name}</span>
                  {tool.name === 'AI Provider' && (
                    <span className="text-xs text-gray-500 ml-auto">
                      {aiProviders[selectedProvider]?.name}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* AI Configuration */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">AI Configuration</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Provider:</span>
                <span className="text-gray-300">{aiProviders[selectedProvider]?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Model:</span>
                <span className="text-gray-300">{getCurrentModel()?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Temperature:</span>
                <span className="text-gray-300">{aiConfig.temperature}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Max Tokens:</span>
                <span className="text-gray-300">{aiConfig.maxTokens}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Fallback:</span>
                <span className={`text-sm ${aiConfig.fallbackEnabled ? 'text-green-400' : 'text-red-400'}`}>
                  {aiConfig.fallbackEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          {/* Project Status */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">Current Project</h3>
            {currentProject ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-300">{currentProject.name}</div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full" style={{width: `${currentProject.progress}%`}}></div>
                </div>
                <div className="text-xs text-gray-400">{currentProject.progress}% Complete</div>
              </div>
            ) : (
              <div className="text-sm text-gray-400">No active project</div>
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-gray-800/30 border border-gray-700/50 rounded-2xl">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((message) => (
              <div key={message.id}>
                {renderMessage(message)}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start mb-6">
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl px-6 py-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    <span className="text-gray-400 ml-2">Phoenix is thinking via {getCurrentModel()?.name}...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-gray-700/50 p-6">
            <div className="relative flex items-center space-x-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Describe your project or ask for development guidance..."
                  className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
                />
                <button className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors">
                  <Mic className="w-5 h-5" />
                </button>
              </div>
              
              <button className="p-3 text-gray-400 hover:text-white transition-colors hover:bg-gray-700/50 rounded-xl">
                <Upload className="w-5 h-5" />
              </button>
              
              <button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading || providerStatus[selectedProvider] === 'offline'}
                className="p-3 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all"
              >
                <Send className="w-5 h-5 text-white" />
              </button>
            </div>
            
            <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
              <div className="flex items-center space-x-4">
                <span>Phase: {phases.find(p => p.id === activePhase)?.name}</span>
                <span>•</span>
                <span>AI: {getCurrentModel()?.name}</span>
                <span>•</span>
                <span>Provider: {aiProviders[selectedProvider]?.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-3 h-3" />
                <span>Multi-provider ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhoenixAI;