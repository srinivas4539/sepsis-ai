import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, Check, RefreshCw } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onClose: () => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Prefer back camera on mobile
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setError('Unable to access camera. Please ensure permissions are granted.');
      console.error(err);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(dataUrl);
        // Stop stream immediately after capture to save battery/resources
        // stopCamera(); // Optional: keep camera running if they might retake immediately, but usually better to freeze.
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    if (!stream) {
      startCamera();
    }
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-medical-panel border border-gray-700 rounded-xl overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="p-4 bg-gray-900/50 flex justify-between items-center border-b border-gray-800">
          <h3 className="text-white font-bold flex items-center gap-2">
            <Camera size={20} className="text-medical-500" />
            Skin Analysis Capture
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative bg-black aspect-[3/4] flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="text-red-400 p-4 text-center text-sm">{error}</div>
          ) : !capturedImage ? (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover"
            />
          ) : (
            <img 
              src={capturedImage} 
              alt="Captured" 
              className="w-full h-full object-cover" 
            />
          )}
          
          {/* Hidden Canvas */}
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Overlay Guide */}
          {!capturedImage && !error && (
            <div className="absolute inset-0 border-2 border-white/20 m-8 rounded-lg pointer-events-none">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-medical-500"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-medical-500"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-medical-500"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-medical-500"></div>
              <div className="absolute bottom-4 left-0 right-0 text-center text-white/70 text-xs">
                Center redness or mottling in frame
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-6 bg-gray-900 flex justify-around items-center">
          {!capturedImage ? (
            <button 
              onClick={handleCapture}
              className="w-16 h-16 rounded-full bg-white border-4 border-gray-300 shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
            >
              <div className="w-14 h-14 rounded-full bg-white border-2 border-gray-900"></div>
            </button>
          ) : (
            <div className="flex gap-4 w-full">
              <button 
                onClick={handleRetake}
                className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} /> Retake
              </button>
              <button 
                onClick={handleConfirm}
                className="flex-1 py-3 bg-medical-500 hover:bg-medical-600 rounded-lg text-white font-medium flex items-center justify-center gap-2"
              >
                <Check size={18} /> Use Photo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;