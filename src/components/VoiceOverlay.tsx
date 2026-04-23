import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { parseVoiceCommand, generateConfirmationSummary } from '../utils/aiParser';
import { Invoice } from '../types/invoice';
import '../css/voice-overlay.css';

interface VoiceOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: Partial<Invoice>) => void;
  existingInvoice?: Partial<Invoice>;
}

export function VoiceOverlay({ isOpen, onClose, onConfirm, existingInvoice }: VoiceOverlayProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedData, setParsedData] = useState<Partial<Invoice> | null>(null);
  const [confirmationText, setConfirmationText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Web Speech API
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-IN'; // India English

        recognitionRef.current.onstart = () => {
          setIsListening(true);
          setTranscript('');
        };

        recognitionRef.current.onresult = (event: any) => {
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              setTranscript((prev) => prev + ' ' + transcript);
            } else {
              interimTranscript += transcript;
            }
          }
          // Show both final and interim text
          if (interimTranscript) {
            setTranscript((prev) => {
              const finalPart = prev;
              return finalPart + ' ' + interimTranscript;
            });
          }
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }
  }, []);

  // Start listening when overlay opens
  useEffect(() => {
    if (isOpen && recognitionRef.current && !isListening) {
      recognitionRef.current.start();
      resetSilenceTimer();
    }
    return () => {
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, [isOpen, isListening]);

  // Auto-process after 1.2s of silence
  const resetSilenceTimer = () => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }
    silenceTimeoutRef.current = setTimeout(() => {
      if (transcript.trim() && isListening) {
        processTranscript(transcript);
      }
    }, 1200);
  };

  useEffect(() => {
    if (transcript) {
      resetSilenceTimer();
    }
  }, [transcript]);

  // Process transcript to structured data
  const processTranscript = async (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    try {
      const parsed = await parseVoiceCommand(text, existingInvoice);
      setParsedData(parsed);
      const summary = generateConfirmationSummary(parsed);
      setConfirmationText(summary);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } catch (error) {
      console.error('Parse error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle confirmation
  const handleConfirm = () => {
    if (parsedData) {
      onConfirm(parsedData);
      handleClose();
    }
  };

  // Handle cancel
  const handleCancel = () => {
    handleClose();
  };

  const handleClose = () => {
    setParsedData(null);
    setTranscript('');
    setConfirmationText('');
    if (recognitionRef.current) {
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
            // Listening State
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
                <span className="label">Listening...</span>
                {transcript && <p className="transcript">{transcript}</p>}
                {isProcessing && <p className="processing">Processing...</p>}
              </div>
              <button className="close-btn" onClick={handleClose} title="Esc to cancel">
                ✕
              </button>
            </div>
          ) : (
            // Confirmation State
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
                  <button className="btn-no" onClick={handleCancel}>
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
