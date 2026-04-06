'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MessageCircle, X, Send, Loader2 } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export function HelpChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi there! 👋 I\'m your Blood Bank Assistant. I can help you with questions about registering as a donor, managing hospital inventory, searching for blood, creating requests, and more. What would you like to know?',
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    setError(null)
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...messages,
            {
              role: 'user',
              content: input,
            },
          ],
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let assistantMessage = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const text = decoder.decode(value)
          assistantMessage += text

          setMessages((prev) => {
            const lastMessage = prev[prev.length - 1]
            if (lastMessage.role === 'assistant' && lastMessage.id.startsWith('temp')) {
              return [
                ...prev.slice(0, -1),
                { ...lastMessage, content: assistantMessage },
              ]
            }
            return prev
          })
        }
      }

      // Add final message
      if (!assistantMessage) {
        assistantMessage = 'Sorry, I couldn\'t process your request. Please try again.'
      }

      const finalMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: assistantMessage,
        timestamp: new Date(),
      }

      setMessages((prev) => {
        const lastMessage = prev[prev.length - 1]
        if (lastMessage.role === 'assistant' && lastMessage.id.startsWith('temp')) {
          return [...prev.slice(0, -1), finalMessage]
        }
        return [...prev, finalMessage]
      })
    } catch (error) {
      console.error('[v0] Chat error:', error)
      const errorMsg = error instanceof Error ? error.message : 'Failed to send message. Please try again.'
      setError(errorMsg)
      setMessages((prev) =>
        prev.filter((msg) => !msg.id.startsWith('temp'))
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Add temp message while streaming
  useEffect(() => {
    if (isLoading && messages[messages.length - 1]?.role === 'user') {
      setMessages((prev) => [
        ...prev,
        {
          id: 'temp-' + Date.now(),
          role: 'assistant',
          content: '',
          timestamp: new Date(),
        },
      ])
    }
  }, [isLoading])

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-br from-primary to-red-600 text-white shadow-lg transition-smooth hover:shadow-xl hover:scale-110 animate-bounce z-40 flex items-center justify-center group"
        aria-label="Open help chatbot"
      >
        <MessageCircle className="h-6 w-6 group-hover:scale-110 transition-transform" />
        <Badge className="absolute -top-2 -right-2 bg-secondary text-white">New</Badge>
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-scale-up">
      <Card className="w-96 max-h-96 shadow-2xl border-primary/20 flex flex-col bg-white">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-red-600 text-white p-4 rounded-t-lg flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Blood Bank Assistant</h3>
            <p className="text-xs opacity-90">Always here to help</p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-white/20 rounded-lg transition-smooth"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              } animate-fade-in`}
            >
              <div
                className={`max-w-xs rounded-lg px-4 py-2 text-sm ${
                  message.role === 'user'
                    ? 'bg-primary text-white rounded-br-none'
                    : 'bg-white border border-gray-200 text-foreground rounded-bl-none'
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start animate-fade-in">
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 rounded-bl-none">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              </div>
            </div>
          )}
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive text-xs rounded-lg p-3">
              {error}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSendMessage} className="border-t border-gray-200 p-4 bg-white rounded-b-lg">
          <div className="flex gap-2">
            <Input
              placeholder="Ask me anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              className="text-sm border-gray-300"
            />
            <Button
              type="submit"
              disabled={isLoading || !input.trim()}
              size="sm"
              className="bg-primary hover:bg-primary/90 text-white"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
