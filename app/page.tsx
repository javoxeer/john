// app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

type Todo = {
  id: number;
  content: string;
  is_completed: boolean;
  inserted_at: string;
};

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [userId, setUserId] = useState<string | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [error, setError] = useState<string | null>(null);

  // On load, see if we’re logged in
  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id ?? null;
      setUserId(uid);
      setLoading(false);
      if (uid) await fetchTodos(uid);
    };
    init();

    // listen for login/logout
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (uid) fetchTodos(uid);
      else setTodos([]);
    });
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  async function fetchTodos(uid: string) {
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', uid)
      .order('inserted_at', { ascending: false });
    if (error) setError(error.message);
    else setTodos(data as Todo[]);
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function addTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !newTodo.trim()) return;
    const { data, error } = await supabase
      .from('todos')
      .insert({ content: newTodo.trim(), user_id: userId })
      .select()
      .single();
    if (error) return setError(error.message);
    setTodos((prev) => [data as Todo, ...prev]);
    setNewTodo('');
  }

  async function toggleTodo(id: number, next: boolean) {
    const { error } = await supabase.from('todos')
      .update({ is_completed: next })
      .eq('id', id);
    if (error) return setError(error.message);
    setTodos((prev) => prev.map(t => t.id === id ? { ...t, is_completed: next } : t));
  }

  async function deleteTodo(id: number) {
    const { error } = await supabase.from('todos').delete().eq('id', id);
    if (error) return setError(error.message);
    setTodos((prev) => prev.filter(t => t.id !== id));
  }

  if (loading) return <main className="p-6">Loading…</main>;

  return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Todo + Auth</h1>

      {!userId ? (
        <section className="border rounded p-4">
          <div className="flex gap-2 mb-4">
            <button
              className={`px-3 py-1 rounded border ${authMode === 'signup' ? 'bg-black text-white' : ''}`}
              onClick={() => setAuthMode('signup')}
            >
              Sign Up
            </button>
            <button
              className={`px-3 py-1 rounded border ${authMode === 'login' ? 'bg-black text-white' : ''}`}
              onClick={() => setAuthMode('login')}
            >
              Log In
            </button>
          </div>

          <form onSubmit={authMode === 'signup' ? handleSignup : handleLogin} className="flex flex-col gap-2">
            <input
              type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border rounded p-2"
            />
            <input
              type="password" placeholder="••••••••" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border rounded p-2"
            />
            <button className="border rounded p-2 font-medium">{authMode === 'signup' ? 'Create account' : 'Log in'}</button>
            {error && <p className="text-red-600 text-sm">{error}</p>}
          </form>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">Logged in ✔</p>
            <button className="border rounded px-3 py-1" onClick={handleLogout}>Log out</button>
          </div>

          <form onSubmit={addTodo} className="flex gap-2">
            <input
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Add a new todo…"
              className="flex-1 border rounded p-2"
            />
            <button className="border rounded px-3 py-2">Add</button>
          </form>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <ul className="space-y-2">
            {todos.map((t) => (
              <li key={t.id} className="border rounded p-2 flex items-center justify-between">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={t.is_completed}
                    onChange={(e) => toggleTodo(t.id, e.target.checked)}
                  />
                  <span className={t.is_completed ? 'line-through text-gray-500' : ''}>{t.content}</span>
                </label>
                <button onClick={() => deleteTodo(t.id)} className="text-sm text-red-600">Delete</button>
              </li>
            ))}
            {todos.length === 0 && <p className="text-sm text-gray-600">No todos yet. Add one!</p>}
          </ul>
        </section>
      )}
    </main>
  );
}




