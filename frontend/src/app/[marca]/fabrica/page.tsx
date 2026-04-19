'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Send, Sparkles, Bot, User, Wand2, Image as ImageIcon, Film } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import styles from './fabrica.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: boolean;
  tool?: string;
}

const TOOLS = [
  { id: 'gemini', label: 'Gemini', icon: <Sparkles size={14} /> },
  { id: 'design', label: 'Nano Banana', icon: <Wand2 size={14} /> },
  { id: 'image', label: 'Imagem', icon: <ImageIcon size={14} /> },
  { id: 'video', label: 'Animação', icon: <Film size={14} /> },
];

export default function FabricaPage() {
  const params = useParams();
  const slug = params.marca as string;
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Olá! Sou o assistente da Fábrica. Posso gerar posts, carrosséis, animações e mais. Selecione uma ferramenta e descreva o que precisa.',
    },
  ]);
  const [input, setInput] = useState('');
  const [activeTool, setActiveTool] = useState('gemini');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userContent = input;
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userContent,
      tool: activeTool,
    };

    const thinkingMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      thinking: true,
    };

    setMessages((prev) => [...prev, userMsg, thinkingMsg]);
    setInput('');

    if (activeTool !== 'gemini' && activeTool !== 'design') {
      // Stub for Image/Video tools
      setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === thinkingMsg.id
              ? {
                  ...m,
                  thinking: false,
                  content: `[${activeTool.toUpperCase()}] Ferramenta ainda não conectada ao backend.\n\nSimulação para: "${userMsg.content}"`,
                }
              : m
          )
        );
      }, 1500);
      return;
    }

    try {
      const token = localStorage.getItem('auth_token') || '';
      
      if (activeTool === 'design') {
        const response = await fetch(`http://localhost:4000/api/ai/${slug}/generate-design`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ prompt: userContent, format: 'single' }),
        });

        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error?.message || 'Falha ao gerar design');
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === thinkingMsg.id
              ? {
                  ...m,
                  thinking: false,
                  content: `🎨 Design gerado com sucesso pelo Nano Banana!\n\nID do Post: ${data.data.id}\n\nVá até a [Galeria](/${slug}/galeria) ou [Editor](/editor) para visualizar e editar as camadas.`,
                }
              : m
          )
        );
        return;
      }

      // Gemini Chat streaming logic
      const response = await fetch(`http://localhost:4000/api/ai/${slug}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userContent }),
      });

      if (!response.ok || !response.body) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error?.message || 'Falha ao comunicar com a IA');
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === thinkingMsg.id ? { ...m, thinking: false, content: '' } : m))
      );

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '').trim();
            if (dataStr === '[DONE]') break;
            
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                fullText += parsed.text;
                
                // Update the state as chunks arrive
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === thinkingMsg.id ? { ...m, content: fullText } : m
                  )
                );
              } else if (parsed.error) {
                fullText += `\n\n[ERRO]: ${parsed.error}`;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === thinkingMsg.id ? { ...m, content: fullText } : m
                  )
                );
              }
            } catch (e) {
              // Ignore parse errors from partial chunks
            }
          }
        }
      }
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === thinkingMsg.id
            ? { ...m, thinking: false, content: `Erro ao gerar resposta: ${err.message}` }
            : m
        )
      );
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Fábrica"
        description="Chat de criação com IA — gere posts, carrosséis e animações."
      />

      {/* Tool selector */}
      <div className={styles.tools}>
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            className={[styles.toolBtn, activeTool === tool.id ? styles.toolBtnActive : ''].join(' ')}
            onClick={() => setActiveTool(tool.id)}
          >
            {tool.icon}
            {tool.label}
          </button>
        ))}
      </div>

      {/* Chat area */}
      <div className={styles.chat}>
        <div className={styles.messages}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={[styles.message, styles[msg.role]].join(' ')}
            >
              <div className={styles.messageAvatar}>
                {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className={styles.messageBubble}>
                {msg.thinking ? (
                  <div className={styles.thinking}>
                    <span className={styles.dot1} />
                    <span className={styles.dot2} />
                    <span className={styles.dot3} />
                  </div>
                ) : (
                  <p className={styles.messageText}>{msg.content}</p>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className={styles.inputBar}>
          <input
            className={styles.chatInput}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Descreva o que deseja criar com ${activeTool}...`}
          />
          <Button type="submit" size="sm" disabled={!input.trim()}>
            <Send size={14} />
          </Button>
        </form>
      </div>
    </div>
  );
}
