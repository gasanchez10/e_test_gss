import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

global.fetch = jest.fn();

describe('App Component', () => {
  beforeEach(() => {
    (fetch as jest.Mock).mockClear();
  });

  test('renders main elements', () => {
    render(<App />);
    expect(screen.getByText('Text Rephraser')).toBeInTheDocument();
    expect(screen.getByLabelText('Enter your text:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Process' })).toBeInTheDocument();
  });

  test('process button is disabled when input is empty', () => {
    render(<App />);
    const processButton = screen.getByRole('button', { name: 'Process' });
    expect(processButton).toBeDisabled();
  });

  test('process button is enabled when input has text', async () => {
    render(<App />);
    
    const textarea = screen.getByLabelText('Enter your text:');
    const processButton = screen.getByRole('button', { name: 'Process' });
    
    await userEvent.type(textarea, 'Test text');
    expect(processButton).toBeEnabled();
  });

  test('shows cancel button during processing', async () => {
    const mockReader = {
      read: jest.fn()
        .mockResolvedValueOnce({ done: false, value: new Uint8Array([100, 97, 116, 97, 58, 32, 123, 125]) })
        .mockResolvedValueOnce({ done: true, value: undefined })
    };
    
    (fetch as jest.Mock).mockResolvedValue({
      ok: true,
      body: { getReader: () => mockReader }
    });
    
    render(<App />);
    
    const textarea = screen.getByLabelText('Enter your text:');
    await userEvent.type(textarea, 'Test text');
    
    const processButton = screen.getByRole('button', { name: 'Process' });
    await userEvent.click(processButton);
    
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  test('handles fetch error gracefully', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    
    (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));
    
    render(<App />);
    
    const textarea = screen.getByLabelText('Enter your text:');
    await userEvent.type(textarea, 'Test text');
    
    const processButton = screen.getByRole('button', { name: 'Process' });
    await userEvent.click(processButton);
    
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Failed to rephrase text. Please try again.');
    });
    
    alertSpy.mockRestore();
  });
})
