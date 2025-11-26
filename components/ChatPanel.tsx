import React, { useState, useRef, useEffect } from 'react';
import { sendMessageToGemini, LocationData } from '../services/geminiService';
import { ChatMessage, BioAsset, GroundingMetadata } from '../types';

interface ChatPanelProps {
  assets: BioAsset[];
}

const ChatPanel: React.FC<ChatPanelProps> = ({ assets }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'model', text: "Hello! I'm the Bioeconomy Assistant. Ask me about waste generators, find facility details on Google Maps, or search for industry news." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<LocationData | undefined>(undefined);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  // Request location on mount for Maps Grounding
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.debug("Location access denied or unavailable:", error);
        }
      );
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await sendMessageToGemini(input, assets, userLocation);
      const text = response.response.text;
      
      const groundingMetadata = response.response.candidates?.[0]?.groundingMetadata as GroundingMetadata | undefined;

      const aiMsg: ChatMessage = { 
          id: (Date.now() + 1).toString(), 
          role: 'model', 
          text: text || "I couldn't generate a text response, but check the data.",
          groundingMetadata
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I encountered an error connecting to the AI." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-nexus-800 border-l border-nexus-700">
      <div className="p-4 border-b border-nexus-700 bg-nexus-900">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <span className="text-xl">✨</span> Bio-Intelligence
        </h2>
        <div className="flex justify-between items-center mt-1">
          <p className="text-xs text-gray-400">Powered by Gemini 2.5</p>
          {userLocation && (
             <span className="text-[10px] text-nexus-accent border border-nexus-accent/30 px-1.5 py-0.5 rounded flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Loc Located
             </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div 
              className={`max-w-[90%] p-3 rounded-lg text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-nexus-highlight text-white rounded-br-none' 
                  : 'bg-nexus-700 text-gray-100 rounded-bl-none'
              }`}
            >
              {msg.text}
            </div>
            
            {/* Grounding Sources Display */}
            {msg.groundingMetadata?.groundingChunks && msg.groundingMetadata.groundingChunks.length > 0 && (
                <div className="mt-2 text-xs bg-nexus-900/50 p-2 rounded border border-nexus-700 max-w-[90%] w-full">
                    <span className="text-gray-400 font-semibold block mb-1">Sources:</span>
                    <div className="space-y-1">
                        {msg.groundingMetadata.groundingChunks.map((chunk, idx) => {
                            if (chunk.web) {
                                return (
                                    <a key={idx} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="block text-nexus-highlight hover:underline truncate">
                                        🔗 {chunk.web.title}
                                    </a>
                                );
                            }
                            if (chunk.maps) {
                                return (
                                    <a key={idx} href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" className="block text-nexus-accent hover:underline truncate">
                                        📍 {chunk.maps.title} (Google Maps)
                                    </a>
                                );
                            }
                            return null;
                        })}
                    </div>
                </div>
            )}
          </div>
        ))}
        {isLoading && (
             <div className="flex items-start">
                 <div className="bg-nexus-700 p-3 rounded-lg rounded-bl-none text-sm text-gray-400 animate-pulse">
                     Analyzing bio-data & searching web...
                 </div>
             </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-nexus-700 bg-nexus-900">
        <div className="flex gap-2">
          <input
            type="text"
            className="flex-1 bg-nexus-800 border border-nexus-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-nexus-highlight transition-colors"
            placeholder="Ask about sectors, news, or locations..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button 
            onClick={handleSend}
            disabled={isLoading}
            className="bg-nexus-highlight hover:bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium transition-colors disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;