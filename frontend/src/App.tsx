import React, { useState } from 'react';
import './App.css';

interface RephraseResponse {
  professional: string;
  casual: string;
  polite: string;
  social_media: string;
}

function App() {
  const [inputText, setInputText] = useState('');
  const [results, setResults] = useState<RephraseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingResults, setStreamingResults] = useState<Partial<RephraseResponse>>({});
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setStreaming(true);
    setResults(null);
    setStreamingResults({});
    
    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await fetch('http://localhost:8000/rephrase-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: inputText }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to rephrase text');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                if (data.type === 'token') {
                  setStreamingResults(prev => ({
                    ...prev,
                    [data.style]: data.content
                  }));
                } else if (data.type === 'done') {
                  setResults(streamingResults as RephraseResponse);
                }
              } catch (e) {
              }
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error:', error);
        alert('Failed to rephrase text. Please try again.');
      }
    } finally {
      setStreaming(false);
      setAbortController(null);
    }
  };

  const handleCancel = () => {
    if (abortController) {
      abortController.abort();
    }
    setStreaming(false);
    setLoading(false);
    setResults(null);
    setStreamingResults({});
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Text Rephraser</h1>
        <p>Transform your text into different writing styles using AI</p>
      </header>

      <main className="main-content">
        <form onSubmit={handleSubmit} className="input-form">
          <div className="input-group">
            <label htmlFor="text-input">Enter your text:</label>
            <textarea
              id="text-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Hey guys, let's huddle about AI."
              rows={4}
              disabled={streaming}
            />
          </div>
          
          <div className="button-group">
            <button 
              type="submit" 
              disabled={streaming || !inputText.trim()}
              className="process-btn"
            >
              {streaming ? 'Processing...' : 'Process'}
            </button>
            
            {streaming && (
              <button 
                type="button" 
                onClick={handleCancel}
                className="cancel-btn"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {(results || streaming) && (
          <div className="results-container">
            <h2>Rephrased Versions</h2>
            
            <div className="result-item">
              <h3>Professional:</h3>
              <div className="result-text">
                {streaming ? streamingResults.professional || '' : results?.professional}
                {streaming && !streamingResults.professional && <span className="cursor">|</span>}
              </div>
            </div>
            
            <div className="result-item">
              <h3>Casual:</h3>
              <div className="result-text">
                {streaming ? streamingResults.casual || '' : results?.casual}
                {streaming && !streamingResults.casual && <span className="cursor">|</span>}
              </div>
            </div>
            
            <div className="result-item">
              <h3>Polite:</h3>
              <div className="result-text">
                {streaming ? streamingResults.polite || '' : results?.polite}
                {streaming && !streamingResults.polite && <span className="cursor">|</span>}
              </div>
            </div>
            
            <div className="result-item">
              <h3>Social-media:</h3>
              <div className="result-text">
                {streaming ? streamingResults.social_media || '' : results?.social_media}
                {streaming && !streamingResults.social_media && <span className="cursor">|</span>}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;