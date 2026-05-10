"use client";

import React, { useRef, useEffect, useState } from 'react';

export default function LiveMirror() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  useEffect(() => {
    let isRunning = true;
    let faceMesh: any;

    // 1. Initialize Webcam Natively
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user" } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err: any) {
        console.error("Error accessing webcam:", err);
        setWebcamError("Camera permission denied. Please allow camera access in your browser settings to use the Live Mirror.");
        throw err; // Stop further execution if the camera fails
      }
    };

    // 2. Load MediaPipe script dynamically 
    const loadMediaPipe = () => {
      return new Promise<void>((resolve) => {
        if ((window as any).FaceMesh) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };

    // 3. Setup FaceMesh and Detection Loop
    const initAI = async () => {
      try {
        await startWebcam();
        await loadMediaPipe();

        faceMesh = new (window as any).FaceMesh({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        });

        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        faceMesh.onResults((results: any) => {
          if (!isLoaded && !webcamError) setIsLoaded(true);
          
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          const video = videoRef.current;
          if (!canvas || !ctx || !video) return;

          // Set canvas size to match the video exactly
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;

          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (results.multiFaceLandmarks) {
            for (const landmarks of results.multiFaceLandmarks) {
              ctx.strokeStyle = '#00FF00'; // Neon Green guide
              ctx.lineWidth = 3;

              // Mapping the "Short Box Beard" cheek line
              // Right Cheek to Mouth
              const rCheek = landmarks[234];
              const rMouth = landmarks[132];
              ctx.beginPath();
              ctx.moveTo(rCheek.x * canvas.width, rCheek.y * canvas.height);
              ctx.lineTo(rMouth.x * canvas.width, rMouth.y * canvas.height);
              ctx.stroke();

              // Left Cheek to Mouth
              const lCheek = landmarks[454];
              const lMouth = landmarks[361];
              ctx.beginPath();
              ctx.moveTo(lCheek.x * canvas.width, lCheek.y * canvas.height);
              ctx.lineTo(lMouth.x * canvas.width, lMouth.y * canvas.height);
              ctx.stroke();
            }
          }
          ctx.restore();
        });

        // 4. Start the custom video loop
        const runDetection = async () => {
          if (!isRunning) return; 

          // readyState >= 2 means the video has loaded enough data to play
          if (videoRef.current && videoRef.current.readyState >= 2) {
            await faceMesh.send({ image: videoRef.current });
          }

          // Loop to the next frame seamlessly
          requestAnimationFrame(runDetection);
        };

        runDetection();
      } catch (error) {
        setIsLoaded(true); // Stop the loading animation if there's an error
      }
    };

    initAI();

    // 5. Cleanup function when component closes
    return () => {
      isRunning = false;
      if (faceMesh) faceMesh.close();
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-[480px] w-full max-w-[640px] bg-slate-900 rounded-3xl overflow-hidden border-8 border-slate-900 shadow-2xl">
      {webcamError ? (
        <div className="absolute z-30 flex flex-col items-center text-center p-6 bg-red-900/90 rounded-2xl mx-4 border border-red-700 shadow-lg">
          <svg className="w-12 h-12 text-red-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-xl font-bold text-white mb-2">Camera Access Denied</h3>
          <p className="text-red-200">{webcamError}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-6 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-medium rounded-lg transition-colors shadow-md"
          >
            Refresh & Try Again
          </button>
        </div>
      ) : !isLoaded && (
        <div className="absolute z-20 text-white bg-blue-600 px-6 py-3 rounded-full animate-pulse shadow-xl">
          Loading AI Models...
        </div>
      )}
      
      {/* The actual video feed using native HTML5 */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
      />
      
      {/* The transparent canvas overlay where we draw the guides */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-10 pointer-events-none w-full h-full object-cover"
        style={{ transform: 'scaleX(-1)' }} 
      />
    </div>
  );
}