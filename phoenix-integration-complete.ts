// components/PhoenixAI.tsx - Updated with real AI integration
import React, { useState, useRef, useEffect } from 'react';
import { Send, Upload, Mic, Code, Palette, Settings, BarChart3, FileText, Zap, CheckCircle, Circle, Clock, ChevronDown, Cpu, Wifi, WifiOff, AlertTriangle, Download, Copy } from 'lucide-react';
import { useAI } from '@/hooks/useAI';
import { AIConfigManager } from '@/lib/ai/config-manager';

const PhoenixAI = () => {
  const {
    providers,
    selectedProvider,
    selectedModel,
    config,
    isLoading,
    error,
    messages,
    sendMessage,
    switchProvider,
    updateConfig,
    getCurrentModel,
    getProviderStatus,
    clearMessages,
    cancelRequest
  } = useAI({
    defaultProvider: 'anthropic',
    defaultModel: 'claude-3-5-sonnet-20241022',
    onError: (error) => {
      console.error('Phoenix AI Error:', error);
      // Could integrate with error tracking service here
    },
    onSuccess: (response) => {
      console.log('Phoenix AI Success:', response);
      // Could track usage analytics here
    }
  });

  const [input, setInput] = useState('');
  const [activePhase, setActivePhase] = useState('discovery');
  const [currentProject, setCurrentProject] = useState(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const messagesEndRef = useRef(null);

  const phases = [
    { id: 'discovery', name: 'Discovery', icon: BarChart3, color: 'from-blue-500 to-cyan-500' },
    { id: 'concept', name: 'Conceptualization', icon: Palette, color: 'from-purple-500 to-pink-500' },
    { id: 'implement', name: 'Implementation', icon: Code, color: 'from-green-500 to-emerald-500' },
    { id: 'integrate', name: 'Integration', icon: Zap, color: 'from-orange-500 to-yellow-500' }
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const projectContext = {
      phase: activePhase,
      currentProject: currentProject,
      preferences: {
        framework: 'React',
        styling: 'Tailwind CSS',
        architecture: 'Modern Full-Stack'
      }
    };

    try {
      await sendMessage(input, activePhase, projectContext);
      setInput('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const exportConversation = (format: 'markdown' | 'json' | 'pdf') => {
    const data = {
      timestamp: new Date().toISOString(),
      project: currentProject,
      phase: activePhase,
      provider: selectedProvider,
      model: selectedModel,
      messages: messages.map(msg => ({
        type: msg.type,
        content: msg.content,
        timestamp: msg.timestamp,
        model: msg.model
      }))
    };

    switch (format) {
      case 'markdown':
        exportAsMarkdown(data);
        break;
      case 'json':
        exportAsJSON(data);
        break;
      case 'pdf':
        exportAsPDF(data);
        break;
    }
  };

  const exportAsMarkdown = (data) => {
    let markdown = `# Phoenix AI Session\n\n`;
    markdown += `**Date:** ${new Date(data.timestamp).toLocaleString()}\n`;
    markdown += `**Phase:** ${data.phase}\n`;
    markdown += `**AI Model:** ${data.provider}/${data.model}\n\n`;

    data.messages.forEach(msg => {
      const role = msg.type === 'user' ? '👤 User' : 
                  msg.type === 'assistant' ? '🤖 Phoenix AI' : '⚙️ System';
      
      markdown += `## ${role}\n`;
      
      if (typeof msg.content === 'string') {
        markdown += `${msg.content}\n\n`;
      } else {
        markdown += `\`\`\`json\n${JSON.stringify(msg.content, null, 2)}\n\`\`\`\n\n`;
      }
    });

    downloadFile(markdown, 'phoenix-session.md', 'text/markdown');
  };

  const exportAsJSON = (data) => {
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, 'phoenix-session.json', 'application/json');
  };

  const exportAsPDF = (data) => {
    // In a real implementation, you'd use a PDF library like jsPDF
    alert('PDF export would be implemented with a PDF generation library');
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      // Could show a toast notification here
      console.log('Copied to clipboard');
    });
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
            {Object.entries(providers).map(([key, provider]) => (
              <button
                key={key}
                onClick={() => switchProvider(key)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  selectedProvider === key 
                    ? `bg-gradient-to-r ${provider.color} text-white border-transparent` 
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span>{provider.icon}</span>
                    <span className="font-medium">{provider.name}</span>
                  </div>
                  <div className="text-xs">
                    {getProviderStatus(key) === 'online' ? '🟢' : 
                     getProviderStatus(key) === 'offline' ? '🔴' : 
                     getProviderStatus(key) === 'checking' ? '🟡' : '⚪'}
                  </div>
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
            onChange={(e) => updateConfig({ model: e.target.value })}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white"
          >
            {providers[selectedProvider]?.models.map(model => (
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

        {/* Configuration Sliders */}
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-300 flex items-center justify-between">
              Temperature 
              <span className="text-gray-400">{config.temperature}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={config.temperature}
              onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
              className="w-full mt-1"
            />
          </div>
          
          <div>
            <label className="text-sm text-gray-300 flex items-center justify-between">
              Max Tokens
              <span className="text-gray-400">{config.maxTokens}</span>
            </label>
            <input
              type="range"
              min="1000"
              max="8000"
              step="500"
              value={config.maxTokens}
              onChange={(e) => updateConfig({ maxTokens: parseInt(e.target.value) })}
              className="w-full mt-1"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-300">Fallback Enabled</label>
            <input
              type="checkbox"
              checked={config.fallbackEnabled}
              onChange={(e) => updateConfig({ fallbackEnabled: e.target.checked })}
              className="rounded"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-300">Stream Responses</label>
            <input
              type="checkbox"
              checked={config.stream}
              onChange={(e) => updateConfig({ stream: e.target.checked })}
              className="rounded"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="pt-3 border-t border-gray-700">
          <div className="flex space-x-2">
            <button
              onClick={clearMessages}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Clear Chat
            </button>
            <button
              onClick={() => setShowExportOptions(!showExportOptions)}
              className="flex-1 bg-violet-600 hover:bg-violet-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Export
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderExportOptions = () => showExportOptions && (
    <div className="absolute top-full right-0 mt-2 w-48 bg-gray-800 border border-gray-600 rounded-xl shadow-2xl z-50 p-3">
      <div className="space-y-2">
        <h4 className="text-white font-medium mb-2">Export Format</h4>
        {[
          { format: 'markdown', label: 'Markdown (.md)', icon: '📝' },
          { format: 'json', label: 'JSON (.json)', icon: '📋' },
          { format: 'pdf', label: 'PDF (.pdf)', icon: '📄' }
        ].map(({ format, label, icon }) => (
          <button
            key={format}
            onClick={() => {
              exportConversation(format as any);
              setShowExportOptions(false);
            }}
            className="w-full flex items-center space-x-2 p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <span>{icon}</span>
            <span className="text-sm">{label}</span>
          </button>
        ))}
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
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl px-6 py-4 max-w-lg relative group">
            <p className="text-white">{message.content}</p>
            <div className="text-xs text-blue-200 mt-2 opacity-75">
              {message.timestamp.toLocaleTimeString()}
            </div>
            <button
              onClick={() => copyToClipboard(message.content)}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Copy className="w-4 h-4 text-blue-200 hover:text-white" />
            </button>
          </div>
        </div>
      );
    }

    if (message.type === 'assistant') {
      const content = message.content;
      const provider = providers[selectedProvider];
      
      if (content.type === 'analysis') {
        return (
          <div className="flex justify-start mb-6">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 max-w-4xl relative group">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mr-3">
                    <BarChart3 className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-white font-semibold">Project Analysis</h3>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <span className={`w-2 h-2 rounded-full bg-gradient-to-r ${provider?.color}`}></span>
                    <span>{getCurrentModel()?.name}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(JSON.stringify(content.content, null, 2))}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Copy className="w-4 h-4 text-gray-400 hover:text-white" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-4">
                {Object.entries(content.content).map(([key, value]) => (
                  <div key={key}>
                    <h4 className="text-gray-300 font-medium mb-2 capitalize">{key.replace(/([A-Z])/g, ' $1')}</h4>
                    {Array.isArray(value) ? (
                      <ul className="text-gray-400 space-y-1">
                        {value.map((item, idx) => (
                          <li key={idx} className="flex items-center">
                            <Circle className="w-2 h-2 mr-2 fill-current" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-gray-400">{value}</p>
                    )}
                  </div>
                ))}
              </div>
              
              {message.metadata && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-700/30 text-xs text-gray-500">
                  <span>Confidence: {((message.metadata.confidence || 0.85) * 100).toFixed(0)}%</span>
                  <span>Tokens: {message.metadata.tokensUsed || 0}</span>
                  <span>Response: {message.metadata.responseTime || 0}ms</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      // Handle other message types...
      return (
        <div className="flex justify-start mb-6">
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 max-w-4xl">
            <div className="text-gray-300">
              {typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
            </div>
          </div>
        </div>
      );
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

  const isProviderHealthy = getProviderStatus(selectedProvider) === 'online';
  const canSend = input.trim() && !isLoading && isProviderHealthy;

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
                  <span className={`w-3 h-3 rounded-full bg-gradient-to-r ${providers[selectedProvider]?.color}`}></span>
                  <span className="text-sm font-medium">{getCurrentModel()?.name || 'Select Model'}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                
                {showModelSelector && renderModelSelector()}
              </div>
              
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                {getStatusIcon(getProviderStatus(selectedProvider))}
                <span className="capitalize">{getProviderStatus(selectedProvider) || 'Unknown'}</span>
              </div>
              
              <div className="relative">
                <button 
                  onClick={() => setShowExportOptions(!showExportOptions)}
                  className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
                >
                  <Download className="w-5 h-5" />
                </button>
                {renderExportOptions()}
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

          {/* System Status */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">System Status</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-3 p-2">
                <div className={`w-2 h-2 rounded-full ${
                  isProviderHealthy ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <Cpu className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">AI Provider</span>
                <span className="text-xs text-gray-500 ml-auto">
                  {providers[selectedProvider]?.name}
                </span>
              </div>
              
              <div className="flex items-center space-x-3 p-2">
                <div className={`w-2 h-2 rounded-full ${config.stream ? 'bg-green-500' : 'bg-gray-600'}`}></div>
                <Wifi className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">Streaming</span>
                <span className="text-xs text-gray-500 ml-auto">
                  {config.stream ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              
              <div className="flex items-center space-x-3 p-2">
                <div className={`w-2 h-2 rounded-full ${config.fallbackEnabled ? 'bg-green-500' : 'bg-gray-600'}`}></div>
                <Settings className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">Fallback</span>
                <span className="text-xs text-gray-500 ml-auto">
                  {config.fallbackEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          {/* AI Configuration */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">AI Configuration</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Provider:</span>
                <span className="text-gray-300">{providers[selectedProvider]?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Model:</span>
                <span className="text-gray-300">{getCurrentModel()?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Temperature:</span>
                <span className="text-gray-300">{config.temperature}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Max Tokens:</span>
                <span className="text-gray-300">{config.maxTokens}</span>
              </div>
              
              {getCurrentModel()?.strengths && (
                <div className="pt-2 border-t border-gray-700/30">
                  <span className="text-gray-400 text-xs">Strengths:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {getCurrentModel().strengths.map(strength => (
                      <span key={strength} className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">
                        {strength}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Session Stats */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">Session Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Messages:</span>
                <span className="text-gray-300">{messages.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Phase:</span>
                <span className="text-gray-300">{phases.find(p => p.id === activePhase)?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Errors:</span>
                <span className={`${error ? 'text-red-400' : 'text-green-400'}`}>
                  {error ? '1' : '0'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-gray-800/30 border border-gray-700/50 rounded-2xl">
          {/* Error Banner */}
          {error && (
            <div className="bg-red-500/10 border-b border-red-500/20 p-4">
              <div className="flex items-center space-x-2 text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
                <button 
                  onClick={() => setError(null)}
                  className="ml-auto text-red-400 hover:text-red-300"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-violet-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">Welcome to Phoenix AI</h3>
                  <p className="text-gray-400 max-w-md">
                    I'm your elite Principal Development & Design Architect. Ready to transform your ideas into exceptional digital experiences.
                  </p>
                </div>
              </div>
            )}
            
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
                    <span className="text-gray-400 ml-2">
                      Phoenix is thinking via {getCurrentModel()?.name}...
                    </span>
                    {isLoading && (
                      <button
                        onClick={cancelRequest}
                        className="ml-4 text-red-400 hover:text-red-300 text-sm"
                      >
                        Cancel
                      </button>
                    )}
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
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Describe your project or ask for development guidance..."
                  className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
                  rows={1}
                  style={{ minHeight: '48px', maxHeight: '120px' }}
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
                disabled={!canSend}
                className={`p-3 rounded-xl transition-all ${
                  canSend
                    ? 'bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 text-white'
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
              <div className="flex items-center space-x-4">
                <span>Phase: {phases.find(p => p.id === activePhase)?.name}</span>
                <span>•</span>
                <span>AI: {getCurrentModel()?.name}</span>
                <span>•</span>
                <span>Provider: {providers[selectedProvider]?.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-3 h-3" />
                <span>Universal AI ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhoenixAI;