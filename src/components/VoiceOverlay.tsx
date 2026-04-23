import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { parseVoiceCommand, generateConfirmationSummary } from '../utils/aiParser';
import { Invoice, VoiceParsedCommand } from '../types/invoice';
import '../css/voice-overlay.css';

interface VoiceOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: VoiceParsedCommand) => void;
  existingInvoice?: Partial<Invoice>;
}

export function VoiceOverlay({ isOpen, onClose, onConfirm, existingInvoice }: VoiceOverlayProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedData, setParsedData] = useState<VoiceParsedCommand | null>(null);
  const [confirmationText, setConfirmationText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const manualStopRef = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setIsSupported(true);
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-IN';

        recognitionRef.current.onstart = () => {
          setIsListening(true);
          setErrorMessage('');
        };

        recognitionRef.current.onresult = (event: any) => {
          let nextTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            nextTranscript += event.results[i][0].transcript;
          }

          setTranscript(nextTranscript.trim());
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setErrorMessage(event.error === 'not-allowed'
            ? 'Microphone permission was denied. Enable it in the browser and try again.'
            : `Voice input failed: ${event.error}`);
          manualStopRef.current = true;
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);

          if (manualStopRef.current) {
            manualStopRef.current = false;
          }
        };
      } else {
        setIsSupported(false);
        setErrorMessage('This browser does not support the Web Speech API. Use Chrome or Edge for voice input.');
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    setTranscript('');
    setParsedData(null);
    setConfirmationText('');
    setErrorMessage((currentError) => (currentError && !isSupported ? currentError : ''));

    if (recognitionRef.current) {
      try {
        manualStopRef.current = false;
        recognitionRef.current.start();
      } catch (error) {
        console.error('Failed to start speech recognition', error);
      }
    }

    return () => {
      if (recognitionRef.current) {
        manualStopRef.current = true;
        try { recognitionRef.current.stop(); } catch (error) { /* already stopped */ }
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, [isOpen, isSupported]);

  const resetSilenceTimer = () => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }
    silenceTimeoutRef.current = setTimeout(() => {
      if (transcript.trim() && isListening && !isProcessing) {
        void processTranscript(transcript);
      }
    }, 1200);
  };

  useEffect(() => {
    if (transcript && isListening) {
      resetSilenceTimer();
    }
  }, [transcript, isListening, isProcessing]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }

      if (event.key === 'Enter' && parsedData) {
        event.preventDefault();
        handleConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, parsedData]);

  const processTranscript = async (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    console.log('[VoiceOverlay] Processing transcript:', text);
    try {
      const parsed = await parseVoiceCommand(text, existingInvoice);
      console.log('[VoiceOverlay] Parsed data:', parsed);
      setParsedData(parsed);
      setConfirmationText(generateConfirmationSummary(parsed));
      if (recognitionRef.current) {
        manualStopRef.current = true;
        recognitionRef.current.stop();
      }
    } catch (error) {
      console.error('[VoiceOverlay] Parse error:', error);
      setErrorMessage('The transcript could not be converted into invoice data. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = () => {
    if (parsedData) {
      onConfirm(parsedData);
      handleClose();
    }
  };

  const handleClose = () => {
    setParsedData(null);
    setTranscript('');
    setConfirmationText('');
    setIsProcessing(false);
    if (recognitionRef.current) {
      manualStopRef.current = true;
      recognitionRef.current.stop();
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="voice-overlay-container"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        >
          {!parsedData ? (
            <div className="voice-pill listening">
              <div className="waveform">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="wave-bar"
                    animate={isListening ? { height: [20, 35, 20] } : { height: 20 }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.1,
                    }}
                  />
                ))}
              </div>
              <div className="transcript-text">
                <span className="label">{isSupported ? 'Listening...' : 'Voice unavailable'}</span>
                {transcript && <p className="transcript">{transcript}</p>}
                {isProcessing && <p className="processing">Processing...</p>}
                {errorMessage && <p className="processing error-text">{errorMessage}</p>}
              </div>
              <button className="close-btn" onClick={handleClose} title="Esc to cancel">
                ✕
              </button>
            </div>
          ) : (
            <motion.div
              className="voice-pill confirmation"
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            >
              <div className="confirmation-content">
                <p className="confirmation-text">{confirmationText}</p>
                <div className="button-group">
                  <button className="btn-yes" onClick={handleConfirm}>
                    Yes (Enter)
                  </button>
                  <button className="btn-no" onClick={handleClose}>
                    Cancel (Esc)
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
