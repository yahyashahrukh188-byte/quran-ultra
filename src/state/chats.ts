import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Done } from '../ai/actions';
import type { Source } from '../ai/companion';
import { storage } from './storage';
export interface Message { id: string; role: 'user' | 'assistant'; text: string; sources: Source[]; hits?: number[]; error?: string; done?: Done[]; /** Questions that follow naturally from this answer. */ next?: string[]; /** Kept so an answer can be shared as feedback, if the reader chooses. */ model?: string; context?: string; rated?: boolean }
export interface Chat { id: string; title: string; at: number; messages: Message[] }
interface S { chats: Chat[]; current: string | null; open: (id: string | null) => void; put: (id: string, title: string, f: (m: Message[]) => Message[]) => void; remove: (id: string) => void }
export const useChats = create<S>()(persist((set) => ({ chats: [], current: null, open: (current) => set({ current }),
  put: (id, title, f) => set((s) => { const c = s.chats.find((x) => x.id === id) ?? { id, title, at: 0, messages: [] }; return { current: id, chats: [{ ...c, at: Date.now(), messages: f(c.messages) }, ...s.chats.filter((x) => x.id !== id)].slice(0, 60) }; }),
  remove: (id) => set((s) => ({ chats: s.chats.filter((c) => c.id !== id), current: s.current === id ? null : s.current })) }), { name: 'chats', version: 1, storage }));
