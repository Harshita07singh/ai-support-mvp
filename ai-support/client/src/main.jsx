import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Chat from './Chat';
import Admin from './Admin';
import './index.css';

function App() {
  const [admin, setAdmin] = useState(false);
  return (
    <main className="max-w-6xl mx-auto p-4 space-y-4">
      <header className="flex justify-between items-center gap-2">
        <h1 className="text-xl font-bold">AI Customer Support Assistant</h1>
        <button onClick={() => setAdmin(!admin)}>{admin ? 'Back to chat' : 'Admin'}</button>
      </header>
      {admin ? <Admin /> : <Chat />}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
