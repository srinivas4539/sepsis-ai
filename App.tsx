import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Activity, Heart, Thermometer, Wind, AlertTriangle, 
  BrainCircuit, Eye, Play, Pause, RefreshCw, LogOut, Camera, Image as ImageIcon, Upload, ScanEye, Menu 
} from 'lucide-react';

import { VitalSign, Patient, AiAnalysisResult, RiskLevel, VisualObservation } from './types';
import { analyzePatientData } from './services/geminiService';
import { analytics, logEvent } from './services/firebase';
import VitalCard from './components/VitalCard';
import TrendChart from './components/TrendChart';
import LoginScreen from './components/LoginScreen';
import CameraCapture from './components/CameraCapture';
import PatientSidebar from './components/PatientSidebar';

// --- Constants & Mock Data ---

const GENERATE_VITALS = (seed: number): VitalSign => ({
  timestamp: Date.now(),
  heartRate: 60 + (seed % 40),
  systolicBP: 110 + (seed % 30),
  diastolicBP: 70 + (seed % 20),
  temperature: 36.5 + (seed % 10) / 10,
  respiratoryRate: 14 + (seed % 6),
  spO2: 95 + (seed % 5)
});

const MOCK_PATIENTS: Patient[] = [
  { id: "PT-101", name: "Alex Vance", age: 64, gender: "Male", admissionDate: "2023-10-24", diagnosis: "Post-op Colectomy" },
  { id: "PT-102", name: "Sarah Connor", age: 42, gender: "Female", admissionDate: "2023-10-25", diagnosis: "Polytrauma" },
  { id: "PT-103", name: "John Doe", age: 78, gender: "Male", admissionDate: "2023-10-22", diagnosis: "Pneumonia" },
  { id: "PT-104", name: "Jane Smith", age: 29, gender: "Female", admissionDate: "2023-10-26", diagnosis: "DKA" },
  { id: "PT-105", name: "Michael Brown", age: 55, gender: "Male", admissionDate: "2023-10-23", diagnosis: "Acute MI" },
  { id: "PT-106", name: "Emily Davis", age: 81, gender: "Female", admissionDate: "2023-10-21", diagnosis: "Urosepsis Obs" },
  { id: "PT-107", name: "David Wilson", age: 35, gender: "Male", admissionDate: "2023-10-26", diagnosis: "Severe Burn" },
  { id: "PT-108", name: "Olivia Taylor", age: 67, gender: "Female", admissionDate: "2023-10-24", diagnosis: "Stroke" },
  { id: "PT-109", name: "James Anderson", age: 50, gender: "Male", admissionDate: "2023-10-25", diagnosis: "Renal Failure" },
  { id: "PT-110", name: "Sophia Thomas", age: 45, gender: "Female", admissionDate: "2023-10-26", diagnosis: "Pancreatitis" },
];

interface PatientState {
  vitals: VitalSign;
  history: VitalSign[];
  observations: VisualObservation[];
  analysis: AiAnalysisResult | null;
  simulationMode: 'stable' | 'sepsis_onset';
}

const App: React.FC = () => {
  // --- Auth State ---
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  // --- App State ---
  const [selectedPatientId, setSelectedPatientId] = useState<string>(MOCK_PATIENTS[0].id);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // State for all patients
  const [patientsData, setPatientsData] = useState<Record<string, PatientState>>(() => {
    const initialData: Record<string, PatientState> = {};
    MOCK_PATIENTS.forEach((p, idx) => {
      const initialVitals = GENERATE_VITALS(idx * 13); // random seed
      initialData[p.id] = {
        vitals: initialVitals,
        history: [initialVitals],
        observations: [],
        analysis: null,
        simulationMode: 'stable'
      };
    });
    return initialData;
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [obsInput, setObsInput] = useState('');
  const [showCamera, setShowCamera] = useState(false);

  // Refs for simulation loop
  const patientsDataRef = useRef(patientsData);
  const simulationTimer = useRef<number | null>(null);

  // Update ref when state changes manually (e.g. adding observation)
  useEffect(() => {
    patientsDataRef.current = patientsData;
  }, [patientsData]);

  // --- Simulation Logic ---
  const tickSimulation = useCallback(() => {
    const now = Date.now();
    const currentData = patientsDataRef.current;
    const nextData: Record<string, PatientState> = {};

    Object.keys(currentData).forEach(pid => {
      const pState = currentData[pid];
      const isSepsis = pState.simulationMode === 'sepsis_onset';
      const current = pState.vitals;

      // Noise functions
      const noise = (factor: number) => (Math.random() - 0.5) * factor;

      // Drift Logic
      const hrDrift = isSepsis ? 0.4 : 0; 
      const bpDrift = isSepsis ? -0.3 : 0; 
      const tempDrift = isSepsis ? 0.05 : 0; 
      const respDrift = isSepsis ? 0.1 : 0; 

      const nextVitals: VitalSign = {
        timestamp: now,
        heartRate: Math.max(40, Math.min(180, current.heartRate + hrDrift + noise(2))),
        systolicBP: Math.max(60, Math.min(200, current.systolicBP + bpDrift + noise(2))),
        diastolicBP: Math.max(40, Math.min(130, current.diastolicBP + (bpDrift * 0.6) + noise(1.5))),
        temperature: Math.max(35, Math.min(42, current.temperature + tempDrift + noise(0.1))),
        respiratoryRate: Math.max(8, Math.min(45, current.respiratoryRate + respDrift + noise(1))),
        spO2: Math.max(70, Math.min(100, current.spO2 + (isSepsis ? -0.05 : 0) + noise(0.5))),
      };

      const nextHistory = [...pState.history, nextVitals].slice(-60); // Keep last 60 ticks

      nextData[pid] = {
        ...pState,
        vitals: nextVitals,
        history: nextHistory
      };
    });

    patientsDataRef.current = nextData;
    setPatientsData(nextData);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      simulationTimer.current = window.setInterval(tickSimulation, 1000); 
    } else if (simulationTimer.current) {
      clearInterval(simulationTimer.current);
    }
    return () => {
      if (simulationTimer.current) clearInterval(simulationTimer.current);
    };
  }, [isPlaying, tickSimulation]);

  // --- Handlers ---
  const handleLogin = (username: string) => {
    setCurrentUser(username);
    // Log login event to Firebase
    try {
      logEvent(analytics, 'login', { method: 'credential' });
      console.log('Logged login event to Firebase');
    } catch (e) {
      console.warn('Firebase analytics error:', e);
    }
  };

  const handleLogout = () => {
    setIsPlaying(false);
    setCurrentUser(null);
  };

  // Specific patient handlers
  const updatePatientState = (pid: string, updates: Partial<PatientState>) => {
    setPatientsData(prev => ({
      ...prev,
      [pid]: { ...prev[pid], ...updates }
    }));
  };

  const handleRunAI = async () => {
    const currentState = patientsDataRef.current[selectedPatientId];
    setIsAnalyzing(true);
    const result = await analyzePatientData(currentState.vitals, currentState.history, currentState.observations);
    
    updatePatientState(selectedPatientId, { analysis: result });
    setIsAnalyzing(false);
    
    // Log AI usage
    logEvent(analytics, 'run_analysis', { patient_id: selectedPatientId });
  };

  const handleAddObservation = () => {
    if (!obsInput.trim()) return;
    const currentState = patientsDataRef.current[selectedPatientId];
    const newObs: VisualObservation = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      description: obsInput,
      source: 'USER'
    };
    updatePatientState(selectedPatientId, { 
      observations: [...currentState.observations, newObs] 
    });
    setObsInput('');
  };

  const handleImageCapture = (imageData: string) => {
    const currentState = patientsDataRef.current[selectedPatientId];
    const newObs: VisualObservation = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      description: "Visual Assessment: Hand/Skin Analysis",
      source: 'CAMERA_AI',
      imageData: imageData
    };
    updatePatientState(selectedPatientId, { 
      observations: [...currentState.observations, newObs] 
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const currentState = patientsDataRef.current[selectedPatientId];
        const newObs: VisualObservation = {
            id: Math.random().toString(36).substr(2, 9),
            timestamp: Date.now(),
            description: "Visual Assessment: Uploaded Image",
            source: 'UPLOAD',
            imageData: base64String
          };
        updatePatientState(selectedPatientId, { 
            observations: [...currentState.observations, newObs] 
        });
      };
      reader.readAsDataURL(file);
    }
    event.target.value = '';
  };

  const toggleSimulationMode = (mode: 'stable' | 'sepsis_onset') => {
    updatePatientState(selectedPatientId, { simulationMode: mode });
  };

  // --- Render Helpers ---
  const activePatient = MOCK_PATIENTS.find(p => p.id === selectedPatientId) || MOCK_PATIENTS[0];
  const activeData = patientsData[selectedPatientId];

  const getVitalStatus = (vital: keyof VitalSign, value: number): 'normal' | 'warning' | 'critical' => {
    if (vital === 'heartRate') return value > 110 ? 'critical' : value > 90 ? 'warning' : 'normal';
    if (vital === 'systolicBP') return value < 90 ? 'critical' : value < 100 ? 'warning' : 'normal';
    if (vital === 'temperature') return value > 39 || value < 36 ? 'critical' : value > 38 ? 'warning' : 'normal';
    if (vital === 'respiratoryRate') return value > 25 ? 'critical' : value > 22 ? 'warning' : 'normal';
    if (vital === 'spO2') return value < 90 ? 'critical' : value < 95 ? 'warning' : 'normal';
    return 'normal';
  };

  // --- Render ---
  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-medical-dark text-gray-200 font-sans flex flex-col h-screen overflow-hidden">
      
      {showCamera && (
        <CameraCapture 
          onCapture={handleImageCapture} 
          onClose={() => setShowCamera(false)} 
        />
      )}

      {/* Top Navigation Bar */}
      <header className="flex-shrink-0 flex justify-between items-center bg-medical-panel p-4 border-b border-gray-800 z-40">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            className="lg:hidden p-2 text-gray-300 hover:text-white"
          >
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-medical-500/20 p-2 rounded-full hidden sm:block">
              <Activity className="text-medical-500" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">SepsisGuard AI</h1>
              <p className="text-gray-400 text-xs hidden sm:block">Multi-Patient Ward Monitor</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-black/40 rounded-lg border border-gray-800">
               <span className="text-xs text-gray-400 hidden sm:inline">Simulation:</span>
               <span className={`text-xs font-bold uppercase ${isPlaying ? 'text-alert-low' : 'text-gray-500'}`}>
                 {isPlaying ? 'Running' : 'Paused'}
               </span>
            </div>
            
            <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className={`p-2 rounded-lg flex items-center gap-2 font-medium transition-colors ${isPlaying ? 'bg-alert-medium/20 text-alert-medium hover:bg-alert-medium/30' : 'bg-medical-500 text-white hover:bg-medical-600'}`}
            >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>

            <button 
                onClick={handleLogout}
                className="p-2 bg-gray-800 hover:bg-red-900/30 hover:text-red-400 rounded-lg text-gray-300 transition-colors border border-transparent hover:border-red-900/50"
                title="Logout"
            >
                <LogOut size={18} />
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-grow overflow-hidden relative">
        
        {/* Patient Sidebar */}
        <PatientSidebar 
          patients={MOCK_PATIENTS.map(p => ({
            patient: p,
            riskLevel: patientsData[p.id].analysis?.riskLevel || RiskLevel.NORMAL,
            heartRate: patientsData[p.id].vitals.heartRate,
            simulationMode: patientsData[p.id].simulationMode
          }))}
          selectedPatientId={selectedPatientId}
          onSelectPatient={setSelectedPatientId}
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        {/* Dashboard Grid */}
        <div className="flex-grow overflow-y-auto p-4 sm:p-6 custom-scrollbar bg-medical-dark/50">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 max-w-7xl mx-auto">
            
            {/* Left Column: Patient Info & Vitals */}
            <div className="lg:col-span-3 flex flex-col gap-4">
                {/* Patient Card */}
                <div className="bg-medical-panel p-4 rounded-xl border border-gray-800 shadow-lg">
                    <div className="flex justify-between items-start mb-4">
                        <h2 className="text-lg font-bold text-white">Patient Profile</h2>
                        <span className="bg-blue-900/50 text-blue-200 text-xs px-2 py-1 rounded border border-blue-800 font-mono">{activePatient.id}</span>
                    </div>
                    <div className="space-y-3 text-sm text-gray-400">
                        <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                          <span className="text-gray-500">Name</span> 
                          <span className="text-white font-semibold text-base">{activePatient.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Age/Sex</span> 
                          <span className="text-gray-300">{activePatient.age} / {activePatient.gender}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Dx</span> 
                          <span className="text-blue-300 font-medium">{activePatient.diagnosis}</span>
                        </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-800">
                      <div className="flex gap-2">
                        <button 
                            onClick={() => toggleSimulationMode('stable')}
                            className={`flex-1 py-1.5 text-[10px] uppercase font-bold rounded border transition-all ${activeData.simulationMode === 'stable' ? 'bg-alert-low/20 border-alert-low text-alert-low' : 'bg-gray-800 border-transparent text-gray-500 hover:bg-gray-700'}`}
                        >
                            Stable
                        </button>
                        <button 
                            onClick={() => toggleSimulationMode('sepsis_onset')}
                            className={`flex-1 py-1.5 text-[10px] uppercase font-bold rounded border transition-all ${activeData.simulationMode === 'sepsis_onset' ? 'bg-alert-critical/20 border-alert-critical text-alert-high animate-pulse' : 'bg-gray-800 border-transparent text-gray-500 hover:bg-gray-700'}`}
                        >
                            Induce Sepsis
                        </button>
                      </div>
                    </div>
                </div>

                {/* Vitals Grid (Stacked) */}
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                    <VitalCard 
                        label="Heart Rate" 
                        value={activeData.vitals.heartRate.toFixed(0)} 
                        unit="bpm" 
                        icon={<Heart size={18} />} 
                        status={getVitalStatus('heartRate', activeData.vitals.heartRate)}
                        trend={activeData.simulationMode === 'sepsis_onset' ? 'up' : 'stable'}
                    />
                    <VitalCard 
                        label="BP" 
                        value={`${activeData.vitals.systolicBP.toFixed(0)}/${activeData.vitals.diastolicBP.toFixed(0)}`} 
                        unit="mmHg" 
                        icon={<Activity size={18} />} 
                        status={getVitalStatus('systolicBP', activeData.vitals.systolicBP)}
                        trend={activeData.simulationMode === 'sepsis_onset' ? 'down' : 'stable'}
                    />
                    <VitalCard 
                        label="Temp" 
                        value={activeData.vitals.temperature.toFixed(1)} 
                        unit="°C" 
                        icon={<Thermometer size={18} />} 
                        status={getVitalStatus('temperature', activeData.vitals.temperature)}
                        trend={activeData.simulationMode === 'sepsis_onset' ? 'up' : 'stable'}
                    />
                    <VitalCard 
                        label="SpO2" 
                        value={activeData.vitals.spO2.toFixed(0)} 
                        unit="%" 
                        icon={<Wind size={18} />} 
                        status={getVitalStatus('spO2', activeData.vitals.spO2)}
                        trend={activeData.simulationMode === 'sepsis_onset' ? 'down' : 'stable'}
                    />
                </div>
            </div>

            {/* Middle Column: Visualizations */}
            <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TrendChart title="Heart Rate Trend" data={activeData.history} dataKey="heartRate" color="#ef4444" domain={[40, 180]} />
                    <TrendChart title="MAP (BP)" data={activeData.history.map(h => ({...h, map: (h.systolicBP + 2*h.diastolicBP)/3}))} dataKey="map" color="#3b82f6" domain={[40, 130]} />
                    <TrendChart title="Temperature" data={activeData.history} dataKey="temperature" color="#eab308" domain={[35, 42]} />
                    <TrendChart title="Resp Rate" data={activeData.history} dataKey="respiratoryRate" color="#10b981" domain={[10, 40]} />
                </div>

                {/* Visual Observation Input */}
                <div className="bg-medical-panel p-4 sm:p-5 rounded-xl border border-gray-800 flex-grow flex flex-col min-h-[300px]">
                    <div className="flex items-center gap-2 mb-4">
                        <ScanEye className="text-purple-400" size={20} />
                        <h2 className="text-lg font-bold text-white">Skin & Visual Analysis</h2>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2 mb-4">
                        <button 
                            onClick={() => setShowCamera(true)}
                            className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 flex-1 shadow-lg shadow-purple-900/20"
                        >
                            <Camera size={18} />
                            Camera
                        </button>
                        
                        <label className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer border border-gray-600">
                            <Upload size={18} />
                            Upload
                            <input 
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileUpload}
                            />
                        </label>
                    </div>

                    <div className="flex gap-2 mb-4">
                         <input 
                            type="text" 
                            value={obsInput}
                            onChange={(e) => setObsInput(e.target.value)}
                            placeholder="Type observation (e.g. 'Patient skin looks pale')..." 
                            className="flex-grow bg-black/40 border border-gray-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-medical-500 w-full"
                            onKeyDown={(e) => e.key === 'Enter' && handleAddObservation()}
                        />
                        <button 
                            onClick={handleAddObservation}
                            className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-700"
                        >
                            Add
                        </button>
                    </div>

                    <div className="space-y-2 overflow-y-auto pr-2 flex-grow">
                        {activeData.observations.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-gray-600 gap-2 min-h-[100px]">
                                <ImageIcon size={32} className="opacity-20" />
                                <p className="text-sm italic text-center">No visual data recorded for {activePatient.name}.</p>
                            </div>
                        )}
                        {activeData.observations.map(obs => (
                            <div key={obs.id} className="flex gap-3 items-start bg-black/20 p-3 rounded border border-gray-800/50 hover:bg-black/30 transition-colors">
                                {obs.imageData ? (
                                    <img src={obs.imageData} alt="Skin Analysis" className="w-16 h-16 rounded object-cover border border-gray-700 shrink-0" />
                                ) : (
                                    <div className="w-16 h-16 rounded bg-gray-800 flex items-center justify-center border border-gray-700 shrink-0">
                                        <Eye size={20} className="text-gray-500" />
                                    </div>
                                )}
                                <div className="flex-grow min-w-0">
                                    <div className="flex justify-between items-start">
                                        <span className="text-gray-300 text-sm font-medium">{obs.description}</span>
                                        <span className="text-gray-600 text-[10px] font-mono whitespace-nowrap ml-2">{new Date(obs.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    <div className="text-xs text-blue-400 mt-1 uppercase font-bold tracking-wider">
                                        {obs.source === 'CAMERA_AI' ? 'Camera Capture' : obs.source === 'UPLOAD' ? 'File Upload' : 'Manual Entry'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Column: AI Analysis */}
            <div className="lg:col-span-3 flex flex-col gap-4">
                
                {/* AI Control */}
                <div className="bg-gradient-to-b from-indigo-900/40 to-medical-panel p-6 rounded-xl border border-indigo-500/30 shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <BrainCircuit size={120} />
                    </div>
                    
                    <h2 className="text-xl font-bold text-white mb-2 relative z-10">Diagnostic AI</h2>
                    <p className="text-indigo-200 text-sm mb-6 relative z-10">
                       Vitals + Dermatology Fusion
                    </p>

                    <div className="flex justify-center mb-6 relative z-10">
                        <div className={`relative w-40 h-40 rounded-full border-8 flex items-center justify-center flex-col transition-all duration-700 ${
                            !activeData.analysis ? 'border-gray-700' :
                            activeData.analysis.riskLevel === RiskLevel.NORMAL ? 'border-alert-low bg-alert-low/10' :
                            activeData.analysis.riskLevel === RiskLevel.ELEVATED ? 'border-alert-medium bg-alert-medium/10' :
                            'border-alert-critical bg-alert-critical/10'
                        }`}>
                            <span className="text-4xl font-bold text-white">
                                {activeData.analysis ? activeData.analysis.riskScore : '--'}
                            </span>
                            <span className="text-xs font-bold uppercase tracking-widest mt-1 text-gray-400">
                                Risk Score
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={handleRunAI}
                        disabled={isAnalyzing}
                        className="w-full relative z-10 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-gray-500 text-white font-bold rounded-lg shadow-lg shadow-indigo-900/50 transition-all flex items-center justify-center gap-2"
                    >
                        {isAnalyzing ? (
                            <>
                                <RefreshCw className="animate-spin" size={18} /> Diagnosing...
                            </>
                        ) : (
                            <>
                                <BrainCircuit size={18} /> Analyze Patient
                            </>
                        )}
                    </button>
                </div>

                {/* Clinical Insights */}
                {activeData.analysis && (
                    <div className="bg-medical-panel p-5 rounded-xl border border-gray-800 flex-grow animate-fade-in flex flex-col gap-4">
                        
                        {/* Visual Analysis Section */}
                        {activeData.analysis.visualAnalysis && (
                            <div className="bg-purple-900/20 p-3 rounded border border-purple-500/30">
                                <h3 className="text-xs font-bold uppercase text-purple-400 mb-2 flex items-center gap-2">
                                    <ScanEye size={14} /> Visual Findings
                                </h3>
                                <p className="text-sm text-gray-200 mb-2 leading-snug">
                                    {activeData.analysis.visualAnalysis}
                                </p>
                                {activeData.analysis.detectedConditions && activeData.analysis.detectedConditions.length > 0 ? (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {activeData.analysis.detectedConditions.map((cond, i) => (
                                            <span key={i} className="text-[10px] bg-red-900/40 text-red-200 px-2 py-1 rounded border border-red-800 font-mono font-bold">
                                                ! {cond.toUpperCase()}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <span className="text-[10px] bg-green-900/40 text-green-200 px-2 py-1 rounded border border-green-800 font-mono mt-2 inline-block">
                                        NO VISUAL PATHOLOGY
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="flex-grow">
                            <h3 className="text-xs font-bold uppercase text-gray-500 mb-2 flex items-center gap-2">
                                <AlertTriangle size={14} /> Clinical Reasoning
                            </h3>
                            <p className="text-sm text-gray-300 leading-relaxed mb-4">
                                {activeData.analysis.reasoning}
                            </p>

                            <div className="text-xs font-bold text-gray-500 mb-2">Protocol Recommendations</div>
                            <ul className="space-y-2">
                                {activeData.analysis.recommendedActions.map((action, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-sm text-blue-200 bg-blue-900/20 p-2 rounded border border-blue-900/30">
                                        <span className="text-blue-400 font-bold">•</span>
                                        {action}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        
                        <div className="pt-2 border-t border-gray-800 text-xs text-gray-600 flex justify-between">
                             <span>Gemini 2.5 Multi-Modal</span>
                             <span>{new Date(activeData.analysis.lastUpdated).toLocaleTimeString()}</span>
                        </div>
                    </div>
                )}

                {!activeData.analysis && (
                    <div className="bg-medical-panel p-6 rounded-xl border border-dashed border-gray-700 flex flex-col gap-2 items-center justify-center flex-grow text-gray-500 text-sm text-center">
                        <Activity className="opacity-20" size={40} />
                        <p>No analysis run for {activePatient.name}.</p>
                    </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;